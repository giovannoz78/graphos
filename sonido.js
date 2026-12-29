// crepitar de hoguera y pulso de pixel, generados en el momento
export function crearSonido() {
  let C, sal, fue, pul, sig = 0, prox = 0;
  const ruido = s => { const b = C.createBuffer(1, C.sampleRate * s, C.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; } return b; };
  let corto;
  return {
    iniciar() {
      C = new (window.AudioContext || window.webkitAudioContext)(); C.resume(); sal = C.createGain(); sal.gain.value = 0; sal.connect(C.destination);
      fue = C.createGain(); fue.gain.value = 0; fue.connect(sal); pul = C.createGain(); pul.gain.value = 0; pul.connect(sal);
      const n = C.createBufferSource(); n.buffer = ruido(6); n.loop = true; const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; const g = C.createGain(); g.gain.value = .55; const o = C.createOscillator(), og = C.createGain(); o.frequency.value = .37; og.gain.value = .16; o.connect(og).connect(g.gain); o.start(); n.connect(f).connect(g).connect(fue); n.start();
      corto = C.createBuffer(1, C.sampleRate * .05, C.sampleRate); const d = corto.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (C.sampleRate * .006));
    },
    seguir(ver, U) {
      if (!C) return; const t = C.currentTime; sal.gain.setTargetAtTime(ver ? .9 : 0, t, .25); if (!ver) return;
      const calor = U.uTem.value, px = Math.max(0, U.uFrio.value) * (1 - calor); fue.gain.setTargetAtTime(U.uG.value * (.95 - .62 * px), t, .3); pul.gain.setTargetAtTime(px * .16, t, .4);
      if (t > prox) {                                        // chasquidos: nunca iguales
        prox = t + .03 + Math.random() ** 3 * .55; const s = C.createBufferSource(); s.buffer = corto; s.playbackRate.value = .5 + Math.random() * 1.6; const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 900 + Math.random() * 3600; b.Q.value = 1.2; const g = C.createGain(); g.gain.value = .10 + Math.random() ** 4 * .9; s.connect(b).connect(g).connect(fue); s.start();
      }
      if (sig < t) sig = t + .05;                            // pulso: siempre exacto
      while (sig < t + .12) { const o = C.createOscillator(), g = C.createGain(); o.type = 'sine'; o.frequency.value = 523.25; g.gain.setValueAtTime(0, sig); g.gain.linearRampToValueAtTime(.7, sig + .004); g.gain.exponentialRampToValueAtTime(.001, sig + .11); o.connect(g).connect(pul); o.start(sig); o.stop(sig + .13); sig += .5; }
    }
  };
}
