import {challengeURL} from './challenge.mjs';
import {EVENTS,validate,total,contribution,rawLabel} from './state.mjs';
import {validateBest} from './best.mjs';
export const CARD_WIDTH=1200,CARD_HEIGHT=1500;
const ASSETS={field:'/experiments/ring-run/art/field-v2.webp',rider:'/experiments/ring-run/art/rider-v2.webp',tilt:'/assets/experiment-westminster-tilt.jpg',rings:'/assets/experiment-ring-run.jpg',dummy:'/assets/experiment-quintain.jpg'};
export function cardData(run,best){
 const clean=validate(run);if(!clean||clean.scores.length!==3)throw new Error('Finish all three games before making a results card.');
 const saved=validateBest(best),score=total(clean);
 const challenge=clean.challenge===undefined?null:{target:clean.challenge,outcome:score>clean.challenge?'beaten':score===clean.challenge?'matched':'fell short',difference:Math.abs(score-clean.challenge)};
 return {score,challenge,best:saved?total(saved.run):null,rows:clean.scores.map((entry,i)=>({name:EVENTS[i].name,raw:rawLabel(entry),points:contribution(entry)}))};
}
function picture(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Artwork could not load.'));img.src=src;});}
function cover(ctx,img,x,y,w,h){const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);const sw=w/scale,sh=h/scale;ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h);}
function text(ctx,value,x,y,size=30,color='#263b2a',align='left',family='"Cormorant Garamond", Georgia, serif',weight='500'){ctx.font=`${weight} ${size}px ${family}`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y);}
function line(ctx,x1,y1,x2,y2,color='#b3a16f',width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
export async function renderCard(canvas,data){
 const [art]=await Promise.all([Promise.all(Object.values(ASSETS).map(picture)),document.fonts?Promise.race([Promise.all([document.fonts.load('500 80px "Cormorant Garamond"'),document.fonts.load('600 125px "Cormorant Garamond"'),document.fonts.load('400 18px "DM Mono"')]).catch(()=>[]),new Promise(resolve=>setTimeout(resolve,5000))]):Promise.resolve()]);
 const [field,rider,...covers]=art;canvas.width=CARD_WIDTH;canvas.height=CARD_HEIGHT;
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image export is unavailable.');
 ctx.fillStyle='#f3e9ce';ctx.fillRect(0,0,CARD_WIDTH,CARD_HEIGHT);
 ctx.strokeStyle='#263b2a';ctx.lineWidth=8;ctx.strokeRect(24,24,1152,1452);ctx.strokeStyle='#b38c46';ctx.lineWidth=2;ctx.strokeRect(34,34,1132,1432);
 text(ctx,'ø ZERO PAGE LABS',70,82,19,'#263b2a','left','"DM Mono", monospace','400');
 text(ctx,'THE MEDIEVAL TRILOGY',1130,82,17,'#6e5937','right','"DM Mono", monospace','400');
 text(ctx,'The Tournament',600,169,88,'#793322','center');
 ctx.save();ctx.beginPath();ctx.rect(64,205,1072,375);ctx.clip();cover(ctx,field,64,205,1072,375);ctx.drawImage(rider,92,245,495,495*rider.naturalHeight/rider.naturalWidth);ctx.restore();
 ctx.fillStyle='#f3e9cee8';ctx.fillRect(64,542,1072,38);text(ctx,'ONE YARD · THREE TESTS OF NERVE',600,568,17,'#263b2a','center','"DM Mono", monospace','400');
 ctx.strokeStyle='#ac8944';ctx.lineWidth=2;ctx.strokeRect(64,205,1072,375);
 ctx.fillStyle='#263b2a';ctx.fillRect(64,620,1072,230);
 text(ctx,'COMBINED SCORE',600,664,26,'#e7cb87','center','"DM Mono", monospace','400');
 const n=String(data.score),tail=' / 300';ctx.font='600 125px "Cormorant Garamond", Georgia, serif';const nw=ctx.measureText(n).width;ctx.font='500 55px "Cormorant Garamond", Georgia, serif';const tw=ctx.measureText(tail).width;const left=(CARD_WIDTH-nw-tw)/2;
 text(ctx,n,left,780,125,'#fff3d2','left',undefined,'600');text(ctx,tail,left+nw,780,55,'#e7dbb5');
 text(ctx,`PERSONAL BEST · ${data.best===null?'NOT SAVED':`${data.best} / 300`}`,600,826,36,'#f5e8c4','center','"DM Mono", monospace','400');
 if(data.challenge){
  const {target,outcome,difference}=data.challenge;
  ctx.fillStyle='#e8d9ad';ctx.fillRect(64,866,1072,106);
  text(ctx,`CHALLENGE TARGET · ${target} / 300`,600,902,27,'#263b2a','center','"DM Mono", monospace','400');
  const result=outcome==='matched'?'CHALLENGE MATCHED · LEVEL WITH THE TARGET':outcome==='beaten'?`CHALLENGE BEATEN · ${difference} POINT${difference===1?'':'S'} ABOVE`:`FELL SHORT · ${difference} POINT${difference===1?'':'S'} BELOW`;
  text(ctx,result,600,947,32,'#793322','center','"DM Mono", monospace','400');
 }
 for(const [i,row]of data.rows.entries()){
  const compact=Boolean(data.challenge),y=(compact?986:886)+i*(compact?116:150);
  cover(ctx,covers[i],80,y+(compact?4:10),168,compact?90:112);
  text(ctx,row.name,280,y+(compact?36:48),40);text(ctx,row.raw,280,y+(compact?76:90),32,'#626244');
  text(ctx,`${row.points} / 100`,1118,y+(compact?59:70),46,'#793322','right',undefined,'600');
  line(ctx,80,y+(compact?106:136),1120,y+(compact?106:136));
 }
 text(ctx,'zeropagelabs.com/tournament',600,1403,24,'#263b2a','center');
 text(ctx,'THREE GAMES. ONE TOURNAMENT.',600,1440,15,'#6e5937','center','"DM Mono", monospace','400');
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(new File([blob],`the-tournament-${data.score}.png`,{type:'image/png'})):reject(new Error('Could not create the image.')),'image/png'));
}
function element(tag,value,cls){const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e;}
export function mountResultsCard(container,run,best){
 const data=cardData(run,best),section=element('section',null,'results-card');section.setAttribute('aria-label','Share your tournament results');
 const details=element('details'),summary=element('summary','Your tournament results card');details.append(summary);
 const canvas=element('canvas');canvas.hidden=true;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`Tournament results: ${data.rows.map(r=>`${r.name} ${r.points} out of 100 (${r.raw})`).join('; ')}. Combined ${data.score} out of 300. Personal best ${data.best===null?'not saved':`${data.best} out of 300`}.${data.challenge?` Challenge target ${data.challenge.target} out of 300. Challenge ${data.challenge.outcome}. Difference ${data.challenge.difference} points.`:''}`);details.append(canvas);
 const status=element('p','Preparing your painted card…','card-status');status.setAttribute('role','status');
 const actions=element('div',null,'card-actions'),download=element('button','Download results PNG');download.type='button';download.disabled=true;actions.append(download);
 const invitation=element('div',null,'challenge-link');
 const label=element('label','Challenge friends to beat your score');const input=element('input');input.type='url';input.readOnly=true;input.value=challengeURL(data.score);label.append(input);
 const copy=element('button','Copy challenge link');copy.type='button';
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(input.value);status.textContent='Challenge link copied. Send it to a friend!';}catch{input.focus();input.select();status.textContent='Select and copy the challenge link above.';}});
 invitation.append(label,copy);
 if(typeof navigator.share==='function'){const linkShare=element('button','Share challenge link');linkShare.type='button';linkShare.addEventListener('click',async()=>{try{await navigator.share({title:'The Tournament — beat my score',text:`Can you beat my ${data.score}/300 across all three games?`,url:input.value});status.textContent='Challenge link shared.';}catch(error){status.textContent=error?.name==='AbortError'?'Sharing cancelled. Your card is still ready to download.':'Copy the challenge link above to share it.';}});invitation.append(linkShare);}
 section.append(details,actions,invitation,status);container.append(section);let file=null,share=null;
 download.addEventListener('click',()=>{if(!file)return;const url=URL.createObjectURL(file),a=element('a');a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);status.textContent='Your results image is ready to share.';});
 async function prepare(){
  download.disabled=true;status.textContent='Preparing your painted card…';
  try{file=await renderCard(canvas,data);canvas.hidden=false;download.disabled=false;
   let canShare=false;try{canShare=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});}catch{}
   if(canShare&&!share){share=element('button','Share results card');share.type='button';actions.prepend(share);share.addEventListener('click',async()=>{try{await navigator.share({files:[file],title:'The Tournament — results',text:`I scored ${data.score}/300 in The Tournament. Can you beat it? Play all three games: ${challengeURL(data.score)}`,url:challengeURL(data.score)});status.textContent='Results card shared.';}catch(error){status.textContent=error?.name==='AbortError'?'Sharing cancelled. Your card is still ready to download.':'Sharing is unavailable here. Download the image instead.';}});}
   status.textContent='Save the image to share your tournament result.';
  }catch{status.textContent='Your card could not be prepared. Check your connection and try again.';const retry=element('button','Try card again');retry.type='button';retry.addEventListener('click',()=>{retry.remove();prepare();});actions.append(retry);}
 }
 prepare();return section;
}
