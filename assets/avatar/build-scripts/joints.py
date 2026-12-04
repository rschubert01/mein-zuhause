import json, struct, sys
import numpy as np
d = open(sys.argv[-1], "rb").read(); clen = struct.unpack_from("<I", d, 12)[0]; g = json.loads(d[20:20+clen])
N = g["nodes"]
parent = {}
for i, n in enumerate(N):
    for c in n.get("children", []):
        parent[c] = i
def local(n):
    t = n.get("translation", [0, 0, 0]); r = n.get("rotation", [0, 0, 0, 1]); s = n.get("scale", [1, 1, 1])
    x, y, z, w = r
    R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
                  [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
                  [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    M = np.eye(4); M[:3, :3] = R * np.array(s); M[:3, 3] = t
    return M
def world(i):
    M = local(N[i])
    while i in parent:
        i = parent[i]; M = local(N[i]) @ M
    return M
names = sys.argv[1:-1]
idx = {n["name"]: i for i, n in enumerate(N)}
for nm in names:
    i = idx[nm]
    W = world(i)
    chain = []
    j = i
    while j in parent:
        j = parent[j]; chain.append(N[j]["name"])
    np.set_printoptions(precision=3, suppress=True)
    print(f"{nm:12s} pos={W[:3,3].round(3)} X={W[:3,0].round(2)} Y={W[:3,1].round(2)} Z={W[:3,2].round(2)} parents={'<'.join(chain)}")
