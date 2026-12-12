import {remember} from './days.mjs'

export function bite(t,seed){
 return (t+seed*1.5)%5.8>4.45
}
export function outing(g,kind,finish){
 const dialog=document.getElementById('outing'),canvas=document.getElementById('viewfinder')
 const hint=document.getElementById('hint'),act=document.getElementById('action')
 const c=canvas.getContext('2d'),fishing=kind==='fish'
 const start=performance.now(),clock=()=>(performance.now()-start)/1000
 const sky=c.createLinearGradient(0,0,0,430)
 sky.addColorStop(0,fishing?'#6290a3':'#070f26');sky.addColorStop(.45,fishing?'#ffe3ad':'#182955')
 sky.addColorStop(.46,fishing?'#79a8ae':'#182955');sky.addColorStop(1,fishing?'#0a3642':'#0c172e')
 const stars=[[165,160],[218,151],[271,183],[330,201],[427,185],[419,252],[341,263]]
 let won=false,marked=0,frame,early=-10
 const dot=(x,y,r,color)=>{
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
 }
 function draw(){
  const t=clock()
  c.fillStyle=sky;c.fillRect(0,0,660,430)
  if(fishing){
   dot(460,115,42,'#fff7ce')
   for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(0,202)
    for(let x=0;x<=660;x+=4)c.lineTo(x,122+j*27+21*Math.sin(x*.013+j)+11*Math.cos(x*.037)-Math.sin(x*18)*9)
    c.lineTo(660,202);c.fillStyle=['#648086','#395e62','#1b4143'][j];c.fill()
   }
   for(let i=0;i<190;i++){
    const x=(i*217.53+Math.sin(t+i)*3)%660,y=205+(i*19.8)%225
    c.fillStyle=Math.abs(x-457)<30+Math.sin(i)*25?'#ffeab387':'#d3f7ef33'
    c.fillRect(x,y,7+14*Math.cos(i),1.6)
   }
   const down=bite(t,g.seed)&&!won,y=292+Math.sin(t*4)*3+(down?24:0)
   for(let i=1;i<=3;i++){
    c.beginPath();c.ellipse(335,300,i*(down?22:11)+Math.sin(t*5)*4,i*3,0,0,Math.PI*2)
    c.strokeStyle='#ffffff88';c.stroke()
   }
   if(!won){
    c.beginPath();c.moveTo(0,46);c.quadraticCurveTo(216,111,335,y);c.stroke()
    if(!down){dot(335,y,10,'#f35333');c.fillStyle='#fff5db';c.fillRect(325,y,20,5)}
   }
   hint.textContent=won?'Bluegill released · Added to your field notes':down?'The float disappeared! Reel in now.':t-early<1?'Too early. Try again.':'Wait for the red float to go under.'
  }else{
   for(let i=0;i<380;i++)dot((i*263.8)%660,215+212*Math.sin(i*12.79),.45+.44*(1+Math.sin(t+i)),'#c4d8ff90')
   c.strokeStyle='#e7c47e';c.lineWidth=2
   c.beginPath()
   for(let i=0;i<marked;i++)c.lineTo(...stars[i])
   if(won)c.lineTo(...stars[3])
   c.stroke()
   stars.forEach(([x,y],i)=>{
    dot(x,y,8,'#bbe6ff33');dot(x,y,3.6,i<marked?'#fbc655':'white')
    if(i===marked){c.beginPath();c.arc(x,y,14+Math.sin(t*3)*2,0,Math.PI*2);c.stroke()}
   })
   hint.textContent=won?'Big Dipper traced · Added to your field notes':'Trace the Big Dipper · Select the ringed star ('+marked+'/7)'
  }
  frame=requestAnimationFrame(draw)
 }
 function perform(){
  if(won){dialog.close();return}
  if(fishing&&!bite(clock(),g.seed)){early=clock();return}
  if(!fishing&&++marked<7)return
  won=true
  if(fishing)g.life.days.fished=true
  remember(g,fishing?'Caught and released a bluegill':'Traced the Big Dipper')
  act.textContent='Done'
 }
 canvas.onclick=e=>{
  const b=canvas.getBoundingClientRect()
  if(won||fishing||Math.hypot((e.clientX-b.left)*660/b.width-stars[marked][0],(e.clientY-b.top)*430/b.height-stars[marked][1])<25)perform()
 }
 act.onclick=perform
 act.textContent=fishing?'Reel in':'Mark star'
 dialog.onclose=()=>{cancelAnimationFrame(frame);finish()}
 dialog.showModal();act.focus();draw()
}
