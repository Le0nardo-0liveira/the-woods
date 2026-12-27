// Cada projeto é uma árvore que cresce com o progresso (0 a 1). Tudo é desenhado aqui, em SVG.
import { html } from './base.js?v=8b543fc05c';

export const ESPECIES = { pinheiro: 'Pinheiro', ipe: 'Ipê', araucaria: 'Araucária' };

const circulos = (lista, classe) => lista.map(([x, y, r]) => html`<circle class="${classe}" cx="${x}" cy="${y}" r="${r}"/>`);

const desenhos = {
  pinheiro(p) {
    const n = 2 + Math.round(p * 3);
    const camadas = Array.from({ length: n }, (_, i) => {
      const topo = 100 - (n - i) * 17, w = 14 + (n - i - 1) * -2.4 + n * 2.6, base = topo + 29;
      return html`<path class="copa1" d="M50 ${topo - 6}Q${50 - w * 0.4} ${topo + 12} ${50 - w} ${base}Q50 ${base + 7} ${50 + w} ${base}Q${50 + w * 0.4} ${topo + 12} 50 ${topo - 6}z"/>
        <path class="copa2" d="M50 ${topo - 6}Q${50 + w * 0.4} ${topo + 12} ${50 + w} ${base}Q${50 + w / 2} ${base + 5} 52 ${base + 3.5}Q58 ${topo + 14} 50 ${topo - 6}z"/>`;
    }).reverse();
    return html`<path class="tronco" d="M47 96h6v18h-6z"/>${camadas}`;
  },
  ipe() {
    const copa = [[50, 40, 22], [30, 50, 15], [70, 50, 15], [38, 30, 14], [63, 29, 13]];
    return html`<path class="tronco" d="M46 114q3-20 1-32L33 62l3-2 13 14 1-20h3l1 21 12-15 3 2-14 20q-2 14 1 32z"/>
      ${circulos(copa, 'flor2')}${circulos(copa.map(([x, y, r]) => [x - 2.5, y - 3, r * 0.84]), 'flor1')}
      ${circulos([[28, 113, 1.8], [38, 115, 1.5], [63, 114, 1.8], [73, 113, 1.4]], 'flor1')}`;
  },
  araucaria() {
    const galho = (y, w) => html`<path class="galho" d="M50 ${y + 9}Q${50 - w * 0.6} ${y + 9} ${50 - w} ${y}M50 ${y + 9}Q${50 + w * 0.6} ${y + 9} ${50 + w} ${y}"/>
      ${[-1, -0.6, 0.6, 1].map((k) => html`<ellipse class="${k > 0 ? 'copa2' : 'copa1'}" cx="${50 + w * k}" cy="${y - 1 + (1 - Math.abs(k)) * 9}" rx="9.5" ry="5.5"/>`)}`;
    return html`<path class="tronco" d="M47 114l1.6-88h2.8l1.6 88z"/>${galho(52, 21)}${galho(37, 31)}${galho(22, 37)}
      <ellipse class="copa2" cx="50" cy="19" rx="26" ry="7"/><ellipse class="copa1" cx="47" cy="16.5" rx="23" ry="6"/>`;
  },
};
const broto = html`<path class="galho" d="M50 114V100"/><path class="copa1" d="M50 103q-13 1-14-11 13-1 14 11z"/><path class="copa2" d="M50 101q12 0 13-12-13 0-13 12z"/>`;

export function arvore(especie, p, classe = '') {
  const escala = p <= 0 ? 1 : 0.5 + 0.5 * p;
  return html`<svg class="arvore ${classe}" viewBox="0 0 100 120" aria-hidden="true">
    <ellipse class="sombra" cx="54" cy="114" rx="${10 + 20 * escala * (p > 0)}" ry="3.2"/>
    <g transform="translate(50 114) scale(${escala}) translate(-50 -114)">${p <= 0 ? broto : (desenhos[especie] ?? desenhos.pinheiro)(p)}</g></svg>`;
}

// Mata em camadas para a tela de entrada: longe é claro, perto é escuro.
export function mata() {
  let semente = 7;
  const sorteio = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const pinho = (x, y, h) => {
    const w = h * 0.24;
    let d = `M${x} ${y - h}`;
    for (let i = 1; i <= 4; i++) d += `L${x + (w * i) / 4} ${y - h + (h * i) / 4.4}l${-w * 0.13} ${-h * 0.03}`;
    d += `L${x + w} ${y + 60}H${x - w}`;
    for (let i = 4; i >= 1; i--) d += `L${x - (w * i) / 4 + w * 0.13} ${y - h + (h * i) / 4.4 - h * 0.03}l${-w * 0.13} ${h * 0.03}`;
    return `${d}z`;
  };
  const camadas = [[560, 150, 15, 46], [660, 220, 12, 66], [780, 320, 9, 92], [930, 470, 6, 150]].map(([y, h, n, passo], c) => {
    const d = Array.from({ length: n + 2 }, (_, i) => pinho(i * passo - 20 + sorteio() * passo * 0.6, y + sorteio() * 30, h * (0.7 + sorteio() * 0.5))).join('');
    return html`<path class="mata${c}" d="${d}M0 ${y - h * 0.16}Q400 ${y - h * 0.24} 800 ${y - h * 0.14}V1000H0z"/>`;
  });
  return html`<svg class="mata" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="ceu0"/><stop offset=".62" class="ceu1"/></linearGradient></defs>
    <path fill="url(#ceu)" d="M0 0h800v1000H0z"/><circle class="sol" cx="560" cy="330" r="82"/>${camadas}</svg>`;
}
