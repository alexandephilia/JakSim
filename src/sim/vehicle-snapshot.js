import { VEH_STRIDE } from './local-crowd-nav.js';

// The OBB index and the vehicle references are published together, independent
// of visual culling. Reuse both arrays until the fleet grows beyond capacity.
export function createVehicleSnapshot(ctx, crowd) {
  let data=new Float32Array(512*VEH_STRIDE);
  const at=new Float64Array(4), refs=[];
  function publish(){
    const fleet=ctx.VEH;
    const n=fleet?.length || 0;
    if(n*VEH_STRIDE>data.length) data=new Float32Array(2*n*VEH_STRIDE);
    let count=0;
    for(let i=0;i<n;i++){
      const v=fleet[i];
      if(!v?.e?.pl || v._wreck || v._absorbedByVoid) continue;
      const y=ctx.sampleTrafficBody(v,at);
      const kind=v.type || v.k || 'car';
      const bus=v.bus || kind==='bus' || kind==='coach' || kind==='transjakarta' || kind==='truck' || kind==='container';
      const bike=kind==='moto' || kind==='motoOjol';
      const o=count*VEH_STRIDE;
      data[o]=v.uid ?? i;
      data[o+1]=at[0]; data[o+2]=y; data[o+3]=at[1];
      data[o+4]=at[2]*(v.v||0); data[o+5]=at[3]*(v.v||0);
      data[o+6]=at[2]; data[o+7]=at[3];
      data[o+8]=bus?5.8:bike?1.15:2.35;
      data[o+9]=bus?1.32:bike?.45:.96;
      refs[count++]=v;
    }
    refs.length=count;
    crowd.setVehicles(data,count);
  }
  return {publish,refs};
}
