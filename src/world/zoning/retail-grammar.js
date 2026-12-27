// Alternative high-street formats for sites too shallow for a car apron.
// Width, depth and equipment are in metres. The centre aisle stays open.
const shop=(slot,name,w,d,floors,profile,bands,fixture,category='minimarket')=>({
  zone:'C-ruko',w,d,h:4.45+(floors-1)*3.15+1,brandCat:category,
  brandSlots:[{slot,name}],pitched:profile==='gable',
  retail:{floors,profile,bands,fixture,setback:4.05},
});
const blue=0x1456ae,red=0xd62129,yellow=0xf9ca22,white=0xfffdf6;
export const SHOP_FORMATS=Object.freeze({
  strip_indomaret:shop(0,'Indomaret',7.2,9.2,2,'ribbon',[yellow,blue,red],'chiller'),
  strip_point:shop(1,'Indomaret Point',9.2,10.4,2,'loggia',[yellow,blue,red],'coffee'),
  strip_alfamart:shop(2,'Alfamart',7.8,9.6,1,'gable',[white,yellow,red],'promo'),
  strip_alfamidi:shop(3,'Alfamidi Super',11.6,11.8,2,'warehouse',[blue,yellow,0xb71c25],'produce'),
  strip_familymart:shop(12,'FamilyMart',8.6,9.8,3,'timber',[0x0078bd,white,0x009b54],'coffee'),
  strip_kimia:shop(24,'Kimia Farma',7,9.5,2,'fins',[0xf2781c,white,0x144c8c],'dispensary','pharmacy'),
  strip_watsons:shop(123,'Watsons',8,10,3,'portal',[0xe92936,white,0x008b88],'beauty','pharmacy'),
  strip_kenangan:shop(4,'Kopi Kenangan',6.4,9,2,'loft',[0x4a3328,0xbe8c5f,0x332722],'coffee','cafe'),
});
export const STRIP_IDS=Object.keys(SHOP_FORMATS);
export const PODIUM_SHOPS=Object.freeze({
  apt_familymart:shop(12,'FamilyMart',12,13,5,'apartments',[0x0078bd,white,0x009b54],'coffee'),
  apt_indomaret:shop(0,'Indomaret',13,14,6,'apartments',[yellow,blue,red],'chiller'),
});

const small=(w,d,floors,use,paint,pitched=false,outdoor=null)=>({
  zone:use==='home'?'R-low':'C-ruko',w,d,h:3.17*floors+(outdoor==='roofDeck'?1.22:pitched?1.32:1),
  pitched,infill:{floors,use,paint,setback:use==='home'?1.85:2.12,outdoor},
});
export const INFILL=Object.freeze({
  kios_soto:small(4.1,5.8,1,'soto',0x397251,true),
  kios_mie:small(3.8,5.6,2,'mie',0xa63322),
  kios_kopi:small(4.2,5.3,1,'kopi',0x613927),
  kios_buah:small(3.7,5.7,1,'buah',0xda922e,true),
  rumah_petak:small(3.95,5.9,1,'home',0x769081,true,'veranda'),
  rumah_dak:small(4.4,6.3,2,'home',0xb36042,false,'roofDeck'),
  rumah_patio:small(4.1,5.7,1,'home',0x9d7141,true,'patio'),
});
export const FOOD_IDS=['kios_soto','kios_mie','kios_kopi','kios_buah'];
