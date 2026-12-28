// Vendas: funil, contatos e metas. Telas e janelas.
import { S, html, icone, avatar, nome, prazo, hoje, somar, dias, formatar, faz } from './base.js?v=e235e97df0';
import { abrir, topo, base, opcoes, selPessoa } from './dialogos.js?v=e235e97df0';

export const FASES = { novo: 'Novo', conversa: 'Conversa', proposta: 'Proposta', negociacao: 'Negociação', ganho: 'Ganho', perdido: 'Perdido' };
const ORDEM = Object.keys(FASES);
const TIPOS = { nota: 'Nota', ligacao: 'Ligação', mensagem: 'Mensagem', reuniao: 'Reunião' };
export const seguinte = (fase) => (['ganho', 'perdido'].includes(fase) ? null : ORDEM[ORDEM.indexOf(fase) + 1]);
const aberto = (n) => !['ganho', 'perdido'].includes(n.fase);
const contatoDe = (n) => S.contatos.find((c) => c.id === n.contato);
const somarValor = (lista) => lista.reduce((t, n) => t + n.valor, 0);

// ---------- dinheiro ----------
export const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: c % 100 ? 2 : 0 });
const curto = (c) => (c >= 1e8 ? `${(c / 1e8).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi` : c >= 1e5 ? `${(c / 1e5).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : String(Math.round(c / 100)));
const noCampo = (c) => (c ? (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: c % 100 ? 2 : 0 }) : '');
// Aceita "1500", "1.500", "1.500,50" e "R$ 1500.5".
export function lerReais(v) {
  let s = String(v ?? '').replace(/[R$\s]/gi, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new Error('Escreva o valor só com números, como 1.500,00.');
  return Math.round(Number(s) * 100);
}
const campoValor = (rotulo, attrs, valor) => html`<label>${rotulo}<span class="dinheiro"><i aria-hidden="true">R$</i><input inputmode="decimal" autocomplete="off" maxlength="16" placeholder="0" value="${noCampo(valor)}" ${attrs}></span></label>`;

// ---------- metas ----------
const mesDe = (data) => data.slice(0, 7);
const andarMes = (m, n) => { const [a, b] = m.split('-').map(Number); const d = new Date(a, b - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const nomeMes = (m, o = { month: 'long', year: 'numeric' }) => formatar(`${m}-01`, o);
const ganhas = (m, p) => S.negocios.filter((n) => n.fase === 'ganho' && n.fechado && mesDe(n.fechado) === m && (p === undefined || n.dono === p));
const metaDe = (m, p = null) => S.metas.find((x) => x.mes === m && x.pessoa === p)?.valor ?? 0;
const barra = (feito, meta, rotulo) => html`<div class="barra" role="img" aria-label="${rotulo}"><i style="width:${meta ? Math.min(100, (feito / meta) * 100) : 0}%"></i></div>`;
const porcento = (feito, meta) => `${Math.floor((feito / meta) * 100)}%`;

function resumoMeta(m) {
  const feito = somarValor(ganhas(m)), meta = metaDe(m), falta = meta - feito;
  const atual = m === mesDe(hoje());
  const ultimo = somar(`${andarMes(m, 1)}-01`, -1), restam = dias(hoje(), ultimo) + 1;
  const nota = !meta ? 'Sem meta definida para este mês.' : falta <= 0 ? `Meta batida${falta < 0 ? `, com ${reais(-falta)} a mais` : ''}.`
    : !atual ? `${m > mesDe(hoje()) ? 'Faltam' : 'Faltaram'} ${reais(falta)}.` : `Faltam ${reais(falta)} em ${restam} ${restam === 1 ? 'dia' : 'dias'}: ${reais(Math.ceil(falta / restam / 100) * 100)} por dia.`;
  return { feito, meta, nota };
}
const cartaoMeta = (m, link) => {
  const { feito, meta, nota } = resumoMeta(m);
  return html`<section class="meta" aria-label="Meta de ${nomeMes(m)}"><div class="meta-topo"><div><small>Vendido em ${nomeMes(m, { month: 'long' })}</small><strong>${reais(feito)}</strong></div>
    <div class="meta-lado">${meta > 0 && html`<b>${porcento(feito, meta)}</b><small>de ${reais(meta)}</small>`}</div></div>
    ${meta > 0 && barra(feito, meta, `${porcento(feito, meta)} da meta`)}<footer><p>${nota}</p>${link ? html`<a class="link" href="#/vendas/metas">Ver metas</a>` : html`<button class="botao" data-a="definirMetas">${meta ? 'Mudar metas' : 'Definir metas'}</button>`}</footer></section>`;
};

// ---------- telas ----------
export function telaVendas(aba, v) {
  const abas = [['', 'Funil'], ['contatos', 'Contatos'], ['metas', 'Metas']];
  return html`<header class="titulo"><div><h1>Vendas</h1></div>${aba === 'contatos' ? html`<button class="botao" data-a="novoContato">Novo contato</button>` : html`<button class="botao" data-a="novaVenda">Nova venda</button>`}</header>
    <nav class="abas" aria-label="Partes de vendas">${abas.map(([a, t]) => html`<a href="#/vendas${a && `/${a}`}" ${aba === a && html`aria-current="page"`}>${t}</a>`)}</nav>
    ${aba === 'contatos' ? contatos(v) : aba === 'metas' ? metas(v) : funil(v)}`;
}

function funil(v) {
  const este = mesDe(hoje());
  const meus = S.negocios.filter((n) => v.quem === 'todos' || n.dono === S.eu);
  const emAberto = meus.filter(aberto);
  return html`${cartaoMeta(este, true)}
    <div class="ferramentas"><p class="resumo"><b>${reais(somarValor(emAberto))}</b> em aberto</p>
      <div class="troca" role="group" aria-label="Vendas de quem">${[['todos', 'Do time'], ['eu', 'Minhas']].map(([k, t]) => html`<button data-a="filtrarVendas" data-v="${k}" aria-pressed="${v.quem === k}">${t}</button>`)}</div></div>
    ${S.negocios.length === 0 && html`<p class="vazio">Crie a primeira venda. Ela anda pelas colunas até virar Ganho.</p>`}
    <div class="quadro funil" data-rola="funil">${ORDEM.map((f) => {
    // Vendas fechadas de outros meses ficam nas Metas, para as colunas não crescerem sem fim.
    const ns = meus.filter((n) => n.fase === f && (aberto(n) || mesDe(n.fechado) === este));
    return html`<section class="lista ${f}" data-fase="${f}" aria-label="${FASES[f]}"><header><h2>${FASES[f]}</h2><span>${ns.length > 0 && reais(somarValor(ns))}</span></header>
      <div class="cartoes" data-rola="f${f}">${ns.map(cartaoVenda)}</div>${ns.length === 0 && html`<p class="vazio">${aberto({ fase: f }) ? 'Nenhuma venda aqui' : 'Nada neste mês'}</p>`}</section>`;
  })}</div>`;
}
function cartaoVenda(n) {
  const c = contatoDe(n), prox = seguinte(n.fase);
  return html`<div class="cartao venda" draggable="true" data-negocio="${n.id}" data-id="${n.id}"><button data-a="abrirVenda" data-id="${n.id}"><b>${n.titulo}</b><small>${c ? c.empresa || c.nome : 'Sem cliente'}</small><strong>${reais(n.valor)}</strong></button>
    <span class="rodape">${n.dono && avatar(n.dono, 'p')}${aberto(n) && n.proximo ? html`<span title="Retornar ao cliente">${icone('calendario')}<span class="so-leitor">Retornar: </span>${prazo(n.proximo)}</span>` : ''}<span class="cresce"></span>${prox && html`<button class="avancar" data-a="avancarVenda" data-id="${n.id}" aria-label="Mover ${n.titulo} para ${FASES[prox]}" title="Mover para ${FASES[prox]}">${icone('depois')}</button>`}</span></div>`;
}

const simples = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Número do Brasil sem o 55: completa para o WhatsApp abrir a conversa certa.
const zap = (t) => { const n = t.replace(/\D/g, ''); return n.length < 10 ? null : `https://wa.me/${n.length <= 11 ? `55${n}` : n}`; };
function contatos(v) {
  const t = simples(v.busca.trim());
  const lista = S.contatos.filter((c) => simples(`${c.nome} ${c.empresa} ${c.email} ${c.telefone}`).includes(t)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return html`${S.contatos.length > 0 && html`<label class="so-leitor" for="buscar-contato">Buscar contato</label><input id="buscar-contato" class="filtrar" type="search" data-i="contatos" placeholder="Buscar por nome, empresa ou telefone" value="${v.busca}" autocomplete="off">`}
    ${lista.length ? html`<ul class="linhas folha">${lista.map((c) => {
    const vs = S.negocios.filter((n) => n.contato === c.id), ab = vs.filter(aberto), w = zap(c.telefone);
    return html`<li class="contato" data-id="${c.id}"><button data-a="abrirContato" data-id="${c.id}"><span class="cresce"><b>${c.nome}</b><small>${[c.empresa, ab.length ? `${reais(somarValor(ab))} em aberto` : ''].filter(Boolean).join('. ') || 'Sem venda em aberto'}</small></span></button>${w && html`<a class="botao" href="${w}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp de ${c.nome}">WhatsApp</a>`}</li>`;
  })}</ul>` : html`<p class="vazio">${S.contatos.length ? `Nada encontrado para “${v.busca}”.` : 'Guarde aqui os clientes, com telefone, e-mail e anotações.'}</p>`}`;
}

function metas(v) {
  const m = v.mes ?? mesDe(hoje());
  const seis = Array.from({ length: 6 }, (_, i) => andarMes(m, i - 5)).map((x) => ({ m: x, feito: somarValor(ganhas(x)), meta: metaDe(x) }));
  const teto = Math.max(1, ...seis.flatMap((x) => [x.feito, x.meta]));
  const gente = S.todas.map((p) => ({ p: p.id, saiu: p.saiu, feito: somarValor(ganhas(m, p.id)), meta: metaDe(m, p.id) })).filter((x) => x.feito || x.meta || !x.saiu).sort((a, b) => b.feito - a.feito);
  const fechadas = ganhas(m).sort((a, b) => b.fechado.localeCompare(a.fechado));
  return html`<div class="ferramentas"><div class="passo"><button class="so-icone" data-a="andarMes" data-m="${andarMes(m, -1)}" aria-label="Mês anterior">${icone('antes')}</button><h2 aria-live="polite">${nomeMes(m)}</h2><button class="so-icone" data-a="andarMes" data-m="${andarMes(m, 1)}" aria-label="Próximo mês">${icone('depois')}</button></div></div>
    ${cartaoMeta(m)}
    <div class="colunas"><section><h2>Por pessoa</h2><ul class="linhas folha">${gente.map((x) => html`<li><div>${avatar(x.p)}<span class="cresce"><b>${nome(x.p)}</b><small>${reais(x.feito)}${x.meta > 0 && ` de ${reais(x.meta)}`}</small>${x.meta > 0 && barra(x.feito, x.meta, `${porcento(x.feito, x.meta)} da meta`)}</span>${x.meta > 0 && html`<b>${porcento(x.feito, x.meta)}</b>`}</div></li>`)}</ul></section>
      <section><h2>Últimos 6 meses</h2><div class="folha"><ol class="meses">${seis.map((x) => html`<li><span class="coluna-mes" role="img" aria-label="${nomeMes(x.m)}: ${reais(x.feito)}${x.meta ? `, meta de ${reais(x.meta)}` : ''}"><i style="height:${(x.feito / teto) * 100}%"></i>${x.meta > 0 && html`<em style="bottom:${(x.meta / teto) * 100}%"></em>`}</span><b>${curto(x.feito)}</b><small>${nomeMes(x.m, { month: 'short' })}</small></li>`)}</ol><p class="nota">Valores em reais. O traço marca a meta do mês.</p></div></section></div>
    <h2>Vendas ganhas</h2>${fechadas.length ? html`<ul class="linhas folha">${fechadas.map((n) => html`<li><button data-a="abrirVenda" data-id="${n.id}"><span class="cresce"><b>${n.titulo}</b><small>${[contatoDe(n)?.nome, formatar(n.fechado)].filter(Boolean).join(', ')}</small></span><b>${reais(n.valor)}</b></button></li>`)}</ul>` : html`<p class="vazio">Nenhuma venda ganha neste mês.</p>`}`;
}

// Em Hoje: retornos vencidos ou de hoje, com o seu nome.
export function retornos() {
  const l = S.negocios.filter((n) => aberto(n) && n.dono === S.eu && n.proximo && n.proximo <= hoje()).sort((a, b) => a.proximo.localeCompare(b.proximo));
  return l.length > 0 && html`<section><h2>Clientes para retornar</h2><ul class="linhas folha">${l.map((n) => html`<li><button data-a="abrirVenda" data-id="${n.id}"><span class="cresce"><b>${contatoDe(n)?.nome ?? n.titulo}</b><small>${n.titulo}, ${reais(n.valor)}</small></span>${prazo(n.proximo)}</button></li>`)}</ul></section>`;
}

// ---------- janelas ----------
const nomeContato = (c) => (c.empresa ? `${c.nome} (${c.empresa})` : c.nome);
const emOrdem = () => [...S.contatos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
export function janelaVenda(contato) {
  const c = S.contatos.find((x) => x.id === contato);
  abrir(base('Nova venda', 'venda', '', html`
    <label>O que está vendendo<input name="titulo" required maxlength="120" autofocus placeholder="Site institucional"></label>
    <label>Cliente<input name="cliente" list="lista-contatos" maxlength="160" autocomplete="off" value="${c && nomeContato(c)}" placeholder="Escolha ou escreva um nome novo"></label><datalist id="lista-contatos">${emOrdem().map((x) => html`<option value="${nomeContato(x)}"></option>`)}</datalist>
    <div class="dois">${campoValor('Valor', html`name="valor"`)}<label>Quem cuida<select name="dono">${selPessoa(S.eu)}</select></label></div>
    <label>Retornar em<input type="date" name="proximo"></label>`, 'Criar venda'));
}
// Nome já conhecido usa o contato que existe; nome novo cria outro.
export function lerCliente(v) {
  const t = simples(v.trim());
  const c = t && S.contatos.find((x) => simples(nomeContato(x)) === t || simples(x.nome) === t);
  return c ? { contato: c.id } : { cliente: v };
}

export function verVenda(id) {
  const desenhar = () => {
    const n = S.negocios.find((x) => x.id === id);
    if (!n) return null;
    const c = contatoDe(n), hist = S.registros.filter((r) => r.negocio === id).reverse(), w = c && zap(c.telefone);
    const campo = (k) => html`id="vd-${k}" data-c="campoVenda" data-id="${id}" name="${k}"`;
    return html`<div class="janela larga">${topo('Venda')}
      <label><span class="so-leitor">O que está vendendo</span><textarea class="titulo-cartao" rows="1" ${campo('titulo')} maxlength="120">${n.titulo}</textarea></label>
      <div class="quatro"><label>Fase<select id="vd-fase" data-c="moverVenda" data-id="${id}">${opcoes(Object.entries(FASES), n.fase)}</select></label>${campoValor('Valor', campo('valor'), n.valor)}
        <label>Cliente<select ${campo('contato')}><option value="">Nenhum</option>${opcoes(emOrdem().map((x) => [x.id, nomeContato(x)]), n.contato)}</select></label><label>Quem cuida<select ${campo('dono')}>${selPessoa(n.dono)}</select></label>
        ${aberto(n) ? html`<label>Retornar em<input type="date" ${campo('proximo')} value="${n.proximo}"></label>` : html`<label>Fechada em<input type="date" ${campo('fechado')} value="${n.fechado}" required></label>`}
        ${n.fase === 'perdido' && html`<label>Por que perdeu<input ${campo('motivo')} value="${n.motivo}" maxlength="300" autocomplete="off"></label>`}</div>
      ${c && html`<div class="par"><button class="botao" data-a="abrirContato" data-id="${c.id}">Ver contato</button>${w && html`<a class="botao" href="${w}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`}${n.fase === 'ganho' && html`<button class="botao" data-a="vendaVirarProjeto" data-id="${id}">Criar projeto</button>`}</div>`}
      <h3>Histórico</h3>
      <form class="falar anotar" data-f="registro" data-negocio="${id}"><label class="so-leitor" for="tipo-registro">Tipo</label><select id="tipo-registro" name="tipo">${opcoes(Object.entries(TIPOS), 'nota')}</select><label class="so-leitor" for="novo-registro">Anotação</label><input id="novo-registro" name="texto" maxlength="2000" placeholder="O que foi combinado" autocomplete="off"><button class="botao">Anotar</button></form>
      <ul class="falas">${hist.map((r) => html`<li data-id="${r.id}">${avatar(r.pessoa)}<div><b>${nome(r.pessoa)}</b> <small>${r.tipo !== 'sistema' && `${TIPOS[r.tipo]}, `}${faz(r.quando)}</small><p>${r.texto}</p></div></li>`)}</ul>
      <p class="erro" role="alert"></p><footer><button class="botao perigo" data-a="excluirVenda" data-id="${id}">Excluir venda</button></footer></div>`;
  };
  const c = desenhar();
  if (c) abrir(c, desenhar);
}

export function janelaContato(c) {
  const vs = c ? S.negocios.filter((n) => n.contato === c.id) : [];
  abrir(base(c ? 'Contato' : 'Novo contato', 'contato', html`data-id="${c?.id}"`, html`
    <label>Nome<input name="nome" value="${c?.nome}" required maxlength="80" ${!c && 'autofocus'}></label>
    <label>Empresa<input name="empresa" value="${c?.empresa}" maxlength="80"></label>
    <div class="dois"><label>Telefone<input name="telefone" type="tel" value="${c?.telefone}" maxlength="30" placeholder="(61) 90000-0000"></label><label>E-mail<input name="email" type="email" value="${c?.email}" maxlength="120"></label></div>
    <label>Anotações<textarea name="notas" rows="2" maxlength="2000">${c?.notas}</textarea></label>
    ${c && html`<div><h3>Vendas</h3>${vs.length ? html`<ul class="linhas">${vs.map((n) => html`<li><button type="button" data-a="abrirVenda" data-id="${n.id}"><span class="cresce"><b>${n.titulo}</b><small>${FASES[n.fase]}</small></span><b>${reais(n.valor)}</b></button></li>`)}</ul>` : html`<p class="vazio">Nenhuma venda com este contato.</p>`}<button type="button" class="link" data-a="novaVenda" data-contato="${c.id}">Nova venda</button></div>`}`,
  c ? 'Salvar' : 'Criar contato', c && html`<button type="button" class="botao perigo" data-a="excluirContato" data-id="${c.id}">Excluir</button>`));
}

export function janelaMetas(m = mesDe(hoje())) {
  abrir(base(`Metas de ${nomeMes(m)}`, 'metas', html`data-mes="${m}"`, html`${campoValor('Meta do time', html`name="time"`, metaDe(m) || metaDe(andarMes(m, -1)))}
    <fieldset class="metas-gente"><legend>Por pessoa (opcional)</legend>${S.pessoas.map((p) => campoValor(p.nome, html`name="p${p.id}"`, metaDe(m, p.id)))}</fieldset>`, 'Salvar metas'));
}
export const lerMetas = (d) => [{ pessoa: null, valor: lerReais(d.time) }, ...S.pessoas.map((p) => ({ pessoa: p.id, valor: lerReais(d[`p${p.id}`]) }))];
