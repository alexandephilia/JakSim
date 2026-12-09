#!/usr/bin/env python3
"""
Offline Overture Maps (2026-11-18.0) Real-World Building Gap-Fill Pipeline for JakSim.

Fetches missing satellite-derived buildings (Google Open Buildings, Microsoft ML Buildings,
and newer OpenStreetMap footprints) from Overture Maps GeoParquet on AWS S3 across the exact
JakSim metric slab WITHOUT modifying raw `public/data/jakpus.json.gz`.

Applies strict 2-way spatial anti-overlap filtering against all existing OSM buildings,
water bodies, sports pitches, Monas park, major carriageways, and duplicate ML detections.

Output: `public/data/overture-gapfill.json.gz` (compact, deterministic, quantized to Qd=0.5m).
Run via: `uv run --with duckdb python3 scripts/fetch-overture-gapfill.py`
"""

import gzip
import hashlib
import json
import math
import os
import re
import time
from collections import defaultdict

import duckdb

# Locked JakSim metric origin & quantization (matches src/data/osm-loader.js)
LON0 = 106.82752125
LAT0 = -6.1836195
KX = 110672.31793973382
KZ = 110574.0
QD = 0.5

OVERTURE_RELEASE = "2026-11-18.0"
DATA_PATH = "public/data/jakpus.json.gz"
OUT_PATH = "public/data/overture-gapfill.json.gz"

DROP_B = {
    "w1159366629", "w201183545", "w492910627", "w1160482503",
    "w492512050", "w493561612", "w1567013670", "w1502558099", "w1502549287", "w368051201",
    "w521474171", "w662240401",
    "w654690185", "w654690186", "w654690187",
    "w1193274377", "w1193274378", "w1193274379",
}

MAJOR_ROAD_CLASSES = {
    "motorway", "motorway_link", "trunk", "trunk_link",
    "primary", "primary_link", "secondary", "secondary_link",
    "tertiary", "tertiary_link", "busway",
}

CLASS_TO_JAKSIM_TYPE = {
    "residential": "house",
    "house": "house",
    "detached": "house",
    "semidetached_house": "house",
    "terrace": "house",
    "apartments": "apartments",
    "dormitory": "apartments",
    "hotel": "hotel",
    "commercial": "commercial",
    "retail": "retail",
    "supermarket": "retail",
    "kiosk": "retail",
    "office": "office",
    "industrial": "industrial",
    "warehouse": "industrial",
    "manufacture": "industrial",
    "school": "school",
    "university": "university",
    "college": "college",
    "kindergarten": "school",
    "hospital": "hospital",
    "clinic": "clinic",
    "mosque": "mosque",
    "church": "church",
    "temple": "temple",
    "religious": "mosque",
    "civic": "public",
    "public": "public",
    "government": "government",
    "parking": "parking",
    "train_station": "train_station",
    "transportation": "transportation",
}

OSM_ID_RE = re.compile(r"^(?:way/|w)(\d+)$|^(?:relation/|r)(\d+)$")


def to_xz(lon, lat):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def poly_signed_area(ring):
    a = 0.0
    n = len(ring)
    for i in range(n):
        x0, z0 = ring[i]
        x1, z1 = ring[(i + 1) % n]
        a += x0 * z1 - x1 * z0
    return a * 0.5


def ring_centroid(ring):
    n = len(ring)
    if n == 0:
        return (0.0, 0.0)
    sx = 0.0
    sz = 0.0
    for x, z in ring:
        sx += x
        sz += z
    return (sx / n, sz / n)


def point_in_ring(x, z, ring):
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, zi = ring[i]
        xj, zj = ring[j]
        if (zi > z) != (zj > z):
            if x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi:
                inside = not inside
        j = i
    return inside


def dist_point_to_seg(x, z, ax, az, bx, bz):
    dx = bx - ax
    dz = bz - az
    l2 = dx * dx + dz * dz
    t = 0.0 if l2 < 1e-9 else max(0.0, min(1.0, ((x - ax) * dx + (z - az) * dz) / l2))
    return math.hypot(x - (ax + dx * t), z - (az + dz * t))


def dist_point_to_ring(x, z, ring):
    best = 1e9
    n = len(ring)
    for i in range(n):
        ax, az = ring[i]
        bx, bz = ring[(i + 1) % n]
        d = dist_point_to_seg(x, z, ax, az, bx, bz)
        if d < best:
            best = d
    return best


def simplify_quantized_ring(ring, qd):
    qpts = []
    for x, z in ring:
        qx = int(round(x / qd))
        qz = int(round(z / qd))
        if not qpts or qpts[-1][0] != qx or qpts[-1][1] != qz:
            qpts.append((qx, qz))
    if len(qpts) > 1 and qpts[0] == qpts[-1]:
        qpts.pop()
    if len(qpts) < 3:
        return None, None

    cleaned = []
    n = len(qpts)
    for i in range(n):
        ax, az = qpts[(i - 1) % n]
        bx, bz = qpts[i]
        cx, cz = qpts[(i + 1) % n]
        cross = abs((bx - ax) * (cz - bz) - (bz - az) * (cx - bx))
        ab = math.hypot(bx - ax, bz - az)
        bc = math.hypot(cx - bx, cz - bz)
        if ab > 0 and bc > 0 and (cross / (ab + bc)) < 0.12 and len(qpts) > 4:
            continue
        cleaned.append((bx, bz))
    if len(cleaned) >= 3:
        qpts = cleaned

    pts_m = [(qx * qd, qz * qd) for qx, qz in qpts]
    sa = poly_signed_area(pts_m)
    if sa < 0:
        qpts.reverse()
        pts_m.reverse()
        sa = -sa
    if len(qpts) < 3 or sa < 18.0 or sa > 22000.0:
        return None, None
    return qpts, pts_m


def normalize_osm_source_id(sources):
    if not sources:
        return None
    for s in sources:
        if not isinstance(s, dict):
            continue
        if str(s.get("dataset") or "") != "OpenStreetMap":
            continue
        rid = str(s.get("record_id") or "").split("@", 1)[0]
        m = OSM_ID_RE.match(rid)
        if m:
            return ("w" + m.group(1)) if m.group(1) else ("r" + m.group(2))
    return None


def classify_primary_source(sources):
    if not sources or not isinstance(sources, list):
        return "gob"
    ds = str((sources[0] or {}).get("dataset") or "").lower()
    if "openstreetmap" in ds:
        return "osm"
    if "microsoft" in ds:
        return "ms"
    return "gob"


def det_hash01(s):
    h = hashlib.sha1(s.encode("utf-8")).digest()
    return int.from_bytes(h[:4], "big") / 4294967296.0


def main():
    t0 = time.time()
    print(f"[fetch-gapfill] Loading base OSM extract from {DATA_PATH}...", flush=True)
    with gzip.open(DATA_PATH, "rt", encoding="utf-8") as f:
        raw_osm = json.load(f)
    meta0 = raw_osm[0]
    qd = float(meta0.get("q", QD))
    sx0, sz0, sx1, sz1 = [float(v) for v in meta0["slab"]]

    CS = 24.0
    osm_bldg_grid = defaultdict(list)
    osm_ids = set()
    water_grid = defaultdict(list)
    pitch_grid = defaultdict(list)
    park_grid = defaultdict(list)
    road_grid = defaultdict(list)

    def index_poly(grid, item, pad=2.0):
        gx0 = int(math.floor((item["x0"] - pad) / CS))
        gx1 = int(math.floor((item["x1"] + pad) / CS))
        gz0 = int(math.floor((item["z0"] - pad) / CS))
        gz1 = int(math.floor((item["z1"] + pad) / CS))
        for gx in range(gx0, gx1 + 1):
            for gz in range(gz0, gz1 + 1):
                grid[(gx, gz)].append(item)

    for rec in raw_osm[1:]:
        k = rec.get("k")
        if k == "b":
            bid = str(rec.get("id") or "")
            if bid:
                osm_ids.add(bid)
            rings = rec.get("r")
            if not rings or not rings[0] or len(rings[0]) < 6:
                continue
            flat = rings[0]
            ring = [(flat[i] * qd, flat[i + 1] * qd) for i in range(0, len(flat) - 1, 2)]
            xs = [p[0] for p in ring]
            zs = [p[1] for p in ring]
            cx, cz = ring_centroid(ring)
            item = {
                "id": bid,
                "ring": ring,
                "x0": min(xs), "x1": max(xs),
                "z0": min(zs), "z1": max(zs),
                "cx": cx, "cz": cz,
            }
            index_poly(osm_bldg_grid, item, pad=2.5)
        elif k == "a":
            at = rec.get("t") or ""
            if at not in ("wa", "pi", "pk"):
                continue
            rings = rec.get("r")
            if not rings or not rings[0] or len(rings[0]) < 6:
                continue
            flat = rings[0]
            ring = [(flat[i] * qd, flat[i + 1] * qd) for i in range(0, len(flat) - 1, 2)]
            xs = [p[0] for p in ring]
            zs = [p[1] for p in ring]
            item = {"ring": ring, "x0": min(xs), "x1": max(xs), "z0": min(zs), "z1": max(zs)}
            target_grid = water_grid if at == "wa" else (pitch_grid if at == "pi" else park_grid)
            index_poly(target_grid, item, pad=1.0)
        elif k == "r":
            if rec.get("y") or rec.get("underpass"):
                continue
            rc = rec.get("c") or ""
            if rc not in MAJOR_ROAD_CLASSES:
                continue
            flat = rec.get("p")
            if not flat or len(flat) < 4:
                continue
            hw = float(rec.get("w") or 8.0) * 0.5 + 1.0
            pts = [(flat[i] * qd, flat[i + 1] * qd) for i in range(0, len(flat) - 1, 2)]
            for i in range(len(pts) - 1):
                ax, az = pts[i]
                bx, bz = pts[i + 1]
                seg = (ax, az, bx, bz, hw)
                gx0 = int(math.floor((min(ax, bx) - hw) / CS))
                gx1 = int(math.floor((max(ax, bx) + hw) / CS))
                gz0 = int(math.floor((min(az, bz) - hw) / CS))
                gz1 = int(math.floor((max(az, bz) + hw) / CS))
                for gx in range(gx0, gx1 + 1):
                    for gz in range(gz0, gz1 + 1):
                        road_grid[(gx, gz)].append(seg)

    print(
        f"[fetch-gapfill] Indexed {len(osm_ids)} OSM buildings, "
        f"{len(water_grid)} water cells, {len(road_grid)} major-road cells in {time.time() - t0:.1f}s.",
        flush=True,
    )

    lon_min = round(LON0 + (sx0 + 10.0) / KX, 6)
    lon_max = round(LON0 + (sx1 - 10.0) / KX, 6)
    lat_min = round(LAT0 - (sz1 - 10.0) / KZ, 6)
    lat_max = round(LAT0 - (sz0 + 10.0) / KZ, 6)
    print(f"[fetch-gapfill] Slab WGS84 bbox: lon=[{lon_min}, {lon_max}] lat=[{lat_min}, {lat_max}]", flush=True)

    con = duckdb.connect()
    con.execute("INSTALL spatial; LOAD spatial; INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")

    t1 = time.time()
    print(f"[fetch-gapfill] Querying Overture {OVERTURE_RELEASE} buildings from S3...", flush=True)
    rows = con.execute(f"""
        SELECT
            id,
            names.primary AS bname,
            height,
            num_floors,
            subtype,
            class,
            roof_shape,
            sources,
            ST_AsGeoJSON(geometry) AS gj
        FROM read_parquet('s3://overturemaps-us-west-2/release/{OVERTURE_RELEASE}/theme=buildings/type=building/*', hive_partitioning=1)
        WHERE bbox.xmin <= {lon_max} AND bbox.xmax >= {lon_min}
          AND bbox.ymin <= {lat_max} AND bbox.ymax >= {lat_min}
    """).fetchall()
    print(f"[fetch-gapfill] Fetched {len(rows)} Overture buildings in {time.time() - t1:.1f}s.", flush=True)

    def in_area_grid(grid, px, pz):
        arr = grid.get((int(math.floor(px / CS)), int(math.floor(pz / CS))))
        if not arr:
            return False
        for a in arr:
            if a["x0"] <= px <= a["x1"] and a["z0"] <= pz <= a["z1"]:
                if point_in_ring(px, pz, a["ring"]):
                    return True
        return False

    def hits_major_road(px, pz):
        arr = road_grid.get((int(math.floor(px / CS)), int(math.floor(pz / CS))))
        if not arr:
            return False
        for ax, az, bx, bz, hw in arr:
            if dist_point_to_seg(px, pz, ax, az, bx, bz) < hw:
                return True
        return False

    def overlaps_grid_buildings(grid, ring, cx, cz, x0, x1, z0, z1, edge_pad=0.85):
        seen = set()
        gx0 = int(math.floor((x0 - 2.0) / CS))
        gx1 = int(math.floor((x1 + 2.0) / CS))
        gz0 = int(math.floor((z0 - 2.0) / CS))
        gz1 = int(math.floor((z1 + 2.0) / CS))
        for gx in range(gx0, gx1 + 1):
            for gz in range(gz0, gz1 + 1):
                arr = grid.get((gx, gz))
                if not arr:
                    continue
                for b in arr:
                    bid = b["id"]
                    if bid in seen:
                        continue
                    seen.add(bid)
                    if x1 < b["x0"] - edge_pad or x0 > b["x1"] + edge_pad or z1 < b["z0"] - edge_pad or z0 > b["z1"] + edge_pad:
                        continue
                    if point_in_ring(cx, cz, b["ring"]) or dist_point_to_ring(cx, cz, b["ring"]) < edge_pad:
                        return True
                    if point_in_ring(b["cx"], b["cz"], ring):
                        return True
                    for vx, vz in ring:
                        if b["x0"] - edge_pad <= vx <= b["x1"] + edge_pad and b["z0"] - edge_pad <= vz <= b["z1"] + edge_pad:
                            if point_in_ring(vx, vz, b["ring"]) or dist_point_to_ring(vx, vz, b["ring"]) < edge_pad:
                                return True
        return False

    gap_grid = defaultdict(list)
    out_bldgs = []
    seen_out_ids = set()
    by_source = {"gob": 0, "ms": 0, "osm": 0}
    heights_real = 0
    stats_skip = defaultdict(int)

    src_rank = {"osm": 0, "ms": 1, "gob": 2}
    rows.sort(key=lambda r: (src_rank.get(classify_primary_source(r[7]), 2), str(r[0] or "")))

    for ov_id, bname, bh, bfl, bsub, bcls, rshape, sources, gj_str in rows:
        if not gj_str:
            continue
        osm_sid = normalize_osm_source_id(sources)
        if osm_sid and (osm_sid in osm_ids or osm_sid in DROP_B):
            stats_skip["existing_osm_id"] += 1
            continue

        try:
            gj = json.loads(gj_str)
        except Exception:
            continue
        gtype = gj.get("type")
        outer_ll = None
        if gtype == "Polygon":
            coords = gj.get("coordinates") or []
            if coords and len(coords[0]) >= 4:
                outer_ll = coords[0]
        elif gtype == "MultiPolygon":
            best_len = -1
            for poly in gj.get("coordinates") or []:
                if poly and len(poly[0]) >= 4 and len(poly[0]) > best_len:
                    best_len = len(poly[0])
                    outer_ll = poly[0]
        if not outer_ll:
            continue

        ring_raw = [to_xz(pt[0], pt[1]) for pt in outer_ll[:-1]]
        qpts, ring_m = simplify_quantized_ring(ring_raw, qd)
        if not qpts:
            stats_skip["degenerate_or_size"] += 1
            continue

        xs = [p[0] for p in ring_m]
        zs = [p[1] for p in ring_m]
        x0, x1 = min(xs), max(xs)
        z0, z1 = min(zs), max(zs)
        if x0 < sx0 + 10.0 or x1 > sx1 - 10.0 or z0 < sz0 + 10.0 or z1 > sz1 - 10.0:
            stats_skip["out_of_slab"] += 1
            continue
        cx, cz = ring_centroid(ring_m)
        area = poly_signed_area(ring_m)

        if -380.0 <= cx <= 380.0 and -380.0 <= cz <= 380.0:
            stats_skip["monas"] += 1
            continue
        if in_area_grid(water_grid, cx, cz):
            stats_skip["water"] += 1
            continue
        if in_area_grid(pitch_grid, cx, cz):
            stats_skip["pitch"] += 1
            continue
        if area < 160.0 and in_area_grid(park_grid, cx, cz):
            stats_skip["park"] += 1
            continue
        if hits_major_road(cx, cz):
            stats_skip["major_road"] += 1
            continue

        if overlaps_grid_buildings(osm_bldg_grid, ring_m, cx, cz, x0, x1, z0, z1, edge_pad=0.85):
            stats_skip["overlap_osm"] += 1
            continue
        if overlaps_grid_buildings(gap_grid, ring_m, cx, cz, x0, x1, z0, z1, edge_pad=0.55):
            stats_skip["overlap_gap"] += 1
            continue

        ov_key = str(ov_id or f"{qpts[0][0]}_{qpts[0][1]}_{len(qpts)}")
        short_id = "ov_" + hashlib.sha1(ov_key.encode("utf-8")).hexdigest()[:10]
        if short_id in seen_out_ids:
            continue
        seen_out_ids.add(short_id)

        h_val = None
        hs = 0
        if bh is not None and math.isfinite(float(bh)) and 2.5 <= float(bh) <= 280.0:
            h_val = round(float(bh), 1)
            hs = 1
            heights_real += 1
        elif bfl is not None and 1 <= int(bfl) <= 80:
            h_val = round(int(bfl) * 3.4, 1)
            hs = 1
            heights_real += 1
        else:
            rnd = det_hash01(short_id)
            if area < 65.0:
                h_val = 4.2
            elif area < 140.0:
                h_val = 4.2 if rnd < 0.42 else 6.8
            elif area < 320.0:
                h_val = 7.0 if rnd < 0.55 else 10.2
            elif area < 900.0:
                h_val = 10.5 if rnd < 0.60 else 13.8
            else:
                h_val = 14.0 if rnd < 0.65 else 20.5

        cls_raw = str(bcls or bsub or "").strip().lower()
        t_val = CLASS_TO_JAKSIM_TYPE.get(cls_raw) or CLASS_TO_JAKSIM_TYPE.get(str(bsub or "").strip().lower())
        rsh = str(rshape or "").strip().lower()
        if rsh in ("flat", "skillion"):
            rf = 0
        elif rsh in ("gabled", "hipped", "pyramidal", "pitched"):
            rf = 1
        else:
            rf = 1 if (h_val <= 9.5 and area <= 340.0 and t_val not in ("industrial", "commercial", "office", "parking", "apartments")) else 0

        src_tag = classify_primary_source(sources)
        by_source[src_tag] = by_source.get(src_tag, 0) + 1

        flat_q = []
        for qx, qz in qpts:
            flat_q.append(qx)
            flat_q.append(qz)

        rec_out = {
            "k": "b",
            "id": short_id,
            "r": [flat_q],
            "h": h_val,
            "hs": hs,
            "rf": rf,
            "st": 0,
            "ovSrc": src_tag,
        }
        if t_val:
            rec_out["t"] = t_val
        if bname:
            rec_out["n"] = str(bname).strip()[:80]

        out_bldgs.append(rec_out)
        index_poly(gap_grid, {"id": short_id, "ring": ring_m, "x0": x0, "x1": x1, "z0": z0, "z1": z1, "cx": cx, "cz": cz}, pad=1.5)

    out_bldgs.sort(key=lambda b: b["id"])

    kebon_melati_added = 0
    for b in out_bldgs:
        f0 = b["r"][0]
        cx = sum(f0[i] * qd for i in range(0, len(f0), 2)) / (len(f0) / 2)
        cz = sum(f0[i + 1] * qd for i in range(0, len(f0), 2)) / (len(f0) / 2)
        if -1700.0 <= cx <= -1320.0 and 1740.0 <= cz <= 2080.0:
            kebon_melati_added += 1

    payload = {
        "meta": {
            "release": OVERTURE_RELEASE,
            "q": qd,
            "slab": [sx0, sz0, sx1, sz1],
            "totalOverture": len(rows),
            "added": len(out_bldgs),
            "bySource": by_source,
            "heightsReal": heights_real,
            "kebonMelatiAdded": kebon_melati_added,
        },
        "buildings": out_bldgs,
    }

    tmp_path = OUT_PATH + ".tmp"
    with gzip.open(tmp_path, "wt", encoding="utf-8", compresslevel=9) as f:
        json.dump(payload, f, separators=(",", ":"), ensure_ascii=False)
    os.replace(tmp_path, OUT_PATH)

    sz_kb = os.path.getsize(OUT_PATH) / 1024.0
    print(
        f"[fetch-gapfill] Wrote {OUT_PATH} ({sz_kb:.1f} KB) in {time.time() - t0:.1f}s: "
        f"added={len(out_bldgs)} (gob={by_source['gob']}, ms={by_source['ms']}, osm={by_source['osm']}), "
        f"heightsReal={heights_real}, kebonMelatiAdded={kebon_melati_added}, skipped={dict(stats_skip)}",
        flush=True,
    )


if __name__ == "__main__":
    main()
