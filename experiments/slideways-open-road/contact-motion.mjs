// All poses are functions of time since contact, including when the replay runs backwards.
import {shift} from './network.mjs'
const unit=x=>Math.min(1,Math.max(0,x))
const settle=x=>1-(1-unit(x))**2

export function launch(speed,side,species){
 const v=Math.min(30,Math.abs(speed)),large=species==='cow'||species==='deer'
 const sign=side<0?-1:1,offset=unit(Math.abs(side))
 const rise=Math.min(7.4,1.45+.39*v)*(large?.79:1)
 return {duration:2*rise/9.81,side:sign*(.72+v*(.077+.24*offset)),forward:v*(.72-.23*offset),sign}
}
export function airborne(path,age){
 const t=Math.max(0,Math.min(age,path.duration)),u=t/path.duration
 const slide=.13*settle((age-path.duration)/.36)
 return {side:path.side*(t+slide),forward:path.forward*(t+slide),
  lift:4.905*t*(path.duration-t),roll:path.sign*1.43*settle(u),pitch:.62*Math.sin(Math.PI*u),
  turn:path.sign*(.92*u+.18*slide),still:u>=1}
}
export function fall(fx,age){
 const force=fx.force,side=fx.side<0?-1:1,bike=fx.species==='cyclist'
 const t=unit(age/(bike?.84:.69)),drop=unit((t-.09)/.83)
 const angle=drop*drop*(2-drop)*Math.PI/2
 const travel=settle(age/(.82+force*.68))
 return {angle,fold:Math.sin(Math.PI*t),spread:settle(t),side:side*(.27+force*.91)*travel,
  forward:(.49+force*3.85)*travel,lift:(bike?.29:.08)*force*4*t*(1-t),
  frame:Math.PI/2*settle(age/.62),separation:side*settle(age/1.21)*(1.17+force*.75)}
}

export function capture(g,target,species){
 const group=['actors','community','folks','cars'].find(k=>g[k]?.includes(target))
 if(!group)return
 const pet=species==='dog'&&target.activity==='dogwalk'
 const origin=pet?shift(target,.61,.82):target
 return {group,index:g[group].indexOf(target),pet,h:g.h+(g.v<0?Math.PI:0),
  actor:{x:origin.x,z:origin.z,h:target.h||0,id:target.id,activity:target.activity,
   type:pet?'dog':target.type,phase:target.phase||0,small:target.small,model:target.model}}
}

export function reviewShot(g,fx){
 const age=g.elapsed-fx.at,{actor,h}=fx.target
 const motion=fx.launch?airborne(fx.launch,age):fall(fx,age)
 const origin={...actor,h}
 return {center:shift(origin,motion.side,motion.forward),eye:shift(origin,-5.65,motion.forward+2.8)}
}
// Replace only the struck actor in a presentation copy. A staged actor can retire
// before the replay finishes. Original contacts and scoring stay unchanged.
export function contactScene(g){
 const fx=g.life?.impact,a=fx?.target,age=g.elapsed-fx?.at
 if(!a||age<0||fx.launch&&age>3)return g
 const {group,index,actor,pet}=a
 const list=[...(g[group]||[])],at=list[index]
 const matches=at&&(actor.id!=null?actor.id===at.id:
  at.activity===actor.activity&&(pet||at.type===actor.type)&&Math.hypot(at.x-actor.x,at.z-actor.z)<4+Math.min(age,4)*9)
 const animal=!!fx.launch
 if(animal&&age>fx.launch.duration+.54){
  if(!matches||pet)return g
  list.splice(index,1)
  return {...g,[group]:list}
 }
 const motion=animal?airborne(fx.launch,age):fall(fx,age)
 const pos=shift({...actor,h:a.h},motion.side,motion.forward)
 const result={...actor,x:pos.x,z:pos.z,away:false,motorcycle:group==='cars'}
 if(animal){
  result.lift=motion.lift;result.flightPose=motion;result.h+=motion.turn
 }else{
  result.fall=motion;result.h+=Math.atan2(Math.sin(a.h-actor.h),Math.cos(a.h-actor.h))*motion.spread
  if(group==='folks')result.model??=g.life?.practice==='crosswalk'?1:index
 }
 if(pet){
  if(matches)list[index]={...at,loose:true}
  return {...g,folks:list,actors:[...(g.actors||[]),result]}
 }
 if(matches)list[index]=result
 else list.push(result)
 return {...g,[group]:list}
}
