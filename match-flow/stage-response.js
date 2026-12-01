(function(){
  'use strict';
  var stage=new URLSearchParams(location.search).get('stage')||'starting';
  var copy=window.FIT_APPROACH_COPY[stage];
  if(!copy){location.replace('stage.html');return;}
  var character=stage==='starting'?'character-4.svg':'character-3.svg';
  document.querySelector('.fit-response-art').innerHTML='<img class="fit-character" src="assets/'+character+'" width="120" height="120" alt="">';
  document.getElementById('approach-title').textContent=copy.title;
  document.getElementById('approach-description').textContent=copy.description;
  document.querySelector('.fit-next').href='approach.html?stage='+encodeURIComponent(stage);
  document.querySelector('.fit-back').href='stage.html';
})();
