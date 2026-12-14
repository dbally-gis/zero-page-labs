export let detail=2
export function setDetail(value){detail=Math.max(0,Math.min(2,value|0))}
export function adaptive(){
 let count=0,sum=0,slow=0,fast=0
 return ms=>{
  if(!(ms>0&&ms<250))return
  count++;sum+=ms
  if(sum<2500)return
  const fps=count*1000/sum
  slow=fps<26?slow+1:0;fast=fps>52?fast+1:0
  if(slow>=2||fast>=5){
   setDetail(detail+(slow?-1:1));slow=fast=0
  }
  count=sum=0
 }
}
