import {measure3DText,put3DText} from '../landmarks/text-3d.js';

const plaster=1/7,wood=2/7,alloy=3/7,metal=4/7,tile=6/7;
const ink=0x293437,cream=0xeee7d6,teak=0x925930,steel=0xa4afb1;

// Bake actual extrusions into the existing wall batch. The atlas supplies
// the original artwork in the adjacent lightbox and on both pylon faces.
export function channelLetters(b,text,x,y,z,width,height,paint){
  const h=Math.min(height,width/measure3DText(text,1,.055));
  const c=b.linear(paint);
  put3DText({put(_,g){
    const p=g.attributes.position.array,n=g.attributes.normal.array;
    for(let i=0;i<p.length;i+=3){
      b.wall.pos.push(p[i],p[i+1],p[i+2]);
      b.wall.nor.push(n[i],n[i+1],n[i+2]);
      b.wall.col.push(...c);
      b.wall.role.push(n[i+2]>.9?3:metal);
    }
    g.dispose();
  }},null,text,x,y-h/2,z,0,1,h,.065,-1,.055,.012);
}

export function fasciaName(b,brand,sign){
  const start=sign.x+sign.w/2+.21,end=b.w/2-.55;
  const w=end-start, x=(start+end)/2;
  if(w<1)throw new Error(`No channel letter clearance: ${brand}`);
  const y=sign.y-.12;
  b.boxC(x,y-.27,sign.z-.16,w,.54,.41,0x25343b,metal);
  channelLetters(b,brand.toUpperCase(),x,y,sign.z+.045,w-.16,.35,0xfff5df);
}

function stock(b,x,y,z,w,colors){
  for(let j=0;j<colors.length;j++){
    const p=w/colors.length;
    b.boxC(x-w/2+p*(j+.5),y,z,p*.87,.17+.04*(j%2),.19,colors[j],5);
  }
}
function display(b,kind,x,z,w,accent){
  const cold=kind==='chiller',medical=kind==='dispensary',beauty=kind==='beauty';
  const palette=medical?[0xe7f4f2,0x339597,cream,0x4191be]:
    beauty?[0xb24d64,0xf2a599,0xfbe6be,0x64c2bf]:
    kind==='produce'?[0x95ab3c,0xe7a334,0xc84428,0x598738]:[0xd44727,0xf1b832,cream,0x478db0];
  const h=cold?2.24:beauty?1.88:1.47;
  b.boxC(x,.32,z-.14,w,h,.14,cold?ink:cream,metal);
  for(const side of [-1,1])b.boxC(x+side*(w/2-.04),.32,z+.04,.08,h,.42,cold?steel:accent,metal);
  for(let i=0;i<(cold?5:3);i++){
    const y=.49+i*.36;
    b.boxC(x,y,z+.04,w-.16,.048,.41,kind==='produce'?teak:steel,metal);
    stock(b,x,y+.05,z+.095,w-.19,palette);
  }
  b.boxC(x,.32+h-.2,z+.06,w,.2,.43,accent,metal);
  b.boxC(x,.32+h-.24,z+.23,w-.15,.04,.06,0xffedde,2);
}
function counter(b,x,z,w,accent){
  b.boxC(x,.32,z,w,.84,.51,accent,plaster);
  b.boxC(x,1.16,z,w+.06,.075,.59,teak,wood);
  b.boxC(x,1.235,z,.27,.21,.13,ink,metal);
  b.boxC(x,1.42,z,.42,.24,.12,ink,metal);
  b.boxC(x,1.45,z+.065,.35,.18,.018,0x75b8b5,metal);
}

export function buildRetailFront(b,spec){
  const {floors,profile,bands,fixture,setback}=spec.retail;
  const e=spec.w/2,a=e-.2,d=spec.d/2,rear=-d+.56,f=d-setback;
  const accent=bands[2],cafe=fixture==='coffee',lip=f+(cafe?1.67:1.32);
  const roof=4.45+(floors-1)*3.15;
  b.box(-e,-.18,-d,e,.14,d,0x918d83,0);
  b.box(-a,.14,rear,a,.32,f+1.04,0xd3bca1,tile);
  b.box(-.8,.14,f+1.04,.8,.23,f+1.3,cream,0);
  b.paving(-.8,f+1.3,.8,d-.2,.15,0xb7aa92,tile);
  b.paving(-e,d-.18,e,d-.02,.155,ink,metal);
  b.box(-a,.32,rear,a,3.31,f-.86,cream,plaster);
  const apartments=profile==='apartments';
  if(apartments){
    b.door('+Z',-.51,.32,f-.86,.82,2.28,teak);
    b.door('+Z',.51,.32,f-.86,.82,2.28,steel);
    for(const side of [-1,1])b.window('+Z',side*(a+1.2)/2,.38,f-.86,a-1.55,2.78,{panes:2,sill:false});
  }else b.window('+Z',0,.38,f-.86,2*a-.32,2.78,{panes:4,transom:true,sill:false});
  b.slidingEntry(f,accent);
  b.door('-Z',a-1.1,.32,rear,1.22,2.43,ink);
  b.acUnit('-Z',-a+1,2.34,rear);
  b.boxC(-a+.52,.14,rear-.072,.075,2.59,.07,steel,metal);
  for(let i=0;i<4;i++)b.boxC(-a+1,2.4+i*.08,rear-.25,.47,.027,.026,ink,metal);
  for(const side of [-1,1]){
    const x=side*(a+1.1)/2,w=a-1.1;
    b.boxC(side*(a-.115),.32,f-.36,.23,3,1.02,profile==='portal'?accent:cream,plaster);
    b.boxC(x,2.7,f,w,.085,.12,steel,alloy);
    b.boxC(x,2.79,f,w-.24,.47,.075,0x324953,1);
    for(const u of [-.29,.29])b.boxC(x+u*w,.32,f+.025,.05,2.38,.075,steel,alloy);
    b.boxC(side*(a-.45),.32,f+.72,.13,1.03,.13,ink,metal);
    b.boxC(side*(a-.45),1.19,f+.72,.14,.075,.14,bands[1],metal);
    if(side<0){
      counter(b,x,f-.4,w-.54,cafe?teak:accent);
      if(cafe){
        b.boxC(x-.57,1.235,f-.4,.57,.46,.44,steel,alloy);
        for(const j of [-1,1])b.boxC(x-.57+j*.16,1.695,f-.4,.13,.17,.13,cream,tile);
        for(const j of [-1,1])b.boxC(x+j*.41,.32,f+.57,.38,.46,.38,teak,wood);
      }else{
        b.boxC(x,2,f-.02,w-.45,.46,.06,accent,metal);
        for(let i=0;i<3;i++)b.boxC(x,2.06+i*.12,f+.016,(w-.61)*(.5+i*.18),.05,.02,cream,plaster);
      }
    }else display(b,cafe?'chiller':fixture,x,f-.32,w-.48,accent);
    const n=Math.floor((e-1.13)/1.04);
    b.motoRow(side<0?-1.06-n*1.04:1.06,side<0?-1.06:1.06+n*1.04,d-1.41,n,.14);
  }
  b.box(-a,3.31,rear,a,4.45,f,cream,plaster);
  for(let j=0;j<3;j++)b.box(-e+.04,3.31+j*.34,f,e-.04,3.65+j*.34,lip,bands[j],4,false);
  if(profile==='warehouse')for(const x of [-a+.14,-1.23,1.23,a-.14])
    b.boxC(x,.14,lip-.06,.18,3.17,.18,cream,0);
  b.signLightbox(-e+1.58,3.3,lip-.02,2.47,1.25,{trimHex:accent});
  for(let i=1;i<floors;i++){
    const base=4.45+(i-1)*3.15,face=f-(apartments||profile==='loggia'||profile==='loft' ? .94 : 0);
    b.box(-a,base,rear,a,base+3.15,face,profile==='loft'?0xb86f4a:cream,plaster);
    if(face<f){
      const side=i%2?1:-1;
      b.door('+Z',side*(a-1.1),base,face,.94,2.22,teak);
      b.window('+Z',-side*.85,base+.38,face,a*2-2.36,2.02,{panes:4});
      b.balcony('+Z',-a+.1,a-.1,base,face,1.09,{glassRail:!apartments,railH:1.1});
      if(apartments)b.acUnit('-Z',side*(a-1),base+1.88,rear);
    }else b.window('+Z',0,base+.38,face,a*2-.57,2.24,{panes:4,transom:true});
    if(profile==='timber'||profile==='portal')b.woodSlats('+Z',-a,-a+.32*spec.w,base,base+3.13,f,.23,profile==='timber'?teak:accent,7);
    if(profile==='fins'||profile==='warehouse')for(let j=-2;j<=2;j++)
      b.boxC(j*(a-.13)/2,base,f+.2,.16,3.15,.41,accent,metal);
    if(profile==='ribbon')b.boxC(0,base+2.76,f+.25,2*a,.16,.51,bands[0],metal);
  }
  if(spec.pitched)b.gableRoof(-a,rear,a,f,roof,.84,{ridgeAxis:'X',slate:true,overhang:.15,fasciaHex:accent});
  else b.flatRoof(-a,rear,a,apartments||profile==='loggia'||profile==='loft'?f-.94:f,roof,{copingHex:accent,addMech:apartments});
  fasciaName(b,spec.brandSlots[0].name,b.signs[0]);
  return b.build();
}

export function buildInfill(b,spec){
  const {floors,use,paint,setback,outdoor}=spec.infill;
  const e=spec.w/2,a=e-.16,d=spec.d/2,f=d-setback,rear=-d+.32,home=use==='home';
  const roof=3.17*floors;
  b.box(-e,-.18,-d,e,.14,d,0x938979,0);
  const patio=outdoor==='patio',floor=patio?.155:.32;
  b.box(-a,.14,rear,a,floor,f+(patio?1.73:1.01),0xc6ad92,tile);
  b.box(-a,floor,rear,a,roof,f,cream,plaster);
  if(!patio)b.box(-.8,.14,f+1.01,.8,.23,f+1.21,cream,0);
  b.door('+Z',0,floor,f,1.22,2.04,home?teak:ink);
  b.window('-Z',0,1.14,rear,2,1.15,{panes:2});
  if(!patio)b.box(-a,2.65,f,a,2.81,f+1.32,paint,metal,false);
  for(const side of [-1,1]){
    const x=side*(a+.8)/2,w=a-.86;
    b.window('+Z',x,1.21,f,w,1.17,{panes:1,sill:false});
    if(!patio)b.boxC(side*(a-.07),.14,f+1.26,.1,2.51,.1,paint,metal);
    if(home){
      b.boxC(x,floor,f+.5,w,.36,.41,teak,wood);
      if(!patio||side===1)b.boxC(x,floor+.36,f+.5,w-.1,.31,.37,0x58763c,5/7);
    }else if(side<0){
      b.boxC(x,.32,f+.42,w,.85,.65,paint,metal);
      b.boxC(x,1.17,f+.42,w+.04,.06,.71,teak,wood);
      if(use==='buah')stock(b,x,1.23,f+.45,w,[0xe38b23,0x82a239,0xb94022]);
      else{
        b.boxC(x,1.23,f+.41,.42,use==='kopi'?.6:.37,.41,steel,alloy);
        b.boxC(x,1.6,f+.41,.47,.055,.46,ink,metal);
      }
    }else display(b,use==='buah'?'produce':'promo',x,f+.42,w,paint);
  }
  if(!home){
    b.boxC(0,2.73,f+1.29,a*2,.49,.14,paint,metal);
    channelLetters(b,use.toUpperCase(),0,2.96,f+1.36,2*a-.28,.32,cream);
  }
  if(floors>1)b.window('+Z',0,3.7,f,2*a-.58,1.92,{panes:3,hood:true});
  if(spec.pitched)b.gableRoof(-a,rear,a,f,roof,1.08,{overhang:.12,ridgeAxis:'Z',fasciaHex:paint});
  else b.flatRoof(-a,rear,a,f,roof,{copingHex:paint,addMech:false,parapetH:outdoor==='roofDeck'?1.12:.55});
  if(outdoor==='roofDeck'){
    b.boxC(-.98,roof+.04,rear+1.14,1.04,.16,1.5,ink,metal);
    b.boxC(-.98,roof+.20,rear+1.14,.93,.06,1.38,steel,alloy);
    b.boxC(-.98,roof+.26,rear+1.61,.36,.07,.055,ink,metal);
    b.boxC(a-.43,roof+.04,f-.43,.28,.016,.28,ink,metal);
    b.boxC(a-.43,.14,f+.069,.115,roof-.06,.12,steel,metal);
    b.boxC(a-.43,roof+.06,f-.16,.115,.1,.51,steel,metal);
    b.boxC(.96,roof+.04,rear+1.26,.52,.42,1.63,teak,wood);
  }
  return b.build();
}
