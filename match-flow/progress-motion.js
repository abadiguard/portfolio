(function(){
 'use strict';
 var bar=document.querySelector('.fit-progress');
 if(!bar)return;
 var dots=Array.from(bar.children).filter(function(node){return node.tagName==='LI'&&!node.classList.contains('fit-progress-marker');});
 var target=dots.findIndex(function(dot){return dot.hasAttribute('aria-current');})+1;
 if(!target)return;
 var main=document.querySelector('main'),key='liat-fit-departing-step';
 var dimTarget=main.classList.contains('fit-look'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 var rays=bar.querySelector('.fit-match-rays');
 if(rays)bar.appendChild(rays);
 var marker=bar.querySelector('.fit-progress-marker');if(marker)marker.remove();
 var fill=bar.querySelector('.fit-progress-fill')||document.createElement('span');fill.className='fit-progress-fill';fill.setAttribute('aria-hidden','true');bar.appendChild(fill);
 var unavailable=bar.querySelector('.fit-progress-unavailable')||document.createElement('span');unavailable.className='fit-progress-unavailable';unavailable.setAttribute('aria-hidden','true');bar.appendChild(unavailable);
 bar.classList.add('fit-progress-continuous');
 var from=target,dimFrom=dimTarget,motion=null,dimMotion=null;
 function previous(){try{var n=Number(sessionStorage.getItem(key));return n>=1&&n<=dots.length?n:target;}catch(e){return target;}}
 function prepare(){
  if(motion)motion.cancel();if(dimMotion)dimMotion.cancel();motion=dimMotion=null;
  from=previous();
  try{dimFrom=sessionStorage.getItem('liat-fit-departing-dim')==='1';}catch(e){}
  fill.style.width=(from/dots.length*100)+'%';
  unavailable.style.opacity=dimFrom?'1':'0';
 }
 function play(){
  if(motion&&motion.playState==='running')return true;
  var start=from;from=target;
  var begin=start/dots.length*100+'%',end=target/dots.length*100+'%';
  fill.style.width=end;
  unavailable.style.opacity=dimTarget?'1':'0';
  if(dimFrom!==dimTarget&&!reduced.matches){
   dimMotion=unavailable.animate([{opacity:dimFrom?1:0},{opacity:dimTarget?1:0}],{duration:600,easing:'ease-in-out'});
  }
  dimFrom=dimTarget;
  if(start===target||reduced.matches||typeof fill.animate!=='function')return false;
  motion=fill.animate([{width:begin},{width:end}],{duration:760,easing:'cubic-bezier(.22,.61,.36,1)'});
  motion.finished.then(function(){motion=null;}).catch(function(){});
  return true;
 }
 prepare();
 window.FitProgressMotion={play:play,prepare:prepare,moves:from!==target};
 window.addEventListener('pagehide',function(){
  if(motion)motion.cancel();if(dimMotion)dimMotion.cancel();motion=dimMotion=null;
  try{sessionStorage.setItem(key,String(target));sessionStorage.setItem('liat-fit-departing-dim',dimTarget?'1':'0');}catch(e){}
 });
})();
