import {readFileSync} from 'node:fs';
import {SPATIAL_REGIONS} from '../../src/core/world-streamer.js';

// Resolve authored facade dependencies from the same task graph the runtime
// executes. A bounding rectangle is not a reliable owner at district edges.
export function architectureRegions(ownership) {
  const files = new Map(), result = {};
  for (const bundle of new Set(SPATIAL_REGIONS.map(r=>r.bundle))) {
    const source = readFileSync(new URL('../../src/world/landmarks/stage1-'+bundle+'.js',import.meta.url),'utf8');
    const imports = new Map();
    for (const [,names,file] of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"]/g)) {
      for (const name of names.split(',')) imports.set(name.trim(),'src/world/landmarks/'+file);
    }
    for (const [,task,name] of source.matchAll(/\[['"](\w+)['"],\s*\(\)\s*=>\s*(\w+)\(/g)) {
      const region = SPATIAL_REGIONS.find(r=>r.bundle===bundle && r.tasks.includes(task));
      if (region && imports.has(name)) files.set(imports.get(name),region.id);
    }
  }
  for (const [id,refs] of ownership.byId) {
    if (ownership.own.has(id) || !refs.some(r=>r.table==='BESPOKE_DET_IDS' || r.table==='BESPOKE_JACKET_IDS')) continue;
    const owners = new Set(refs.filter(r=>r.siteUse && files.has(r.file)).map(r=>files.get(r.file)));
    if (owners.size===1) result[id]=[...owners][0];
  }
  return result;
}
