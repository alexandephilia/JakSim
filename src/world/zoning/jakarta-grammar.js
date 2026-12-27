// Constraints for simulated rows only. Setback includes the public walk.
export const TYPOLOGIES = Object.freeze({
  kampung: {width:[4.6,6],storeys:[1,2],setback:[3.6,5],roofs:['gable','hip'],faces:['shutters','screen'],front:'stoop',palette:[0xead7b5,0x644237],rear:'compact'},
  ruko: {width:[5,6],storeys:[2,4],setback:[5.8,6.5],roofs:['gable','hip','flat'],faces:['shutters','terrace','fins','loggia','screen'],front:'shop',palette:[0xede7da,0x406867],rear:'none'},
  warung: {width:[4.8,6],storeys:[1,2],setback:[4.8,6],roofs:['gable','hip'],faces:['counter'],front:'counter',palette:[0xe5cc9f,0x8b392b],rear:'none'},
  urban: {width:[8,13],storeys:[1,3],setback:[7.8,9.5],roofs:['flat','hip','gable'],faces:['garden','shutters','loggia','terrace'],front:'carport',palette:[0xeae6dd,0x475863],rear:'garden'},
  betawi: {width:[8,12],storeys:[1,2],setback:[5,7],roofs:['hip','gable'],faces:['serambi'],front:'veranda',palette:[0xf1dbad,0x236355],rear:'garden'},
  tower: {width:[13,20],storeys:[6,10],setback:[6.4,8],roofs:['flat'],faces:['podium'],front:'lobby',palette:[0xded9ca,0x36505b],rear:'none'},
});

export function validateTypology(w,p){
  const rule=TYPOLOGIES[p.type];
  const fits=([lo,hi],v)=>v>=lo && v<=hi;
  if(!rule || !fits(rule.width,w) || !fits(rule.storeys,p.levels.length) ||
     !fits(rule.setback,p.frontage-p.levels[0].face) || !rule.roofs.includes(p.roof) ||
     !rule.faces.includes(p.facade) || rule.front!==p.frontType ||
     (rule.front==='carport' ? p.parking.length!==(w>=11?2:1) || p.parking.some(b=>b.kind!=='car') :
       rule.front==='shop'?p.parking.length!==2 || p.parking.some(b=>b.kind!=='moto'):p.parking.length!==0))
    throw new Error('Urban block: incompatible Jakarta typology');
}

// Shared immutable templates. Resolve local part IDs against the owning lot.
export function assembly(p){
  const parts=[{id:'foundation',support:'parcel'}];
  let support='foundation';
  for(let i=0;i<p.levels.length;i++){
    const id=`level:${i}`;
    parts.push({id,support},{id:`facade:${i}`,support:id},{id:`slab:${i}`,support:id});
    support=`slab:${i}`;
  }
  parts.push({id:'roof',support},{id:p.frontType,support:'foundation'},
    {id:'awning',support:'facade:0'},{id:'lamp',support:'awning'});
  return Object.freeze(parts.map(Object.freeze));
}
