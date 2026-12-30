// Informações do cliente para fazer o site: a janela de perguntas e a aba "Cliente" do projeto.
import { S, html, formatar, projeto } from './base.js?v=0ad80fefbb';
import { ESPECIES } from './arvores.js?v=0ad80fefbb';
import { abrir, topo } from './dialogos.js?v=0ad80fefbb';

// [campo, pergunta, exemplo]. As mesmas chaves estão em regras.js. Só a primeira resposta é obrigatória.
const PARTES = [
  ['A empresa', [
    ['faz', 'O que a empresa faz?', 'Padaria artesanal com entrega no bairro'],
    ['publico', 'Para quem ela vende?', 'Famílias e escritórios da região'],
    ['diferencial', 'Por que escolhem ela, e não outra?', 'Fermentação natural, pão quente até as 20h'],
  ]],
  ['O site', [
    ['servicos', 'Quais produtos ou serviços vão aparecer?', 'Pães, bolos por encomenda, café da manhã'],
    ['acao', 'O que o visitante deve fazer no site?', 'Chamar no WhatsApp e pedir orçamento'],
    ['visual', 'Cores, estilo e sites de que gosta', 'Verde e bege, simples. Gosta de https://…'],
  ]],
  ['Material e prazo', [
    ['contatos', 'Contatos que vão aparecer no site', 'WhatsApp, Instagram e e-mail da empresa'],
    ['local', 'Endereço e horário', 'Rua, bairro, cidade. Segunda a sábado, 7h às 20h'],
    ['material', 'Onde estão a logo, as fotos e os textos?', 'Link da pasta, ou o que falta o cliente mandar'],
    ['obs', 'Mais alguma coisa combinada?', 'Opcional'],
  ]],
];
const CAMPOS = PARTES.flatMap(([, c]) => c);

export const projetoDaVenda = (n) => S.projetos.find((p) => p.negocio === n.id);

// O que foi escrito fica guardado se a janela fechar sem querer.
const rascunhos = new Map();
const chaveDe = (f) => (f.dataset.id ? `p${f.dataset.id}` : `v${f.dataset.negocio}`);
export const guardar = (f) => rascunhos.set(chaveDe(f), Object.fromEntries(new FormData(f)));
export const esquecer = (f) => rascunhos.delete(chaveDe(f));

function janela(titulo, attrs, v, antes, porPartes, botao) {
  const pergunta = ([k, t, ex]) => html`<label>${t}<textarea name="${k}" rows="2" maxlength="2000" placeholder="${ex}" ${k === 'faz' && 'required'} ${k === 'faz' && matchMedia('(hover: hover)').matches && 'autofocus'}>${v[k]}</textarea></label>`;
  abrir(html`<form class="janela ficha" data-f="ficha" data-passo="${porPartes ? 0 : ''}" ${attrs}>${topo(titulo)}
    ${porPartes && html`<div class="passos-ficha"><p aria-live="polite"></p><div aria-hidden="true">${PARTES.map(() => html`<i></i>`)}</div></div>`}
    ${PARTES.map(([nome, campos], i) => html`<fieldset data-parte="${nome}"><legend class="${porPartes && 'so-leitor'}">${nome}</legend>${i === 0 && antes}${i === 0 && porPartes && html`<p class="nota">Só a primeira pergunta é obrigatória. O resto dá para completar depois, no projeto.</p>`}${campos.map(pergunta)}${i === 2 && html`<label>Prazo combinado com o cliente<input type="date" name="prazo" value="${v.prazo}"></label>`}</fieldset>`)}
    <p class="erro" role="alert"></p><footer><button type="button" class="botao" data-a="fichaVoltar">Voltar</button><span class="cresce"></span><button type="button" class="botao" data-a="fechar">${porPartes ? 'Preencher depois' : 'Cancelar'}</button><button class="botao forte" data-final="${botao}">${botao}</button></footer></form>`);
  if (porPartes) irPara(document.querySelector('form.ficha'), 0);
}
function irPara(f, passo) {
  f.dataset.passo = passo;
  const partes = [...f.querySelectorAll('fieldset')], fim = passo === partes.length - 1;
  partes.forEach((p, i) => { p.hidden = i !== passo; });
  f.querySelectorAll('.passos-ficha i').forEach((x, i) => x.classList.toggle('cheio', i <= passo));
  f.querySelector('.passos-ficha p').textContent = `${passo + 1} de ${partes.length}: ${partes[passo].dataset.parte}`;
  f.querySelector('[data-a=fichaVoltar]').hidden = passo === 0;
  f.querySelector('[data-a=fechar].botao').hidden = passo > 0;
  const b = f.querySelector('footer .forte');
  b.textContent = fim ? b.dataset.final : 'Continuar';
  f.closest('dialog').scrollTop = 0;
}
// Devolve true enquanto ainda há perguntas pela frente.
export function avancar(f) {
  if (f.dataset.passo === '' || Number(f.dataset.passo) >= PARTES.length - 1) return false;
  irPara(f, Number(f.dataset.passo) + 1);
  f.querySelector('fieldset:not([hidden]) textarea').focus();
  return true;
}
export const voltar = (f) => irPara(f, Number(f.dataset.passo) - 1);

export function janelaIniciar(n) {
  const c = S.contatos.find((x) => x.id === n.contato), cliente = c ? c.empresa || c.nome : '';
  const v = { nome: (cliente && cliente !== n.titulo ? `${n.titulo}: ${cliente}` : n.titulo).slice(0, 80), cliente, ...rascunhos.get(`v${n.id}`) };
  janela('Iniciar projeto', html`data-negocio="${n.id}"`, v, html`<div class="dois"><label>Nome do projeto<input name="nome" value="${v.nome}" required maxlength="80" autocomplete="off"></label><label>Cliente<input name="cliente" value="${v.cliente}" maxlength="80" autocomplete="off"></label></div>`, true, 'Criar projeto');
}
export function janelaFicha(p) {
  janela('Informações do cliente', html`data-id="${p.id}"`, { ...p.ficha, ...rascunhos.get(`p${p.id}`) }, '', false, 'Salvar');
}
export const lerFicha = (d) => Object.fromEntries([...CAMPOS.map(([k]) => k), 'prazo'].map((k) => [k, d[k]]));
export const especieNova = () => Object.keys(ESPECIES)[S.projetos.length % 3];

// Endereços viram links. O resto continua texto.
const comLinks = (t) => t.split(/(https?:\/\/[^\s<>"]+)/).map((x, i) => (i % 2 ? html`<a href="${x}" target="_blank" rel="noopener noreferrer">${x}</a>` : x));
export function telaFicha(id) {
  const p = projeto(id), f = p.ficha ?? {};
  if (!f.faz) return html`<section class="vazio"><p>As informações do cliente ainda não foram preenchidas.</p><button class="botao forte" data-a="editarFicha" data-id="${id}">Preencher</button></section>`;
  const falta = CAMPOS.filter(([k]) => k !== 'obs' && !f[k]).map(([, t]) => t);
  if (!f.prazo) falta.push('Prazo combinado com o cliente');
  return html`<div class="cabeca"><h2>Informações do cliente</h2><button class="botao" data-a="editarFicha" data-id="${id}">${falta.length ? 'Completar' : 'Mudar'}</button></div>
    ${falta.length > 0 && html`<section class="cartela falta"><h3>Falta perguntar ao cliente</h3><ul>${falta.map((t) => html`<li>${t}</li>`)}</ul></section>`}
    <div class="fichas">${PARTES.map(([nome, campos], i) => {
    const tem = campos.filter(([k]) => f[k]), prazo = i === 2 && f.prazo;
    return (tem.length > 0 || prazo) && html`<section class="cartela"><h3>${nome}</h3><dl>${prazo && html`<div><dt>Prazo combinado com o cliente</dt><dd>${formatar(prazo, { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>`}${tem.map(([k, t]) => html`<div><dt>${t}</dt><dd>${comLinks(f[k])}</dd></div>`)}</dl></section>`;
  })}</div>`;
}
