// Menu que flui: ao trocar de aba ou de filtro, a marca corre até o lugar novo.
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const caixa = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
const estilo = (c) => ({ left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
const achar = () => document.querySelector('.lado nav');
const trocas = () => [...document.querySelectorAll('.troca')].map((el) => [el, el.getAttribute('aria-label'), el.querySelector('[aria-pressed=true]')]);
const posicao = (b) => [...b.parentNode.querySelectorAll('button')].indexOf(b);

// Guarda onde tudo estava antes de a tela ser redesenhada.
export function medir() {
  return { menu: medirMenu(), trocas: Object.fromEntries(trocas().filter(([, , b]) => b).map(([, nome, b]) => [nome, posicao(b)])) };
}
export function fluir(antes) {
  fluirMenu(antes?.menu);
  if (antes && !calmo.matches) fluirTrocas(antes.trocas);
}

function medirMenu() {
  const nav = achar();
  const ativa = nav?.querySelector('[data-ativa]');
  return ativa && { aba: ativa.dataset.aba, marca: caixa(ativa), abas: Object.fromEntries([...nav.querySelectorAll('[data-aba]')].map((a) => [a.dataset.aba, caixa(a)])) };
}

// Botões de escolha (Para mim / Que eu fiz / Do time): a marca corre do botão antigo para o novo.
function fluirTrocas(antes) {
  for (const [el, nome, b] of trocas()) {
    const velho = el.querySelectorAll('button')[antes[nome]];
    if (!b || !velho || velho === b) continue;
    const gotas = document.createElement('div');
    gotas.className = 'gotas';
    gotas.setAttribute('aria-hidden', 'true');
    gotas.append(document.createElement('i'));
    el.prepend(gotas);
    el.classList.add('correndo');
    Object.assign(gotas.firstChild.style, estilo(caixa(b)));
    // Texto legível enquanto a marca passa por baixo dele.
    velho.animate([{ color: 'var(--tinta)' }, { color: 'var(--tinta)', offset: 0.6 }, {}], { duration: 260 });
    b.animate([{}, { color: 'var(--tinta)', offset: 0.2 }, { color: 'var(--tinta)', offset: 0.6 }, {}], { duration: 460 });
    deslizar(gotas.firstChild, caixa(velho), caixa(b)).then(() => { gotas.remove(); el.classList.remove('correndo'); });
  }
}

// A marca desliza de um lugar para o outro. Devolve a promessa do fim.
// Só usa transform e opacity: a placa de vídeo anima sozinha, sem o celular refazer a página a cada quadro.
function deslizar(cabeca, partida, fim, { tempo = 340, cor = true } = {}) {
  const de = `translate(${partida.x - fim.x}px, ${partida.y - fim.y}px) scale(${partida.w / fim.w}, ${partida.h / fim.h})`;
  const partes = [cabeca.animate([{ transform: de }, { transform: 'none' }], { duration: tempo, easing: 'cubic-bezier(.34, 1.28, .5, 1)' })];
  if (cor) partes.push(cabeca.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 460, pseudoElement: '::after' }));
  return Promise.all(partes.map((a) => a.finished)).catch(() => {});
}

function fluirMenu(antes) {
  const nav = achar();
  const ativa = nav?.querySelector('[data-ativa]');
  if (!ativa) return;
  const cabeca = nav.querySelector('.gotas i');
  const fim = caixa(ativa);
  Object.assign(cabeca.style, estilo(fim));
  if (!antes || antes.aba === ativa.dataset.aba || !antes.abas[ativa.dataset.aba] || calmo.matches) return;

  const velha = caixa(nav.querySelector(`[data-aba="${antes.aba}"]`));
  const emPe = Math.abs(fim.y - velha.y) > Math.abs(fim.x - velha.x);
  // No computador a marca é neutra: fica lilás enquanto corre, para o movimento aparecer. No celular ela já é colorida.
  deslizar(cabeca, antes.marca, fim, emPe ? {} : { tempo: 460, cor: false });

  for (const a of nav.querySelectorAll('[data-aba]')) {
    const de = antes.abas[a.dataset.aba], para = caixa(a);
    if (de && (de.x !== para.x || de.y !== para.y)) a.animate([{ transform: `translate(${de.x - para.x}px, ${de.y - para.y}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3, 1.1, .5, 1)' });
  }
  // O ícone que ficou para trás segue escuro enquanto a cor ainda passa por ele.
  if (!emPe) nav.querySelector(`[data-aba="${antes.aba}"]`).animate([{ color: 'var(--tinta)' }, { color: 'var(--tinta)', offset: 0.4 }, {}], { duration: 220 });
  if (!emPe) for (const e of ativa.querySelectorAll('span, .conta')) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 150, fill: 'backwards', easing: 'ease-out' });
}
addEventListener('resize', () => fluir());
document.fonts?.ready.then(() => fluir());
