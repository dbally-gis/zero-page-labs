const DESCRIPTIONS={
 'brake:lab':['Braking Lab','Compare stopping distances on dry, wet, snow and ice with different tires and ABS settings.'],
 'lesson:drive-through':['Drive-Through','Follow a slow queue around a tight bend and stop beside the pickup window.'],
 'lesson:lot-exit':['Parking Lot Exit','Yield at the sidewalk, judge a gap in traffic, and turn right onto the street.'],
 'lesson:parking':['Parallel Parking','Shift into Reverse, use the backup camera, and park between two cars on a neighborhood street.'],
 'lesson:unpredictable':['Unpredictable Driver','Ease off early if another car drifts across the line or brakes hard. Review how much space you left.'],
 'world:suburb':['Neighborhood traffic · 77379','Drive with moving neighborhood traffic: driveway exits, junction approaches and cars passing parked vehicles.'],
 'world:city':['Downtown Houston','Explore a dense city grid with tall buildings, parked cars, crossings and changing signals.'],
 'demo:donut':['Donuts','Watch a powered circle in the RWD sedan comparison.'],
 'demo:drift':['Drifting','Watch steering and pedal timing in the RWD sedan comparison.'],
 'demo:recovery':['Skid recovery','See the correction, then unwind the steering wheel.'],
 'hazard:neighborhood':['Parked-car gaps','Drive slowly through gaps between parked cars on both sides of the street.'],
 'hazard:rain':['Heavy rain','Use wipers, manage spray and wet-road grip. Compare daylight and night.'],
 'hazard:night':['Night Driving','Compare a clear night, severe rain and oncoming high beams from the driver’s seat.'],
 'hazard:highway':['Night highway · Vigilance','A long, dark highway where almost nothing happens. Keep your lane, dip your beams and stay ready for debris.'],
 'hazard:glare':['Sun glare','A low sun hides a car entering your lane. Leave room and brake early.'],
 'hazard:fog':['Fog','Find the car ahead and stop for the red signal.'],
 'hazard:flood':['Floodwater','Compare water depths, then stop before the flooded road.'],
 'hazard:wildlife':['Wildlife','Unannounced squirrels, opossums and raccoons. Keep your lane and control your speed.'],
 'hazard:tree':['Falling tree','Brake and stay in control as a tree falls across the road.'],
 'hazard:road':['Road hazards','Practice spotting construction debris, potholes and loose objects in your lane.'],
 'hazard:debris':['Tree debris','Spot branches blocking the lane and stop with room.'],
 'lesson:steer':['Basic steering','A gentle turn and a straight finish through the gate.'],
 'lesson:stop':['Basic braking','Coast, brake and stop inside the marked bay.'],
 'lesson:bend':['Slow before a bend','Reduce speed on the straight before you turn.'],
 'lesson:ice':['Braking on ice','Use the same starting speed with less tire grip.'],
 'lesson:recover':['Guided skid recovery','Try the correction yourself and review your feedback.'],
};
export const QUICK_START=['brake:lab','demo:donut','demo:drift','demo:recovery','hazard:rain','hazard:glare','hazard:night','hazard:highway','hazard:fog','hazard:flood','hazard:wildlife','hazard:road','hazard:neighborhood','lesson:lot-exit','lesson:drive-through','lesson:parking','lesson:unpredictable','world:suburb','world:city'];
export function scenarioPresentation(value,fallback=''){
 const [kind,id]=value.split(':');const info=DESCRIPTIONS[value];
 return {title:info?.[0]||fallback.replace(' · Watch & try','')||id,type:['unpredictable','parking','lot-exit','drive-through'].includes(id)?'DRIVE LESSON':kind==='brake'?'INTERACTIVE LAB':kind==='demo'?'WATCH & TRY':kind==='hazard'?'DRIVE LESSON':kind==='lesson'?'GUIDED PRACTICE':kind==='compare'?'SIDE BY SIDE':'FREE DRIVING',action:kind==='brake'?'Open lab':kind==='demo'?'Watch demonstration':kind==='hazard'?(id==='night'?'Drive lesson':'Set up lesson'):kind==='lesson'?'Practice lesson':kind==='compare'?'Watch comparison':'Start driving',description:info?.[1]||(kind==='demo'?'Watch the live inputs, then take control.':kind==='lesson'?'Practice with a repeatable example and feedback.':kind==='compare'?'Compare exactly the same inputs with different settings.':'Explore with your own steering and pedal settings.')};
}
export function filterScenarios(options,category,query){const q=query.trim().toLowerCase();return options.filter(o=>{const p=scenarioPresentation(o.value,o.text);return (q||category==='all'||category==='quick'&&QUICK_START.includes(o.value)||category==='area'&&['area','mode','world'].includes(o.value.split(':')[0])||o.value.startsWith(category+':'))&&(!q||`${p.title} ${p.description} ${o.text}`.toLowerCase().includes(q));}).sort((a,b)=>category==='quick'&&!q?QUICK_START.indexOf(a.value)-QUICK_START.indexOf(b.value):0);}
const ICONS={
 donut:'M20 10a8 8 0 1 0 0 4M20 4v6h-6M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',
 drift:'m5 10 9-5 4 2 3 5-11 6-5-2-2-4Zm2 6-3 3m8-1-3 3m9-14-8 5',
 recovery:'M3 17c5 0 4-10 8-10 3 0 2 8 5 8 2 0 3-4 5-8m-5 1 5-1 1 5',
 rain:'M5 13a3 3 0 0 1 0-6 5 5 0 0 1 9-2 4 4 0 1 1 4 8M7 16l-2 4m7-4-2 4m7-4-2 4',
 night:'M20 15A8 8 0 0 1 9 4a8.5 8.5 0 1 0 11 11ZM19 3v6m-3-3h6',
 glare:'M12 5V2m0 20v-3M5 12H2m20 0h-3M7 7 4 4m16 16-3-3m0-10 3-3M4 20l3-3m10-5a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
 fog:'M4 10a3 3 0 0 1 2-5 5 5 0 0 1 9 0 4 4 0 0 1 5 5M3 13h18M6 17h14M3 21h12',
 flood:'M3 9c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 14c3 0 3-2 6-2s3 2 6 2 3-2 6-2M3 19c3 0 3-2 6-2s3 2 6 2 3-2 6-2',
 wildlife:'M8 18a4 4 0 0 1 8 0c0 3-2 2-4 2s-4 1-4-2ZM4 11a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Zm5-4a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Zm5 0a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Zm4 4a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0Z',
 road:'M12 3 2.5 20h19ZM12 9v4m0 3v.5',
 tree:'M12 2 6 9h3l-5 7h16l-5-7h3ZM12 16v5',
 car:'M4 16v-5l2-5h12l2 5v5H4Zm0-5h16M6 16v2m12-2v2M7 13h2m6 0h2',
 city:'M3 21V10h6v11m0 0V3h7v18m0 0v-8h5v8M2 21h20M12 7h1m-1 4h1m-1 4h1',
 suburb:'m2 12 6-6 6 6v8H3v-8m12-2 3-3 4 4v9h-6M7 20v-5h3v5',
 brake:'M12 7v5m0 4v1M4 5a10 10 0 0 0 0 14M20 5a10 10 0 0 1 0 14m-1-7a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
 mountain:'m2 20 8-15 5 8 3-4 4 11H2Zm5-9 3 2 3-2',
 ice:'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3',
 compare:'M4 4h6v16H4zm10 0h6v16h-6zM6 9h2m8 6h2',
 steer:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 10h18M12 10v11',
};
const ICON_BY_ID={lab:'brake',stop:'brake',bend:'recovery',recover:'recovery',catch:'recovery',home:'suburb',neighborhood:'car',debris:'tree',lot:'car',offroad:'mountain',descent:'mountain','tc-on':'ice','tc-off':'ice'};
function scenarioIcon(value){
 const [kind,id]=value.split(':');
 const icon=document.createElement('span');
 icon.className='scenario-icon';icon.setAttribute('aria-hidden','true');
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',ICONS[ICON_BY_ID[id]??id]??ICONS[kind]??ICONS.steer);
 svg.append(path);icon.append(svg);return icon;
}
function scenarioThumbnail(value){
 const thumbnail=document.createElement('span');
 thumbnail.className='scenario-thumbnail';
 thumbnail.setAttribute('aria-hidden','true');
 const image=document.createElement('img');
 image.src='art/scenarios/'+(['lesson:unpredictable','lesson:lot-exit','lesson:drive-through'].includes(value)?'world-suburb':value==='lesson:parking'?'hazard-neighborhood':value.replace(':','-'))+'.webp';
 image.alt='';
 image.width=480;
 image.height=270;
 image.loading='lazy';
 image.decoding='async';
 thumbnail.append(image,scenarioIcon(value));
 return thumbnail;
}
export function mountScenarioLibrary({select,onChoose,onOpen,onClose}){
 const $=id=>document.getElementById(id),panel=$('scenario-library'),trigger=$('scenario-browse'),search=$('scenario-search'),cards=$('scenario-cards');let category='quick';
 const options=[...select.options].map(o=>({value:o.value,text:o.textContent}));
 function render(){const matches=filterScenarios(options,category,search.value);cards.replaceChildren();for(const o of matches){const p=scenarioPresentation(o.value,o.text),b=document.createElement('button');b.type='button';b.tabIndex=cards.childElementCount===0?0:-1;b.className='scenario-card';b.dataset.scenario=o.value;b.dataset.kind=o.value.split(':')[0];b.setAttribute('aria-label',`${p.action}: ${p.title}`);const title=document.createElement('strong');title.textContent=p.title;const description=document.createElement('span');description.className='scenario-card-description';description.id='scenario-description-'+o.value.replace(':','-');b.setAttribute('aria-describedby',description.id);description.textContent=p.description;b.append(scenarioThumbnail(o.value),title,description);b.addEventListener('click',()=>{select.value=o.value;close(false);onChoose();if(o.value==='brake:lab')return;const target=document.querySelector(!document.getElementById('hazard-panel').hidden?'#hazard-drive':o.value.startsWith('compare:')?'#compare-pause':'.playground');target?.focus({preventScroll:true});});cards.append(b);}
 $('scenario-empty').hidden=matches.length!==0;$('scenario-count').textContent=`${matches.length} scenario${matches.length===1?'':'s'}${search.value?' matching your search':''}`;document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(!search.value&&b.dataset.category===category)));}
 cards.addEventListener('focusin',event=>{
   if(!event.target.matches('.scenario-card'))return;
   for(const card of cards.children)card.tabIndex=card===event.target?0:-1;
 });
 cards.addEventListener('keydown',event=>{
   if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)||
      !event.target.matches('.scenario-card')||event.altKey||event.ctrlKey||event.metaKey)return;
   event.preventDefault();
   const items=[...cards.children];
   const index=items.indexOf(event.target);
   const columns=items.filter(card=>card.offsetTop===items[0].offsetTop).length;
   const col=index%columns;
   let next=index;
   if(event.key==='ArrowLeft'&&col>0)next--;
   if(event.key==='ArrowRight'&&col<columns-1&&index+1<items.length)next++;
   if(event.key==='ArrowUp'&&index>=columns)next-=columns;
   if(event.key==='ArrowDown'&&index+columns<items.length)next+=columns;
   if(next!==index)items[next].focus();
 });
 let returnFocus=trigger;
 function close(focus=true){document.body.classList.remove('library-open');panel.hidden=true;trigger.setAttribute('aria-expanded','false');onClose?.();if(focus)returnFocus.focus({preventScroll:true});}
 function open(from=trigger){
   if(!panel.hidden)return;
   returnFocus=from;
   onOpen();
   document.body.classList.add('library-open');
   panel.hidden=false;
   trigger.setAttribute('aria-expanded','true');
   render();
   panel.closest('.driver-side').scrollTop=0;
   (cards.firstElementChild??search).focus({preventScroll:true});
 }
 trigger.addEventListener('click',()=>{if(panel.hidden)open();else close();});
 $('library-close').addEventListener('click',()=>close());search.addEventListener('input',render);panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});document.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;search.value='';render();}));$('scenario-clear').addEventListener('click',()=>{category='quick';search.value='';render();search.focus();});return {open,close};
}
