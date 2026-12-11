const band = document.querySelector('.string');
const line = band.querySelector('path');
const pick = band.querySelector('#pick');
const portrait = document.querySelector('.hero img');
const notes = [196, 220, 261.63, 293.66, 329.63, 392];
let pulse;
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

function lightPortrait(note, strength) {
  pulse?.cancel();
  if (reduced.matches) return;
  const hue = note * 18 - 24;
  const glow = amount => ({
    filter: `brightness(${1 + amount * .55}) saturate(${1 + amount * .8}) hue-rotate(${hue * amount}deg)`
  });
  pulse = portrait.animate([
    glow(0), { ...glow(strength), offset: .08 },
    { ...glow(.18), offset: .32 }, { ...glow(strength * .48), offset: .46 }, glow(0)
  ], { duration: 950 - 60 * note, easing: 'ease-out' });
}

function play() {
  cancelAnimationFrame(frame);
  const note = Math.floor(x * notes.length / 400);
  const amplitude = Math.sign(y - 40 || 1) * Math.max(24, Math.abs(y - 40));
  lightPortrait(note, Math.abs(amplitude) / 36);
  const start = performance.now();
  function bounce(now) {
    const t = (now-start)/1000;
    if (reduced.matches || t >= 1.35) return draw(200,40);
    const px = 200 + (x - 200) * Math.exp(-6*t);
    const phase = (38 + note * 3) * t;
    const envelope = amplitude * Math.exp(-3.3*t);
    const py = 40 + envelope * Math.cos(phase);
    const ripple = envelope * .55 * Math.sin(phase * 2);
    pick.setAttribute('cx', px);
    pick.setAttribute('cy', py);
    line.setAttribute('d', `M5 40 C${px*.5} ${40+ripple} ${px*.65} ${py} ${px} ${py}
      C${px+(395-px)*.35} ${py} ${px+(395-px)*.5} ${40-ripple} 395 40`);
    frame = requestAnimationFrame(bounce);
  }
  bounce(start);
  audio ??= new AudioContext();
  audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.frequency.value = notes[note];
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
