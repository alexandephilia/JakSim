#!/usr/bin/env python3
"""Build additive Gambir input from a complete-ways Geofabrik OSM extract. Never edits survey snapshots.
Usage: uv run --with osmium --with shapely --python 3.12 scripts/compile-gambir-source.py SOURCE.osm.pbf
The ordinary atlas build reads the checked-in deterministic packs, no Python/PBF/network required.
"""
import argparse, copy, gzip, hashlib, importlib.util, json, math, re, tempfile
from collections import Counter
from pathlib import Path
from shapely.geometry import shape, box, Point, LineString, Polygon
from shapely.ops import unary_union, transform, substring
from shapely import make_valid, set_precision

ROOT=Path(__file__).resolve().parents[1]
OUTPUT=ROOT/'public/data'
WARDS=ROOT/'src/world/data/gambir-admin-wards.json'
STATION={'w974985618','w1161060085','w1161060086'}
PRIMARY={'b','p','a','r','w','l'}
ROAD_ACCESS=('covered','foot','motor_vehicle','access','vehicle','bicycle','motorcar','motorcycle')
def load(p):
    with gzip.open(p,'rt') as f:return json.load(f)
def dump(p,v):
    b=json.dumps(v,ensure_ascii=False,separators=(',',':')).encode()
    tmp=Path(str(p)+'.tmp'); tmp.write_bytes(gzip.compress(b,compresslevel=8,mtime=0)); tmp.replace(p)
def module(name):
    s=importlib.util.spec_from_file_location(name,ROOT/'scripts'/(name+'.py')); m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def pairs(flat):return list(zip(flat[::2],flat[1::2]))
def plain(coords):
    a=[(int(round(x)),int(round(z))) for x,z in coords]
    return [v for i,p in enumerate(a) if not i or p!=a[i-1] for v in p]
def prefix(id):return re.split(r'[_:]',id)[0]
def key(r):return (r.get('k'),r.get('id'))
def main():
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('pbf');opts=ap.parse_args()
    src=Path(opts.pbf).resolve()
    fuse=module('fuse-osm-pbf'); c=module('compile-canonical-core')
    geo=json.loads(WARDS.read_text())
    reg=unary_union([transform(lambda x,y,z=None:fuse.xz(x,y),shape(f['geometry'])) for f in geo['features']])
    old=box(*c.CORE); north=reg.difference(old)
    assert reg.is_valid and len(geo['features'])==6 and north.area>1.75e6
    with tempfile.TemporaryDirectory() as td:
        td=Path(td); fuse.PBF=str(src);fuse.CORE=list(reg.bounds);fuse.OUT=str(td/'source.gz');fuse.main()
        data=load(fuse.OUT)
        if not str(data.get('sourceTimestampMax','')).startswith('2026-12-08'):raise ValueError('Wrong OSM source edition; review geometry and attribution before rebaselining')
        source=data['records']; srcidx={(r['kind'],r['id']):r for r in source}
        assert STATION.issubset({id for kind,id in srcidx if kind=='road'}),'PBF is missing station controls'
        oldSlab=list(c.CORE)
        for r in source:
            b=r['bbox'];g=r['geom'];inside=(north.covers(Point(*(v/1000 for v in g['point']))) if g['type']=='point' else (b[1]<oldSlab[1] and b[2]>=north.bounds[0] and b[0]<=north.bounds[2]))
            # treeRow interpolation is unbounded in the existing compiler. No synthetic fill in the addition.
            r['zoneFlags']['core']=(inside and r['kind']!='treeRow') or r['kind']=='turnRestrictions'
        c.CORE_BOX=north;c.CANON=str(td/'source.gz');dump(c.CANON,data)
        c.SOURCE=str(td/'zero.gz');dump(c.SOURCE,[{'k':'meta','o':[fuse.LON0,fuse.LAT0,fuse.KX,fuse.KZ],'q':0.5,'slab':oldSlab}])
        c.OUT=str(td/'compact.gz');c.AUDIT=str(td/'audit.gz');c.main()
        rows=load(c.OUT)[1:]
        # Source records for binding parcel/sport/parking semantics, no raw account metadata is packaged.
        needed_ids={r.get('mp',r.get('id','')) for r in rows if r.get('k') in ('b','a')}
        ctx=[{'id':r['id'],'kind':r['kind'],'tags':{k:v for k,v in r['tags'].items() if k in ('building','leisure','sport','amenity','parking','area','highway','natural','layer','level','location','covered','indoor','floating')}} for r in source if r['id'] in needed_ids and (r['kind'] in ('area','fountainArea') or r['tags'].get('building')=='ruins')]
        # Sports inside the original slab too. Non-pitch operator names must never activate a sport.
        sport={r['id']:r['tags']['sport'] for r in source if r['kind']=='area' and r['tags'].get('leisure') in ('pitch','track') and r['tags'].get('sport') and reg.covers(Point(*r['centroid']))}
        for r in rows:
            if r['k']=='r':
                t=srcidx['road',r.get('mp',r['id'])]['tags']
                r.update({k:t[k] for k in ROAD_ACCESS if k in t})
            elif r['k']=='trees':
                # Only mapped trees survive: field 4==2 means synthesized ecological infill.
                r['d']=[v for i in range(0,len(r['d']),4) if r['d'][i+3]==0 for v in r['d'][i:i+4]]
        station=[]
        for id in sorted(STATION):
            rec=srcidx['road',id]; a=rec['attrs'];t=rec['tags']
            row={'id':id,'k':'r','c':a['class'],'w':a['width'],'ln':a['lanes'],'o':a['oneway'],'p':c.clean_quant_line(LineString(c.mm_line(rec['geom']['points'])))}
            if a['passage']:row['psg']=1
            row.update({k:t[k] for k in ROAD_ACCESS if k in t});station.append(row)
        for v in ('core','canonical'):
            rawpath=OUTPUT/('jakpus'+('' if v=='core' else '-canonical')+'.json.gz')
            raw=load(rawpath); assert raw[0]['slab']==oldSlab
            idx={key(r):r for r in raw if r.get('id')}; oldids={r['id'] for r in raw if r.get('id')}; olds={r['k']:r for r in raw if 'k' in r and r['k'] not in PRIMARY}
            add=[]; upd={}; holds=[]; single={}; counts=Counter()
            def change(r,fields):
                o=upd.setdefault(r['k']+':'+r['id'],{});o.update(fields)
            for r in rows:
                k=r['k']
                if k not in PRIMARY:
                    if k in ('hi','roof'):continue
                    s=copy.deepcopy(r)
                    # Indices in metadata address their actual companion flat/list rows after append.
                    base={'treeMeta':('trees',4),'xwMeta':('xw',1),'stopMeta':('stop',1),'artMeta':('art',1)}.get(k)
                    if base:
                        n=len(olds.get(base[0],{}).get('d',[]))//base[1]
                        for a in s.get('d',[]):
                            if 'i' in a:a['i']+=n
                    if k=='turnRest':s['d']=[a for a in s['d'] if a['id'] not in {t.get('id') for t in olds.get(k,{}).get('d',[])}]
                    if any(a for field,a in s.items() if field!='k'):single[k]=s
                    continue
                id=r['id'];orig=idx.get((k,id)); baseid=r.get('mp',prefix(id))
                if orig is None:
                    # Older variants may already contain the same survey way as a different geometry class.
                    if id in oldids:holds.append([id,k,'existing_other_class']);continue
                    # If the old variant lacked a seam-straddling footprint, reconstruct the whole surveyed
                    # footprint in the official district, not a building sliced along the legacy slab.
                    if k in ('b','p') and id==baseid:
                        rec=srcidx.get(('building' if k=='b' else 'part',baseid))
                        if rec and rec['bbox'][3]>oldSlab[1] and rec['bbox'][1]<oldSlab[1]:
                            full=c.polygon_source_geom(rec)
                            if full and not full.is_empty:
                                full=set_precision(full.intersection(reg),c.QD)
                                if full.geom_type=='Polygon' and full.is_valid:
                                    rings=c.runtime_rings(full,Counter(),id)
                                    if rings:r={**r,'r':rings};counts['restore_crossing_'+k]+=1
                    add.append(r);counts['add_'+k]+=1;continue
                if k in ('r','l','w'):
                    oldp=upd.get(k+':'+id,{}).get('p',orig['p']); pa,pb=pairs(oldp),pairs(r['p'])
                    # Preserve every existing vertex. Join only identical seam geometry; refuse to teleport a route.
                    if pa[-1]==pb[0]:p=pa+pb[1:]
                    elif pb[-1]==pa[0]:p=pb+pa[1:]
                    elif LineString(pa).buffer(1).covers(LineString(pb)):continue
                    else:
                        # The old Overpass edition sometimes stopped ~1 m BEFORE the slab. Stitch by
                        # projecting both endpoints onto the SAME dated OSM way and follow its real
                        # intermediate vertices. Never snap across unrelated ways, bridges or wards.
                        sc=srcidx.get(({'r':'road','l':'rail','w':'waterway'}[k],baseid))
                        if not sc:holds.append([id,k,'no_seam_source']);continue
                        path=LineString([(x/500,z/500) for x,z in pairs(sc['geom']['points'])])
                        options=[]
                        for head,ea,eb in [(True,pa[0],pb[-1]),(False,pa[-1],pb[0])]:
                            aa,bb=Point(ea),Point(eb)
                            if path.distance(aa)>2.1 or path.distance(bb)>2.1:continue
                            u,vv=path.project(aa),path.project(bb)
                            gap=substring(path,u,vv)
                            if gap.length>440 or gap.geom_type!='LineString':continue
                            # Intermediate source geometry and both ends are inside Gambir, except
                            # for up to one quantization cell along the district line.
                            metric=LineString([(x*.5,z*.5) for x,z in gap.coords])
                            if not reg.buffer(.8).covers(metric):continue
                            # Never double back through a legacy segment (or across an already-rendered way).
                            if gap.difference(LineString(pa).buffer(2)).length<max(0,gap.length-5):continue
                            options.append((gap.length,head,list(gap.coords)))
                        if not options:holds.append([id,k,'seam_not_identical']);continue
                        _,head,mid=min(options,key=lambda o:o[0])
                        p=pb+list(reversed(mid[1:-1]))+pa if head else pa+mid[1:-1]+pb
                        counts['source_stitch_'+k]+=1
                    change(orig,{'p':plain(p)});counts['extend_'+k]+=1
                else:
                    def poly(rr):return make_valid(Polygon(pairs(rr[0]),[pairs(h) for h in rr[1:]]))
                    a,b=poly(orig['r']),poly(r['r'])
                    if a.covers(b):continue
                    union=a.union(b)  # Preserve fractional intersections rather than shaving the old cadastral ring.
                    if union.geom_type!='Polygon' or not union.is_valid:holds.append([id,k,'ambiguous_seam_components']);continue
                    # Canonical exterior CW in xz (positive as viewed by the renderer's geometry transforms).
                    from shapely.geometry.polygon import orient
                    union=orient(union,sign=1 if Polygon(pairs(orig['r'][0])).exterior.is_ccw else -1)
                    change(orig,{'r':[[v for xy in list(l.coords)[:-1] for v in xy] for l in (union.exterior,*union.interiors)]});counts['extend_'+k]+=1
            for r in station:
                orig=idx.get(key(r))
                if orig:change(orig,{a:r[a] for a in ('psg',*ROAD_ACCESS) if a in r})
                else:add.append(r)
            pack={'schema':1,'source':'Geofabrik Java OSM snapshot 2026-12-08, OpenStreetMap contributors (ODbL)','sourceSha256':hashlib.sha256(src.read_bytes()).hexdigest(),'baseSha256':hashlib.sha256(gzip.decompress(rawpath.read_bytes())).hexdigest(),'north':math.floor(north.bounds[1]),'previousSlab':oldSlab,'changes':upd,'adds':add,'singletons':single,'placementSources':ctx,'sports':sport,'holds':holds,'counts':counts}
            dest=OUTPUT/('gambir-north-'+v+'.json.gz');dump(dest,pack)
            print(v,dict(counts),'holds',Counter(a[2] for a in holds),'northern boundary',pack['north'],'bytes',dest.stat().st_size)
if __name__=='__main__':main()
