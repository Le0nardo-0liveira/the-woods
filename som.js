// Sons curtos da senha e do código, feitos na hora pelo navegador: nenhum arquivo para baixar.
// Cada som recebe o contexto, a saída e o momento de começar.
const nota = (c, saida, t, { de, ate = de, dura, volume, tipo = 'sine', ataque = 0.004 }) => {
  const o = c.createOscillator(), g = c.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(ate, t + dura);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g).connect(saida);
  o.start(t);
  o.stop(t + dura + 0.02);
};
// Sopro: ruído filtrado que sobe ou desce.
const sopro = (c, saida, t, { de, ate, dura, volume }) => {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dura), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b;
  f.type = 'bandpass';
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(de, t);
  f.frequency.exponentialRampToValueAtTime(ate, t + dura);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + dura * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  s.connect(f).connect(g).connect(saida);
  s.start(t);
};
export const SONS = {
  // O mesmo som para todas as letras: não entrega a senha.
  tecla: (c, s, t) => nota(c, s, t, { de: 1150, ate: 760, dura: 0.045, volume: 0.1, tipo: 'triangle', ataque: 0.002 }),
  apaga: (c, s, t) => nota(c, s, t, { de: 620, ate: 430, dura: 0.05, volume: 0.08, tipo: 'triangle', ataque: 0.002 }),
  cheia: (c, s, t) => { sopro(c, s, t, { de: 500, ate: 1500, dura: 0.2, volume: 0.09 }); nota(c, s, t + 0.12, { de: 250, ate: 165, dura: 0.13, volume: 0.22 }); },
  junta: (c, s, t) => { nota(c, s, t + 0.15, { de: 190, ate: 120, dura: 0.16, volume: 0.28 }); nota(c, s, t + 0.15, { de: 1500, ate: 900, dura: 0.03, volume: 0.05, tipo: 'triangle', ataque: 0.002 }); },
  erro: (c, s, t) => { nota(c, s, t, { de: 311, ate: 300, dura: 0.15, volume: 0.17, tipo: 'triangle' }); nota(c, s, t + 0.14, { de: 233, ate: 215, dura: 0.26, volume: 0.17, tipo: 'triangle' }); },
  // A dobra sopra, e o "certo" toca quando começa a ficar verde.
  certo: (c, s, t) => { sopro(c, s, t + 0.08, { de: 400, ate: 2200, dura: 0.5, volume: 0.08 }); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { const q = t + 0.64 + i * 0.085; nota(c, s, q, { de: f, dura: 0.55, volume: 0.13 }); nota(c, s, q, { de: f * 2, dura: 0.3, volume: 0.03 }); }); },
};

let ctx = null;
// O navegador só libera som depois de um toque. Se ainda não liberou, fica em silêncio, sem guardar sons para depois.
export function tocar(nome) {
  try {
    ctx ??= new AudioContext({ latencyHint: 'interactive' });
    const agora = () => SONS[nome](ctx, ctx.destination, ctx.currentTime + 0.005);
    if (ctx.state === 'running') agora();
    else { const pedido = performance.now(); ctx.resume().then(() => { if (performance.now() - pedido < 150) agora(); }).catch(() => {}); }
  } catch {}
}
