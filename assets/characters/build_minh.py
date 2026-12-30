"""Build Minh's playable rig in Blender. Pass -- --capture once to refresh Meshy motion."""
import argparse
import json
import sys
from math import cos, degrees, pi, sin
from pathlib import Path

import bpy
from mathutils import Quaternion

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import build_vangia_life as life
from build_vangia_life import V, rot

SOURCE = HERE / 'player'
MOTION = SOURCE / 'minh-motion.json'
WEB = HERE.parent / 'web-models'


def import_model(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    scene.frame_start, scene.frame_end = 1, 121
    assert bpy.ops.import_scene.gltf(filepath=str(path)) == {'FINISHED'}
    return scene, bpy.data.objects['char1']


def capture():
    # Retain just the joint data from the two fully textured animation files.
    data = {}
    for name, suffix in [('Walk', 'walking'), ('Run', 'running')]:
        scene, body = import_model(HERE.parents[1] / '.capture/meshy-vangia' / ('minh-'+suffix+'.glb'))
        rig = body.parent
        first, last = map(round, rig.animation_data.action.frame_range)
        poses, heights = [], []
        for frame in range(first, last+1):
            scene.frame_set(frame)
            mesh = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
            heights.append(min((mesh.matrix_world @ v.co).z for v in mesh.data.vertices))
            sample = {}
            for b in rig.pose.bones:
                q = b.matrix.to_quaternion() @ b.bone.matrix_local.to_quaternion().inverted()
                sample[b.name] = [round(x, 6) for x in q.normalized()]
            sample['root'] = list(rig.matrix_world @ rig.pose.bones['Hips'].head)
            poses.append(sample)
        # Keep the flight phase of the run. A walk always has a supporting foot.
        for pose, h in zip(poses, heights):
            pose['root'][2] -= h if name == 'Walk' else min(heights)
            pose['root'] = [round(v, 6) for v in pose['root']]
        poses[-1] = poses[0]
        data[name] = poses
    MOTION.write_text(json.dumps(data, separators=(',', ':'))+'\n')


def blend_seam(frames):
    # Cubic interpolation in the tangent space at the join. Fit the two
    # neighbours on each side without slowing to a stop at the loop point.
    left, right = frames[-2], frames[1]
    for key in left:
        if key == 'RightLeg':
            # Meshy holds the shin on the seam of both takes. Ease through
            # that hold at constant angular speed over the four-frame gap.
            start, end = (Quaternion(frames[j][key]).normalized() for j in (-3,2))
            left[key] = list(start.slerp(end,.25))
            right[key] = list(start.slerp(end,.75))
            value = start.slerp(end,.5)
        elif key == 'root':
            center = V(left[key]).lerp(V(right[key]), .5)
            outer = V(frames[-3][key]).lerp(V(frames[2][key]), .5)
            value = center + (center-outer)/3
        else:
            def mid(a,b):
                return Quaternion(a[key]).normalized().slerp(Quaternion(b[key]).normalized(), .5)
            center = mid(left,right)
            outer = mid(frames[-3],frames[2])
            if center.dot(outer)<0:
                outer.negate()
            value = center @ Quaternion(-(center.inverted() @ outer).to_exponential_map()/3)
        frames[0][key] = frames[-1][key] = list(value)


def locomotion(p, frame):
    p.loc['Hips'] = V(frame['root'])
    for name, value in frame.items():
        if name != 'root':
            p.q[name] = Quaternion(value).normalized()


def pose(p, t, clip):
    phase = 2*pi*t
    breath = sin(phase)
    # Explicit identity channels prevent unkeyed limbs retaining the previous pose.
    p.place('Hips', p.head('Hips'))
    if clip == 'Idle':
        p.q['Spine02'] = rot('X', 1.4+.85*breath) @ rot('Z', 1.7*cos(phase))
        p.q['Head'] = rot('Z', 5.8*sin(phase-.39)) @ rot('X', .9*sin(2*phase))
    elif clip in ('Eat', 'Sit'):
        # The dining scene already lowers the actor onto the bench.
        if clip == 'Sit':
            p.loc['Hips'].z = .602
        bite = (.5-.5*cos(phase))**1.36 if clip == 'Eat' else 0
        p.q['Spine02'] = rot('X', (14-8*bite if clip == 'Eat' else 3)+.78*breath)
        p.q['Head'] = rot('X', 18-12*bite if clip == 'Eat' else 1) @ rot('Z', 4*breath)
    elif clip == 'Ride':
        p.q['Spine02'] = rot('X', 13+.8*breath)
        p.q['Head'] = rot('X', 4)
    elif clip == 'Crawl':
        p.q['Spine02'] = rot('Z', 22*cos(phase))
        p.q['Head'] = rot('Z', -39*max(0, sin(phase))**2) @ rot('X', -34)
    else:
        p.q['Spine02'] = rot('Z', 4*breath)
        p.q['Head'] = rot('X', -12)
    for side, d in life.SIDES:
        angle = phase+(0 if d>0 else pi)
        c, s = cos(angle), sin(angle)
        if clip == 'Idle':
            p.bend(side+'UpLeg', side+'Leg', side+'Foot',
                   p.joints[side+'Foot'].head_local, (0,-1,0))
            p.q[side+'Foot'] = Quaternion()
            arm = (d*(.138+.018*breath), .08+.04*s, -1)
            fore = (d*.085, -.25+.04*c, -1)
        elif clip in ('Eat', 'Sit'):
            thigh, shin = (d*.15,-1,-.07), (d*.045,.08,-1)
            arm, fore = (d*.10,-.36,-1), (-d*.33,-1,-.37)
            if clip == 'Eat' and d < 0:
                arm, fore = (-.14,-.87-.08*bite,-.71+.07*bite), (.39,-1+.50*bite,.26+.58*bite)
        elif clip == 'Ride':
            thigh, shin = (d*.29,-1,-.31), (d*.06,.38,-1)
            p.palm(side,d,(d*.298,-.54,1.115),(.09*d,-.84,-.54),(d*.6,.18,-1))
        elif clip == 'Crawl':
            # Rotate through the full stroke, keeping elbow twist continuous overhead.
            stroke = degrees(angle)-180
            p.q[side+'Arm'] = rot('X', stroke) @ rot('Y', d*4)
            p.q[side+'ForeArm'] = rot('X', stroke-23-19*s) @ rot('Y', d*11)
            thigh = (d*.10,.29*sin(3*angle),-1)
            shin = (d*.05,.39*sin(3*angle-.86)+.18,-1)
        else:
            arm, fore = (d*.96,-.29+.27*c,-.58), (d*(.62+.47*s),-1,.07+.2*c)
            thigh, shin = (d*.35,-.52+.41*s,-1), (d*.12,.48+.4*c,-1)
        if clip != 'Idle':
            p.aim(side+'UpLeg',side+'Leg',thigh)
            p.aim(side+'Leg',side+'Foot',shin)
            p.aim(side+'Foot',side+'ToeBase',(d*.11,-.25,-1) if clip in ('Crawl','Tread') else (d*.1,-1,-.74))
        if clip not in ('Ride','Crawl'):
            p.aim(side+'Arm',side+'ForeArm',arm)
            p.aim(side+'ForeArm',side+'Hand',fore)
    # Every clip keys all joints, including hands and neck.
    for bone in p.joints:
        p.q.setdefault(bone.name, p.orientation(bone.name))


def fix_uv(mesh):
    # Decimation can collapse a seam triangle to a line. Reopen it by one
    # texel along the normal of the longest edge, preserving that edge.
    uv = mesh.uv_layers.active.uv
    for poly in mesh.polygons:
        a, b, c = [uv[i].vector for i in poly.loop_indices]
        if abs((b-a).cross(c-a)) > 1e-12:
            continue
        a,b,c = max(((a,b,c),(b,c,a),(c,a,b)),key=lambda tri:(tri[0]-tri[1]).length)
        if (b-a).length < 1e-7:
            b.x += 1/2048
        edge = (b-a).normalized()
        c.x -= edge.y/2048
        c.y += edge.x/2048
    mesh.update()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--capture', action='store_true')
    parser.add_argument('--review', action='store_true')
    parser.add_argument('--qa', type=Path)
    parser.add_argument('--skills', type=Path, default=Path.home()/'.agents/skills')
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
    if args.capture:
        capture()
    scene, body = import_model(SOURCE/'minh-rig.glb')
    rig = body.parent
    life.G.clean_body(body, rig)
    life.prepare_2026(body, rig, 'minh')
    fix_uv(body.data)
    rig.name, body.name, body.data.materials[0].name = 'Rig_Minh', 'Minh', 'MAT_Minh'
    for clip, frames in json.loads(MOTION.read_text()).items():
        blend_seam(frames)
        if clip == 'Run':
            # Keep the planted shoe clear of the ground across the blended
            # right-shin frames, including subframes between samples.
            frames[-2]['root'][2] += .018
            frames[0]['root'][2] += .009
            frames[-1]['root'][2] = frames[0]['root'][2]
        duration = len(frames)-1
        life.bake(rig, clip, duration, lambda p,t: locomotion(p, frames[round(t*duration)]), step=1)
    for clip, duration in dict(Idle=120, Ride=60, Sit=90, Eat=78, Crawl=40, Tread=54).items():
        life.bake(rig, clip, duration, lambda p,t: pose(p,t,clip), step=2)
    life.select_clip(rig, 'Idle')
    if args.qa:
        args.qa.mkdir(parents=True,exist_ok=True)
        assert life.audit('minh', rig, [body], args)
        life.select_clip(rig,'Idle')
        life.shoot('minh',args.qa,'portrait',portrait=True)
        life.shoot('minh',args.qa,'idle')
    for ob in scene.objects:
        ob.select_set(ob in (rig,body))
    bpy.context.view_layer.objects.active = rig
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/'minh.blend'),compress=True,copy=True)
    WEB.mkdir(exist_ok=True)
    assert bpy.ops.export_scene.gltf(filepath=str(WEB/'player_minh.glb'),use_selection=True,
        export_format='GLB',export_image_format='AUTO',export_yup=True,export_animation_mode='ACTIONS',
        export_force_sampling=True,export_anim_slide_to_zero=True) == {'FINISHED'}


if __name__ == '__main__':
    main()
