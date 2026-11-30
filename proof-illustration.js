(function () {
 'use strict';
 const svg = document.querySelector('.proof-vector');
 if (!svg) return;
 const layers = [...svg.querySelectorAll('[data-proof-shirt]')];
 const desktop = window.matchMedia('(min-width:769px)');
 const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
 let active = layers[0], motion = null, departure = null, selected = active.dataset.proofShirt;
 function settle(next) {
  if (motion) motion.cancel();
  if (departure) departure.cancel();
  motion = departure = null;
  layers.forEach(layer => { layer.style.opacity = layer === next ? '1' : '0'; layer.style.clipPath = ''; layer.style.transform = ''; });
  active = next;
 }
 function select(name) {
  selected = name;
  const next = layers.find(layer => layer.dataset.proofShirt === name);
  if (!next || next === active) return;
  if (!desktop.matches || reduced.matches || typeof next.animate !== 'function') { settle(next); return; }
  const previous = active;
  settle(previous);
  next.style.opacity = '1';
  // Crossfade only the supplied shirt layers; all geometry stays stationary.
  motion = next.animate([{ opacity:0 }, { opacity:1 }],
   { duration:460, easing:'ease-in-out', fill:'both' });
  departure = previous.animate([{opacity:1},{opacity:0}],
   { duration:460, easing:'ease-in-out', fill:'both' });
  active = next;
  motion.onfinish = () => settle(next);
 }
 window.proofIllustration = {select};
 const current = document.querySelector('.proof .logo-box[aria-pressed="true"]');
 if (current) settle(layers.find(layer => layer.dataset.proofShirt === current.getAttribute('aria-label')) || active);
 desktop.addEventListener('change', () => {
  const next = layers.find(layer => layer.dataset.proofShirt === selected);
  if (next) settle(next);
 });
 reduced.addEventListener('change', () => { if(reduced.matches) settle(active); });
 // Tiny, local finger movements are applied to the supplied outline's points.
 // The arm, silhouette, face and laptop remain anchored to their original geometry.
 const outline = svg.querySelector('#proof-body-outline');
 const originalOutline = outline ? outline.getAttribute('d') : '';
 const mouth = svg.querySelector('#proof-smile');
 const originalMouth = mouth ? mouth.getAttribute('d') : '';
 const pupils = [...svg.querySelectorAll('.proof-eye-open')].map(eye => eye.lastElementChild);
 const brow = [...svg.querySelectorAll('path')].find(path =>
  (path.getAttribute('d') || '').startsWith('M131.055 77.5819'));
 function browFrame(time) {
  const phase = (time % 18000) / 18000;
  const amount = phase > .58 && phase < .70
   ? Math.pow(Math.sin(Math.PI * (phase-.58)/.12), 2) : 0;
  if (brow) brow.setAttribute('transform', 'translate(0 ' + (-1.8*amount).toFixed(3) + ')');
 }

 // Separate windows on one clock: scanning first, then a smile.
 function scanFrame(time) {
  const phase = (time % 9000) / 6000;
  // Two tiny reading glances, each returning fully to the resting center.
  const ease=t=>t*t*t*(t*(t*6-15)+10);
  const glance=(start,end)=>{
   if(phase<=start || phase>=end) return 0;
   const t=(phase-start)/(end-start);
   return t<.5 ? ease(t*2) : 1-ease((t-.5)*2);
  };
  const x=.55*glance(.08,.22)-.55*glance(.24,.40);
  const y=0;
  pupils.forEach(pupil => { if(pupil) pupil.setAttribute('transform',
   'translate(' + x.toFixed(3) + ' ' + y.toFixed(3) + ')'); });
 }

 // A clear asymmetric smile: one corner rises, the opposite stays anchored.
 function smileFrame(time) {
  if (!mouth) return;
  const phase = (time % 9000) / 6000;
  const smooth = x => x*x*(3-2*x);
  const playful = Math.floor(time / 9000) % 2 === 0;
  const returnDuration = playful ? .10 : .14;
  const returnStart = playful ? .94 : .86;
  let amount = 0;
  if (phase > .49 && phase < .60) amount = smooth((phase-.49)/.11);
  else if (phase >= .60 && phase < returnStart) amount = 1;
  else if (phase >= returnStart && phase < returnStart+returnDuration) {
   const t=(phase-returnStart)/returnDuration;
   // Smooth relaxation with no extra pose, lift or change of direction.
   amount=1-(t*t*t*(t*(t*6-15)+10));
  }
  // Alternate sides; the second smile has a smaller stretch and lift.
  const points = playful ? [
   [122.632,121.697],
   [114.387,125.756],
   [104.079-amount*2.8,121.646-amount],
   [98.3219-amount*4.5,114.391-amount*5.0]
  ] : [
   [122.632+amount*2.5,121.697-amount*2.8],
   [114.387+amount*1.4,125.756-amount*.6],
   [104.079,121.646],
   [98.3219,114.391]
  ];
  // After the smile fully relaxes, a separate thinking pose softens the curve.
  // Both corners stay at their original positions throughout this gesture.
  const elapsed=time % 9000;
  let thinking=0;
  if (elapsed>6300 && elapsed<6900) thinking=smooth((elapsed-6300)/600);
  else if (elapsed>=6900 && elapsed<8100) thinking=1;
  else if (elapsed>=8100 && elapsed<8900) thinking=1-smooth((elapsed-8100)/800);
  for(let i=1;i<=2;i++) {
   const t=i/3;
   const baseline=points[0][1]*(1-t)+points[3][1]*t;
   points[i][1]+=(baseline-points[i][1])*.38*thinking;
  }
  const formatted=points.map(point => point.map(value => value.toFixed(3)).join(' '));
  mouth.setAttribute('d','M'+formatted[0]+'C'+formatted.slice(1).join(' '));

 }
 function blinkFrame(time) {
  // Blink only after the reading pass has returned fully to rest.
  const elapsed = time % 9000;
  const closed = elapsed >= 2600 && elapsed < 2740;
  svg.querySelectorAll('.proof-eye-open').forEach(eye => { eye.style.opacity = closed ? '0' : '1'; });
  svg.querySelectorAll('.proof-eye-closed').forEach(eye => { eye.style.opacity = closed ? '1' : '0'; });
 }

 const tokens = originalOutline.match(/[A-Za-z]|[-+]?(?:\d*\.)?\d+(?:[eE][-+]?\d+)?/g) || [];
 const fingers = [];
 const left = Number(svg.dataset.fingerLeft || 100), right = Number(svg.dataset.fingerRight || 148);
 const top = Number(svg.dataset.fingerTop || 278), bottom = Number(svg.dataset.fingerBottom || 315);
 let coordinate = 0;
 tokens.forEach((token, index) => {
  if (/^[A-Za-z]$/.test(token)) { coordinate = 0; return; }
  if (coordinate % 2 === 1) {
   const x = Number(tokens[index - 1]), y = Number(token);
   if (x > left && x < right && y > top && y < bottom) {
    const strength = Math.sin(Math.PI * (x - left) / (right - left)) * Math.sin(Math.PI * (y - top) / (bottom - top));
    fingers.push({ index, y, strength, phase:(x - left) / 12 });
   }
  }
  coordinate++;
 });
 let visible = false, frame = null;
 function workingFrame(time) {
  if (!outline || !visible || !desktop.matches || reduced.matches || document.hidden) { stopWorking(); return; }
  smileFrame(time);
  scanFrame(time);
  blinkFrame(time);
  browFrame(time);
  const next = tokens.slice();
  // Brief typing bursts, separated by still pauses.
  const typingPhase = (time % 9000) / 9000;
  const burst = typingPhase > .12 && typingPhase < .40
   ? Math.pow(Math.sin(Math.PI * (typingPhase-.12)/.28), 2) : 0;
  fingers.forEach(point => {
   next[point.index] = (point.y + Math.sin(time / 85 + point.phase) * .9 * point.strength * burst).toFixed(3);
  });
  outline.setAttribute('d', next.join(' '));
  frame = requestAnimationFrame(workingFrame);
 }
 function stopWorking() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null; svg.classList.remove('is-working');
  if(outline) outline.setAttribute('d', originalOutline);
  if(mouth) mouth.setAttribute('d', originalMouth);
  if(brow) brow.removeAttribute('transform');
  svg.querySelectorAll('.proof-eye-open,.proof-eye-closed').forEach(eye => { eye.style.opacity = ''; });
  pupils.forEach(pupil => { if(pupil) pupil.removeAttribute('transform'); });
 }
 function syncWorking() {
  if (!visible || !desktop.matches || reduced.matches || document.hidden) { stopWorking(); return; }
  svg.classList.add('is-working');
  if(frame === null) frame = requestAnimationFrame(workingFrame);
 }
 if (outline && typeof IntersectionObserver !== 'undefined') {
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; syncWorking(); }, { threshold:.15 }).observe(svg);
 }
 desktop.addEventListener('change', syncWorking);
 reduced.addEventListener('change', syncWorking);
 document.addEventListener('visibilitychange', syncWorking);

})();
