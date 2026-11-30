export function createPedalKeys(read,write){
 const held=new Set();let saved=null;
 function apply(){if(held.has('arrowdown'))write({brake:1,throttle:0});else if(held.has('arrowup'))write({brake:0,throttle:1});else if(saved){write(saved);saved=null;}}
 return {down(key){if(!['arrowup','arrowdown'].includes(key))return;if(!held.size)saved={...read()};held.add(key);apply();},up(key){if(!held.delete(key))return;apply();},clear(){held.clear();apply();}};
}
