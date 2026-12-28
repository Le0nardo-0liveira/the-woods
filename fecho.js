// A animação da senha e do código: as duas cápsulas se juntam para conferir e, se der certo, dobram até virar um "certo".
import { tocar } from './som.js?v=e84be33152';

const NS = 'http://www.w3.org/2000/svg';
const parado = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const entre = (a, b, k) => a + (b - a) * k;
const fatia = (t, de, ate) => Math.min(1, Math.max(0, (t - de) / (ate - de)));
const suave = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
const criar = (tipo, attrs) => { const e = document.createElementNS(NS, tipo); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

// Junta as cápsulas enquanto o pedido vai e volta. Resposta rápida demais espera o movimento, para ele não piscar.
// Devolve { pronto }: a promessa de que o "certo" terminou de aparecer.
export async function conferir(form, pedido) {
  const caixa = form.querySelector('.codigo');
  caixa.classList.remove('errou');
  caixa.classList.add('junta');
  tocar('junta');
  const [r] = await Promise.allSettled([pedido(), dormir(parado() ? 0 : 750)]);
  caixa.classList.remove('junta');
  if (r.status === 'rejected') throw r.reason;
  tocar('certo');
  return { pronto: parado() || !caixa.isConnected ? Promise.resolve() : dobrar(caixa) };
}

// Ângulos em graus e tamanhos em pixels do "certo" final.
const FIM = { esq: 45, dir: 53, curto: 44, longo: 92, grosso: 11, desce: 28 };
async function dobrar(caixa) {
  const area = caixa.querySelector('.capsulas').getBoundingClientRect();
  const w = area.width, h = area.height, raio = h / 2, meio = w / 2, reto = meio - raio;
  const svg = criar('svg', { class: 'dobra', viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true' });
  const tinta = criar('path', { class: 'tinta', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const verde = criar('path', { class: 'verde', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-width': FIM.grosso + 0.6 });
  const aro = criar('circle', { class: 'aro', fill: 'none', 'stroke-width': 1.5, r: 0 });
  const ponto = criar('circle', { class: 'ponto-certo', r: 3 });
  svg.append(aro, tinta);
  // Cada letra guarda a distância até a ponta do seu lado. O braço encurta, e a dobra engole as de dentro.
  const letras = caixa.classList.contains('longo') ? [] : [...caixa.querySelectorAll('.capsulas em')].map((em) => {
    const r = em.getBoundingClientRect(), x = r.x + r.width / 2 - area.x, lado = x < meio ? -1 : 1, oculta = em.classList.contains('oculta');
    const e = oculta ? criar('circle', { r: 6 }) : criar('text', { 'text-anchor': 'middle', dy: '.35em' });
    if (!oculta) e.textContent = em.textContent;
    e.setAttribute('class', 'letra');
    svg.append(e);
    return { e, lado, longe: lado < 0 ? x - raio : w - raio - x };
  });
  svg.append(verde, ponto);
  caixa.append(svg);
  caixa.classList.add('certo');
  const titulo = caixa.closest('.porta').querySelector('h1');
  titulo.style.minHeight = `${titulo.offsetHeight}px`; // título menor não encolhe o cartão no meio do movimento

  const desenhar = (ms) => {
    const dobra = suave(fatia(ms, 60, 520)), encolhe = suave(fatia(ms, 180, 640)), afina = suave(fatia(ms, 430, 680));
    const px = entre(meio, meio - 12, encolhe), py = entre(raio, raio + FIM.desce, dobra);
    const braco = (lado) => {
      const g = (dobra * (lado < 0 ? FIM.esq : FIM.dir) * Math.PI) / 180, n = entre(reto, lado < 0 ? FIM.curto : FIM.longo, encolhe);
      return { n, ux: lado * Math.cos(g), uy: -Math.sin(g), giro: (-lado * g * 180) / Math.PI };
    };
    const e = braco(-1), d = braco(1);
    const linha = (k) => `M${px + e.ux * e.n * Math.min(1, k * 2.1)} ${py + e.uy * e.n * Math.min(1, k * 2.1)}L${px} ${py}L${px + d.ux * d.n * k} ${py + d.uy * d.n * k}`;
    tinta.setAttribute('d', linha(1));
    tinta.setAttribute('stroke-width', entre(h, FIM.grosso, afina));
    for (const l of letras) {
      const b = l.lado < 0 ? e : d, s = b.n - l.longe;
      l.e.setAttribute('transform', `translate(${px + b.ux * s} ${py + b.uy * s}) rotate(${b.giro})`);
      l.e.setAttribute('opacity', Math.min(fatia(s, 8, 26), 1 - fatia(ms, 430, 540)));
    }
    ponto.setAttribute('cx', px); ponto.setAttribute('cy', py); ponto.setAttribute('r', entre(3, FIM.grosso / 2, afina));
    const pinta = suave(fatia(ms, 640, 1000));
    verde.setAttribute('d', linha(pinta)); verde.setAttribute('opacity', pinta ? 1 : 0);
    const abre = fatia(ms, 960, 1300);
    aro.setAttribute('cx', px + 14); aro.setAttribute('cy', raio - 8); aro.setAttribute('r', entre(38, 74, 1 - (1 - abre) ** 3)); aro.setAttribute('opacity', abre ? (1 - abre) * 0.6 : 0);
    if (ms > 640 && titulo.textContent !== 'Tudo certo') titulo.textContent = 'Tudo certo';
  };
  desenhar(0);
  // Com a página escondida o navegador não desenha: o tempo limite garante que a entrada continua.
  await Promise.race([dormir(1700), new Promise((fim) => {
    const inicio = performance.now();
    const passo = (t) => { const ms = Math.max(0, t - inicio); desenhar(ms); if (ms < 1300) requestAnimationFrame(passo); else fim(); };
    requestAnimationFrame(passo);
  })]);
}
