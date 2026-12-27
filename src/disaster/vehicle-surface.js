// Ignition-off instances have a spare negative brake channel. Encode the
// permanent compression of five faces in 20 exact bits of its Float32.
export function wreckSurface(d){
  if(!d)return -1;
  const q=x=>Math.min(15,Math.round(x*30));
  return -2-q(d.front)-16*q(d.rear)-256*q(d.left)-4096*q(d.right)-65536*q(d.roof);
}

// Local +X points forward. Keep wheel hubs rigid. World-space compression
// and the matching occupancy box are applied separately by deformWreck.
export const creasePanel = `
  if(aBrake < -1.5 && aWheelPivot.w < .5){
    float word = floor(-aBrake-1.5);
    float endLoad = mod(floor(word/(position.x>0.0?1.0:16.0)),16.0)/15.0;
    float sideLoad = mod(floor(word/(position.z>0.0?4096.0:256.0)),16.0)/15.0;
    float roofLoad = floor(word/65536.0)/15.0;
    float endBend = endLoad*smoothstep(.7,1.95,abs(position.x));
    float sideBend = sideLoad*smoothstep(.22,.83,abs(position.z));
    float fold = .5+.5*sin(position.y*18.0+position.x*8.0-position.z*5.0);
    float buckle = smoothstep(.18,.55,position.y)*(.35+.65*fold);
    transformed.x -= sign(position.x)*.19*endBend*buckle;
    transformed.z -= sign(position.z)*.14*sideBend*buckle;
    transformed.y += .12*endBend*buckle-.19*roofLoad*smoothstep(.7,1.4,position.y)*fold;
  }
`;

export const damagedFinish = `
  if(vBrake < -1.5){
    float word = floor(-vBrake-1.5);
    float endLoad = mod(floor(word/(vLocalPos.x>0.0?1.0:16.0)),16.0)/15.0;
    float sideLoad = mod(floor(word/(vLocalPos.z>0.0?4096.0:256.0)),16.0)/15.0;
    float loadHere = max(floor(word/65536.0)/15.0*smoothstep(.6,1.15,vVehY),
      max(endLoad*smoothstep(.3,1.4,abs(vLocalPos.x)),sideLoad*smoothstep(.2,.74,abs(vLocalPos.z))));
    if(loadHere>.04){
      float grain = sin(vLocalPos.x*58.0+vVehY*13.0)*sin(vLocalPos.z*45.0-vVehY*47.0);
      if(_isGlass>.5){
        if(loadHere>.55+.23*grain) discard;
        float fissure = abs(sin(vLocalPos.x*26.0+vLocalPos.z*31.0+vVehY*49.0+grain*2.0));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.56,.66,.68),loadHere*(1.0-smoothstep(.015,.19,fissure)));
      }else if(_isRubber<.5){
        diffuseColor.rgb *= 1.0-loadHere*(.53+.21*grain);
      }
      roughnessFactor=mix(roughnessFactor,.85,loadHere);
    }
  }
`;
