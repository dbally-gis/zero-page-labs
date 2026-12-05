// Fixed obstacles keep their footprint, but never take the camera or controls away.
export function continueStreetContact(run,state,previous,contact){
 if(!contact){run.touching=null;return false;}
 const object=contact.object;
 const key=object.id??`${contact.kind}/${object.x}/${object.y}`;
 const first=run.touching!==key;
 run.touching=key;
 if(contact.kind==='building'||contact.kind==='parked car'){
  state.x=previous.x;
  state.y=previous.y;
  state.heading=previous.heading;
  state.vx*=.45;
  state.vy*=.45;
  state.yaw*=.35;
 }else if(first){
  state.vx*=.72;
  state.vy*=.72;
 }
 if(first){
  const text=contact.kind==='road user'
   ?`Contact with a ${object.label} · Brake earlier and wait until the road is clear.`
   :contact.kind==='sports ball'
    ?'Ball contact · Slow down and scan for someone who may follow it.'
    :`Contact with a ${contact.kind} · Slow down and leave more room.`;
  run.contactNotice={until:run.time+3.5,text};
 }
 return first;
}
