"""Fetch the public data bake-area.py turns into a map: land cover, elevation, roads, buildings, water names.

Run:  python3 scripts/geo/fetch-area.py <work folder>
Needs numpy, rasterio, pillow, pyarrow. About 200 MB of traffic. Sources and licences: public/maps/ATTRIBUTION.txt
"""
import io, math, os, pickle, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pyarrow.fs as fs
import pyarrow.parquet as pq
import rasterio
from PIL import Image
from rasterio.windows import from_bounds

OUT = sys.argv[1]
LAT, LON = 55.12, -105.27  # centre of the map
HALF = 13.0                # km each way: more than the map, so its edges are real too
dlat = HALF / 111.32
dlon = HALF / (111.32 * math.cos(math.radians(LAT)))
S, N, W, E = LAT - dlat, LAT + dlat, LON - dlon, LON + dlon

# --- ESA WorldCover classes, 10 m ---
TILE = 'https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N54W108_Map.tif'
with rasterio.open('/vsicurl/' + TILE) as d:
    np.save(f'{OUT}/cover.npy', d.read(1, window=from_bounds(W, S, E, N, d.transform)))

# --- Elevation tiles (terrarium: metres = R*256 + G + B/256 - 32768) ---
Z = 13
tx = lambda lon: int((lon + 180) / 360 * 2**Z)
ty = lambda lat: int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2**Z)
x0, x1, y0, y1 = tx(W), tx(E), ty(N), ty(S)


def tile(t):
    url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png'
    return t, np.array(Image.open(io.BytesIO(urllib.request.urlopen(url).read())).convert('RGB')).astype(np.float32)


M = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
with ThreadPoolExecutor(8) as ex:
    for (x, y), p in ex.map(tile, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]):
        M[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = p[..., 0] * 256 + p[..., 1] + p[..., 2] / 256 - 32768
np.savez(f'{OUT}/dem.npz', M=M, x0=x0, y0=y0, z=Z)

# --- Overture Maps: read only the parquet row groups whose bounds touch the area ---
BUCKET = 'overturemaps-us-west-2'
listing = urllib.request.urlopen(f'https://{BUCKET}.s3.us-west-2.amazonaws.com/?list-type=2&prefix=release/&delimiter=/').read().decode()
release = sorted(re.findall(r'<Prefix>release/([^/<]+)/</Prefix>', listing))[-1]
print('Overture release', release)
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))


def touches(xmin, xmax, ymin, ymax):
    return xmin <= LON + 0.14 and xmax >= LON - 0.14 and ymin <= LAT + 0.08 and ymax >= LAT - 0.08


def groups(path):
    md = pq.ParquetFile(s3.open_input_file(path)).metadata
    at = {md.schema.column(i).path: i for i in range(md.num_columns)}
    hit = []
    for r in range(md.num_row_groups):
        xmin, xmax, ymin, ymax = (md.row_group(r).column(at[f'bbox.{k}']).statistics for k in ('xmin', 'xmax', 'ymin', 'ymax'))
        if touches(xmin.min, xmax.max, ymin.min, ymax.max):
            hit.append(r)
    return path, hit


for theme, kind, cols in [
    ('transportation', 'segment', ['geometry', 'names', 'class', 'subtype', 'bbox']),
    ('buildings', 'building', ['geometry', 'names', 'class', 'height', 'bbox']),
    ('base', 'water', ['geometry', 'names', 'class', 'subtype', 'bbox']),
]:
    files = [i.path for i in s3.get_file_info(fs.FileSelector(f'{BUCKET}/release/{release}/theme={theme}/type={kind}'))]
    rows = []
    with ThreadPoolExecutor(24) as ex:
        for path, hit in ex.map(groups, files):
            if hit:
                table = pq.ParquetFile(s3.open_input_file(path)).read_row_groups(hit, columns=cols)
                rows += [r for r in table.to_pylist() if touches(*(r['bbox'][k] for k in ('xmin', 'xmax', 'ymin', 'ymax')))]
    print(kind, len(rows))
    with open(f'{OUT}/{kind}.pkl', 'wb') as f:
        pickle.dump(rows, f)
