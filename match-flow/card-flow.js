(function(){
 'use strict';
 var main=document.querySelector('.fit-card-flow');
 if(!main)return;
 var back=main.querySelector('.fit-back');
 if(back){
  back.classList.add('fit-top-back');
  back.setAttribute('aria-label','Back');
  // Keep a single visual arrow, while retaining its accessible name.
  Array.from(back.children).forEach(function(child){if(!child.classList.contains('fit-back-arrow'))child.hidden=true;});
  if(back.parentElement!==main)main.prepend(back);
 }
 var form=main.querySelector('.fit-question-form');
 var cards=Array.from(main.querySelectorAll('.fit-option'));
 if(!form||!cards.length)return;
 main.classList.add('fit-has-cards');
 // Fade only the right edge while further cards remain offscreen.
 var track=main.querySelector('.fit-options');
 function updateScrollHint(){
  if(!track)return;
  var horizontal=matchMedia('(min-width:721px)').matches;
  track.classList.toggle('is-scrollable-row',horizontal&&track.scrollWidth>track.clientWidth+3);
  var more=horizontal&&track.scrollWidth-track.clientWidth-track.scrollLeft>3;
  track.classList.toggle('has-more-right',more);
  track.classList.toggle('has-more-left',matchMedia('(min-width:721px)').matches&&track.scrollLeft>3);
 }
 if(track){
  track.addEventListener('scroll',updateScrollHint,{passive:true});
  window.addEventListener('resize',updateScrollHint);
  function startAtFirst(){track.scrollLeft=0;updateScrollHint();}
  window.addEventListener('pageshow',startAtFirst);
  document.addEventListener('fit:before-enter',startAtFirst);
  if(typeof ResizeObserver==='function')new ResizeObserver(updateScrollHint).observe(track);
  if(document.fonts)document.fonts.ready.then(updateScrollHint);
  updateScrollHint();
 }
 var next=form.querySelector('.fit-next');
 if(!next)return;
 var departing=false,timer=null;
 cards.forEach(function(card){
  var input=card.querySelector('.fit-option-input');
  var title=card.querySelector('.fit-option-title');
  card.setAttribute('aria-label',(title?title.textContent:'Choose this option').trim());
  function activate(event){
   if(departing||card.inert||form.inert)return;
   if(event){event.preventDefault();event.stopPropagation();}
   departing=true;
   input.checked=true;
   input.dispatchEvent(new Event('change',{bubbles:true}));
   card.classList.add('is-card-chosen');
   // Commit the stored answer before handing off to the existing routing logic.
   timer=setTimeout(function(){next.click();},matchMedia('(prefers-reduced-motion: reduce)').matches?0:160);
  }
  card.addEventListener('click',activate);
  card.addEventListener('keydown',function(event){
   if(event.key==='Enter'||event.key===' '){activate(event);return;}
   var forward=['ArrowRight','ArrowDown'].includes(event.key);
   var backward=['ArrowLeft','ArrowUp'].includes(event.key);
   if(!forward&&!backward)return;
   event.preventDefault();
   var index=cards.indexOf(card),target=cards[(index+(forward?1:-1)+cards.length)%cards.length];
   target.focus({preventScroll:true});
   // Focus movement never selects or leaves the screen.
   target.scrollIntoView({block:'nearest',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
 });
 window.addEventListener('pageshow',function(){
  departing=false;if(timer!==null)clearTimeout(timer);
  cards.forEach(function(card){card.classList.remove('is-card-chosen');});
 });
 window.addEventListener('pagehide',function(){if(timer!==null)clearTimeout(timer);});
})();
