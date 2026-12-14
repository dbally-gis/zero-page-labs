// Keep reused keys together so a drive never advertises two actions for one key.
export function controlsFor({school,roam,practice,walk,road}){
 const yard=school?.yard,exam=school?.book
 const name=walk?'On foot':roam?'Just Drive':exam?'Mock exam':yard?'Parking & maneuvers':road?'Road practice':school?'Driving lessons':practice?'Hazard practice':'Free Roam'
 const rows=walk?[
  ['↑ ↓','Walk forward or back'],['← →','Turn'],['Shift','Hold to jog'],['E','Enter a nearby building or say hello'],['F','Return to the car'],['J','Open the map']
 ]:[
  ['↑ ↓','Accelerate / brake'],['← →','Steer'],
  ...(!school||yard?[['B','Hold to reverse']]:[]),
  ['Q / E','Hold to look left / right']
 ]
 if(school)rows.push(['C','Hold to check mirrors'])
 if(roam)rows.push(['C','Set cruise at current speed / cancel'],['Y','Hold to check mirrors'],['J','Watch the last incident or recent drive'],['R','Return to the lane'])
 if(school){
  if(!yard&&!road)rows.push(['F','Mark a hazard you spotted'])
  rows.push(['R',exam?'Restart the entire exam':'Try this drive again'],['[ / ]','Adjust mirror angle'],['1 / 2','Lower / raise seat'])
 }
 if(!walk&&!yard)rows.push(['Z / X','Signal left / right'],['V','Go straight'],['H / W','High beams / wipers'],['G / L','Horn / hazard lights'],['D',school||roam?'Defrost windshield':'Wash windshield'])
 if(!school&&!roam&&!walk){
  rows.push(['C','Set cruise at current speed / cancel'],['R',practice?'Try this drill again':'Recenter car or repair a flat when stopped'])
  if(!practice)rows.push(['A','Change driving assistance'],['J','Open the map'],['F','Stop first, then get out'],['P / Y','Take a photo / open album'],['N / O','Radio / window'],['I / U','Change season / read Gazette'],['1 / 2','Lower / raise seat'],['− / +','Adjust field of view'])
  rows.push(['T','Change weather'])
 }
 if(!walk&&!school)rows.push(['K','Change camera'],['Shift + ↓','Brake gently'],['[ / ]','Adjust mirror angle'])
 rows.push(['M','Toggle sound'],['Space','Pause / resume'])
 return {name,rows}
}

export function variationLabel(s){
 if(s?.book)return 'New exam'
 if(s?.lot)return 'New trip'
 if(s?.market)return 'Different encounter'
 if(s?.surprise)return 'Next surprise'
 if(s?.yard)return {parallel:'New gap',blind:'New timing'}[s.yard.id]||''
 return 'New variation'
}
