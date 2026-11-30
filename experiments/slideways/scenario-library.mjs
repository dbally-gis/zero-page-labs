const DESCRIPTIONS={
 'brake:lab':['Braking Lab','Compare stopping distances on dry, wet, snow and ice with different tires and ABS settings.'],
 'world:suburb':['Neighborhood traffic · 77379','Drive with moving neighborhood traffic: driveway exits, junction approaches and cars passing parked vehicles.'],
 'world:city':['Downtown Houston','Explore a dense city grid with tall buildings, parked cars, crossings and changing signals.'],
 'demo:donut':['Donuts','Watch a powered circle in the RWD sedan comparison.'],
 'demo:drift':['Drifting','Watch steering and pedal timing in the RWD sedan comparison.'],
 'demo:recovery':['Skid recovery','See the correction, then unwind the steering wheel.'],
 'hazard:neighborhood':['Parked-car gaps','Drive slowly through gaps between parked cars on both sides of the street.'],
 'hazard:rain':['Heavy rain','Use wipers, manage spray and wet-road grip. Compare daylight and night.'],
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
export const QUICK_START=['brake:lab','demo:donut','demo:drift','demo:recovery','hazard:rain','hazard:glare','hazard:fog','hazard:flood','hazard:wildlife','hazard:road','hazard:neighborhood','world:suburb','world:city'];
export function scenarioPresentation(value,fallback=''){
 const [kind,id]=value.split(':');const info=DESCRIPTIONS[value];
 return {title:info?.[0]||fallback.replace(' · Watch & try','')||id,type:kind==='brake'?'INTERACTIVE LAB':kind==='demo'?'WATCH & TRY':kind==='hazard'?'DRIVE LESSON':kind==='lesson'?'GUIDED PRACTICE':kind==='compare'?'SIDE BY SIDE':'FREE DRIVING',action:kind==='brake'?'Open lab':kind==='demo'?'Watch demonstration':kind==='hazard'?'Set up lesson':kind==='lesson'?'Practice lesson':kind==='compare'?'Watch comparison':'Start driving',description:info?.[1]||(kind==='demo'?'Watch the live inputs, then take control.':kind==='lesson'?'Practice with a repeatable example and feedback.':kind==='compare'?'Compare exactly the same inputs with different settings.':'Explore with your own steering and pedal settings.')};
}
export function filterScenarios(options,category,query){const q=query.trim().toLowerCase();return options.filter(o=>{const p=scenarioPresentation(o.value,o.text);return (q||category==='all'||category==='quick'&&QUICK_START.includes(o.value)||category==='area'&&['area','mode','world'].includes(o.value.split(':')[0])||o.value.startsWith(category+':'))&&(!q||`${p.title} ${p.description} ${o.text}`.toLowerCase().includes(q));}).sort((a,b)=>category==='quick'&&!q?QUICK_START.indexOf(a.value)-QUICK_START.indexOf(b.value):0);}
export function mountScenarioLibrary({select,onChoose,onOpen,onClose}){
 const $=id=>document.getElementById(id),panel=$('scenario-library'),trigger=$('scenario-browse'),search=$('scenario-search');let category='quick';
 const options=[...select.options].map(o=>({value:o.value,text:o.textContent}));
 function render(){const matches=filterScenarios(options,category,search.value);$('scenario-cards').replaceChildren();for(const o of matches){const p=scenarioPresentation(o.value,o.text),b=document.createElement('button');b.type='button';b.className='scenario-card';b.dataset.scenario=o.value;b.setAttribute('aria-label',`${p.action}: ${p.title}`);const type=document.createElement('span');type.className='scenario-card-type';type.textContent=p.type;const title=document.createElement('strong');title.textContent=p.title;const description=document.createElement('span');description.className='scenario-card-description';description.id='scenario-description-'+o.value.replace(':','-');b.setAttribute('aria-describedby',description.id);description.textContent=p.description;const action=document.createElement('span');action.className='scenario-card-action';action.textContent=p.action+' →';b.append(type,title,description,action);b.addEventListener('click',()=>{select.value=o.value;close(false);onChoose();if(o.value==='brake:lab')return;const target=document.querySelector(!document.getElementById('hazard-panel').hidden?'#hazard-drive':o.value.startsWith('lesson:')?'#guided-start':o.value.startsWith('demo:')?'#take-control':o.value.startsWith('compare:')?'#compare-pause':'#start');target?.focus({preventScroll:true});});$('scenario-cards').append(b);}
 $('scenario-empty').hidden=matches.length!==0;$('scenario-count').textContent=`${matches.length} scenario${matches.length===1?'':'s'}${search.value?' matching your search':''}`;document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(!search.value&&b.dataset.category===category)));}
 function close(focus=true){document.body.classList.remove('library-open');trigger.textContent='Scenarios';panel.hidden=true;trigger.setAttribute('aria-expanded','false');onClose?.();if(focus)trigger.focus({preventScroll:true});}
 trigger.addEventListener('click',()=>{if(!panel.hidden){close();return;}onOpen();document.body.classList.add('library-open');trigger.textContent='Close scenarios';panel.hidden=false;trigger.setAttribute('aria-expanded','true');render();panel.closest('.driver-side').scrollTop=0;search.focus({preventScroll:true});});
 $('library-close').addEventListener('click',()=>close());search.addEventListener('input',render);panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});document.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;search.value='';render();}));$('scenario-clear').addEventListener('click',()=>{category='quick';search.value='';render();search.focus();});return {close};
}
