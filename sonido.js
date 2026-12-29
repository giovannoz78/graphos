// una nota de vidrio por cada gajo que toca la luz
export function crearSonido() {
  let c, m, n = -1, cen = false, viento;
  const N = [293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5, 1174.66, 1396.91];
  const copa = (f, v, d) => { for (const [k, a, q] of [[1, 1, 1], [2.003, .42, .7], [2.76, .30, .45], [5.4, .13, .22]]) { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + .02; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .035); g.gain.exponentialRampToValueAtTime(.0004, t + d * q); o.connect(g).connect(m); o.start(t); o.stop(t + d * q + .1); } };
  return {
    iniciar() {
      if (c) return c.resume(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
      c = new (window.AudioContext || window.webkitAudioContext)(); c.resume(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; m = c.createGain(); m.gain.value = .9; m.connect(k).connect(c.destination);
      const R = c.createConvolver(), L = c.sampleRate * 3.2 | 0, b = c.createBuffer(2, L, c.sampleRate); for (let h = 0; h < 2; h++) { const d = b.getChannelData(h); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); } R.buffer = b; const w = c.createGain(); w.gain.value = .45; m.connect(R).connect(w).connect(k);
      const s = c.createBufferSource(), B = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), D = B.getChannelData(0); let y = 0; for (let i = 0; i < D.length; i++) { y = y * .985 + (Math.random() * 2 - 1) * .05; D[i] = y; } s.buffer = B; s.loop = true; viento = c.createGain(); viento.gain.value = 0; s.connect(viento).connect(k); s.start();
    },
    seguir(ve, U) {
      if (!c) return; if (c.state !== 'running') { c.resume(); return; }
      viento.gain.setTargetAtTime(ve ? .22 * U.uN.value : 0, c.currentTime, .4); if (!ve) return;
      const s = U.uS.value, q = s <= .001 ? -1 : Math.min(11, Math.floor(s * 12)); if (q > n) copa(N[q], .30, 5.5); n = q;
      if (U.uC.value > .12 && !cen) { cen = true; [146.83, 220, 293.66, 440, 698.46].forEach((f, i) => setTimeout(() => copa(f, .24, 9), i * 420)); } if (U.uC.value < .01) cen = false;
    }
  };
}
