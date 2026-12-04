export function createRunEnding(stage) {
  const overlay=document.createElement('section');
  overlay.className='run-ending';
  overlay.hidden=true;
  overlay.innerHTML='<div class="run-ending-card"><h2 tabindex="-1"></h2><p></p><div class="run-ending-actions"></div></div>';
  stage.append(overlay);
  const heading=overlay.querySelector('h2');
  const detail=overlay.querySelector('p');
  const buttons=overlay.querySelector('.run-ending-actions');
  function hide(){overlay.hidden=true;}
  return {
    get visible(){return !overlay.hidden;},
    hide,
    show(title,description,actions){
      heading.textContent=title;
      detail.textContent=description;
      buttons.replaceChildren();
      for(const [label,action] of actions){
        const button=document.createElement('button');
        button.type='button';
        button.textContent=label;
        button.addEventListener('click',()=>{hide();action();});
        buttons.append(button);
      }
      overlay.hidden=false;
      overlay.setAttribute('aria-label',title);
      (buttons.firstElementChild??heading).focus({preventScroll:true});
    },
  };
}
