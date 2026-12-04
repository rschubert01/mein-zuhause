# Rastert die Jeans im UV-Raum und schreibt eine Maske der "ausgewaschenen" Stellen
# (Vorderseite Oberschenkel, Knie, etwas am Po) als PGM. Aufruf: blender -b x.blend --python washmask.py -- out.pgm
import bpy, sys, numpy as np, math
out = sys.argv[sys.argv.index("--") + 1]
N = 256
j = bpy.data.objects["Jeans"]; arm = bpy.data.objects["Woman"]
me = j.data; me.calc_loop_triangles()
uv = me.uv_layers.active.data
bn = arm.data.bones
fwd = 1 if (bn["ball_l"].tail_local.y - bn["foot_l"].head_local.y) > 0 else -1
print("FWD y sign", fwd)
P = np.zeros((N, N, 3)); Nn = np.zeros((N, N, 3)); W = np.zeros((N, N))
for t in me.loop_triangles:
    uvs = np.array([uv[l].uv[:] for l in t.loops]) * N
    ps = np.array([me.vertices[v].co[:] for v in t.vertices])
    ns = np.array([me.vertices[v].normal[:] for v in t.vertices])
    x0, y0 = np.floor(uvs.min(0)).astype(int); x1, y1 = np.ceil(uvs.max(0)).astype(int)
    a, b, c = uvs
    den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(den) < 1e-12: continue
    for yy in range(max(0, y0), min(N, y1 + 1)):
        for xx in range(max(0, x0), min(N, x1 + 1)):
            px, py = xx + 0.5, yy + 0.5
            l1 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / den
            l2 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / den
            l3 = 1 - l1 - l2
            if min(l1, l2, l3) < -0.02: continue
            P[yy, xx] = l1 * ps[0] + l2 * ps[1] + l3 * ps[2]
            Nn[yy, xx] = l1 * ns[0] + l2 * ns[1] + l3 * ns[2]
            W[yy, xx] = 1
print("coverage", W.mean())
knee_z = bn["calf_l"].head_local.z; hip_z = bn["thigh_l"].head_local.z
legx = abs(bn["calf_l"].head_local.x)
print("knee", knee_z, "hip", hip_z, "legx", legx)
x, y, z = P[..., 0], P[..., 1], P[..., 2]
front = np.clip(Nn[..., 1] * fwd, -1, 1)
# Abstand zur Bein-Mittellinie (seitlich)
dx = np.abs(np.abs(x) - legx)
thigh = np.clip((z - knee_z) / (hip_z - knee_z), 0, 1)
m = np.exp(-((z - (knee_z + 0.6 * (hip_z - knee_z))) / 0.17) ** 2) * np.clip(front, 0, 1) ** 0.7   # Oberschenkel vorn
m = np.maximum(m, 0.85 * np.exp(-((z - knee_z) / 0.06) ** 2) * np.clip(front + 0.2, 0, 1))           # Knie
m = np.maximum(m, 0.55 * np.exp(-((z - (hip_z - 0.04)) / 0.08) ** 2) * np.clip(-front, 0, 1))        # Po
m *= np.exp(-(dx / 0.11) ** 2) * 0.6 + 0.4
m = np.clip(m, 0, 1) * W
# unbelegte Texel aus Nachbarn auffüllen (gegen Nähte)
for _ in range(8):
    acc = np.zeros_like(m); cnt = np.zeros_like(m)
    for sy, sx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        acc += np.roll(np.roll(m * W, sy, 0), sx, 1); cnt += np.roll(np.roll(W, sy, 0), sx, 1)
    fill = (W == 0) & (cnt > 0)
    m[fill] = acc[fill] / cnt[fill]; W = np.where(fill, 1, W)
img = (np.flipud(m) * 255).astype(np.uint8)
with open(out, "wb") as f:
    f.write(b"P5 %d %d 255\n" % (N, N)); f.write(img.tobytes())
