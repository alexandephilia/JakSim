#!/usr/bin/env python3
"""
Tiled Overpass OSM Extractor, Compiler & Seam Merger for JakSim Jakarta Selatan Expansion.

Extends public/data/jakpus.json.gz southward from SZ1=1985 m (Dukuh Atas/Karet)
to SZ1=7150 m (south of Blok M / Melawai) while keeping the metric origin
(LON0, LAT0, KX, KZ, Qd) 100% locked so Central/West Jakarta has 0.000 m drift.

Features:
- 3x3 tiled Overpass API queries with retry, exponential backoff, mirror failover,
  and persistent raw tile caching so partial runs resume cleanly.
- Exact 1:1 schema parity with JakSim's existing jakpus.json.gz format.
- Sutherland-Hodgman & Liang-Barsky slab boundary clipping so rail/road portals
  land cleanly on the new slab boundary.
- Seam-aware deduplication across z = +1985 m (re-stitches ways previously
  clipped at z = 1985 m without duplicating or touching north-of-seam curation).
- Filters underground MRT tunnels while preserving the real elevated MRT viaduct
  (Jl. Sisingamangaraja -> MRT ASEAN -> MRT Blok M BCA) and Koridor 13 skyway.
"""

import gzip
import json
import math
import os
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import datetime, timezone

# Locked JakSim origin & slab coordinates (NEVER change LON0/LAT0/KX/KZ/Qd!)
LON0 = 106.82752125
LAT0 = -6.1836195
KX = 110672.31793973382
KZ = 110574.0
QD = 0.5

SX0 = -4450.0
SZ0 = -1985.0
SX1 = 1185.0
SZ1_OLD = 1985.0
SZ1_NEW = 7150.0

DATA_PATH = os.path.abspath("public/data/jakpus.json.gz")
SCRATCH_DIR = "/Users/alexandeism/.gemini/antigravity/brain/5f685c52-845f-4bbd-9c50-9e3ec0701248/scratch"
TILE_CACHE_DIR = os.path.join(SCRATCH_DIR, "osm_jaksel_tiles")
BACKUP_PATH = os.path.join(SCRATCH_DIR, "jakpus.pre_jaksel.json.gz")

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://lz4.overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

# Query strip: 140 m north of old z=1985 seam down to 80 m south of new z=7150 edge
LON_MIN = (SX0 - 80.0) / KX + LON0
LON_MAX = (SX1 + 80.0) / KX + LON0
LAT_MAX = -(SZ1_OLD - 140.0) / KZ + LAT0
LAT_MIN = -(SZ1_NEW + 80.0) / KZ + LAT0


def to_xz(lon, lat):
    return ((lon - LON0) * KX, -(lat - LAT0) * KZ)


def q_val(m):
    return int(round(m / QD))


def build_overpass_query(s, w, n, e):
    bb = f"({s:.6f},{w:.6f},{n:.6f},{e:.6f})"
    return f"""[out:json][timeout:95];
(
  way["building"]{bb};
  relation["building"]{bb};
  way["building:part"]{bb};
  way["highway"]{bb};
  way["railway"~"^(rail|subway|light_rail|monorail)$"]{bb};
  way["waterway"~"^(river|canal|stream|drain)$"]{bb};
  way["natural"~"^(water|wood|scrub|grassland|tree_row)$"]{bb};
  relation["natural"="water"]{bb};
  way["leisure"~"^(park|garden|pitch|playground|recreation_ground|stadium|sports_centre|track)$"]{bb};
  relation["leisure"~"^(park|garden|stadium|sports_centre)$"]{bb};
  way["landuse"~"^(grass|forest|meadow|recreation_ground|residential|commercial|retail|industrial|institutional|education|cemetery|railway|construction|civic)$"]{bb};
  way["amenity"~"^(parking|school|university|college|fountain|bus_station|marketplace)$"]{bb};
  way["public_transport"="platform"]{bb};
  way["barrier"~"^(fence|wall|hedge)$"]{bb};
  node["natural"="tree"]{bb};
  node["highway"~"^(traffic_signals|bus_stop|stop|give_way|crossing)$"]{bb};
  relation["type"="restriction"]{bb};
  node["public_transport"~"^(stop_position|platform)$"]{bb};
  node["amenity"="fountain"]{bb};
  node["historic"~"^(monument|memorial)$"]{bb};
  node["tourism"="artwork"]{bb};
  node["man_made"="flagpole"]{bb};
);
out body;
>;
out skel qt;"""


def fetch_tile(row, col, s, w, n, e):
    os.makedirs(TILE_CACHE_DIR, exist_ok=True)
    cache_file = os.path.join(TILE_CACHE_DIR, f"tile_{row}_{col}.json")
    if os.path.exists(cache_file) and os.path.getsize(cache_file) > 1000:
        with open(cache_file, "r", encoding="utf-8") as f:
            data = json.load(f)
        if "elements" in data and len(data["elements"]) > 10:
            print(f"  [cache] tile ({row},{col}): {len(data['elements'])} elements", flush=True)
            return data

    query = build_overpass_query(s, w, n, e)
    payload = urllib.parse.urlencode({"data": query}).encode("utf-8")
    last_err = None
    for attempt in range(6):
        url = OVERPASS_ENDPOINTS[attempt % len(OVERPASS_ENDPOINTS)]
        try:
            print(f"  [fetch] tile ({row},{col}) attempt {attempt + 1} via {url.split('/')[2]}...", flush=True)
            req = urllib.request.Request(
                url,
                data=payload,
                headers={
                    "User-Agent": "JakSim-3D-Diorama-Builder/2.0 (OpenStreetMap ODbL)",
                    "Accept": "application/json",
                },
            )
            with urllib.request.urlopen(req, timeout=115) as resp:
                raw_bytes = resp.read()
            data = json.loads(raw_bytes.decode("utf-8"))
            if "elements" not in data:
                raise RuntimeError("Missing elements key in Overpass response")
            with open(cache_file, "w", encoding="utf-8") as f:
                json.dump(data, f)
            print(f"  [ok] tile ({row},{col}): {len(data['elements'])} elements ({len(raw_bytes) / 1024:.1f} KB)", flush=True)
            time.sleep(2.2)
            return data
        except Exception as err:
            last_err = err
            wait = min(30, 4 * (attempt + 1))
            print(f"  [retry] tile ({row},{col}) failed ({err}); sleeping {wait}s...", flush=True)
            time.sleep(wait)
    raise RuntimeError(f"Failed to fetch tile ({row},{col}) after retries: {last_err}")


def fetch_all_tiles(rows=3, cols=3):
    nodes = {}
    ways = {}
    rels = {}
    dlat = (LAT_MAX - LAT_MIN) / rows
    dlon = (LON_MAX - LON_MIN) / cols
    for r in range(rows):
        s = LAT_MIN + r * dlat
        n = LAT_MIN + (r + 1) * dlat
        for c in range(cols):
            w = LON_MIN + c * dlon
            e = LON_MIN + (c + 1) * dlon
            data = fetch_tile(r, c, s, w, n, e)
            for el in data.get("elements", []):
                et = el["type"]
                eid = el["id"]
                if et == "node":
                    if eid not in nodes or ("tags" in el and "tags" not in nodes[eid]):
                        nodes[eid] = el
                elif et == "way":
                    if eid not in ways or ("tags" in el and "tags" not in ways[eid]):
                        ways[eid] = el
                elif et == "relation":
                    if eid not in rels or ("tags" in el and "tags" not in rels[eid]):
                        rels[eid] = el
    print(f"Merged raw Overpass graph: {len(nodes)} nodes, {len(ways)} ways, {len(rels)} relations", flush=True)
    return nodes, ways, rels


# ---- Geometry Helpers: Clipping, Polygon Area, Ring Assembly ----

def clip_segment_box(x0, z0, x1, z1, xmin, zmin, xmax, zmax):
    dx = x1 - x0
    dz = z1 - z0
    t0, t1 = 0.0, 1.0
    for p, q in ((-dx, x0 - xmin), (dx, xmax - x0), (-dz, z0 - zmin), (dz, zmax - z0)):
        if abs(p) < 1e-12:
            if q < 0:
                return None
        else:
            r = q / p
            if p < 0:
                if r > t1:
                    return None
                if r > t0:
                    t0 = r
            else:
                if r < t0:
                    return None
                if r < t1:
                    t1 = r
    return (x0 + t0 * dx, z0 + t0 * dz, x0 + t1 * dx, z0 + t1 * dz)


def clip_polyline_box(pts, xmin, zmin, xmax, zmax):
    """Clips polyline into 0..N sub-polylines strictly inside [xmin,xmax]x[zmin,zmax]."""
    out = []
    cur = []
    for i in range(len(pts) - 1):
        ax, az = pts[i]
        bx, bz = pts[i + 1]
        seg = clip_segment_box(ax, az, bx, bz, xmin, zmin, xmax, zmax)
        if seg is None:
            if len(cur) >= 2:
                out.append(cur)
            cur = []
            continue
        cx0, cz0, cx1, cz1 = seg
        if not cur:
            cur = [(cx0, cz0), (cx1, cz1)]
        else:
            px, pz = cur[-1]
            if math.hypot(px - cx0, pz - cz0) < 0.05:
                cur.append((cx1, cz1))
            else:
                if len(cur) >= 2:
                    out.append(cur)
                cur = [(cx0, cz0), (cx1, cz1)]
    if len(cur) >= 2:
        out.append(cur)
    return out


def clip_polygon_box(ring, xmin, zmin, xmax, zmax):
    """Sutherland-Hodgman polygon clipping to axis-aligned box."""
    def clip_edge(poly, inside_fn, intersect_fn):
        if not poly:
            return []
        res = []
        s = poly[-1]
        s_in = inside_fn(s)
        for e in poly:
            e_in = inside_fn(e)
            if e_in:
                if not s_in:
                    res.append(intersect_fn(s, e))
                res.append(e)
            elif s_in:
                res.append(intersect_fn(s, e))
            s, s_in = e, e_in
        return res

    def ix_x(a, b, xv):
        dx = b[0] - a[0]
        t = (xv - a[0]) / dx if abs(dx) > 1e-12 else 0.0
        return (xv, a[1] + t * (b[1] - a[1]))

    def ix_z(a, b, zv):
        dz = b[1] - a[1]
        t = (zv - a[1]) / dz if abs(dz) > 1e-12 else 0.0
        return (a[0] + t * (b[0] - a[0]), zv)

    p = list(ring)
    p = clip_edge(p, lambda q: q[0] >= xmin, lambda a, b: ix_x(a, b, xmin))
    p = clip_edge(p, lambda q: q[0] <= xmax, lambda a, b: ix_x(a, b, xmax))
    p = clip_edge(p, lambda q: q[1] >= zmin, lambda a, b: ix_z(a, b, zmin))
    p = clip_edge(p, lambda q: q[1] <= zmax, lambda a, b: ix_z(a, b, zmax))
    return p


def ring_area(ring):
    a = 0.0
    n = len(ring)
    for i in range(n):
        x1, z1 = ring[i]
        x2, z2 = ring[(i + 1) % n]
        a += x1 * z2 - x2 * z1
    return 0.5 * a


def ring_centroid(ring):
    n = len(ring)
    if not n:
        return (0.0, 0.0)
    sx = sum(p[0] for p in ring)
    sz = sum(p[1] for p in ring)
    return (sx / n, sz / n)


def clean_quant_ring(ring):
    """Quantize to Qd=0.5, drop consecutive dupes, drop closing duplicate, require >=3 pts & area>=4m2."""
    if len(ring) < 3:
        return None
    q = []
    for x, z in ring:
        if not (math.isfinite(x) and math.isfinite(z)):
            continue
        qx, qz = q_val(x), q_val(z)
        if not q or q[-1][0] != qx or q[-1][1] != qz:
            q.append((qx, qz))
    if len(q) >= 2 and q[0] == q[-1]:
        q.pop()
    if len(q) < 3:
        return None
    # Area in m^2 = |signed area in q-units| * QD^2
    a = 0.0
    for i in range(len(q)):
        x1, z1 = q[i]
        x2, z2 = q[(i + 1) % len(q)]
        a += x1 * z2 - x2 * z1
    if abs(0.5 * a) * (QD * QD) < 3.5:
        return None
    flat = []
    for qx, qz in q:
        flat.append(qx)
        flat.append(qz)
    return flat


def clean_quant_line(pts):
    q = []
    for x, z in pts:
        if not (math.isfinite(x) and math.isfinite(z)):
            continue
        qx, qz = q_val(x), q_val(z)
        if not q or q[-1][0] != qx or q[-1][1] != qz:
            q.append((qx, qz))
    if len(q) < 2:
        return None
    flat = []
    for qx, qz in q:
        flat.append(qx)
        flat.append(qz)
    return flat


def way_coords(way, nodes):
    pts = []
    for nid in way.get("nodes", []):
        nd = nodes.get(nid)
        if nd is None:
            continue
        pts.append(to_xz(nd["lon"], nd["lat"]))
    return pts


def stitch_way_chains(way_list, nodes):
    """Stitch open OSM relation ways into closed polygon rings."""
    chains = []
    for w in way_list:
        nds = w.get("nodes", [])
        if len(nds) >= 2:
            chains.append(list(nds))
    rings = []
    while chains:
        cur = chains.pop(0)
        changed = True
        while changed and cur[0] != cur[-1]:
            changed = False
            for idx, ch in enumerate(chains):
                if ch[0] == cur[-1]:
                    cur.extend(ch[1:])
                    chains.pop(idx)
                    changed = True
                    break
                elif ch[-1] == cur[-1]:
                    cur.extend(reversed(ch[:-1]))
                    chains.pop(idx)
                    changed = True
                    break
                elif ch[-1] == cur[0]:
                    cur = ch[:-1] + cur
                    chains.pop(idx)
                    changed = True
                    break
                elif ch[0] == cur[0]:
                    cur = list(reversed(ch[1:])) + cur
                    chains.pop(idx)
                    changed = True
                    break
        if len(cur) >= 4 and cur[0] == cur[-1]:
            pts = [to_xz(nodes[nid]["lon"], nodes[nid]["lat"]) for nid in cur[:-1] if nid in nodes]
            if len(pts) >= 3:
                rings.append(pts)
    return rings


def parse_float(val):
    if val is None:
        return None
    s = str(val).strip().lower().replace(",", ".")
    for suffix in ("meters", "meter", "metres", "metre", "m"):
        if s.endswith(suffix):
            s = s[:-len(suffix)].strip()
    try:
        v = float(s)
        return v if math.isfinite(v) else None
    except ValueError:
        return None


def parse_int(val):
    v = parse_float(val)
    return int(round(v)) if v is not None else None


# ---- Tag Classification (Matching JakSim Existing Schema) ----

ROAD_DEFAULTS = {
    "motorway": (11.0, 3, 1),
    "motorway_link": (7.0, 2, 1),
    "trunk": (10.5, 3, 0),
    "trunk_link": (6.5, 2, 1),
    "primary": (9.5, 3, 0),
    "primary_link": (6.0, 2, 1),
    "secondary": (7.5, 2, 0),
    "secondary_link": (5.5, 1, 1),
    "tertiary": (6.0, 2, 0),
    "tertiary_link": (5.0, 1, 0),
    "residential": (4.5, 2, 0),
    "unclassified": (4.5, 2, 0),
    "living_street": (3.2, 1, 0),
    "service": (3.5, 1, 0),
    "busway": (7.0, 2, 1),
    "pedestrian": (4.0, 0, 0),
    "cycleway": (2.2, 0, 0),
    "steps": (2.2, 0, 0),
    "footway": (2.0, 0, 0),
    "path": (1.6, 0, 0),
}

LANDUSE_MAP = {
    "residential": 1,
    "commercial": 2,
    "retail": 3,
    "recreation_ground": 4,
    "cemetery": 4,
    "park": 4,
    "institutional": 5,
    "education": 5,
    "civic": 5,
    "industrial": 6,
    "forest": 7,
    "grass": 7,
    "meadow": 7,
    "railway": 8,
    "construction": 8,
}


def classify_building(tags, area_m2, cx, cz):
    bt = tags.get("building", "yes")
    if bt == "yes":
        bt = tags.get("amenity") or tags.get("shop") or tags.get("tourism") or tags.get("office") or "yes"
    name = tags.get("name") or tags.get("name:id") or tags.get("name:en") or ""
    nl = name.lower()

    lv = parse_int(tags.get("building:levels"))
    h_raw = parse_float(tags.get("height"))
    mh = parse_float(tags.get("min_height"))
    if mh is None:
        mlv = parse_int(tags.get("building:min_level"))
        if mlv:
            mh = mlv * 3.5

    # Floor height heuristic by function
    fl = 3.5
    if bt in ("office", "commercial", "hotel", "mall", "retail", "hospital"):
        fl = 4.0 if (lv and lv >= 12) else 3.8
    elif bt in ("house", "residential", "detached", "terrace", "semidetached_house"):
        fl = 3.2
    elif bt in ("stadium", "warehouse", "industrial", "hangar", "transportation", "train_station"):
        fl = 4.5

    if h_raw is not None and h_raw >= 2.0:
        h = min(380.0, h_raw)
        hs = 2
        if lv and lv > 0:
            fl = max(2.6, min(6.5, round(h / lv, 2)))
    elif lv is not None and lv >= 1:
        h = round(lv * fl, 1)
        hs = 1
    else:
        # Sensible height fallback by building class & footprint area
        hs = 0
        if bt in ("stadium", "sports_centre", "sports_hall"):
            h = 22.0 if area_m2 > 4000 else 12.0
        elif bt in ("mall", "retail", "commercial") and area_m2 > 2500:
            h = 20.0
        elif bt in ("office", "hotel", "apartments") and area_m2 > 800:
            h = 36.0 if (-2600 < cx < -1200 and 3900 < cz < 5250) else 24.0
        elif bt in ("mosque", "church", "cathedral", "place_of_worship"):
            h = 11.0 if area_m2 > 400 else 8.0
        elif bt in ("school", "university", "college", "hospital", "government", "public"):
            h = 12.0 if area_m2 > 700 else 8.0
        elif bt in ("roof", "canopy", "shelter", "kiosk", "hut", "garage", "shed"):
            h = 4.0
        elif bt in ("train_station", "transportation"):
            h = 11.0
        elif area_m2 > 2200:
            h = 16.0
        elif area_m2 > 700:
            h = 11.5
        elif area_m2 > 260:
            h = 8.0
        else:
            h = 5.5 if area_m2 > 80 else 4.2

    # Style (0=modern concrete/office, 1=warm/heritage/institutional, 2=glass curtainwall,
    #        3=commercial/ruko/apt, 5=industrial/shed, 6=house/kampung)
    is_scbd_sudirman = (-3450 < cx < -1200 and 3850 < cz < 5300)
    if bt in ("industrial", "warehouse", "hangar", "roof", "power_substation", "transportation"):
        st = 5
        rf = 2 if bt in ("industrial", "warehouse", "hangar") else 0
    elif h >= 42.0 or (is_scbd_sudirman and h >= 24.0 and bt not in ("house", "residential")):
        st = 2
        rf = 0
    elif bt in ("office", "bank", "hotel", "mall") or "tower" in nl or "plaza" in nl:
        st = 2 if h >= 28.0 else 0
        rf = 0
    elif bt in ("apartments", "commercial", "retail", "supermarket", "shop", "ruko") or (h >= 12.0 and area_m2 > 180):
        st = 3 if h < 28.0 else 0
        rf = 0
    elif bt in ("government", "public", "school", "university", "college", "hospital", "clinic", "mosque", "church"):
        st = 1
        rf = 1 if (h <= 14.0 and bt not in ("hospital", "mosque")) else 0
    else:
        # Low-rise residential / Kebayoran Baru / Senopati / Petogogan / Slipi / Palmerah
        if h <= 10.5 and area_m2 < 480:
            st = 6
            rf = 1
        else:
            st = 1
            rf = 0 if h > 11.0 else 1

    rec = {
        "k": "b",
        "h": round(h, 1),
        "st": st,
        "rf": rf,
        "fl": round(fl, 2),
        "hs": hs,
    }
    if lv:
        rec["lv"] = lv
    if name:
        rec["n"] = name
    if bt and bt != "yes":
        rec["t"] = bt
    if mh and mh > 0.2:
        rec["mh"] = round(mh, 1)
    if tags.get("building:colour"):
        rec["c"] = tags["building:colour"]
    if tags.get("roof:colour"):
        rec["rc"] = tags["roof:colour"]
    if bt == "mosque" or tags.get("roof:shape") == "dome" or "masjid" in nl:
        rec["dome"] = 1
    return rec


def compile_jaksel(nodes, ways, rels):
    out_b = {}
    out_p = {}
    out_r = {}
    out_l = {}
    out_w = {}
    out_a = {}
    out_trees = []
    out_sig = []
    out_sig_meta = []
    out_stop_signs = []
    out_give_way = []
    out_turn_rest = []
    out_xw = []
    out_stop = []
    out_flag = []
    out_fount_n = []
    out_fount_p = []
    out_bar = []
    out_lu = []
    out_art = []

    rel_building_ways = set()

    # 1) Multipolygon relations (buildings, water, parks, stadiums) & OSM turn restriction relations
    for rid, rel in rels.items():
        tags = rel.get("tags", {})
        if tags.get("type") == "restriction":
            rk = tags.get("restriction") or tags.get("restriction:motor_vehicle") or ""
            if rk:
                frm = to = via = None
                for m in rel.get("members", []):
                    role = m.get("role", "")
                    if role == "from" and m["type"] == "way":
                        frm = f"w{m['ref']}"
                    elif role == "to" and m["type"] == "way":
                        to = f"w{m['ref']}"
                    elif role == "via":
                        via = f"{'n' if m['type'] == 'node' else 'w'}{m['ref']}"
                if frm:
                    out_turn_rest.append({"id": f"r{rid}", "from": frm, "via": via, "to": to, "kind": rk})
            continue
        if tags.get("type") not in ("multipolygon", "building"):
            continue
        outer_ways = []
        inner_ways = []
        for m in rel.get("members", []):
            if m["type"] != "way":
                continue
            w = ways.get(m["ref"])
            if not w:
                continue
            role = m.get("role", "outer")
            if role == "inner":
                inner_ways.append(w)
            else:
                outer_ways.append(w)
        outer_rings = stitch_way_chains(outer_ways, nodes)
        inner_rings = stitch_way_chains(inner_ways, nodes)
        if not outer_rings:
            continue

        if "building" in tags and tags.get("building") != "no":
            for m in rel.get("members", []):
                if m["type"] == "way":
                    rel_building_ways.add(m["ref"])
            main_ring = max(outer_rings, key=lambda r: abs(ring_area(r)))
            cx, cz = ring_centroid(main_ring)
            if not (SX0 <= cx <= SX1 and SZ0 <= cz <= SZ1_NEW):
                continue
            clipped_outer = clip_polygon_box(main_ring, SX0, SZ0, SX1, SZ1_NEW)
            q_out = clean_quant_ring(clipped_outer)
            if not q_out:
                continue
            rings_q = [q_out]
            for ir in inner_rings:
                cir = clip_polygon_box(ir, SX0, SZ0, SX1, SZ1_NEW)
                q_in = clean_quant_ring(cir)
                if q_in:
                    rings_q.append(q_in)
            rec = classify_building(tags, abs(ring_area(clipped_outer)), cx, cz)
            rec["r"] = rings_q
            rec["id"] = f"r{rid}"
            out_b[rec["id"]] = rec
            continue

        # Water / Park / Stadium area multipolygon
        at = None
        if tags.get("natural") == "water" or tags.get("water"):
            at = "wa"
        elif tags.get("leisure") in ("park", "garden"):
            at = "pk" if tags.get("leisure") == "park" else "gd"
        elif tags.get("leisure") in ("stadium", "sports_centre"):
            at = "rg"
        if at:
            for idx, oring in enumerate(outer_rings):
                clipped = clip_polygon_box(oring, SX0, SZ0, SX1, SZ1_NEW)
                q_out = clean_quant_ring(clipped)
                if not q_out:
                    continue
                rings_q = [q_out]
                for ir in inner_rings:
                    cir = clip_polygon_box(ir, SX0, SZ0, SX1, SZ1_NEW)
                    q_in = clean_quant_ring(cir)
                    if q_in:
                        rings_q.append(q_in)
                aid = f"r{rid}" if idx == 0 else f"r{rid}_{idx}"
                arec = {"k": "a", "t": at, "r": rings_q, "id": aid}
                if tags.get("name"):
                    arec["n"] = tags["name"]
                out_a[aid] = arec

    # 2) Ways (buildings, building:parts, roads, rails, waterways, areas, landuse, barriers, crosswalks, fountains)
    for wid, w in ways.items():
        tags = w.get("tags")
        if not tags:
            continue
        pts = way_coords(w, nodes)
        if len(pts) < 2:
            continue
        is_closed = len(w.get("nodes", [])) >= 4 and w["nodes"][0] == w["nodes"][-1]

        # 2a) Buildings
        if "building" in tags and tags.get("building") != "no" and is_closed and wid not in rel_building_ways:
            ring = pts[:-1]
            cx, cz = ring_centroid(ring)
            if SX0 <= cx <= SX1 and SZ0 <= cz <= SZ1_NEW:
                clipped = clip_polygon_box(ring, SX0, SZ0, SX1, SZ1_NEW)
                q_ring = clean_quant_ring(clipped)
                if q_ring:
                    rec = classify_building(tags, abs(ring_area(clipped)), cx, cz)
                    rec["r"] = [q_ring]
                    rec["id"] = f"w{wid}"
                    out_b[rec["id"]] = rec
            continue

        # 2b) building:part
        if "building:part" in tags and tags.get("building:part") != "no" and is_closed:
            ring = pts[:-1]
            cx, cz = ring_centroid(ring)
            if SX0 <= cx <= SX1 and SZ0 <= cz <= SZ1_NEW:
                clipped = clip_polygon_box(ring, SX0, SZ0, SX1, SZ1_NEW)
                q_ring = clean_quant_ring(clipped)
                if q_ring:
                    h_raw = parse_float(tags.get("height"))
                    lv = parse_int(tags.get("building:levels"))
                    mh = parse_float(tags.get("min_height")) or ((parse_int(tags.get("building:min_level")) or 0) * 3.5)
                    h = h_raw if (h_raw and h_raw >= 2.0) else ((lv * 3.8) if lv else 14.0)
                    prec = {
                        "k": "p",
                        "r": [q_ring],
                        "h": round(min(380.0, h), 1),
                        "mh": round(mh, 1),
                        "id": f"w{wid}",
                        "hs": 2 if h_raw else (1 if lv else 0),
                        "fl": 3.8,
                    }
                    if tags.get("name"):
                        prec["n"] = tags["name"]
                    if tags.get("building:colour"):
                        prec["c"] = tags["building:colour"]
                    out_p[prec["id"]] = prec
            continue

        # 2c) Roads / Highways / Crosswalks
        hw = tags.get("highway")
        if hw:
            # Skip underground tunnels (e.g., underpasses that would conflict with surface) unless pedestrian
            if tags.get("tunnel") in ("yes", "building_passage") and hw not in ("footway", "pedestrian"):
                continue
            if hw == "footway" and tags.get("footway") == "crossing":
                segs = clip_polyline_box(pts, SX0, SZ0, SX1, SZ1_NEW)
                for seg in segs:
                    ql = clean_quant_line(seg)
                    if ql:
                        out_xw.append(ql)
                continue

            cls = hw
            if hw in ("bus_guideway", "busway") or (tags.get("busway") in ("lane", "track") and tags.get("access") == "no"):
                cls = "busway"
            elif cls not in ROAD_DEFAULTS:
                if cls in ("track", "bridleway", "corridor"):
                    cls = "path"
                elif cls in ("construction", "proposed", "raceway", "elevator", "platform", "bus_stop"):
                    continue
                else:
                    cls = "service"

            dw, dln, do = ROAD_DEFAULTS[cls]
            ln = parse_int(tags.get("lanes")) or dln
            ln = max(0, min(8, ln))
            w_m = parse_float(tags.get("width"))
            if not w_m:
                if cls in ("motorway", "trunk", "primary", "secondary"):
                    w_m = max(dw * 0.72, min(20.0, ln * 3.35)) if ln > 0 else dw
                elif cls == "busway":
                    w_m = 7.4 if ln >= 2 else 4.2
                else:
                    w_m = dw
            ow = 1 if tags.get("oneway") in ("yes", "1", "true", "-1") or do else 0
            if tags.get("oneway") == "no":
                ow = 0

            # Reverse polyline if oneway=-1
            use_pts = list(reversed(pts)) if tags.get("oneway") == "-1" else pts
            is_bridge = tags.get("bridge") not in (None, "no", "false")
            ly = parse_int(tags.get("layer")) or 0
            is_ramp = 1 if ("_link" in cls or tags.get("junction") == "roundabout") else 0

            # Koridor 13 elevated TransJakarta busway (Jl. Kyai Maja / CSW / Jl. Trunojoyo / Tendean)
            name = tags.get("name") or tags.get("ref") or ""
            is_k13 = (
                (cls == "busway" or "koridor 13" in name.lower() or "ciledug" in name.lower() or "tendean" in name.lower())
                and (is_bridge or ly >= 1)
                and any(z > 5500 for _, z in use_pts)
            )
            if is_k13:
                cls = "busway"
                is_bridge = True
                if ly < 2:
                    ly = 2

            segs = clip_polyline_box(use_pts, SX0, SZ0, SX1, SZ1_NEW)
            for si, seg in enumerate(segs):
                ql = clean_quant_line(seg)
                if not ql:
                    continue
                rid_str = f"w{wid}" if si == 0 else f"w{wid}_{si}"
                rrec = {
                    "k": "r",
                    "c": cls,
                    "w": round(w_m, 1),
                    "ln": ln,
                    "o": ow,
                    "p": ql,
                    "id": rid_str,
                }
                if name:
                    rrec["n"] = name
                if is_bridge or ly >= 1:
                    rrec["y"] = 6.5 if (ly >= 1 or cls in ("motorway", "motorway_link", "trunk", "trunk_link", "primary", "busway")) else 1.0
                    if ly != 0:
                        rrec["ly"] = ly
                if is_ramp:
                    rrec["rp"] = 1
                tl = tags.get("turn:lanes")
                tl_f = tags.get("turn:lanes:forward")
                tl_b = tags.get("turn:lanes:backward")
                if tl:
                    rrec["tl"] = tl
                if tl_f:
                    rrec["tlF"] = tl_f
                if tl_b:
                    rrec["tlB"] = tl_b
                out_r[rid_str] = rrec
            continue

        # 2d) Railways (KRL Commuter Line + Elevated MRT Jakarta ONLY — skip underground MRT tunnels!)
        rw = tags.get("railway")
        if rw in ("rail", "subway", "light_rail", "monorail"):
            is_tunnel = tags.get("tunnel") in ("yes", "true") or (parse_int(tags.get("layer")) or 0) < 0
            if rw == "subway" and is_tunnel:
                continue
            is_bridge = tags.get("bridge") not in (None, "no", "false")
            ly = parse_int(tags.get("layer")) or 0
            # MRT Jakarta North-South becomes elevated south of Jl. Sisingamangaraja portal (z >= 5650)
            avg_z = sum(p[1] for p in pts) / len(pts)
            if rw == "subway" and avg_z < 5560 and not is_bridge and ly <= 0:
                continue
            y_rail = 0
            if rw == "subway":
                y_rail = 11.5
            elif rw in ("light_rail", "monorail"):
                y_rail = 10.5
            elif is_bridge or ly >= 1:
                y_rail = 9 if ly >= 1 else 8
            rname = tags.get("name") or ("MRT Jakarta Jalur Utara-Selatan" if rw == "subway" else "Jalur Kereta Api KRL")
            segs = clip_polyline_box(pts, SX0, SZ0, SX1, SZ1_NEW)
            for si, seg in enumerate(segs):
                ql = clean_quant_line(seg)
                if not ql:
                    continue
                lid = f"w{wid}" if si == 0 else f"w{wid}_{si}"
                out_l[lid] = {"k": "l", "p": ql, "id": lid, "y": y_rail, "n": rname}
            continue

        # 2e) Waterways (Kali Krukut, Kali Grogol selatan, streams/canals)
        ww = tags.get("waterway")
        if ww in ("river", "canal", "stream", "drain"):
            # Underground stretches (tunnel=yes/culvert) are paved over at the surface; never emit them as open water.
            if tags.get("tunnel") in ("yes", "culvert", "true"):
                continue
            w_m = parse_float(tags.get("width")) or (14.0 if ww == "river" else 9.0 if ww == "canal" else 4.5 if ww == "stream" else 3.0)
            segs = clip_polyline_box(pts, SX0, SZ0, SX1, SZ1_NEW)
            for si, seg in enumerate(segs):
                ql = clean_quant_line(seg)
                if not ql:
                    continue
                wid_s = f"w{wid}" if si == 0 else f"w{wid}_{si}"
                wrec = {"k": "w", "w": round(w_m, 1), "p": ql, "id": wid_s, "t": ww}
                if tags.get("name"):
                    wrec["n"] = tags["name"]
                out_w[wid_s] = wrec
            continue

        # 2f) Tree rows -> expand into stride-4 TREEDATA!
        if tags.get("natural") == "tree_row":
            segs = clip_polyline_box(pts, SX0, SZ0, SX1, SZ1_NEW)
            for seg in segs:
                for i in range(len(seg) - 1):
                    ax, az = seg[i]
                    bx, bz = seg[i + 1]
                    L = math.hypot(bx - ax, bz - az)
                    steps = max(1, int(L / 9.0))
                    for k in range(steps):
                        u = k / max(1, steps)
                        tx, tz = ax + (bx - ax) * u, az + (bz - az) * u
                        if tz > SZ1_OLD:
                            out_trees.extend([q_val(tx), q_val(tz), (wid + k) % 4, 1])
            continue

        # 2g) Barriers
        bar = tags.get("barrier")
        if bar in ("fence", "wall", "hedge"):
            segs = clip_polyline_box(pts, SX0, SZ0, SX1, SZ1_NEW)
            for seg in segs:
                if sum(p[1] for p in seg) / len(seg) <= SZ1_OLD:
                    continue
                ql = clean_quant_line(seg)
                if ql:
                    out_bar.append({"k": bar, "h": parse_float(tags.get("height")), "p": ql})
            continue

        # 2h) Fountains (polygon)
        if tags.get("amenity") == "fountain" and is_closed:
            ring = pts[:-1]
            cx, cz = ring_centroid(ring)
            if SX0 <= cx <= SX1 and SZ1_OLD < cz <= SZ1_NEW:
                q_ring = clean_quant_ring(clip_polygon_box(ring, SX0, SZ0, SX1, SZ1_NEW))
                if q_ring:
                    out_fount_p.append({"r": q_ring, "n": tags.get("name")})
            continue

        # 2i) Closed Areas (parks, grass, forest, pitch, parking, water, gardens, plazas, schools, platforms)
        if is_closed:
            ring = pts[:-1]
            clipped = clip_polygon_box(ring, SX0, SZ0, SX1, SZ1_NEW)
            q_ring = clean_quant_ring(clipped)
            if not q_ring:
                continue
            area_m2 = abs(ring_area(clipped))
            nat = tags.get("natural")
            lei = tags.get("leisure")
            lu = tags.get("landuse")
            am = tags.get("amenity")
            pt_tag = tags.get("public_transport")

            at = None
            if nat == "water" or tags.get("water"):
                at = "wa"
            elif lei == "park":
                at = "pk"
            elif lei == "garden":
                at = "gd"
            elif lei in ("pitch", "track"):
                at = "pi"
            elif lei == "playground":
                at = "pl"
            elif lei in ("recreation_ground", "sports_centre", "stadium"):
                at = "rg"
            elif nat in ("wood", "scrub") or lu == "forest":
                at = "fo"
            elif lu in ("grass", "meadow") or nat == "grassland":
                at = "gr"
            elif am == "parking":
                at = "pa"
            elif am in ("school", "university", "college"):
                at = "sc"
            elif pt_tag == "platform":
                at = "pf"
            elif tags.get("area") == "yes" and tags.get("highway") == "pedestrian":
                at = "pv"

            if at:
                arec = {"k": "a", "t": at, "r": [q_ring], "id": f"w{wid}"}
                if tags.get("name"):
                    arec["n"] = tags["name"]
                out_a[arec["id"]] = arec
                # Forest / dense park polygon: seed interior trees (src=2) matching JakSim's ecological fill!
                if at == "fo" and area_m2 > 600:
                    xs = [p[0] for p in clipped]
                    zs = [p[1] for p in clipped]
                    x0, x1, z0, z1 = min(xs), max(xs), max(SZ1_OLD + 4, min(zs)), max(zs)
                    step = 15.0
                    yy = z0 + 6.0
                    while yy < z1 - 4.0:
                        xx = x0 + 6.0
                        while xx < x1 - 4.0:
                            # Point in polygon test
                            inside = False
                            n_p = len(clipped)
                            j_p = n_p - 1
                            for i_p in range(n_p):
                                xi, zi = clipped[i_p]
                                xj, zj = clipped[j_p]
                                if ((zi > yy) != (zj > yy)) and (xx < (xj - xi) * (yy - zi) / ((zj - zi) or 1e-9) + xi):
                                    inside = not inside
                                j_p = i_p
                            if inside:
                                out_trees.extend([q_val(xx), q_val(yy), int(abs(xx * 3 + yy * 5)) % 4, 2])
                            xx += step
                        yy += step

            # Landuse tint layer (`lu`)
            if lu in LANDUSE_MAP and area_m2 >= 400:
                cx, cz = ring_centroid(clipped)
                if cz > SZ1_OLD - 40:
                    out_lu.append({"t": LANDUSE_MAP[lu], "r": q_ring, "n": tags.get("name")})

    # 3) Nodes (trees, traffic signals, bus stops, fountains, monuments/artwork, flagpoles)
    for nid, nd in nodes.items():
        tags = nd.get("tags")
        if not tags:
            continue
        x, z = to_xz(nd["lon"], nd["lat"])
        if not (SX0 <= x <= SX1 and SZ1_OLD < z <= SZ1_NEW):
            continue
        qx, qz = q_val(x), q_val(z)

        if tags.get("natural") == "tree":
            leaf = (tags.get("leaf_type") or "").lower()
            genus = (tags.get("genus") or tags.get("species") or "").lower()
            sp = 3 if ("palm" in leaf or "palm" in genus or "roystonea" in genus) else (nid % 3)
            out_trees.extend([qx, qz, sp, 0])
        elif tags.get("highway") == "traffic_signals":
            out_sig.extend([qx, qz])
            sig_m = {"id": f"n{nid}", "qx": qx, "qz": qz}
            if tags.get("traffic_signals:direction"):
                sig_m["dir"] = tags.get("traffic_signals:direction")
            if tags.get("crossing") in ("traffic_signals", "pelican", "toucan") or tags.get("traffic_signals") == "pedestrian_crossing":
                sig_m["cross"] = 1
            out_sig_meta.append(sig_m)
        elif tags.get("highway") == "stop":
            out_stop_signs.append({"id": f"n{nid}", "qx": qx, "qz": qz, "dir": tags.get("direction") or ""})
        elif tags.get("highway") == "give_way":
            out_give_way.append({"id": f"n{nid}", "qx": qx, "qz": qz, "dir": tags.get("direction") or ""})
        elif tags.get("highway") == "crossing" and tags.get("crossing") in ("traffic_signals", "pelican"):
            out_sig.extend([qx, qz])
            out_sig_meta.append({"id": f"n{nid}", "qx": qx, "qz": qz, "cross": 1})
        elif tags.get("highway") == "bus_stop" or tags.get("public_transport") in ("stop_position", "platform"):
            nm = tags.get("name") or ""
            if nm or tags.get("highway") == "bus_stop":
                out_stop.append([qx, qz, nm])
        elif tags.get("amenity") == "fountain":
            out_fount_n.append([qx, qz, tags.get("name") or ""])
        elif tags.get("historic") in ("monument", "memorial") or tags.get("tourism") == "artwork":
            nm = tags.get("name") or ""
            if nm:
                out_art.append([qx, qz, nm, tags.get("historic") or "artwork"])
        elif tags.get("man_made") == "flagpole":
            out_flag.extend([qx, qz])

    return {
        "b": out_b,
        "p": out_p,
        "r": out_r,
        "l": out_l,
        "w": out_w,
        "a": out_a,
        "trees": out_trees,
        "sig": out_sig,
        "sigMeta": out_sig_meta,
        "stopSigns": out_stop_signs,
        "giveWay": out_give_way,
        "turnRest": out_turn_rest,
        "xw": out_xw,
        "stop": out_stop,
        "flag": out_flag,
        "fount_n": out_fount_n,
        "fount_p": out_fount_p,
        "bar": out_bar,
        "lu": out_lu,
        "art": out_art,
    }


def touches_old_south_seam(flat_pts, tol_m=6.0):
    for i in range(1, len(flat_pts), 2):
        z = flat_pts[i] * QD
        if abs(z - SZ1_OLD) <= tol_m:
            return True
    return False


def poly_centroid_z(rings):
    if not rings or not rings[0]:
        return 0.0
    r0 = rings[0]
    zs = [r0[i] * QD for i in range(1, len(r0), 2)]
    return sum(zs) / len(zs) if zs else 0.0


def merge_and_write(jaksel):
    os.makedirs(SCRATCH_DIR, exist_ok=True)
    if not os.path.exists(BACKUP_PATH):
        shutil.copy2(DATA_PATH, BACKUP_PATH)
        print(f"Backed up original dataset -> {BACKUP_PATH}", flush=True)

    # Always merge cleanly from pristine pre-Jaksel backup so script is 100% idempotent!
    with gzip.open(BACKUP_PATH, "rt", encoding="utf-8") as f:
        raw = json.load(f)

    meta = dict(raw[0])
    meta["slab"] = [int(SX0), int(SZ0), int(SX1), int(SZ1_NEW)]
    meta["ts"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    meta["src"] = "OpenStreetMap contributors, ODbL. Overpass API extract (JakPus + JakBar + JakSel)."

    # Index existing records
    existing_ids = {k: set() for k in ("b", "p", "r", "l", "w", "a")}
    singletons = {}
    kept = []

    seam_stitched = {"r": 0, "l": 0, "w": 0, "a": 0}
    for rec in raw[1:]:
        k = rec.get("k")
        if k in ("trees", "roof", "hi", "sig", "xw", "stop", "flag", "fount", "bar", "lu", "art"):
            singletons[k] = rec
            continue
        rid = rec.get("id")
        if k in ("r", "l", "w") and rid and rid in jaksel[k]:
            # If existing polyline was truncated at old z=1985 seam, seamlessly replace with full stitched geometry!
            if touches_old_south_seam(rec.get("p", []), tol_m=8.0):
                stitched = dict(rec)
                stitched["p"] = jaksel[k][rid]["p"]
                kept.append(stitched)
                existing_ids[k].add(rid)
                seam_stitched[k] += 1
                continue
        if k == "a" and rid and rid in jaksel["a"]:
            r0 = rec.get("r", [[]])[0]
            if touches_old_south_seam(r0, tol_m=8.0):
                stitched = dict(rec)
                stitched["r"] = jaksel["a"][rid]["r"]
                kept.append(stitched)
                existing_ids[k].add(rid)
                seam_stitched["a"] += 1
                continue
        if rid and k in existing_ids:
            existing_ids[k].add(rid)
        kept.append(rec)

    added = defaultdict(int)
    for k in ("b", "p", "r", "l", "w", "a"):
        for rid, rec in jaksel[k].items():
            if rid in existing_ids[k]:
                continue
            # Also skip base-ID split duplicates if parent way already exists north of seam
            base_id = rid.split("_")[0]
            if base_id in existing_ids[k] and k in ("r", "l", "w"):
                # Keep split segment ONLY if its midpoint is genuinely south of old seam
                p = rec["p"]
                mid_z = p[(len(p) // 4) * 2 + 1] * QD
                if mid_z <= SZ1_OLD + 2.0:
                    continue
            if k in ("b", "p", "a"):
                if poly_centroid_z(rec["r"]) <= SZ1_OLD - 25.0:
                    continue
            kept.append(rec)
            existing_ids[k].add(rid)
            added[k] += 1

    # Merge singleton arrays cleanly
    singletons["trees"]["d"].extend(jaksel["trees"])
    singletons["sig"]["d"].extend(jaksel["sig"])
    for sk in ("sigMeta", "stopSigns", "giveWay", "turnRest"):
        if jaksel.get(sk):
            if sk not in singletons:
                singletons[sk] = {"k": sk, "d": []}
            singletons[sk]["d"].extend(jaksel[sk])
    singletons["xw"]["d"].extend(jaksel["xw"])
    singletons["stop"]["d"].extend(jaksel["stop"])
    singletons["flag"]["d"].extend(jaksel["flag"])
    singletons["fount"]["n"].extend(jaksel["fount_n"])
    singletons["fount"]["p"].extend(jaksel["fount_p"])
    singletons["bar"]["d"].extend(jaksel["bar"])
    singletons["lu"]["d"].extend(jaksel["lu"])
    singletons["art"]["d"].extend(jaksel["art"])

    out = [meta] + kept + [
        singletons[k]
        for k in ("trees", "roof", "hi", "sig", "sigMeta", "stopSigns", "giveWay", "turnRest", "xw", "stop", "flag", "fount", "bar", "lu", "art")
        if k in singletons
    ]

    # Validation invariants before overwriting DATA_PATH
    assert len(singletons["trees"]["d"]) % 4 == 0, "TREEDATA stride-4 broken!"
    assert len(singletons["sig"]["d"]) % 2 == 0, "sig stride-2 broken!"
    assert len(singletons["flag"]["d"]) % 2 == 0, "flag stride-2 broken!"

    tmp_path = DATA_PATH + ".tmp"
    with gzip.open(tmp_path, "wt", encoding="utf-8", compresslevel=6) as f:
        json.dump(out, f, separators=(",", ":"))
    os.replace(tmp_path, DATA_PATH)

    sz_mb = os.path.getsize(DATA_PATH) / (1024 * 1024)
    print("\n=== JAKSEL OSM EXPANSION SUMMARY ===", flush=True)
    print(f"New slab        : {meta['slab']} (SW={SX1-SX0:.0f}m x SD={SZ1_NEW-SZ0:.0f}m = {(SX1-SX0)*(SZ1_NEW-SZ0)/1e6:.2f} km^2)", flush=True)
    print(f"Seam stitched   : {seam_stitched}", flush=True)
    print(f"Added records   : {dict(added)}", flush=True)
    print(f"Added singletons: trees={len(jaksel['trees'])//4}, sig={len(jaksel['sig'])//2}, xw={len(jaksel['xw'])}, stop={len(jaksel['stop'])}, fount_p={len(jaksel['fount_p'])}, bar={len(jaksel['bar'])}, lu={len(jaksel['lu'])}, art={len(jaksel['art'])}", flush=True)
    print(f"Total records   : {len(out)} | Output size: {sz_mb:.2f} MB gzipped", flush=True)


def main():
    print(f"Fetching Jakarta Selatan OSM bbox: lat [{LAT_MIN:.5f}..{LAT_MAX:.5f}], lon [{LON_MIN:.5f}..{LON_MAX:.5f}]", flush=True)
    nodes, ways, rels = fetch_all_tiles(rows=3, cols=3)
    jaksel = compile_jaksel(nodes, ways, rels)
    merge_and_write(jaksel)


if __name__ == "__main__":
    main()
