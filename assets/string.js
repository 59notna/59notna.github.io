const band = document.querySelector('.string');
const line = band.querySelector('path');
const pick = band.querySelector('#pick');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let audio, frame, pointer, x = 200, y = 40;

function draw(px, py) {
  line.setAttribute('d', 'M5 40 L'+px+' '+py+' L395 40');
  pick.setAttribute('cx', px);
  pick.setAttribute('cy', py);
}

function stretch(event) {
  if (pointer !== event.pointerId) return;
  const rect = band.getBoundingClientRect();
  x = Math.max(20, Math.min(380, (event.clientX - rect.left)*400/rect.width));
  y = Math.max(4, Math.min(76, (event.clientY - rect.top)*80/rect.height));
  draw(x,y);
}

function play() {
  cancelAnimationFrame(frame);
  const start = performance.now();
  function bounce(now) {
    const t = (now-start)/1000;
    if (reduced.matches || t >= .85) return draw(200,40);
    const decay = Math.exp(-6*t);
    draw(200+(x-200)*decay,40+(y-40 || 18)*decay*Math.cos(45*t));
    frame = requestAnimationFrame(bounce);
  }
  bounce(start);
  audio ??= new AudioContext();
  audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = [196,220,261.63,293.66,329.63,392][Math.floor(x*6/400)];
  const now = audio.currentTime;
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(.12,now+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,now+.9);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(now+.91);
}

band.addEventListener('pointerdown', event => {
  if (event.button !== 0 || pointer !== undefined) return;
  cancelAnimationFrame(frame);
  pointer = event.pointerId;
  band.setPointerCapture(pointer);
  stretch(event);
});
band.addEventListener('pointermove',stretch);
band.addEventListener('pointerup', event => {
  if (pointer !== event.pointerId) return;
  pointer = undefined;
  play();
});
band.addEventListener('lostpointercapture', event => {
  if (pointer === event.pointerId) {
    pointer = undefined;
    draw(200,40);
  }
});
band.addEventListener('click', event => {
  if (!event.detail) {
    x = 200;
    y = 58;
    play();
  }
});
band.hidden = !window.AudioContext;
