"""Blender -b --factory-startup -P build_island_residents.py -- <qa-dir> [--review]"""
import sys
from pathlib import Path
from math import pi, sin, cos
import bpy
from mathutils import Quaternion, Vector as V

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_vangia_life as life
from build_vangia_life import G, rot

def movement(p, t, clip):
    phase = 2*pi*t
    walk = clip == 'Walk'
    stride = -sin(phase) if walk else 0
    bob = -.014 - .044*stride**2 if walk else 0
    p.place('Hips', p.head('Hips') + V((.018*sin(phase) if walk else 0, 0, bob)))
    work = clip in ('Cook', 'Tend', 'Tea')
    lean = {'Cook':-11, 'Tend':-19, 'Tea':-15}.get(clip, 0)
    p.q['Spine02'] = rot('X', lean + (3 if work else .6)*sin(phase))
    p.q['Spine'] = rot('Z', 4*stride + (5 if work else 1)*sin(phase))
    p.q['Head'] = rot('Z', -12 if clip=='Rest' else 7*sin(phase)) @ rot('X', -10 if work else -2+sin(phase*2))
    for side, s in life.SIDES:
        if walk:
            foot = p.joints[side+'Foot'].head_local
            lift = max(0, -cos(phase)*s)
            target = foot + V((-s*.045,-.254*s*stride,.105*lift**2))
            p.bend(side+'UpLeg',side+'Leg',side+'Foot',target,(.07*s,-1,0))
            p.q[side+'Foot'] = rot('X',14*lift*lift)
        else:
            for part in ('UpLeg','Leg','Foot'):
                p.q[side+part] = Quaternion()
        if work:
            if clip=='Cook':
                palm = (.19*s+.069*cos(phase)*s,-.519-.088*sin(phase)*s,1.067+.053*sin(phase*2))
            elif clip=='Tea':
                palm = (.143*s,-.42-.13*cos(phase)*s,.814+.084*sin(phase)*s)
            else:
                palm = (.142*s+.053*sin(phase),-.505+.067*sin(phase)*s,.682+.09*cos(phase)*s)
            p.palm(side,s,palm,(-s*.36,-.87,-.42),(s,.16,-1))
        elif clip=='Rest':
            p.aim(side+'Arm',side+'ForeArm',(s*.24,-.07,-1))
            p.aim(side+'ForeArm',side+'Hand',(-s*.37,-.18,-1))
        else:
            p.aim(side+'Arm',side+'ForeArm',(s*.135,.42*s*stride+.08,-1))
            p.aim(side+'ForeArm',side+'Hand',(-s*.066,.37*s*stride-.29,-1))

def build(role, name, args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.fps=30
    sc.frame_start,sc.frame_end=1,151
    assert bpy.ops.import_scene.gltf(filepath=str(G.SOURCES/('port_'+name+'.glb')))=={'FINISHED'}
    body=bpy.data.objects['char1']
    rig=body.parent
    G.clean_body(body,rig)
    rig.name='Rig_'+role
    body.name='Body_'+role
    clips={'Idle':150,'Walk':30,'Tend':90,'Cook':72,'Tea':102,'Rest':144}
    for clip,n in clips.items():
        life.bake(rig,clip,n,lambda p,t: movement(p,t,clip),step=1 if clip=='Walk' else 3)
    life.select_clip(rig,'Idle')
    assert life.audit(role,rig,[body],args)
    import loop_check
    for clip in clips:
        result=loop_check.run(object=rig.name,action=clip,fix=False)
        assert result['loops'],result
    life.select_clip(rig,'Idle')
    assert bpy.ops.export_scene.gltf(filepath=str(G.SOURCES/(role+'.glb')),
        export_format='GLB',export_image_format='AUTO',export_yup=True,export_animation_mode='ACTIONS',
        export_force_sampling=True,export_anim_slide_to_zero=True)=={'FINISHED'}

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('qa',type=Path)
    parser.add_argument('--skills',type=Path,default=Path.home()/'.agents/skills')
    parser.add_argument('--review',action='store_true')
    parser.add_argument('--market',action='store_true',help='Dựng hai gương mặt riêng từ lưới Meshy lưu tại dự án')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    args.qa.mkdir(parents=True,exist_ok=True)
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError('Use a fresh Blender session')
    bases=[('resident_male','ngu_dan'),('resident_female','ban_hang')]
    market=[('market_hoa','nhan_vien_ben'),('market_mai','khach_du_lich')]
    for role,name in (market if args.market else bases):
        build(role,name,args)

