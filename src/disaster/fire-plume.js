// Heat release per burning area and soot yield are relative gameplay
// parameters. The diameter term follows the Q^(2/5) flame-height scaling.
export function firePlume(p,material){
  const oil=p.fuelKind==='vehicle',wood=p.fuelKind==='tree'||material==='timber';
  const wind=Math.hypot(p.wx,p.wz);
  const ventilation=1/(1+.038*wind*wind);
  const flaming=Math.min(1,Math.max(0,(1-p.age/p.life)*2.2));
  const pulse=.91+.09*Math.sin(p.seed*39+p.age*(1.6+p.seed));
  const heat=p.intensity*(.15+.85*flaming)*(wood?1.32:oil?.69:1)*pulse;
  const power=Math.max(0,heat*p.radius*p.radius);
  p.flameHeight=Math.max(.1,Math.min(3.6*p.radius,2.55*power**.4))*(.72+.28*ventilation);
  p.lift=(1.4+4.4*Math.cbrt(power))*(.35+.65*ventilation)*(oil?.58:1);
  p.heat=heat;
  p.soot=p.intensity*(oil?1.45:wood?.45:.72)*(1.65-.65*flaming);
  p.capH=6+Math.min(155,p.lift*(2.5+4*ventilation))*(1-.65*p.rain);
}

// Keep the ignition point in the original facade's coordinates. This
// matches the hinge transform used for the surviving facade triangles.
export function advectFlame(p,anchor){
  const {body:b,x,y,z}=anchor;
  if(b.done || b.removed || b.capturedBy!=null || b.ffd)return false;
  const u=(x-b.px)*b.dx+(z-b.pz)*b.dz,h=y-b.cut;
  const c=Math.cos(b.theta),s=Math.sin(b.theta);
  const advance=b.shift+u*(c-1)+h*s;
  p.x=x+b.dx*advance;p.z=z+b.dz*advance;
  p.y=b.cut-b.drop+h*c-u*s;
  return p.y>=b.floor;
}

const ambient={ambient:1};
export function fireDomain(p,now){
  const L=Math.max(92,Math.min(215,p.radius*22));
  const base=p.y-6;
  const e={time:now,x:p.x,y:p.y,z:p.z,seed:Math.floor(p.seed*65536),crater:1,reach:L/2};
  // Keep resolution independent of the fuel. A taller virtual box for hot
  // wood would dilute its small jet across much larger voxels than oil.
  const plan={fire:true,L,H:Math.max(64,Math.min(128,L*.68)),cx:p.x,cz:p.z,
    hx:1,hz:0,skew:0,energy:{travel:0},life:Infinity,ambient,
    C:{buoyancy:5.4,load:.18,vorticity:.62,settleFine:.015,settleCoarse:.12,
      cool:2.8,deposit:.15,frontLift:1,curtain:0}};
  return {e,plan,base,ground:p.y,windX:p.wx,windZ:p.wz,rain:p.rain,
    driftX:0,driftZ:0,drifted:now,ticks:0,reset:true,rebuilt:true,sources:[],stopAt:now+6};
}

export function feedFireDomain(f,fires,limit,now){
  const {plan,sources}=f;
  sources.length=0;
  for(const p of fires){
    if(p.intensity<.04 || p.y<f.base || p.y+p.flameHeight>f.base+plan.H*.8 ||
       Math.max(Math.abs(p.x-plan.cx),Math.abs(p.z-plan.cz))+p.radius>plan.L*.44)continue;
    let i=sources.length;
    const flux=p.radius*p.radius*(p.heat+p.soot);
    while(i>0){
      const a=sources[i-1];
      if(a.radius*a.radius*(a.heat+a.soot)>=flux)break;
      i--;
    }
    if(i<limit){
      sources.splice(i,0,p);
      if(sources.length>limit)sources.pop();
    }
  }
  if(sources.length)f.stopAt=now+6;
  for(const p of sources)p.frida=true;
}

export function fireSources(f,out,grid){
  const dx=f.plan.L/grid.nx,dy=f.plan.H/grid.ny;
  let n=0;
  for(const p of f.sources){
    const a=out[n++],r=Math.max(1.6*dx,dy*.9,p.radius*.8);
    const concentration=Math.min(1,(p.radius/r)**2);
    a.x=p.x-f.e.x;a.z=p.z-f.e.z;
    a.y=p.y-f.ground+Math.max(.6*dy,.68*p.flameHeight);
    a.r=r;a.kind=0;a.coarse=0;
    a.fine=concentration*(p.soot*2.1+p.heat*.48);
    a.heat=p.heat*concentration*3.4;a.char=concentration*p.soot*1.8;
    a.vx=.38*p.wx;a.vz=.38*p.wz;a.vy=p.lift;
  }
  return n;
}
