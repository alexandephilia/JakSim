import * as THREE from 'three';

export const VIEWS = 5, SIZE = 32, ATLAS = 4 * VIEWS * SIZE;
export const PAD = 4;

// Upper hemisphere octahedral coordinates, rotated to fill a square.
export function crownBasis(i, j) {
  const x=(i+j)/(VIEWS-1)-1, z=(i-j)/(VIEWS-1);
  const eye=new THREE.Vector3(x,Math.max(0,1-Math.abs(x)-Math.abs(z)),z).normalize();
  const right=x || z ? new THREE.Vector3(z,0,-x).normalize() : new THREE.Vector3(1,0,0);
  return {eye,right,up:eye.clone().cross(right)};
}

export function crownQuad(leaf, sp, flex) {
  const {center:c,radius:r}=leaf.boundingSphere;
  const g=new THREE.PlaneGeometry(2*r,2*r);
  const constant=(name,...values)=>g.setAttribute(name,new THREE.Float32BufferAttribute(
    [...values,...values,...values,...values],values.length));
  constant('color',1,1,1);
  constant('aLeaf',c.x,c.y,c.z,sp);
  constant('aPh',1+sp,.5);
  constant('aWind',.08*flex,.12*flex,0);
  // Culling and damage queries must cover every possible orientation.
  g.boundingSphere=new THREE.Sphere(c.clone(),r*Math.SQRT2);
  g.boundingBox=g.boundingSphere.getBoundingBox(new THREE.Box3());
  return g;
}

// Use the active camera (including the shadow camera) in local tree space.
// A zero-scale culled instance must never generate NaN coordinates.
const orient = `
  mat3 crownM = mat3(instanceMatrix);
  vec3 crownEye = isOrthographic ? vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)
    : cameraPosition - (instanceMatrix * vec4(aLeaf.xyz,1.)).xyz;
  vec3 crownD = transpose(crownM) * crownEye /
    max(vec3(dot(crownM[0],crownM[0]),dot(crownM[1],crownM[1]),dot(crownM[2],crownM[2])), vec3(1e-6));
  crownD.y = max(0.,crownD.y);
  crownD /= max(1e-6,dot(abs(crownD),vec3(1.)));
  vec2 crownIJ = floor((vec2(crownD.x+crownD.z,crownD.x-crownD.z)+1.) * ${(VIEWS-1)/2}.0 + .5);
  vec2 crownXZ = vec2(crownIJ.x+crownIJ.y,crownIJ.x-crownIJ.y)/${VIEWS-1}.0 - vec2(1.,0.);
  vec3 crownN = normalize(vec3(crownXZ.x, max(0.,1.-abs(crownXZ.x)-abs(crownXZ.y)),crownXZ.y));
  vec3 crownR = dot(crownXZ,crownXZ) < .001 ? vec3(1.,0.,0.) : normalize(vec3(crownN.z,0.,-crownN.x));
  vec3 crownP = aLeaf.xyz + crownR * position.x + cross(crownN,crownR) * position.y;
  transformed = crownP;
  vec2 crownCell = vec2(mod(aLeaf.w,4.),floor(aLeaf.w*.25))*${VIEWS}.0 + crownIJ;
  vMapUv = (crownCell*${SIZE}.0 + ${PAD}.0 + uv*${SIZE-2*PAD}.0) / vec2(${ATLAS}.0,${ATLAS*2}.0);
`;

// Both halves are linear data. Lower half holds coverage-weighted sRGB,
// upper half holds weighted local normals and normalized front depth.
export function patchCrown(sh, wind, blast, depth) {
  const decl='varying vec3 vCrownAxis;\n';
  if (!depth) {
    sh.vertexShader=decl+sh.vertexShader;
    sh.fragmentShader=decl+sh.fragmentShader;
  }
  const axis=depth?'':`
    float crownS = max(length(crownM[0]),.0001);
    vCrownAxis = vec3(crownM[0].xz / crownS, crownS/max(length(crownM[1]),.0001));
    vTUv = vMapUv;
  `;
  sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n'+orient+axis+
    wind.replace(/\bposition\b/g,'crownP')+blast);
  // Clamp mip footprint to the gutter. Hardware-generated coarse levels
  // otherwise mix unrelated species, especially under the sun camera.
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>', `
    vec2 crownFoot = fwidth(vMapUv)*vec2(${ATLAS}.0,${ATLAS*2}.0);
    float crownMip = clamp(log2(max(1.,max(crownFoot.x,crownFoot.y))),0.,2.);
    vec4 crownSample = textureLod(map,vMapUv,crownMip);
    float crownCov = max(crownSample.a,.001);
    diffuseColor.a *= crownSample.a;
    ${depth?'':'diffuseColor.rgb *= sRGBTransferEOTF(vec4(crownSample.rgb / crownCov,1.)).rgb;'}
  `);
  if (!depth) sh.fragmentShader=sh.fragmentShader.replace('normal = normalize(vNormal);',`
    vec4 crownSurface = textureLod(map,vMapUv+vec2(0.,.5),crownMip);
    vec3 crownLocal = crownSurface.xyz / crownCov * 2. - 1.;
    vec3 crownWorld = vec3(dot(vCrownAxis.xy,vec2(crownLocal.x,-crownLocal.z)),
      crownLocal.y*vCrownAxis.z, dot(vCrownAxis.yx,crownLocal.xz));
    normal = normalize(mat3(viewMatrix)*crownWorld + vec3(0.,.0001,0.));
    diffuseColor.rgb *= mix(.84,1.,smoothstep(.16,.68,crownSurface.w/crownCov));
  `).replaceAll('normalize(vNormal)', 'normal');
}

export async function loadCrowns(assets, resources) {
  try {
    const res = await fetch(assets.resolveUrl('assets/vegetation/hi-crowns.png'), {signal: AbortSignal.timeout(4000)});
    if (!res.ok) throw Error('HTTP '+res.status);
    const bitmap = await createImageBitmap(await res.blob(), {
      imageOrientation:'flipY', premultiplyAlpha:'none', colorSpaceConversion:'none'
    });
    if (bitmap.width !== ATLAS || bitmap.height !== ATLAS*2) {
      bitmap.close();
      throw Error('Invalid crown dimensions');
    }
    const tex = new THREE.Texture(bitmap);
    tex.flipY = false;
    tex.needsUpdate = true;
    resources?.markShared(tex);
    resources?.createScope('hi-crowns').trackCleanup(()=>{ tex.dispose(); bitmap.close(); });
    return tex;
  } catch (error) {
    console.warn('HI crowns unavailable, keeping original foliage', error);
    return null;
  }
}
