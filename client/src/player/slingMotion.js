import { Euler, NumberKeyframeTrack, Quaternion, Vector3 } from 'three';
import { minhRun } from './minhRun.js';

const walks = new WeakMap();

// Keep the captured spine, hips and legs. Author shoulder-to-hand motion
// in actor space, then express each rotation relative to its moving parent.
function minhWalk(source, scene, withPack) {
  if (!walks.has(source)) walks.set(source, new Map());
  const versions = walks.get(source);
  if (versions.has(withPack)) return versions.get(withPack);

  const walk = source.clone();
  const tracks = new Map(walk.tracks.map(t => [t.name, t]));
  const rotation = name => tracks.get(name + '.quaternion');
  const hips = scene.getObjectByName('Hips').clone(true);
  hips.updateMatrixWorld(true);
  const bind = name => hips.getObjectByName(name).getWorldQuaternion(new Quaternion());
  const spine = ['Hips', 'Spine02', 'Spine01', 'Spine'].map(rotation);
  const q = new Quaternion(), chest = new Quaternion(), angles = new Euler();
  const aim = new Vector3(), localY = new Vector3(0,1,0);
  for (const side of ['Right','Left']) {
    const sign = side === 'Right' ? -1 : 1;
    const loaded = withPack && side === 'Right';
    // The right sleeve needs a little more room as the hip passes.
    const clearance = side === 'Right' ? .171 : .145;
    const [shoulder, arm, elbow, hand] = ['Shoulder','Arm','ForeArm','Hand'].map(part => {
      const name = side + part;
      const rest = bind(name);
      // In the rest pose each arm points diagonally away from the body.
      const axis = localY.clone().applyQuaternion(rest);
      return { track: rotation(name), rest, axis, world: new Quaternion() };
    });
    function point(joint, lateral, forward) {
      const direction = aim.set(sign*lateral, -1, forward).normalize();
      joint.world.setFromUnitVectors(joint.axis, direction).multiply(joint.rest);
    }
    function write(joint, parent, index) {
      q.copy(parent).invert().multiply(joint.world).normalize().toArray(joint.track.values, 4*index);
    }
    // The walk take samples every joint on the same clock. The left heel
    // strikes around 21% of the loop, at the peak of the right arm swing.
    arm.track.times.forEach((time, i) => {
      const phase = 2*Math.PI*(time/source.duration - .21);
      const swing = -sign*Math.cos(phase);
      const trail = -sign*Math.cos(phase-.18);
      const back = .25*(1-swing)**2;
      chest.identity();
      for (const track of spine) chest.multiply(q.fromArray(track.values,4*i));

      // A small forward roll on the loaded side makes room for the pack
      // behind the upper arm without lifting the elbow sideways.
      shoulder.world.setFromEuler(angles.set(.055, -sign*(.09*swing + (loaded ? .102*back : 0)), -sign*.135, 'YXZ'))
        .multiply(shoulder.rest);
      point(arm, clearance + (loaded ? .012*back : 0), -.06+.33*swing);
      // Clear the thigh as it swings past. Let the wrist sweep in again
      // when it travels in front of the hip.
      const pass = Math.sin(phase-.06)**2;
      point(elbow, -.10+.196*pass-.06*trail, .225+.415*trail);
      point(hand, -.04+.225*pass-.07*trail, .18-.41*sign*Math.cos(phase-.28));
      // Let the palm turn towards the thigh near the ends of its arc.
      hand.world.multiply(q.setFromAxisAngle(localY, -sign*(.16+.25*pass)));

      write(shoulder, chest, i);
      write(arm, shoulder.world, i);
      write(elbow, arm.world, i);
      write(hand, elbow.world, i);
    });
  }
  walk.tracks.push(new NumberKeyframeTrack('Minh.morphTargetInfluences[0]', [0,source.duration], [.38,.38]));
  versions.set(withPack, walk);
  return walk;
}

export function slingClips(animations, scene, withPack=true) {
  return animations.map(clip => {
    if (clip.name === 'Run') return minhRun(clip, scene);
    if (clip.name === 'Walk') return minhWalk(clip, scene, withPack);
    return clip;
  });
}
