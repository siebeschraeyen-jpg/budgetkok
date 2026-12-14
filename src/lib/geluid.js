// Een korte melding als een kooktimer afloopt. De browser laat geluid pas toe na een tik, dus klaarzetten bij het starten.
let ctx;
export function geluidKlaar() { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); } catch { /* geen geluid op dit toestel */ } }
export function alarm() {
  navigator.vibrate?.([300, 150, 300, 150, 300]);
  if (!ctx) return;
  for (let i = 0; i < 6; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.28 + (i > 2 ? 0.4 : 0);
    o.frequency.value = i % 3 === 2 ? 1175 : 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.25);
  }
}
