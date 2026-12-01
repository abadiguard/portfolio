(function(){
 'use strict';
 var root=document.documentElement,key='liat-fit-departing-pose';
 try{root.toggleAttribute('data-fit-character-prefaded',sessionStorage.getItem('liat-fit-character-prefaded')==='1');sessionStorage.removeItem('liat-fit-character-prefaded');}catch(e){}
 // Paint the outgoing progress state before the new document's body is parsed.
 try{var initialStep=Number(sessionStorage.getItem('liat-fit-departing-step'));if(initialStep>=1&&initialStep<=5){root.style.setProperty('--fit-progress-initial',(initialStep*20)+'%');root.style.setProperty('--fit-progress-dim',sessionStorage.getItem('liat-fit-departing-dim')==='1'?'1':'0');}}catch(e){}
 var params=new URLSearchParams(location.search),page=location.pathname.split('/').pop();
 if(page==='stage-response.html') {
  root.dataset.fitPose=(params.get('stage')||'starting')==='starting'?'character-4':'character-3';
 }
 if(page==='sector-result.html') {
  var sector=params.get('sector');
  if(!sector){try{sector=sessionStorage.getItem('liat-match-sector:'+(params.get('stage')||'starting')+':'+(params.get('audience')||'b2c'));}catch(e){}}
  var matched=['ai-automation-productivity','fintech-insurtech','cybersecurity-data','ecommerce-marketplaces','legaltech'];
  root.dataset.fitPose='character-'+(matched.includes(sector)?6:(['gaming-entertainment','healthtech-medtech'].includes(sector)?7:5));
 }
 // Preload the actual pose, rather than a placeholder that will be replaced.
 var preload=document.createElement('link');preload.rel='preload';preload.as='image';
 preload.href='assets/'+root.dataset.fitPose+'.svg'+(root.dataset.fitPose==='character-7'?'?v=20261201-revision-2':'');document.head.appendChild(preload);
 function poseFor(url){
  var dest=new URL(url,location.href),page=dest.pathname.split('/').pop(),query=dest.searchParams;
  if(page==='stage.html')return 'character-1';
  if(page==='stage-response.html')return (query.get('stage')||'starting')==='starting'?'character-4':'character-3';
  if(page==='approach.html'||page==='sector.html')return 'character-2';
  if(page==='audience.html')return 'character-5';
  if(page==='look.html')return 'character-7';
  if(page==='sector-result.html'){
   var sector=query.get('sector');
   return 'character-'+(['ai-automation-productivity','fintech-insurtech','cybersecurity-data','ecommerce-marketplaces','legaltech'].includes(sector)?6:(['gaming-entertainment','healthtech-medtech'].includes(sector)?7:5));
  }
  return null;
 }
 var sharedTransition=false,arrival=null,departure=null,arrivalEpoch=0;
 var reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function prepare(){
  var same=false;
  try{same=sessionStorage.getItem(key)===root.dataset.fitPose;}catch(e){}
  root.toggleAttribute('data-fit-same-pose',same);
  root.toggleAttribute('data-fit-character-enter',!same&&!reduced.matches);
 }
 prepare();
 function settleCharacter(){
  var token=++arrivalEpoch;
  if(arrival)arrival.cancel();
  var character=document.querySelector('.fit-character');
  if(!character||sharedTransition||root.hasAttribute('data-fit-same-pose')||reduced.matches){root.removeAttribute('data-fit-character-enter');return;}
  var ready=typeof character.decode==='function'?character.decode().catch(function(){}):Promise.resolve();
  ready.then(function(){
   if(token!==arrivalEpoch||sharedTransition||reduced.matches)return;
   if(typeof character.animate!=='function'){root.removeAttribute('data-fit-character-enter');return;}
   arrival=character.animate([{opacity:0},{opacity:1}],{duration:220,easing:'ease-in-out',fill:'both'});
   arrival.finished.then(function(){
    if(token!==arrivalEpoch)return;
    root.removeAttribute('data-fit-character-enter');arrival.cancel();arrival=null;
   }).catch(function(){});
  });
 }
 window.FitCharacterMotion={depart:function(url){
  var next=poseFor(url),character=document.querySelector('.fit-character');
  if(!next||next===root.dataset.fitPose||!character||reduced.matches||typeof character.animate!=='function')return null;
  arrivalEpoch++;if(arrival)arrival.cancel();
  root.removeAttribute('data-fit-character-enter');
  try{sessionStorage.setItem('liat-fit-character-prefaded','1');}catch(e){}
  departure=character.animate([{opacity:Number(getComputedStyle(character).opacity)},{opacity:0}],{duration:240,easing:'ease-in-out',fill:'forwards'});
  return departure;
 }};
 // Do not paint Back while the new document is still being laid out.
 function revealPositionedBack(){
  var back=document.querySelector('.fit-top-back');if(!back)return;
  back.style.visibility='hidden';
  var ready=document.fonts?document.fonts.ready:Promise.resolve();
  ready.then(function(){requestAnimationFrame(function(){requestAnimationFrame(function(){
   if(!back.isConnected)return;
   var bounds=back.getBoundingClientRect();
   // A centered/unstyled arrow must never be exposed over the character.
   if(getComputedStyle(back).position==='absolute'&&bounds.width>0&&bounds.left<document.documentElement.clientWidth/3){
    back.style.visibility='visible';
   }
  });});});
 }
 document.addEventListener('DOMContentLoaded',revealPositionedBack);
 window.addEventListener('pageshow',revealPositionedBack);
 window.addEventListener('resize',revealPositionedBack);
 document.addEventListener('DOMContentLoaded',settleCharacter);
 window.addEventListener('pagereveal',function(event){
  sharedTransition=Boolean(event.viewTransition);
  // A regular pagereveal must not restart an arrival already running after DOMContentLoaded.
  if(sharedTransition){arrivalEpoch++;if(arrival)arrival.cancel();root.removeAttribute('data-fit-character-enter');}
 });
 window.addEventListener('pageshow',function(event){if(event.persisted){
  sharedTransition=false;prepare();
  var character=document.querySelector('.fit-character');if(character)character.style.removeProperty('opacity');
  departure=null;settleCharacter();
 }});
 reduced.addEventListener('change',function(){if(reduced.matches){arrivalEpoch++;if(arrival)arrival.cancel();if(departure)departure.cancel();root.removeAttribute('data-fit-character-enter');}});
 window.addEventListener('pagehide',function(){
  arrivalEpoch++;
  // Commit invisibility before cancelling: cancellation otherwise restores the old pose.
  var character=document.querySelector('.fit-character');
  if(departure&&character)character.style.opacity='0';
  if(arrival)arrival.cancel();if(departure)departure.cancel();
  try{sessionStorage.setItem(key,root.dataset.fitPose);}catch(e){}
 });
})();
