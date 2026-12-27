// Menu que flui: ao trocar de aba, a marca corre até a aba nova. No menu de baixo do celular, ela também solta uma gota.
// Lá são duas formas simples, a cabeça e a gota. O filtro #gosma (index.html) junta as bordas quando elas se tocam.
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const caixa = (el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
const estilo = (c) => ({ left: `${c.x}px`, top: `${c.y}px`, width: `${c.w}px`, height: `${c.h}px` });
const achar = () => document.querySelector('.lado nav');
// No computador a marca é cinza sobre preto: ela fica verde enquanto corre, para o movimento aparecer, e volta ao cinza.
const VERDE = '#1b8550';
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
    // Texto legível enquanto o verde passa por baixo dele.
    velho.animate([{ color: 'var(--tinta)' }, { color: 'var(--tinta)', offset: 0.6 }, {}], { duration: 260 });
    b.animate([{}, { color: '#fff', offset: 0.2 }, { color: '#fff', offset: 0.6 }, {}], { duration: 460 });
    deslizar(gotas.firstChild, caixa(velho), caixa(b)).then(() => { gotas.remove(); el.classList.remove('correndo'); });
  }
}

// Menu lateral e filtros: só a marca desliza, sem gota. Devolve a promessa do fim.
function deslizar(cabeca, partida, fim) {
  cabeca.animate([estilo(partida), estilo(fim)], { duration: 340, easing: 'cubic-bezier(.34, 1.28, .5, 1)' });
  cabeca.animate([{}, { backgroundColor: VERDE, offset: 0.2 }, { backgroundColor: VERDE, offset: 0.6 }, {}], { duration: 460 });
  return Promise.all(cabeca.getAnimations().map((a) => a.finished)).catch(() => {});
}

// Menu de baixo do celular: a marca corre e solta uma gota, que se funde na aba nova.
function pingar(gotas, partida, velha, fim) {
  const [cabeca, gota] = gotas.children;
  // A gota: sai do tamanho da marca antiga, vira um círculo na aba antiga e corre para dentro da nova.
  const d = Math.min(velha.h, fim.h) * 0.82;
  const bola = (cx, cy, t) => ({ x: cx - t / 2, y: cy - t / 2, w: t, h: t });
  const centro = (c) => [c.x + c.w / 2, c.y + c.h / 2];
  const borda = [fim.x + (fim.x > velha.x ? d / 2 : fim.w - d / 2), centro(fim)[1]];

  gotas.classList.add('fluindo');
  cabeca.animate([estilo(partida), estilo(fim)], { duration: 460, easing: 'cubic-bezier(.34, 1.28, .5, 1)' });
  gota.animate([
    { ...estilo(partida), opacity: 1, easing: 'cubic-bezier(.5, 0, .7, .6)' },
    { ...estilo(bola(...centro(velha), d)), opacity: 1, offset: 0.42, easing: 'cubic-bezier(.4, 0, .3, 1)' },
    { ...estilo(bola(...borda, d * 0.6)), opacity: 1 },
  ], { duration: 520 }).finished.catch(() => {}).then(() => gotas.classList.remove('fluindo'));
}

function fluirMenu(antes) {
  const nav = achar();
  const ativa = nav?.querySelector('[data-ativa]');
  if (!ativa) return;
  const [cabeca] = nav.querySelectorAll('.gotas i');
  const fim = caixa(ativa);
  Object.assign(cabeca.style, estilo(fim));
  if (!antes || antes.aba === ativa.dataset.aba || !antes.abas[ativa.dataset.aba] || calmo.matches) return;

  const gotas = cabeca.parentNode;
  const velha = caixa(nav.querySelector(`[data-aba="${antes.aba}"]`));
  const emPe = Math.abs(fim.y - velha.y) > Math.abs(fim.x - velha.x);
  if (emPe) deslizar(cabeca, antes.marca, fim); else pingar(gotas, antes.marca, velha, fim);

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
