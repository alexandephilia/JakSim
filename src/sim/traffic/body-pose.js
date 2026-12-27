export function createTrafficBodySampler(laneAtPropInto,evalTurnArcInto,evalPortalPathInto){
  // Physics poses use the same lane, turn and garage curves as rendering,
  // before camera-dependent smoothing and interpolation.
  return (v,out) => {
    const s=v.s || 0;
    if(v.portal?.p){
      const u=Math.max(0,Math.min(1,v.portal.s/Math.max(1,v.portal.p.arcLen)));
      const reverse=v.portal.reverse && v.portal.phase==='EXIT' && u<=(v.portal.p._revSplit || .58);
      return evalPortalPathInto(v.portal.p,u,v.portal.phase==='ENTER',out,reverse);
    }
    const arc=v._turnArc?.edge===v.e && s<v._turnArc.landingS;
    if(arc) evalTurnArcInto(v,out);
    else laneAtPropInto(v.e,v.lane,s,out);
    const lat=(arc?0:(v.lat||0)+(v.laneSlide||0))+(v._physLat||0);
    out[0]+=out[3]*lat; out[1]-=out[2]*lat;
    return v.e.yat?.(s) ?? .25;
  };
}
