// Full modules occupy 4 x 3 m. Narrow pieces use a 2.4 x 1 m strip by a side wall.
export const YARD_MODULES=Object.freeze(['coop','angsa','terrace','laundry','pond','service','kebun','feed','bangku','rak-pot','pendopo','dapur']);
export function yardModule(bed){
  if(bed.kind==='coop')return bed.flock==='angsa'?'angsa':'coop';
  return bed.kind==='terrace'?(bed.kit??'terrace'):null;
}
// Opposite ends leave the centre free for the existing tree or animal run.
export function planYard(bed,choice,sideSeed=1){
  const primary=yardModule(bed);
  const modules=[];
  if(bed.kind==='orchard' || (bed.kind==='terrace' && bed.depth>=13)){
    if(bed.width>=7 && bed.depth>=5 && sideSeed<.48){
      const side=sideSeed<.24?-1:1, x=side*(bed.width/2-.91);
      const kind=choice<.53?'bangku':'rak-pot';
      modules.push({id:`${bed.id}:${kind}`,owner:bed.owner,kind,x,z:0,halfX:.5,halfZ:1.2,
        cx:bed.cx+Math.cos(bed.yaw)*x,cz:bed.cz-Math.sin(bed.yaw)*x,
        yaw:bed.yaw+side*Math.PI/2,provenance:'simulated'});
    }
  }
  if(!primary || bed.width<4.8 || bed.depth<8)return modules;
  const place=(kind,end)=>{
    const z=end*(bed.depth/2-1.68);
    const offset=bed.width>=9.2 && bed.kind==='terrace'?(bed.endSide??0)*end*(bed.width/2-2.36):0;
    const item={id:`${bed.id}:${kind}`,owner:bed.owner,kind,z,offset,halfX:2,halfZ:1.5,
      cx:bed.cx+Math.sin(bed.yaw)*z+Math.cos(bed.yaw)*offset,cz:bed.cz+Math.cos(bed.yaw)*z-Math.sin(bed.yaw)*offset,
      yaw:bed.yaw+(end<0?Math.PI:0),provenance:'simulated'};
    if(end>0)modules.unshift(item);else modules.push(item);
  };
  place(primary,bed.kind==='terrace' && bed.depth<13?-1:1);
  if(bed.depth>=13 && primary!=='service'){
    if(primary==='angsa')place('pond',-1);
    else if(primary==='coop')place('feed',-1);
    else if(bed.wing && bed.width>=7.2)place(bed.wing,-1);
    else if(choice<.64){
      const options=['laundry','pond','kebun','terrace'].filter(k=>k!==primary);
      place(options[Math.floor(choice/.64*options.length)],-1);
    }
  }
  return modules;
}

export function gardenBorder(bed,seed){
  if(bed.kind==='coop'||bed.width<7.2||bed.depth<13||(!bed.wing && seed>.68))return 0;
  const side=bed.modules?.find(m=>m.x!=null);
  return side?-Math.sign(side.x):seed<.34?-1:1;
}

// Extend each end of the longitudinal walk to the actual landing. Both use
// the same flat strip between the module envelope and the central relief.
export function gardenLandings(bed){
  if(!bed.border)return [];
  const x=bed.border*.296*bed.width, spans=[];
  for(const end of [-1,1]){
    const item=bed.modules?.find(m=>m.z*end>0);
    if(!item && end<0)continue;
    const target=item?.offset??0, z=end*(bed.depth/2-3.54);
    const u=(target+x)/2;
    spans.push({id:`${bed.id}:landing:${end}`,owner:bed.owner,provenance:'simulated',
      x:u,z,width:Math.abs(target-x)+.68,yaw:bed.yaw,
      cx:bed.cx+Math.cos(bed.yaw)*u+Math.sin(bed.yaw)*z,
      cz:bed.cz-Math.sin(bed.yaw)*u+Math.cos(bed.yaw)*z});
  }
  return spans;
}

// Baked into the enclosure. X uses the same ten-metre reference span as the walls.
export function plantedBorder(b,depth,side,linear){
  const run=depth-7.8,n=Math.floor(run/.72),pitch=run/n;
  for(let j=0;j<n;j++){
    const z=(j+.5)*pitch-run/2;
    const x=side*(2.96+.17*Math.sin(j*1.7));
    b.boxC(x,-.04,z,.94,.082,.58,j%3?0xa99780:0x847e72,6/7);
  }
  for(const sign of [-1,1]){
    const z=sign*(run/2-1.12);
    b.boxC(side*4.18,-.08,z,.89,.32,2.22,0x875a42,0);
    b.boxC(side*4.18,.24,z,.78,.02,2.1,0x513925,0);
    for(let i=0;i<4;i++){
      const x=side*(4.18+.085*Math.sin(5*i)),v=z+(i-1.5)*.49;
      for(let k=0;k<7;k++){
        const a=k*2.4+i,h=.72+.33*Math.cos(k*2+i);
        const dx=Math.cos(a),dz=Math.sin(a);
        const tip=[x+.34*dx,h,v+.33*dz],root=[x,.25,v];
        const leaf=linear(k===1 && i%2?0xc46237:k%2?0x55703b:0x889545);
        for(const s of [-1,1])b.wall.triAuto(root,[x+.16*dx+s*.11*dz,h*.91,v+.16*dz-s*.11*dx],tip,leaf,5/7,1);
      }
    }
  }
  b.boxC(side*4.47,-.13,0,.13,1.27,.14,0x364340,4/7);
  b.boxC(side*4.47,1.14,0,.22,.28,.22,0xffe1ac,2);
  b.boxC(side*4.47,1.42,0,.32,.075,.32,0x394a43,4/7);
}
export function furnishYard(b,kind,linear){
  const wood=2/7,metal=4/7,cloth=5/7,tile=6/7;
  const post=(x,z,h)=>b.boxC(x,-.04,z,.052,h+.04,.052,0x596261,metal);
  const disc=(x,y,z,rx,rz,color,role)=>{
    const at=i=>[x+rx*Math.cos(i*Math.PI/8),y,z+rz*Math.sin(i*Math.PI/8)];
    for(let i=0;i<16;i++)b.wall.triAuto([x,y,z],at(i+1),at(i),linear(color),role,1);
  };
  const pot=(x,z,size,base=0)=>{
    const point=(i,y,r)=>[x+r*Math.cos(i*.785398),base+y,z+r*Math.sin(i*.785398)];
    for(let i=0;i<8;i++){
      const a=point(i,0,size*.65),c=point(i+1,0,size*.65);
      const u=point(i,size*1.6,size),v=point(i+1,size*1.6,size);
      b.wall.quadAuto(a,u,v,c,linear(0xa76242),tile);
      const root=[x,base+size*1.52,z],tip=point(i,size*(2.3+i%3*.56),size*1.49);
      const edge=point(i+.44,size*2.4,size*.76);
      for(const pair of [[tip,edge],[edge,tip]])b.wall.triAuto(root,...pair,linear(i%2?0x556731:0x697845),cloth);
    }
    disc(x,base+size*1.57,z,size*.93,size*.93,0x493b2b,0);
  };
  function line(z){
    for(const x of [-1.67,1.67])post(x,z,1.87);
    const y=x=>1.71+.04*x*x;
    for(let i=0;i<12;i++){
      const x=-1.68+i*.28;
      b.boxC(x+.14,y(x+.14),z,.287,.018,.018,0x574d42,metal);
    }
    for(let i=0;i<5;i++){
      const x=-1.47+i*.61,h=.48+.19*(i%3);
      const rgb=linear([0xdacfc0,0x597588,0x974539,0xddd7cc,0x42485c][i]);
      const pt=(j,t)=>[x+j*.12,y(x+j*.12)-t*h,z+.025*Math.sin(j*2+i)+t*(.06+.03*Math.cos(j+i))];
      for(let j=0;j<4;j++){
        const p=[pt(j,0),pt(j,1),pt(j+1,1),pt(j+1,0)];
        b.wall.quadAuto(...p,rgb,cloth);
        b.wall.quadAuto(...p.reverse(),rgb,cloth);
      }
      for(const k of [.04,.43])b.boxC(x+k,y(x+k)-.032,z,.026,.085,.06,0xab7950,wood);
    }
  }
  if(kind==='pendopo'||kind==='dapur'){
    const open=kind==='pendopo',trim=open?0x694129:0x355654;
    b.box(-1.77,-.15,-1.14,1.77,.22,1.14,0x81786b,0);
    b.box(-1.74,.22,-1.11,1.74,.29,1.11,open?0xae754d:0xb7a78e,open?wood:tile);
    b.box(-.74,-.04,-1.43,.74,.145,-1.14,0x9f9381,0);
    for(const x of [-1.57,1.57]){
      for(const z of [-.92,.92])b.boxC(x,.29,z,.13,2.19,.13,trim,wood);
      b.boxC(x,2.48,0,.16,.17,2.22,trim,wood);
    }
    if(open){
      b.hipRoof(-1.66,-1.1,1.66,1.1,2.65,1.07,{overhang:.28,fasciaHex:trim});
      for(const x of [-1.25,1.25])b.boxC(x,.29,.08,.46,.39,1.5,0x875235,wood);
      b.boxC(0,.29,.15,1.17,.32,.76,0xb47e4e,wood);
    }else{
      b.monoRoof(-1.91,-1.35,1.91,1.35,2.75,3.24,true,trim);
      b.box(-1.68,.29,.98,1.68,2.65,1.1,0xe1c8a4,1/7);
      b.box(-1.7,.29,-.8,-1.52,2.65,.98,0xddc3a5,1/7);
      b.box(-1.48,.29,.32,1.46,1.08,.96,0x80766b,0);
      b.box(-1.5,1.08,.27,1.48,1.16,.98,0xe9dfc9,tile);
      b.boxC(-.8,1.16,.61,.78,.045,.46,0x455961,metal);
      for(let j=0;j<5;j++)b.boxC(.89,1.38+j*.19,.87,1.06,.095,.17,trim,wood);
      pot(1.22,-.65,.23);
    }
    b.boxC(0,2.48,0,3.14,.17,.14,trim,wood);
    b.boxC(0,2.21,0,.075,.27,.075,trim,metal);
    b.boxC(0,1.99,0,.26,.22,.26,0xffe4aa,2);
  }else if(kind==='bangku'){
    for(const x of [-.85,.85]){
      b.boxC(x,-.15,0,.15,.56,.57,0x736a60,0);
      b.boxC(x,.41,.23,.082,.59,.08,0x64462d,wood);
    }
    for(const z of [-.21,-.04,.13])b.boxC(0,.41,z,2.13,.065,.155,0xa16b42,wood);
    for(const y of [.65,.83])b.boxC(0,y,.155,2.13,.145,.06,0x905e3a,wood);
  }else if(kind==='rak-pot'){
    for(const x of [-.95,.95])for(const z of [-.24,.24])
      b.boxC(x,-.15,z,.06,.65,.06,0x3e504d,metal);
    b.boxC(0,.50,0,2.26,.065,.62,0x866042,wood);
    for(const [x,r] of [[-.78,.19],[-.26,.14],[.31,.21],[.82,.13]]){
      pot(x,0,r,.565);
    }
  }else if(kind==='feed'){
    // A two-sided trough and sheltered grain bins along the boundary.
    for(const x of [-1.44,1.44]) {
      post(x,.18,1.42); post(x,1.03,1.42);
      b.boxC(x*.78,0,.64,.57,.65,.61,0x507069,metal);
      b.boxC(x*.78,.65,.64,.62,.08,.66,0xbab8a7,metal);
    }
    b.monoRoof(-1.65,.02,1.65,1.21,1.39,1.61,true,0x725543);
    b.boxC(0,0,-.58,2.14,.18,.44,0x704634,wood);
    b.boxC(0,.18,-.58,2,.018,.31,0xd6a451,0);
    for(const side of [-1,1])b.boxC(0,.18,-.58+side*.19,2.14,.067,.052,0xa17550,wood);
  }else if(kind==='laundry'){
    line(-.38);
    for(let j=0;j<5;j++)b.boxC(-1.23+j*.58,-.02,.41,.51,.08,.43,0x99968b,0);
    pot(1.58,.87,.22);pot(1.12,1,.16);
    b.boxC(-1.37,0,1,.64,.64,.55,0x9baba5,0);
    b.boxC(-1.37,.645,1,.54,.022,.45,0x415e5d,tile);
  }else if(kind==='pond'){
    // Segmented stone coping follows the basin. Water sits below its rim.
    const at=(i,r,y)=>{const a=i*Math.PI/10,d=r*(1+.067*Math.sin(3*a));return [-.15+1.42*d*Math.cos(a),y,.92*d*Math.sin(a)]};
    for(let i=0;i<20;i++){
      const c=linear([0x737168,0x89847b,0x68675f][i%3]),h=.31+.018*Math.sin(17*i),next=.31+.018*Math.sin(17*((i+1)%20));
      b.wall.quadAuto(at(i,1,-.04),at(i,1,h),at(i+1,1,next),at(i+1,1,-.04),c,0);
      b.wall.quadAuto(at(i,.82,h),at(i,.82,.18),at(i+1,.82,.18),at(i+1,.82,next),c,0);
      b.wall.quadAuto(at(i,1,h),at(i,.82,h),at(i+1,.82,next),at(i+1,1,next),c,0,1);
      b.wall.triAuto([-.15,.226,0],at(i+1,.83,.226),at(i,.83,.226),linear(0x345853),tile,1);
    }
    for(const [x,z,r] of [[-.6,.27,.14],[-.36,.23,.084],[.51,-.21,.12],[.29,-.3,.08]])disc(x,.235,z,r,.86*r,0x687a39,cloth);
    pot(1.52,.73,.24);pot(-1.49,-.86,.22);
  }else if(kind==='kebun'){
    // Two raised beds, split bamboo trellis and a stepping-stone aisle.
    for(const side of [-1,1]){
      const x=side*1.1;
      b.boxC(x,-.035,0,1.02,.215,2.36,0x544031,0);
      for(const k of [-1,1]){
        b.boxC(x+k*.54,-.04,0,.06,.28,2.5,0x856344,wood);
        b.boxC(x,-.04,k*1.21,1.02,.28,.06,0x786049,wood);
      }
      for(let j=0;j<4;j++){
        const z=j*.57-.88;
        if(side<0)b.boxC(.04*Math.cos(j),-.02,z,.58,.065,.45,0x938a79,0);
        for(const row of [-1,1]){
          const u=x+row*.24+.036*Math.sin(j*13+row);
          const h=.19+.06*Math.cos(17*u+z);
          for(let k=0;k<6;k++){
            const a=k*Math.PI/3+u+j,dx=Math.cos(a),dz=Math.sin(a);
            const root=[u,.17,z],tip=[u+dx*.21,.17+h,z+dz*.21];
            const mid=[u+dx*.11,.17+h*.79,z+dz*.11];
            for(const dir of [-1,1]){
              const edge=[mid[0]-dir*dz*.065,mid[1]-.034,mid[2]+dir*dx*.065];
              const color=linear(k%2?0x647038:0x485e2b);
              const end=dir<0?root:tip,start=dir<0?tip:root;
              b.wall.triAuto(start,mid,edge,color,cloth,1);
              b.wall.triAuto(edge,mid,end,color,cloth,1);
            }
          }
        }
      }
    }
    for(const z of [-1,0,1])b.boxC(-1.48,.18,z,.054,1.34,.054,0xa58c5b,wood);
    for(const y of [.59,1.01,1.44])b.boxC(-1.436,y,0,.038,.039,2.26,0x967b48,wood);
  }else if(kind==='service'){
    line(-.91);
    for(const x of [-1.72,-.44])for(const z of [.3,.93])post(x,z,.86);
    b.boxC(-1.08,.86,.62,1.48,.08,.81,0x916e4b,wood);
    for(let i=0;i<3;i++){
      const x=.38+i*.53,y=i%2?.31:0;
      for(let j=0;j<=y+.01;j+=.31){
        b.boxC(x,j,.74,.48,.29,.58,0x6b543a,wood);
        for(const dy of [.02,.21])b.boxC(x,j+dy,.74,.505,.06,.605,0xb18b5c,wood);
      }
    }
    pot(1.66,-.2,.15);
  }else throw Error('Unknown furnishing '+kind);
  return b.build();
}
