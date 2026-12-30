"""
Real Vancouver from Overture Maps (OpenStreetMap contributors, City of Vancouver open data, Microsoft footprints; ODbL),
cut to the city and cleaned into one small JSON for scripts/geo/bake-vancouver.ts.

Run once: python3 -m venv /tmp/v && /tmp/v/bin/pip install pyarrow shapely && /tmp/v/bin/python scripts/geo/vancouver_data.py
Credits that must ship with the game live in public/maps/ATTRIBUTION.txt.
"""
import json, math, os, sys
from concurrent.futures import ThreadPoolExecutor
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
from shapely import wkb, union_all
from shapely.geometry import box, Polygon
from shapely.affinity import affine_transform

RELEASE = 'overturemaps-us-west-2/release/2026-12-16.0'
CACHE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache', 'vancouver')
BOX = (-123.225, 49.247, -123.030, 49.400)  # west, south, east, north
LAT, LON = (BOX[1] + BOX[3]) / 2, (BOX[0] + BOX[2]) / 2
KX, KY = 111320 * math.cos(math.radians(LAT)), 111320  # metres per degree

def table(theme, kind):
    path = f'{CACHE}/{kind}.parquet'
    if not os.path.exists(path):
        os.makedirs(CACHE, exist_ok=True)
        b = lambda k: pc.field('bbox', k)
        near = (b('xmin') < BOX[2]) & (b('xmax') > BOX[0]) & (b('ymin') < BOX[3]) & (b('ymax') > BOX[1])
        s3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
        pq.write_table(ds.dataset(f'{RELEASE}/theme={theme}/type={kind}/', filesystem=s3, format='parquet').to_table(filter=near), path)
    return pq.read_table(path).to_pylist()

# Local metres: x east, z south, origin at the centre of the box.
local = lambda g: affine_transform(g, [KX, 0, 0, -KY, -LON * KX, LAT * KY])
FRAME = local(box(*BOX))
geom = lambda row: local(wkb.loads(row['geometry']))
ring = lambda r: [round(v, 1) for p in list(r.coords)[:-1] for v in p[:2]]
polys = lambda g: [p for p in getattr(g, 'geoms', [g]) if isinstance(p, Polygon) and not p.is_empty]
name = lambda row: (row.get('names') or {}).get('primary') or ''

def height(row, area):
    """Metres. Mapped height first, then storeys, then what a building of that footprint usually is."""
    h, n = row.get('height'), row.get('num_floors')
    if n and (not h or h < 2.4 * n): return 3.3 * n + 1.5  # some mapped heights are only the podium's
    if h: return h
    return 0

with ThreadPoolExecutor(4) as pool:
    jobs = [('buildings', 'building'), ('buildings', 'building_part'), ('transportation', 'segment'), ('base', 'water'), ('base', 'land_use'), ('base', 'land'), ('base', 'infrastructure')]
    data = dict(zip([k for _, k in jobs], pool.map(lambda j: table(*j), jobs)))

out = {'lat': LAT, 'lon': LON, 'kx': KX, 'ky': KY, 'width': FRAME.bounds[2] * 2, 'depth': FRAME.bounds[3] * 2}

# --- Buildings: outlines with heights; parts replace the building they belong to ---
whole = {b['id']: b for b in data['building']}
parts = {}
for p in data['building_part']:
    if not p['is_underground'] and p['building_id'] in whole: parts.setdefault(p['building_id'], []).append(p)
rows = []
def add(row, h, base):
    for poly in polys(geom(row)):
        if not poly.intersects(FRAME) or not FRAME.contains(poly.centroid): continue
        area = poly.area
        if area < 45 and h < 15: continue  # garages and sheds
        if not h: h = 5.5 if area < 320 else 7 if area < 1500 else 10
        tall = h > 14 or area > 900
        shape = poly.simplify(0.6 if tall else 1.2)
        if not isinstance(shape, Polygon) or shape.is_empty: continue
        if h < 14 and area < 420:  # a house: its best-fitting rectangle is enough
            shape = poly.minimum_rotated_rectangle
        pts = ring(shape.exterior)
        if len(pts) < 6: continue
        rows.append([round(h, 1), round(base, 1), row.get('subtype') or '', row.get('name', name(row)), pts])
for b in whole.values():
    if b['is_underground']: continue
    mine = parts.get(b['id'], [])
    known = [p for p in mine if height(p, 0)]
    if known:
        for p in known: add(p, height(p, 0), p['min_height'] or 0)
        cover = union_all([wkb.loads(p['geometry']) for p in known])
        if cover.area > 0.8 * wkb.loads(b['geometry']).area: continue
        low = min(height(p, 0) for p in known)
        add(b, min(low, 12), 0)
    else: add(b, height(b, 0), b['min_height'] or 0)
out['buildings'] = rows

# --- Water, woods, parks, sand ---
def area(rows, keep, tidy=1.5, least=400):
    g = union_all([geom(r).buffer(0) for r in rows if keep(r) and 'Polygon' in wkb.loads(r['geometry']).geom_type])
    return [[ring(q.exterior), *[ring(i) for i in q.interiors if Polygon(i).area > least]] for q in polys(g.intersection(FRAME.buffer(400)).simplify(tidy)) if q.area > least]
out['sea'] = area(data['water'], lambda r: r['subtype'] == 'ocean')
out['lakes'] = [[name(r), area([r], lambda _: True)] for r in data['water'] if r['subtype'] in ('lake', 'reservoir', 'pond') and 'Polygon' in wkb.loads(r['geometry']).geom_type and geom(r).area > 6000]
out['woods'] = area(data['land'], lambda r: r['subtype'] == 'forest')
out['parks'] = area(data['land_use'], lambda r: r['subtype'] in ('park', 'recreation', 'golf') or r['class'] in ('grass', 'cemetery'))
out['sand'] = area(data['land'], lambda r: r['subtype'] == 'sand')
out['town'] = area(data['land_use'], lambda r: r['subtype'] in ('residential', 'developed', 'education', 'medical', 'construction'))
out['piers'] = area(data['infrastructure'], lambda r: r['class'] in ('pier', 'quay'), 0.8, 150)
out['trees'] = [round(v, 1) for r in data['land'] if r['class'] == 'tree' for g in [geom(r)] if g.geom_type == 'Point' and FRAME.contains(g) for v in (g.x, g.y)]

# --- Roads ---
WIDTH = {'motorway': 11, 'trunk': 14, 'primary': 14, 'secondary': 12, 'tertiary': 10, 'residential': 8, 'unclassified': 8, 'living_street': 7, 'pedestrian': 6, 'service': 4.5}
roads = []
for s in data['segment']:
    if s['subtype'] != 'road' or s['class'] not in WIDTH: continue
    flags = {v for f in s['road_flags'] or [] for v in f['values'] or []}
    if flags & {'is_tunnel', 'is_under_construction', 'is_abandoned', 'is_indoor'}: continue
    g = geom(s).simplify(0.6)
    if g.length < 8 or not g.intersects(FRAME): continue
    if s['class'] == 'service' and g.length < 60: continue
    spans = []
    for f in s['road_flags'] or []:
        if 'is_bridge' in (f['values'] or []): spans.append(f['between'] or [0, 1])
    w = WIDTH[s['class']] * (0.55 if 'is_link' in flags else 1)
    roads.append([name(s), s['class'], round(w, 1), spans, [round(v, 1) for p in g.coords for v in p[:2]]])
out['roads'] = roads

with open(f'{CACHE}/city.json', 'w') as f: json.dump(out, f)
for k, v in out.items(): print(k, len(v) if isinstance(v, list) else round(v, 3))
print('points', sum(len(b[4]) // 2 for b in rows), 'tallest', sorted(((b[0], b[3]) for b in rows), reverse=True)[:14])
