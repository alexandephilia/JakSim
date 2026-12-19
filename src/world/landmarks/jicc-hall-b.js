import * as THREE from 'three';
import { PLINTH_EMBED_Y } from '../arch/tectonic-kernel.js';

// w1371873078 is entirely contained by w153303496. The latter represents the
// shared low concourse, not a solid spanning the exhibition space. Cut its caps
// out at the actual four corners; only the Hall B owner supplies the party wall.
export function jiccConcourseBand(ext, outer, hole, y0, y1) {
  if (!hole) return ext([outer], y0, y1);
  const g = ext([outer, hole], y0, y1);
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const corner = i => hole.some(([x,z]) => Math.abs(p.getX(i)-x) < .001 && Math.abs(p.getZ(i)-z) < .001);
  const indices = [];
  // Toolkit ext() is a nonindexed, flat-shaded extrusion.
  for (let i=0; i<p.count; i+=3) {
    if (Math.abs(n.getY(i)) < .01 && corner(i) && corner(i+1) && corner(i+2)) continue;
    indices.push(i, i+1, i+2);
  }
  g.clearGroups();
  g.setIndex(indices);
  return g;
}

// The two atlas versions reverse/rotate vertex order. Use geographic sides,
// not PCA or an assumed starting vertex. The north-south ridge and metal roof
// are visible from above. Eave height and pitch are estimates (not a survey).
export function emitJiccHallB({ LMK, ext }, ring, fid, { wall, roof }) {
  if (ring.length !== 4) {
    // A future re-survey must not abort the entire southern landmark bundle.
    // Keep exact host massing until its custom roof has been reviewed.
    if (ring.length >= 3) LMK.put(wall,ext([ring],PLINTH_EMBED_Y,16),fid,{role:'hall_enclosure'});
    return;
  }
  const sorted = [...ring].sort((a,b) => a[1]-b[1]);
  const [nw,ne] = sorted.slice(0,2).sort((a,b) => a[0]-b[0]);
  const [sw,se] = sorted.slice(2,4).sort((a,b) => a[0]-b[0]);
  const lerp = (a,b,t) => a.map((x,i) => x+(b[i]-x)*t);
  const eave = 13.1, crest = 16.0;
  const at = ([x,z],y) => [x,y,z];
  const N=at(lerp(nw,ne,.60),crest), S=at(lerp(sw,se,.60),crest);
  const a=at(nw,eave), b=at(ne,eave), c=at(se,eave), d=at(sw,eave);
  const [A,B,C,D]=[nw,ne,se,sw].map(p => at(p,PLINTH_EMBED_Y));
  const quad = (a,b,c,d) => [a,b,c, a,c,d];
  const put = (m,vertices,role) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));
    g.computeVertexNormals();
    LMK.put(m,g,fid,{role});
  };
  put(wall,[...quad(A,a,b,B),...quad(B,b,c,C),...quad(C,c,d,D),...quad(D,d,a,A),
    a,N,b,c,S,d,...quad(A,B,C,D)],'hall_enclosure');
  put(roof,[...quad(a,d,S,N),...quad(N,S,c,b)],'roof');
}
