// ds is measured between vehicle origins, not bumpers. A stopped vehicle
// yielding behind the driveway needs physical clearance, not a moving headway.
export function blocksDriveway(ds,speed,exiting,other){
  if(ds<0)return -ds < exiting.front + other.rear + 2.2;
  return ds < other.front + exiting.rear + 1.1 + Math.max(0,speed)*1.45;
}
