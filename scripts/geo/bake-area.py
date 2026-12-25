"""Bake public/maps/la-ronge.bin: the real ground, water, tree cover, roads and buildings around La Ronge.

Inputs (written to a work folder by the fetch step, all public data):
  cover.npy    ESA WorldCover 10 m 2021 classes, north row first       CC BY 4.0
  dem.npz      AWS Terrain Tiles (terrarium, z13)                      see public/maps/ATTRIBUTION.txt
  segment.pkl  Overture Maps roads      building.pkl  Overture buildings      water.pkl  Overture water names

Run:  python3 -I scripts/geo/bake-area.py <work folder> public/maps/la-ronge.bin
Needs numpy, scipy, shapely. Layout of the output is documented in src/three/maps/groundRaster.ts.
"""
import gzip, json, math, pickle, struct, sys
import numpy as np
from scipy import ndimage as nd
from shapely import wkb
from shapely.geometry import Point

SRC, OUT = sys.argv[1], sys.argv[2]
LAT, LON = 55.12, -105.27          # centre of the map; must match maps/la-ronge/region.ts
U_PER_KM = 826.875                 # 10 km = 8268.75 units, so 1 unit = 1.209 m
CELL_M, N = 20.0, 820              # 16.4 km of data for a 10 km playfield: the land runs on past the border
SRC_HALF = 13.0                    # half-width (km) of the fetched rasters
KM = 111.32
M2U = U_PER_KM / 1000

xs = (np.arange(N) - (N - 1) / 2) * CELL_M / 1000   # km east
zs = (np.arange(N) - (N - 1) / 2) * CELL_M / 1000   # km south
lat = LAT - zs[:, None] / KM + 0 * xs[None, :]
lon = LON + xs[None, :] / (KM * np.cos(np.radians(lat)))

cover = np.load(f'{SRC}/cover.npy')
dlat, dlon = SRC_HALF / KM, SRC_HALF / (KM * math.cos(math.radians(LAT)))
row = (LAT + dlat - lat) / (2 * dlat) * cover.shape[0] - 0.5
col = (lon - (LON - dlon)) / (2 * dlon) * cover.shape[1] - 0.5

def share(mask, sigma_m):
    """Fraction of ground covered by `mask`, averaged over about one output cell, resampled to the map grid."""
    px_y, px_x = 2 * SRC_HALF * 1000 / cover.shape[0], 2 * SRC_HALF * 1000 / cover.shape[1]
    soft = nd.gaussian_filter(mask.astype(np.float32), (sigma_m / px_y, sigma_m / px_x))
    return nd.map_coordinates(soft, [row, col], order=1, mode='nearest')

water = share(cover == 80, 9) > 0.5
lab, n = nd.label(water)
size = nd.sum(water, lab, np.arange(n + 1))
water &= size[lab] >= 10                        # ponds under 0.4 ha would only be a few pixels
dry, m = nd.label(~water)
water |= nd.sum(~water, dry, np.arange(m + 1))[dry] < 4
lab, n = nd.label(water)

d = np.load(f'{SRC}/dem.npz')
t = 2 ** int(d['z'])
gx = ((lon + 180) / 360 * t - int(d['x0'])) * 256 - 0.5
gy = ((1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * t - int(d['y0'])) * 256 - 0.5
dem = nd.map_coordinates(d['M'], [gy, gx], order=1, mode='nearest')
# The source is whole metres, so gentle ground comes as terraces. Melt them there; keep real slopes crisp.
broad = nd.gaussian_filter(dem, 5)
steep = np.clip((np.hypot(*np.gradient(broad)) / CELL_M - 0.02) / 0.06, 0, 1)
dem = nd.gaussian_filter(dem, 1.6) * steep + broad * (1 - steep)

sd = (nd.distance_transform_edt(~water) - nd.distance_transform_edt(water)) * CELL_M   # + on land
sd = nd.gaussian_filter(sd, 0.8)

# One flat level per lake, then carried ashore by relaxation so a shore always rises from ITS lake.
level = np.zeros((N, N))
bodies = []
order = np.argsort(-nd.sum(water, lab, np.arange(1, n + 1)))
new = np.zeros((N, N), int)
main = float(np.median(dem[lab == order[0] + 1]))
for k, b in enumerate(order, 1):
    here = lab == b + 1
    new[here] = k
    lv = main if k == 1 else max(main, float(np.percentile(dem[here], 35)))
    level[here] = lv
    bodies.append({'level': lv, 'cells': int(here.sum())})
lab = new
near = nd.distance_transform_edt(~water, return_distances=False, return_indices=True)
shore = level[near[0], near[1]]
for _ in range(60):
    blur = nd.gaussian_filter(shore, 2)
    shore = np.where(water, level, blur)

out = np.clip(sd, 0, None)
rise = np.clip(dem - shore, 0, None)
w = np.clip(out / 90, 0, 1); w = w * w * (3 - 2 * w)
land = shore + np.minimum(out * 0.045, 1.6) + rise * w
bed = shore - np.minimum(-np.clip(sd, None, 0) * 0.11, 9.0) - 0.0
H = np.where(sd > 0, land, bed) + np.where(sd > 0, 0.15, -0.35)
H = (H - main) * M2U
print('lakes', n, 'main level', main, 'height range (units)', H.min(), H.max())

ident = np.where(np.abs(sd) < 120, lab[near[0], near[1]], 0)
ident[water] = lab[water]
if n > 254: raise SystemExit('too many lakes for one byte')

def proj(lo, la):
    return (lo - LON) * KM * math.cos(math.radians(la)) * U_PER_KM, -(la - LAT) * KM * U_PER_KM
half = N * CELL_M / 2000 * U_PER_KM

named = []
for r in pickle.load(open(f'{SRC}/water.pkl', 'rb')):
    nm = (r['names'] or {}).get('primary')
    if nm: named.append((nm, wkb.loads(r['geometry'])))
cell_u = CELL_M * M2U
inner = 10.0 / 2 * U_PER_KM
for k, b in enumerate(bodies, 1):
    here = lab == k
    deep = np.where(here, -sd, 0)
    playable = (np.abs(xs[None, :]) < 4.7) & (np.abs(zs[:, None]) < 4.7)
    score = np.where(playable, deep, deep * 0.001)
    iz, ix = np.unravel_index(np.argmax(score), score.shape)
    la, lo = lat[iz, ix], lon[iz, ix]
    hit = [(g.area, nm) for nm, g in named if g.contains(Point(lo, la))]
    b.update(level=round((b['level'] - main) * M2U, 3), x=round(float(xs[ix] * U_PER_KM)), z=round(float(zs[iz] * U_PER_KM)),
             r=round(float(max(deep[iz, ix], 25) * M2U)), name=min(hit)[1] if hit else '')
print([b for b in bodies if b['name']][:20])

WIDTH = {'motorway': 4.6, 'trunk': 4.4, 'primary': 4.2, 'secondary': 3.8, 'tertiary': 3.4, 'residential': 2.9, 'unclassified': 2.7, 'service': 2.1, 'track': 1.6}
PAVED = {'primary', 'secondary', 'trunk', 'tertiary', 'residential'}
roads = []
for r in pickle.load(open(f'{SRC}/segment.pkl', 'rb')):
    if r['subtype'] != 'road' or r['class'] not in WIDTH: continue
    g = wkb.loads(r['geometry'])
    pts = [proj(*p[:2]) for p in g.coords]
    if all(max(abs(x), abs(z)) > half - 30 for x, z in pts): continue
    from shapely.geometry import LineString
    line = LineString(pts).simplify(1.2)
    roads.append({'n': (r['names'] or {}).get('primary') or '', 'w': WIDTH[r['class']], 'p': 1 if r['class'] in PAVED else 0,
                  'pts': [round(v) for p in line.coords for v in p]})
homes = []
for r in pickle.load(open(f'{SRC}/building.pkl', 'rb')):
    g = wkb.loads(r['geometry'])
    x, z = proj(g.centroid.x, g.centroid.y)
    if max(abs(x), abs(z)) > half - 40: continue
    from shapely.geometry import Polygon
    ring = [proj(*p[:2]) for p in (g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda q: q.area)).exterior.coords]
    box = list(Polygon(ring).minimum_rotated_rectangle.exterior.coords)
    a, b, c = box[0], box[1], box[2]
    l1, l2 = math.dist(a, b), math.dist(b, c)
    ang = math.atan2(-(b[1] - a[1]), b[0] - a[0]) if l1 >= l2 else math.atan2(-(c[1] - b[1]), c[0] - b[0])
    homes.append([round(x, 1), round(z, 1), round(max(l1, l2), 1), round(min(l1, l2), 1), round(ang % math.pi, 2)])
print('roads', len(roads), 'buildings', len(homes))

shrub, grass, built, bog = cover == 20, cover == 30, np.isin(cover, (50, 60)), np.isin(cover, (90, 100))
trees = np.clip(share(cover == 10, 12) + 0.35 * share(shrub, 12) + 0.04 * share(grass, 12), 0, 1)
wet = np.clip(share(bog, 14) + 0.5 * share(shrub, 14), 0, 1)
bare = np.clip(share(built, 10), 0, 1)

q = np.round(H * 20).astype(np.int32)           # 0.05-unit steps
dq = np.diff(q, axis=1, prepend=0)
dq[1:, 0] = np.diff(q[:, 0])
u8 = lambda a: np.clip(np.round(a), 0, 255).astype(np.uint8).tobytes()
head = json.dumps({'n': N, 'cell': CELL_M * M2U, 'step': 0.05, 'sd': 2 * M2U, 'lakes': bodies, 'roads': roads, 'buildings': homes}, separators=(',', ':')).encode()
head += b' ' * (-(len(head) + 4) % 4)
raw = struct.pack('<I', len(head)) + head + dq.astype('<i2').tobytes() + u8(ident) + u8(128 + sd / 2) + u8(trees * 255) + u8(wet * 255) + u8(bare * 255)
open(OUT, 'wb').write(gzip.compress(raw, 9, mtime=0))
print('bytes', len(gzip.compress(raw, 9)), 'raw', len(raw), 'head', len(head))
if len(sys.argv) > 3:
    from PIL import Image
    s = np.hypot(*np.gradient(H, cell_u))
    im = np.dstack([trees * 90 + 90 * bare, 60 + trees * 80 + wet * 40, 40 + wet * 60]) * (0.7 + np.clip(np.gradient(H, axis=1), -.6, .6))[..., None]
    im[water] = (40, 90, 160)
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(sys.argv[3])
