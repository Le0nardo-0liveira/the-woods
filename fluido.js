// Menu que flui: ao trocar de aba, a marca estica, solta uma gota e se funde na aba nova.
// São duas formas simples, a cabeça e a gota. O filtro #gosma (index.html) junta as bordas quando elas se tocam.
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const caixa = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
const estilo = (c) => ({ left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
const achar = () => document.querySelector('.lado nav');

// Guarda onde tudo estava antes de a tela ser redesenhada.
export function medir() {
  const nav = achar();
  const ativa = nav?.querySelector('[data-ativa]');
  return ativa && { aba: ativa.dataset.aba, marca: caixa(ativa), abas: Object.fromEntries([...nav.querySelectorAll('[data-aba]')].map((a) => [a.dataset.aba, caixa(a)])) };
}

export function fluir(antes) {
  const nav = achar();
  const ativa = nav?.querySelector('[data-ativa]');
  if (!ativa) return;
  const [cabeca, gota] = nav.querySelectorAll('.gotas i');
  const fim = caixa(ativa);
  Object.assign(cabeca.style, estilo(fim));
  if (!antes || antes.aba === ativa.dataset.aba || !antes.abas[ativa.dataset.aba] || calmo.matches) return;

  const gotas = cabeca.parentNode;
  const velha = caixa(nav.querySelector(`[data-aba="${antes.aba}"]`));
  const emPe = Math.abs(fim.y - velha.y) > Math.abs(fim.x - velha.x);
  // A gota: sai do tamanho da marca antiga, vira um círculo na aba antiga e corre para dentro da nova.
  const d = Math.min(velha.h, fim.h) * 0.82;
  const bola = (cx, cy, t) => ({ x: cx - t / 2, y: cy - t / 2, w: t, h: t });
  const centro = (c) => [c.x + c.w / 2, c.y + c.h / 2];
  const [vx, vy] = emPe ? [velha.x + d, centro(velha)[1]] : centro(velha);
  const borda = emPe ? [vx, fim.y + (fim.y > velha.y ? d / 3 : fim.h - d / 3)] : [fim.x + (fim.x > velha.x ? d / 2 : fim.w - d / 2), centro(fim)[1]];

  gotas.classList.add('fluindo');
  cabeca.animate([estilo(antes.marca), estilo(fim)], { duration: 460, easing: 'cubic-bezier(.34, 1.28, .5, 1)' });
  gota.animate([
    { ...estilo(antes.marca), opacity: 1, easing: 'cubic-bezier(.5, 0, .7, .6)' },
    { ...estilo(bola(vx, vy, d)), opacity: 1, offset: 0.42, easing: 'cubic-bezier(.4, 0, .3, 1)' },
    { ...estilo(bola(...borda, d * 0.6)), opacity: 1 },
  ], { duration: 520 }).finished.catch(() => {}).then(() => gotas.classList.remove('fluindo'));

  for (const a of nav.querySelectorAll('[data-aba]')) {
    const de = antes.abas[a.dataset.aba], para = caixa(a);
    if (de && (de.x !== para.x || de.y !== para.y)) a.animate([{ transform: `translate(${de.x - para.x}px, ${de.y - para.y}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3, 1.1, .5, 1)' });
  }
  // O ícone que ficou para trás segue escuro enquanto a cor ainda passa por ele.
  if (!emPe) nav.querySelector(`[data-aba="${antes.aba}"]`).animate([{ color: '#14200c' }, { color: '#14200c', offset: 0.6 }, {}], { duration: 460 });
  if (!emPe) ativa.querySelector('span').animate([{ opacity: 0, filter: 'blur(5px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 260, delay: 150, fill: 'backwards', easing: 'ease-out' });
}
addEventListener('resize', () => fluir());
document.fonts?.ready.then(() => fluir());
