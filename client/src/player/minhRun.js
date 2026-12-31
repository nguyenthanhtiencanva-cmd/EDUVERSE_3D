import { AnimationClip, Euler, NumberKeyframeTrack, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three';
import { makeLegScratch, solveLeg } from './avatarMotion.js';

// One in-place stride covers two steps. A fixed stance speed lets the controller
// advance the animation by the distance travelled rather than by wall time.
export const MINH_STRIDE = 3.2;
// At the start of Walk the right foot is already underneath the hips.
// Match that support leg across a crossfade, even when changing pace mid-step.
export function matchMinhStep(from, to) {
  const previous = from?.getClip(), next = to.getClip();
  if (previous?.name === 'Walk' && next.name === 'Run') {
    to.time = (from.time / previous.duration + .13) % 1 * next.duration;
  } else if (previous?.name === 'Run' && next.name === 'Walk') {
    to.time = (from.time / previous.duration + .87) % 1 * next.duration;
  }
}

// In free roam both actions are always playing. Share one phase through
// acceleration and braking so the planted foot never swaps during a blend.
export function syncMinhStride(walk, run, speed, weight) {
  const duration = walk.getClip().duration;
  const cadence = walk.getEffectiveTimeScale() / duration;
  const cycles = cadence + (speed / MINH_STRIDE - cadence) * weight;
  matchMinhStep(walk, run);
  walk.setEffectiveTimeScale(cycles * duration);
  run.setEffectiveTimeScale(cycles * run.getClip().duration);
}

const TAU = Math.PI * 2;
const baked = new WeakMap();

// Right ankle, every 5% of a stride, in actor space (+Z forward, metres).
// Contact, loading, heel lift, toe-off, recovery, knee drive, reach, landing.
// The planted foot moves backward at exactly the speed of the ground.
// Heel lift rolls the ankle forward around the ball of the shoe.
const ankleZ = [
  .254, .094, -.066, -.226, -.349, -.422, -.469, -.508, -.541, -.531,
  -.465, -.362, -.239, -.103, .048, .175, .275, .339, .367, .348,
];
// Height above the flat ankle, including heel rise. The left shoe has a
// slightly shorter toe box, so it rolls over a smaller radius on push-off.
const rise = [
  .004, 0, 0, .006, .047, .093, .15, .214, .29, .35,
  .385, .383, .351, .295, .238, .187, .156, .128, .105, .06,
];
const pitch = [
  -.07, 0, 0, .04, .32, .68, .98, 1.17, 1.32, 1.43,
  1.46, 1.42, 1.31, 1.14, .91, .64, .37, .13, -.052, -.105,
];

function curve(keys, phase) {
  const n = keys.length, t = n * phase, i = Math.floor(t), u = t - i;
  const a = keys[(i+n-1)%n], b = keys[i%n], c = keys[(i+1)%n], d = keys[(i+2)%n];
  return b + .5*u*(c-a + u*(2*a-5*b+4*c-d + u*(3*(b-c)+d-a)));
}

// Build on a detached copy of the bind skeleton, once per loaded GLB.
// The animation mixer only samples ordinary keyframes during gameplay.
export function minhRun(source, scene) {
  if (baked.has(source)) return baked.get(source);
  const hips = scene.getObjectByName('Hips').clone(true);
  hips.updateMatrixWorld(true);
  const joints = {}, bind = {}, samples = {};
  hips.traverse(bone => {
    joints[bone.name] = bone;
    bind[bone.name] = bone.getWorldQuaternion(new Quaternion());
    samples[bone.name] = [];
  });
  const scratch = makeLegScratch();
  const legs = ['Right','Left'].map((side,i) => {
    const sign = i ? 1 : -1;
    const thigh = joints[side+'UpLeg'], knee = joints[side+'Leg'], foot = joints[side+'Foot'];
    return { side, sign, thigh, knee, foot, ankle: foot.getWorldPosition(new Vector3()).y,
      pole: new Vector3(sign*.064, 0, 1), thighRest: thigh.quaternion.clone(), kneeRest: knee.quaternion.clone() };
  });
  const turn = new Quaternion(), target = new Vector3(), angles = new Euler();
  function orient(name, x, y=0, z=0) {
    const bone = joints[name];
    turn.setFromEuler(angles.set(x,y,z,'YXZ')).multiply(bind[name]);
    if (bone.parent) turn.premultiply(bone.parent.getWorldQuaternion(scratch.parentQ).invert());
    bone.quaternion.copy(turn);
  }
  const times = [], positions = [];
  const frames = 60;
  for (let i=0; i<=frames; i++) {
    const phase = (i%frames)/frames, t = TAU*phase;
    const swing = Math.cos(t+.39), load = Math.cos(2*t-1.36);
    times.push(i/frames * source.duration);
    hips.position.set(-.018*Math.cos(t-.72), .901-.036*load, -.008+.006*Math.sin(2*t));
    hips.position.toArray(positions, 3*i);
    // Pelvis leads the stride. Counter-rotate the chest gradually and keep
    // the eyes level instead of nodding the entire spine with every step.
    orient('Hips', .052, .118*swing, .036*Math.sin(t+.47));
    orient('Spine02', .15+.022*load, .022*swing, -.019*Math.cos(t-.4));
    orient('Spine01', .196+.019*load, -.068*swing, -.028*Math.cos(t-.4));
    orient('Spine', .20+.016*load, -.144*swing, -.045*Math.cos(t-.4));
    orient('neck', .16+.012*load, -.067*swing, -.023*Math.cos(t-.6));
    orient('Head', .042+.015*Math.sin(2*t-.2), -.025*swing, -.014*Math.cos(t-.6));

    for (const leg of legs) {
      const { side, sign, thigh, knee, pole, ankle } = leg;
      const p = (phase + (sign>0 ? .5 : 0))%1;
      const roll = curve(pitch, p);
      const height = ankle + .004 + curve(rise, p) - (sign>0 ? .009*Math.sin(Math.max(0,roll)) : 0);
      target.set(sign*(.062+.02*Math.max(0,-Math.cos(TAU*p))), height, curve(ankleZ, p));
      thigh.quaternion.copy(leg.thighRest);
      knee.quaternion.copy(leg.kneeRest);
      solveLeg(leg, target, pole, scratch);
      orient(side+'Foot', roll, -sign*.105);

      // Opposite arm leads. Keep the elbows down with space for the
      // single-strap bag, and let the wrists trail the upper arm.
      const drive = -Math.cos(TAU*p+.32);
      const follow = -Math.cos(TAU*p+.03);
      orient(side+'Shoulder', .19, -.174*swing, -.042*Math.cos(t-.4));
      orient(side+'Arm', .20-.50*drive, -sign*.12, -sign*(.06+.08*drive));
      orient(side+'ForeArm', -1.38-.62*follow, -sign*(.51+.29*follow), -sign*.22);
      orient(side+'Hand', -1.31-.58*follow, -sign*(.50+.24*follow), -sign*.26);
    }
    for (const [name,bone] of Object.entries(joints)) bone.quaternion.toArray(samples[name],4*i);
  }
  const tracks = [new VectorKeyframeTrack('Hips.position',times,positions)];
  for (const [name,values] of Object.entries(samples)) {
    tracks.push(new QuaternionKeyframeTrack(name+'.quaternion',times,values));
  }
  tracks.push(new NumberKeyframeTrack('Minh.morphTargetInfluences[0]', [0,source.duration], [1,1]));
  const clip = new AnimationClip(source.name,source.duration,tracks);
  baked.set(source,clip);
  return clip;
}
