export function createWindshieldSplats(random=Math.random){
  let nextDistance=45+random()*65;
  return {
    advance(distance,speed){
      if(distance<nextDistance||speed<2)return null;
      const bird=random()<.29;
      nextDistance=distance+65+random()*150;
      return {kind:bird?'bird':'bug',x:18+random()*64,y:13+random()*60,angle:random()*360};
    },
  };
}

const artwork={
  bug:'<ellipse cx="30" cy="31" rx="9" ry="6" fill="#806b35" opacity=".82"/><path d="M28 32 7 38 25 28 15 18 31 25 44 11 37 29 52 35 35 35 28 51Z" fill="#c8ad65" opacity=".82"/><circle cx="30" cy="30" r="4" fill="#4c4432"/><circle cx="11" cy="24" r="2" fill="#a89761"/><circle cx="46" cy="48" r="2" fill="#ad9860"/>',
  bird:'<path d="M17 26 9 18 23 21 24 9 32 20 42 10 40 23 55 24 44 32 51 43 36 39 30 54 24 40 12 46 17 36 6 32Z" fill="#e9e6cc"/><path d="M13 28Q23 18 35 23T44 34Q39 43 22 37Z" fill="#fffcef"/><path d="M26 27q10-4 13 7-4 8-15 4-7-4 2-11" fill="#9b9280" opacity=".8"/><circle cx="13" cy="12" r="3" fill="#fff9e3"/><circle cx="48" cy="48" r="3" fill="#fff9e3"/>',
};

export function addWindshieldSplat(layer,splat){
  const mark=document.createElement('span');
  mark.className=`windshield-splat ${splat.kind}`;
  mark.style.left=`${splat.x}%`;
  mark.style.top=`${splat.y}%`;
  mark.style.setProperty('--splat-angle',`${splat.angle}deg`);
  mark.innerHTML=`<svg viewBox="0 0 60 60" aria-hidden="true">${artwork[splat.kind]}</svg>`;
  if(layer.childElementCount>=5)layer.firstElementChild.remove();
  layer.append(mark);
}
