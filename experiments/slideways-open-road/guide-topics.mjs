import {direction} from './driving-side.mjs'

// Each row describes a skill, the lesson keys and the other activities where it occurs.
// Keep cross-listing independent of the mode that owns the launch.
export const topics=[
 ['Parking & reversing','Mirrors · Clearance · Low-speed control','lot loading hidden wheels','lotRoad parkRoad yard-parallel yard-blind yard-garage spaceLab surroundLab visibilityLab hazard-parking hazard-exit challengesRoad'],
 ['Intersections & turns','Right of way · Gap selection · Scanning','peek stop circle arrow train invitation courtesy sirens red blocked yield works','turns-leftGap turns-cycleRight turns-crossingRight turns-screened turns-flashLeft turns-returnTurn yard-three hazard-rail hazard-parked hazard-glare'],
 ['Highway driving','Merging · Shoulder checks · Following distance','shoulder zipper merge blind passing rage tail ripple double freight gps fatigue','freeway mergePair aidDemo mock20 mock30 hazard-tire hazard-brake'],
 ['Animals & wildlife','Roadside scanning · Controlled braking','trailing undercar leash fawn dusk returner escape','hazard-deer hazard-duck uncertainLab hazard-squirrel hazard-raccoon hazard-opossum hazard-armadillo hazard-dog flockDemo'],
 ['Pedestrians & cyclists','Hidden crossings · Sidewalks · Blind spots','delivery ball leash hidden dismissal door missing invitation tailstop loading','turns-cycleRight turns-crossingRight hazard-crosswalk hazard-parked lotRoad parkRoad traceDemo surroundLab visibilityLab uncertainLab'],
 ['Weather & visibility','Speed choice · Visibility · Grip','spray crest mist snow dusk wet','hazard-flood hazard-ice hazard-water hazard-fog hazard-glare hazard-beam hazard-tire hazard-raccoon hazard-opossum pressure-night'],
 ['Distracted drivers','Lane position · Speed changes · Space','glance weave text gps eating passenger rubberneck reach fatigue rage','uncertainLab pressure-late pressure-passenger pressure-angry pressure-missed pressure-night'],
 ['Road hazards','Obstructions · Safe stopping · Work zones','freight works tractor crest descent train door','hazard-tree hazard-branch hazard-ladder hazard-tire hazard-pot hazard-works hazard-rail hazard-flood hazard-water hazard-parked'],
 ['Emergencies','Hazard recognition · Controlled stops','tire engine wet sirens rescue double ripple tailstop','hazard-brake hazard-tree hazard-flood traceDemo'],
 ['Vehicle handling','Steering · Braking · Speed control','wheels descent snow tire wet engine','yard-hill yard-three yard-parallel yard-garage yard-blind hazard-parking hazard-exit hazard-ice hazard-queue hazard-water aidDemo spaceLab']
].map(([name,skills,lessons,other])=>({name,skills,ids:[...lessons.split(' ').map(k=>'lesson-'+k),...other.split(' ')]}))

const names={
 trailing:'Ducks crossing the road',undercar:'Squirrel behind a parked car',delivery:'A ball behind a delivery van',
 glance:'Driver looking at a phone',leash:'Dog pulling away from a walker',hidden:'Pedestrian between parked cars',
 wheels:'Parked car pulling out',freight:'Loose cargo on a truck',weave:'Oncoming driver drifting',fawn:'Deer crossing in pairs',
 door:'Parked van opening its door',works:'Roadwork signals',peek:'Blocked view at a stop line',arrow:'Turning left at a green arrow',
 crest:'Hidden traffic over a hill',shoulder:'Motorcycle in the blind spot',missing:'Pedestrian behind a van',
 zipper:'Merging into narrowing traffic',invitation:'Hidden traffic when waved through',courtesy:'A driver waves you through',
 returner:'Squirrel reversing direction',escape:'Dog running out of a gate',tailstop:'Tailgater at a crossing',loading:'Child beside a parked van',
 sirens:'Emergency vehicle at a junction',text:'Distracted driver crossing the centerline',gps:'Last-minute lane change',
 eating:'Distracted driver slowing down',passenger:'Delayed braking ahead',rubberneck:'Driver watching the roadside',
 reach:'Oncoming driver swerving',fatigue:'Tired driver weaving',tail:'Tailgating in traffic',rage:'Aggressive lane change',
 rescue:'Emergency vehicle behind you',double:'A cut-in and sudden braking',engine:'Engine failure'
}
const aliases={
 roll:'surprise me random free drive',predictRoad:'beginner quiz spot danger',exploreRoad:'free drive open world',lotRoad:'parking lot backing out of a parking space shopping cart child reversing',parkRoad:'backing out of a parking space reverse park',
 'lesson-stop':'stop signs beginner','lesson-ball':'beginner basics children','lesson-dismissal':'school bus children',
 'lesson-leash':'dog walkers','lesson-shoulder':'lane change shoulder check','lesson-blind':'lane change merging','lesson-merge':'highway merge',
 'lesson-sirens':'emergency vehicles ambulance','lesson-rescue':'emergency vehicles ambulance','lesson-zipper':'merge lane change',
 'lesson-wet':'emergency braking rain','lesson-snow':'icy roads winter','lesson-glance':'texting distracted drivers','hazard-tire':'night driving highway','hazard-parking':'reverse park backing out','lesson-invitation':'motorcycle rider',
 'hazard-ice':'icy roads winter','hazard-brake':'emergency braking','hazard-queue':'beginner learn controls starting stopping',
 'hazard-branch':'rain storm','hazard-beam':'night driving glare','hazard-fog':'weather fog','hazard-crosswalk':'people walking',
 freeway:'merging freeway highway lane change on ramp motorway',mergePair:'lane change merging blind spots shoulder check',
 aidDemo:'lane assist blind spots warning lights',extras:'beginner controls keys help',openRoom:'seat height wheel settings',
 'turns-cycleRight':'bike bicycle cyclist', 'turns-crossingRight':'pedestrian crossing', 'yard-parallel':'parallel parking backing up',
 'yard-three':'three point turn', 'pressure-angry':'road rage', 'lesson-tire':'flat tire blowout'
}
const easy=new Set('lesson-ball lesson-trailing lesson-stop lesson-undercar lesson-leash hazard-queue hazard-duck hazard-crosswalk hazard-brake predictRoad'.split(' '))
const difficult=new Set('lesson-double lesson-tailstop lesson-invitation lesson-zipper lesson-snow lesson-tire lesson-wet hazard-ice hazard-flood freeway yard-parallel'.split(' '))
const duration={surroundLab:"2 exercises",spaceLab:'4 exercises',visibilityLab:'3 scenes',instructorLab:'Self-paced',uncertainLab:'Under 1 min',roll:'Open-ended',exploreRoad:'Open-ended',mayhemRoad:'90 sec',newRoad:'10 sec per run',focus:'5 min',county:'20 min',final:'30 min',saturday:'4 stops',predictRoad:'One scene at a time',mergePair:'Two runs',challengesRoad:'Setup'}
export function describe(item){
 const {id,group,lesson,session}=item
 const areas=topics.filter(t=>t.ids.includes(id))
 const level=group==='tools'||id==='challengesRoad'?'Utility':group==='mayhem'?'Arcade':easy.has(id)?'Beginner':
  group==='exam'||session==='pressure'||difficult.has(id)?'Advanced':group==='free'||id==='roll'||id==='focus'?'Mixed':'Intermediate'
 const time=duration[id]||(item.minutes?item.minutes+' min':lesson?'Under 1 min':item.scenario?'About 1–2 min':session==='pressure'?'Two drives':group==='tools'?'Self-paced':'About 2–5 min')
 const title=names[lesson]||item.title
 return {title,original:title!==item.title?item.title:'',areas,level,time}
}
const same={
 merging:'merge',merges:'merge',merged:'merge',highways:'highway',freeway:'highway',motorway:'highway',
 bikes:'cyclist',bike:'cyclist',bicycle:'cyclist',bicycles:'cyclist',cyclists:'cyclist',bicyclist:'cyclist',
 tests:'exam',test:'exam',exams:'exam',turns:'turn',turning:'turn',drivers:'driver',
 backing:'reverse',backwards:'reverse',reversing:'reverse',reversed:'reverse',practicing:'practice',driving:'drive',braking:'brake',brakes:'brake',
 icy:'ice',rainy:'rain',snowy:'snow',foggy:'fog',tyre:'tire',kids:'child',kid:'child',children:'child',
 changing:'change',beginner:'beginner',beginning:'beginner',beginners:'beginner',novice:'beginner',carpark:'parking',
 'roundabouts':'roundabout',pedestrians:'pedestrian',walking:'walk'
}
const skip=new Set('i my me want would like to the a an of for how do can learn practice practise please in with on at into onto out up about show find and'.split(' '))
function words(s){
 return s.toLowerCase().replace(/car park\b/g,'parking lot').match(/[a-z0-9]+/g)?.filter(w=>!skip.has(w)).map(w=>same[w]||w.replace(/([^s])s$/,'$1')).filter(w=>!skip.has(w))||[]
}
export function makeSearch(activities,modes){
 const index=activities.map(item=>{
  const {title,areas,level}=describe(item)
  const fields=[direction(title),direction(aliases[item.id]||''),direction(item.title),
   item.group==='exam'?'driving test exam':item.session==='turns'?'turn intersection':'',
   item.tags||'',direction(item.detail),item.section||'',modes[item.group][0],areas.map(t=>t.name).join(' ')]
  return {item,level,fields:fields.map(words),areas}
 })
 return (query='',group='',topic=null)=>{
  const terms=[...new Set(words(query))]
  // Prefer a concrete action over an incidental mention in the description.
  const includes=(...keys)=>keys.every(k=>terms.includes(k))
  const priority=includes('rain')?['lesson-wet','lesson-spray','hazard-water']:
   includes('night','drive')?['hazard-tire','hazard-beam','pressure-night']:
   includes('reverse')?['parkRoad','lotRoad','hazard-parking','yard-parallel']:
   includes('lane','change')?['mergePair','lesson-blind','lesson-shoulder']:
   includes('merge')?['freeway','mergePair','lesson-zipper']:
   includes('exam')?['mock10','mock20','mock30']:
   includes('turn')?['turns-leftGap','turns-cycleRight','turns-crossingRight']:
   includes('parking')?['lotRoad','parkRoad','yard-parallel']:
   includes('beginner')?['hazard-queue','lesson-ball','lesson-stop']:
   includes('free','drive')?['exploreRoad','roll']:[]
  const scored=[]
  for(const {item,level,fields,areas} of index){
   if(group&&item.group!==group||topic&&!topic.ids.includes(item.id))continue
   if(includes('emergency','vehicle')&&!['lesson-rescue','lesson-sirens'].includes(item.id))continue
   if(includes('cyclist')&&!fields.slice(0,6).some(f=>f.includes('cyclist')))continue
   if(includes('reverse')&&terms.length===1&&!areas.includes(topics[0])&&item.id!=='yard-three')continue
   if(terms.includes('beginner')&&level!=='Beginner')continue
   let score=topic&&!terms.length?topic.ids.length-topic.ids.indexOf(item.id):0
   for(const term of terms){
    if(term==='beginner')continue
    const rank=fields.findIndex(field=>field.includes(term))
    if(rank===-1){score=-1;break}
    score+=10-rank
   }
   if(score>=0){
    if(topic===topics[0]&&['lotRoad','parkRoad'].includes(item.id))score+=15
    if(terms.length&&fields[0].join(' ')===terms.join(' '))score+=20
    const boost=priority.indexOf(item.id)
    if(boost!==-1)score+=30-boost*5
    scored.push({item,score})
   }
  }
  return scored.sort((a,b)=>b.score-a.score).map(r=>r.item)
 }
}
