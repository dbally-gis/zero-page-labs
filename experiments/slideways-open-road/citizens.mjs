import * as T from '../maritime/vendor/three-0.160.1.module.min.js'
import {sculpt} from './animals.mjs'

// One vertex-coloured mesh per moving joint. Geometry is shared, poses are not.
const parts=new Map()
function part(parent,key,draw){
 let model=parts.get(key)
 if(model){parent.add(model.clone());return}
 const brush=sculpt(parent)
 draw(brush)
 model=brush.finish();parts.set(key,model)
}
const ink=0x25242a,soles=0xafa793
const shade=(color,k)=>new T.Color(color).multiplyScalar(k).getHex()
export function dress(body,head,coat,skin,style,rider){
 const key=[coat,skin,style,rider].join('/'),hair=[0x352422,0x231e1c,0x513325,0x704e39][style]
 const dark=shade(coat,.52),seam=shade(coat,1.33)
 part(body,'jacket'+key,b=>{
  b.sweep(coat,[[0,-.106,0,0],[0,-.087,0,.19,.135],[0,-.052,0,.209,.15],[0,-.024,0,.2,.135],
   [0,.096,.006,.169,.118],[0,.215,0,.194,.134],[0,.327,0,.222,.135],[0,.377,.01,.218,.115],
   [0,.421,.012,.161,.087],[0,.438,0,.081,.074],[0,.441,0,0]],18)
  b.taper(skin,[0,.394,0],[0,.535,-.015],.078,.068)
  b.oval(dark,0,.409,.041,.167,.069,.135)
  b.oval(dark,0,.36,.119,.165,.126,.065,.12)
  b.sweep(0x403836,[[0,-.077,-.146,.006],[0,.096,-.116,.006],[0,.307,-.137,.006],[0,.405,-.089,.006]],5)
  b.taper(0xb5a681,[0,.345,-.138],[0,.38,-.12],.009,.009)
  for(const s of [-1,1]){
   b.taper(dark,[s*.077,.038,-.119],[s*.153,.138,-.08],.009,.009)
   b.taper(seam,[s*.066,.389,-.09],[s*.161,.347,-.098],.011,.004)
   if(style===1||rider)b.oval(0x353941,s*.142,.247,-.079,.023,.182,.04)
  }
  if(style===1||rider){
   b.oval(0x2c3b3d,0,.193,.157,.173,.253,.083)
   b.oval(0x374f56,0,.12,.204,.154,.125,.049)
   b.taper(0xeacb97,[-.101,.121,.249],[.101,.121,.249],.011,.011)
  }
 })
 part(head,'face'+key,b=>{
  // Jaw, cheek, temple and crown sections. Face looks down local -Z.
  b.sweep(skin,[[0,-.129,-.058,0],[0,-.119,-.061,.042,.043],[0,-.089,-.035,.073,.079],
   [0,-.044,-.024,.085,.094],[0,-.008,-.021,.094,.103],[0,.023,-.015,.092,.102],
   [0,.069,-.008,.095,.103],[0,.112,.003,.083,.085],[0,.145,0,0]],18)
  b.sweep(skin,[[0,-.055,-.12,0],[0,-.042,-.127,.017,.019],[0,-.032,-.128,.014,.021],[0,.014,-.114,.008,.008]],8)
  b.taper(shade(skin,.43),[-.021,-.073,-.116],[.021,-.073,-.116],.003,.003)
  for(const s of [-1,1]){
   b.oval(skin,s*.092,-.02,0,.014,.027,.015)
   b.oval(ink,s*.036,.001,-.113,.013,.005,.006)
   b.oval(hair,s*.038,.019,-.112,.021,.004,.005)
   b.oval(hair,s*.087,.04,.01,.014,.049,.071)
  }
  b.oval(hair,0,.054,.036,.104,.107,.093)
  if(rider){
   b.oval(0xf2a323,0,.096,.017,.13,.087,.161)
   for(let i=-2;i<=2;i++)b.oval(ink,i*.036,.166-i*i*.003,.006,.009,.016,.087)
   for(const s of [-1,1])b.taper(ink,[s*.109,.074,-.02],[s*.052,-.106,-.029],.009,.008)
  }else if(style===0){
   b.oval(0x23394c,0,.089,.008,.114,.09,.128)
   b.oval(0x23394c,0,.049,-.091,.109,.011,.098)
  }else if(style===1){
   b.oval(hair,0,-.025,.087,.109,.156,.073)
   b.oval(hair,0,.052,.149,.057,.079,.059)
  }else for(let i=0;i<15;i++){
   const a=i*2.4
   b.oval(hair,.067*Math.cos(a),.107+.025*Math.sin(i),.075*Math.sin(a),.043,.041,.048)
  }
 })
}
export function sleeves(arm,elbow,leg,shin,coat,skin,side,style){
 const denim=[0x27394a,0x343138,0x3e4649,0x564638][style],dark=shade(coat,.63)
 part(arm,'upper'+coat,b=>b.sweep(coat,[[0,.066,0,0],[0,.029,0,.068],[0,-.045,0,.08],[0,-.18,0,.064],[0,-.262,0,.07],[0,-.32,0,.06],[0,-.354,0,0]],12))
 part(elbow,'sleeve'+[coat,skin,side],b=>{
  b.sweep(coat,[[0,.053,0,0],[0,.01,0,.066],[0,-.069,0,.059],[0,-.165,0,.046],[0,-.201,0,.053],[0,-.229,0,.041],[0,-.23,0,0]])
  b.taper(dark,[0,-.212,0],[0,-.244,0],.045,.04)
  b.oval(skin,0,-.294,0,.033,.077,.047)
  b.oval(skin,-side*.023,-.281,-.032,.018,.043,.021,.32)
 })
 part(leg,'thigh'+denim,b=>b.sweep(denim,[[0,.071,0,0],[0,.01,0,.105,.113],[0,-.135,0,.096,.106],[0,-.31,0,.073,.079],[0,-.402,-.005,.073,.075],[0,-.463,0,0]],12))
 part(shin,'calf'+denim,b=>{
  b.sweep(denim,[[0,.06,0,0],[0,.005,0,.068],[0,-.078,.009,.068,.082],[0,-.206,.015,.061,.07],[0,-.32,0,.054],[0,-.35,0,.062],[0,-.39,0,.052],[0,-.4,0,0]],12)
  b.oval(ink,0,-.38,-.049,.071,.067,.147,-.13)
  b.oval(soles,0,-.424,-.051,.073,.022,.153)
  for(let i=0;i<3;i++)b.taper(soles,[-.037,-.323-i*.005,-.067-i*.019],[.037,-.323-i*.005,-.067-i*.019],.004,.004)
 })
}

// Occupants sit behind the windscreen. Pose the head separately so a glance
// down toward the phone remains legible without moving the whole driver.
export function occupants(root){
 const group=new T.Group(),head=new T.Group(),passenger=new T.Group()
 root.add(group);group.add(head,passenger)
 const skin=0xc38459
 part(root,'interior',b=>{
  b.oval(0x1b242c,0,1.002,-.839,.742,.051,.23)
  for(const s of [-1,1]){
   b.oval(0x24282d,s*.378,1.08,-.035,.245,.23,.115)
   b.oval(0x2d323a,s*.378,1.298,.005,.149,.109,.079)
  }
 })
 group.position.set(-.385,.857,-.357);group.scale.setScalar(.84)
 dress(group,head,0x435d70,skin,2,false)
 passenger.position.set(.91,0,0)
 const other=new T.Group();passenger.add(other);other.position.y=.58
 dress(passenger,other,0x8b4934,0xc29068,1,false)
 passenger.visible=false
 const arms=new T.Group();group.add(arms)
 part(arms,'hands',b=>{
  for(const side of [-1,1]){
   b.taper(0x435d70,[side*.19,.34,0],[side*.232,.237,-.256],.084,.052)
   if(side===1)continue
   b.taper(0x435d70,[side*.232,.237,-.256],[side*.172,.31,-.471],.058,.038)
   b.oval(skin,side*.17,.306,-.474,.048,.054,.045)
  }
 })
 const forearm=new T.Group();group.add(forearm)
 part(forearm,'driverGrip',b=>{
  b.taper(0x435d70,[.232,.237,-.256],[.172,.31,-.471],.058,.038)
  b.oval(skin,.17,.306,-.474,.048,.054,.045)
 })
 const gesture=new T.Group();group.add(gesture);gesture.position.set(.232,.237,-.256)
 part(gesture,'wave',b=>{
  b.taper(0x435d70,[0,0,0],[0,.26,-.085],.058,.04)
  b.oval(skin,0,.33,-.09,.056,.095,.039)
 })
 const wheel=new T.Mesh(new T.TorusGeometry(.192,.018,6,24),new T.MeshLambertMaterial({color:0x17191b}))
 wheel.position.set(0,.248,-.485);wheel.rotation.x=.43;group.add(wheel)
 const phone=new T.Mesh(new T.BoxGeometry(.128,.214,.032),new T.MeshBasicMaterial({color:0x98eaff}))
 phone.position.set(.148,.374,-.56);phone.rotation.z=.14;group.add(phone)
 const update=(p,t)=>{
  group.visible=!p.parked
  const dip=p.dip||0
  head.position.set(0,.59-.122*dip,-.019-.103*dip)
  head.rotation.set(-.71*dip,p.glance!=null?-.71*p.glance:p.indicator?-.55*p.indicator:.14*Math.sin(t*1.5)-.32*dip,0)
  forearm.visible=!p.invite;gesture.visible=!!p.invite;gesture.rotation.z=Math.sin(t*8)*.55
  passenger.visible=p.drop?p.drop.time<=.95:!!p.w&&p.paint===0xe6c87f
  phone.visible=dip>.15
 }
 update({},0)
 return update
}
