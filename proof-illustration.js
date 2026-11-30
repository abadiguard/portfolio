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
  const next = tokens.slice();
  const burst = Math.max(0, Math.sin(time / 1900));
  fingers.forEach(point => {
   next[point.index] = (point.y + Math.sin(time / 100 + point.phase) * .55 * point.strength * burst).toFixed(3);
  });
  outline.setAttribute('d', next.join(' '));
  frame = requestAnimationFrame(workingFrame);
 }
 function stopWorking() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null; svg.classList.remove('is-working');
  if(outline) outline.setAttribute('d', originalOutline);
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
