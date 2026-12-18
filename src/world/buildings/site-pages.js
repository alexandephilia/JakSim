// Page offsets are four-byte aligned. Keep the same typed ABI as geo-pack-core.
export const PAGE_VERSION = 1;
export const fields = [Float32Array,Int8Array,Uint8Array,Int16Array,Uint8Array,Uint8Array,Uint16Array];
export const pageKey = mount => Math.floor(mount[4]/210)+'_'+Math.floor(mount[5]/210);
export const siteFrameKey = (f,h) => JSON.stringify([f.a,f.b,f.n,h,!!f.partyWallL,!!f.partyWallR]);

export function decodeSitePage(bytes, key) {
  const length = new DataView(bytes).getUint32(0,true);
  const {version,dependency,entries} = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,length)));
  if (version !== PAGE_VERSION || dependency !== key) throw new Error('Stale site geometry');
  const start = 4 + Math.ceil(length/4)*4;
  for (const entry of Object.values(entries)) {
    for (const bucket of entry.buckets) {
      bucket.arrays = bucket.arrays.map(([offset,n],i)=>new fields[i](bytes,start+offset,n));
    }
  }
  return entries;
}

export function appendSite(bucket, builder) {
  const {mi,arrays} = bucket;
  builder.geoQueues[mi].push({packed:arrays});
  builder.geoVCount[mi] += arrays[0].length/3;
  builder.geoICount[mi] += arrays[6].length;
}
