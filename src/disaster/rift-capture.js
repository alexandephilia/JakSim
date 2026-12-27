// The visible horizon oscillates. Ownership expands with the gravity stages
// around the fixed ground anchor and survives the horizon shrinking to zero.
export function captureAt(wells,x,z){
  if(!wells?.length || !Number.isFinite(x+z)) return null;
  let owner=null, best=Infinity;
  for(const w of wells){
    if(!w.active || w.riftId==null || !(w.captureR>0)) continue;
    const d2=(x-(w.captureX??w.x))**2+(z-(w.captureZ??w.z))**2;
    if(d2>w.captureR*w.captureR) continue;
    if(d2<best || (d2===best && w.riftId<owner.riftId)){
      owner=w;
      best=d2;
    }
  }
  return owner;
}

export function bindCapture(body,wells,x,z){
  const physicalOwner=body.pose?.physicalOwner;
  if(physicalOwner?.capturedBy!=null) body.capturedBy=physicalOwner.capturedBy;
  if(body.capturedBy==null){
    const owner=captureAt(wells,x,z);
    if(owner) body.capturedBy=owner.riftId;
  }
  if(physicalOwner && body.capturedBy!=null) physicalOwner.capturedBy=body.capturedBy;
  return body.capturedBy;
}

export function capturedAtClosure(body,info,inside){
  return body.capturedBy==null ? inside : body.capturedBy===info.id;
}

export function clearedAt(discs,x,z){
  for(const disc of discs){
    if((x-disc.x)**2+(z-disc.z)**2<=disc.r2) return disc;
  }
  return null;
}

export function crossesDisc(span,disc){
  const dx=span.bx-span.ax,dz=span.bz-span.az;
  const t=Math.min(1,Math.max(0,((disc.x-span.ax)*dx+(disc.z-span.az)*dz)/(dx*dx+dz*dz||1)));
  return (span.ax+t*dx-disc.x)**2+(span.az+t*dz-disc.z)**2<=disc.r2;
}
