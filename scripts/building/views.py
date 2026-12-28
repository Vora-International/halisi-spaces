# Two more pictures of the same building: from the air, and at the door. scripts/pencil.py turns them into drawings.
# BOX=-120,-60,1680,1040 python3 views.py air|door
import sys, os, json
here = os.path.dirname(os.path.abspath(__file__)); view = sys.argv[-1]; os.environ.setdefault('BOX', '-120,-60,1680,1040')
src = open(os.path.join(here, 'scene.py')).read().split("cat=bpy.data.meshes.new('cat')")[0]
exec(src)
from bpy_extras.object_utils import world_to_camera_view as proj
at, to, lens, shift = dict(air=((-20, -40, 33), (21, 8, 3.5), 33, 0), door=((3.4, -12.5, 1.65), (7.6, 0, 3.0), 25, .06))[view]
V = Vector(W(at[0], at[1], at[2])); T_ = Vector(W(to[0], to[1], to[2])); co.location = V; co.rotation_euler = (T_ - V).to_track_quat('-Z', 'Y').to_euler(); cam.lens = lens; cam.shift_x = 0; cam.shift_y = shift
S.render.resolution_x, S.render.resolution_y = 1200, 880; S.render.filepath = f'/tmp/v/{view}.png'
bpy.context.view_layer.update()
def P2(u, v, z): q = proj(S, co, Vector(W(u, v, z))); return [q.x * 1200, (1 - q.y) * 880, q.z]
E = [((0,0,0),(17,0,0)),((0,0,0),(0,13,0)),((0,0,0),(0,0,T)),((17,0,0),(17,0,T)),((0,13,0),(0,13,T)),((0,0,T),(17,0,T)),((0,0,T),(0,13,T)),((17,0,T),(17,13,T)),((0,13,T),(17,13,T)),((11.6,-1.1,0),(11.6,-1.1,T+2.4)),((15.6,-1.1,0),(15.6,-1.1,T+2.4)),((17,3,8.4),(51,3,8.4)),((51,3,0),(51,3,8.4)),((51,3,8.4),(51,15,11.6)),((17,15,11.6),(51,15,11.6)),((3.2,-2.6,3.8),(10.2,-2.6,3.8)),((-30,-4.2,0),(80,-4.2,0))]
json.dump([[P2(*a), P2(*b)] for a, b in E], open(f'/tmp/v/{view}.json', 'w'))
bpy.ops.render.render(write_still=True); print('DONE')
