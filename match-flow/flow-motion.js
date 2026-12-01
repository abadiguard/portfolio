(function(){
  'use strict';
  var main=document.querySelector('main');
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  var leaving=null;
  var leavingAnimations=[];
  function navigate(url){
    if(reduced.matches||!main||typeof main.animate!=='function'){window.location.assign(url);return;}
    if(leaving)return;
    // Shared visual anchors must remain opaque until the next document takes over.
    function changingContent(node){
      if(node.matches('.fit-progress,.fit-character,.fit-response-art,.fit-top-back,script'))return [];
      if(node.querySelector('.fit-progress,.fit-character,.fit-response-art,.fit-top-back')){
        return Array.from(node.children).flatMap(changingContent);
      }
      return [node];
    }
    var targets=Array.from(main.children).flatMap(changingContent);
    leavingAnimations=targets.map(function(node){return node.animate([{opacity:getComputedStyle(node).opacity},{opacity:0}],{duration:240,easing:'ease-in-out',fill:'forwards'});});
    var characterDeparture=window.FitCharacterMotion&&window.FitCharacterMotion.depart(url);
    if(characterDeparture)leavingAnimations.push(characterDeparture);
    leaving=Promise.all(leavingAnimations.map(function(animation){return animation.finished;}));
    leaving.then(function(){window.location.assign(url);}).catch(function(){leaving=null;});
  }
  window.MatchFlowNavigate=navigate;
  document.addEventListener('click',function(event){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    var link=event.target.closest('a.fit-start[href], a.fit-back[href], a.fit-lead-back[href]');
    if(!link||link.target==='_blank'||link.hasAttribute('download'))return;
    if(reduced.matches||typeof main.animate!=='function')return;
    event.preventDefault();
    navigate(link.href);
  });
  window.addEventListener('pageshow',function(event){
    if(!event.persisted)return;
    if(leaving){leavingAnimations.forEach(function(animation){animation.cancel();});leaving=null;}
  });
})();
