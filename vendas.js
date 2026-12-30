// Vendas: funil, contatos e metas. Telas e janelas.
import { S, html, icone, avatar, nome, prazo, hoje, somar, dias, formatar, faz, pessoa } from './base.js?v=0ad80fefbb';
import { arvore } from './arvores.js?v=0ad80fefbb';
import { abrir, topo, base, opcoes, selPessoa } from './dialogos.js?v=0ad80fefbb';
import { projetoDaVenda } from './ficha.js?v=0ad80fefbb';

// O caminho da venda. O dinheiro só conta em "Terminado". "Não vendeu" fica fora do caminho.
export const FASES = { novo: 'Entrei em contato', conversa: 'Conversando', vendido: 'Vendido', fazendo: 'Fazendo', ganho: 'Terminado', perdido: 'Não vendeu' };
const ORDEM = Object.keys(FASES);
// O banco ainda aceita duas fases antigas, do meio do caminho: aqui elas contam como "Conversando".
const passo = (n) => (FASES[n.fase] ? n.fase : 'conversa');
const NOMES_ANTIGOS = { Novo: 'Entrei em contato', Conversa: 'Conversando', Proposta: 'Conversando', Negociação: 'Conversando', Ganho: 'Terminado', Perdido: 'Não vendeu' };
const textoRegistro = (r) => (r.tipo === 'sistema' ? r.texto.replace(/^moveu para (.+)$/, (t, f) => `passou para ${NOMES_ANTIGOS[f] ?? f}`) : r.texto);
const TIPOS = { nota: 'Nota', ligacao: 'Ligação', mensagem: 'Mensagem', reuniao: 'Reunião' };
export const seguinte = (n) => ({ novo: 'conversa', conversa: 'vendido', vendido: 'fazendo', fazendo: 'ganho' })[passo(n)] ?? null;
const fechada = (n) => ['ganho', 'perdido'].includes(n.fase);
// Aberta: ainda não vendeu. Em andamento: vendeu, mas falta terminar.
const andando = (n) => ['vendido', 'fazendo'].includes(n.fase);
const aberto = (n) => !fechada(n) && !andando(n);
// Parte de cada pessoa em Vendas: a mesma regra está em regras.js. Banco sem a atualização 9: todos mexem em tudo.
export const PARTES = { comercial: 'Comercial', producao: 'Produção', tudo: 'Tudo' };
const minhaParte = () => (S.eu === S.dono ? 'tudo' : pessoa(S.eu).vendas ?? 'tudo');
const doComercial = (f) => !['fazendo', 'ganho'].includes(f);
export const podeVender = () => minhaParte() !== 'producao';
const podeMudar = (n) => minhaParte() === 'tudo' || (minhaParte() === 'comercial') === doComercial(n.fase);
export const podeMover = (n, para) => minhaParte() === 'tudo' || [n.fase, para].every((f) => (minhaParte() === 'comercial' ? doComercial(f) : ['vendido', 'fazendo', 'ganho'].includes(f)));
export const recado = () => ({ comercial: 'Você cuida da venda até Vendido. Depois, é com a Produção.', producao: 'Você cuida de Fazendo e Terminado. As outras etapas são do Comercial.' })[minhaParte()];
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
const vendidas = (m, p) => S.negocios.filter((n) => n.vendido_em && mesDe(n.vendido_em) === m && (p === undefined || n.dono === p));
const metaDe = (m, p = null) => S.metas.find((x) => x.mes === m && x.pessoa === p && (x.tipo ?? 'valor') === 'valor')?.valor ?? 0;
// Tipos de meta por pessoa. Tudo é contado sozinho, a partir do que o time já registra.
const jaFoi = (e) => e.data < hoje() || (e.data === hoje() && e.fim <= new Date().toTimeString().slice(0, 5));
const conta = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;
export const TIPOS_META = {
  valor: { nome: 'Valor concluído', nota: 'Em reais. Conta quando a venda chega em Terminado.', le: (m, p) => somarValor(ganhas(m, p)), diz: (n) => reais(n) },
  vendas: { nome: 'Vendas fechadas', nota: 'Quantidade. Conta quando a venda chega em Vendido.', le: (m, p) => vendidas(m, p).length, diz: (n) => conta(n, 'venda', 'vendas') },
  reunioes: { nome: 'Reuniões', nota: 'Reuniões do calendário com a pessoa, depois que terminam.', le: (m, p) => S.eventos.filter((e) => mesDe(e.data) === m && e.pessoas.includes(p) && jaFoi(e)).length, diz: (n) => conta(n, 'reunião', 'reuniões') },
  tarefas: { nome: 'Tarefas concluídas', nota: 'Cartões da pessoa que chegaram em Pronto.', le: (m, p) => S.cartoes.filter((c) => c.dono === p && c.pronto_em && mesDe(c.pronto_em) === m).length, diz: (n) => conta(n, 'tarefa', 'tarefas') },
  etapas: { nome: 'Etapas entregues', nota: 'Etapas de projeto da pessoa marcadas como prontas.', le: (m, p) => S.etapas.filter((e) => e.dono === p && e.pronto_em && mesDe(e.pronto_em) === m).length, diz: (n) => conta(n, 'etapa', 'etapas') },
};
const metasDe = (m, p) => Object.keys(TIPOS_META).flatMap((tipo) => S.metas.filter((x) => x.mes === m && x.pessoa === p && (x.tipo ?? 'valor') === tipo).map((x) => ({ tipo, alvo: x.valor, feito: TIPOS_META[tipo].le(m, p) })));
const linhaMeta = (m, p, x) => { const t = TIPOS_META[x.tipo]; return html`<button class="meta-de" data-a="editarMeta" data-id="${p}" data-tipo="${x.tipo}" data-mes="${m}" aria-label="${t.nome}: ${t.diz(x.feito)} de ${t.diz(x.alvo)}. Mudar meta"><span><b>${t.nome}</b><small>${x.tipo === 'valor' ? reais(x.feito) : x.feito.toLocaleString('pt-BR')} de ${t.diz(x.alvo)}</small></span><b class="${x.feito >= x.alvo && 'batida'}">${x.feito >= x.alvo ? 'Meta batida' : porcento(x.feito, x.alvo)}</b>${x.tipo !== 'valor' && x.alvo <= 12 ? html`<span class="passinhos" aria-hidden="true">${Array.from({ length: x.alvo }, (_, i) => html`<i class="${i < x.feito && 'cheio'}"></i>`)}</span>` : barra(x.feito, x.alvo, '')}</button>`; };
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
// Em Hoje, a meta é uma árvore: broto no começo do mês, inteira quando a meta é batida.
const cartaoMeta = (m, link, planta) => {
  const { feito, meta, nota } = resumoMeta(m);
  return html`<section class="meta ${planta && 'com-arvore'}" aria-label="Meta de ${nomeMes(m)}"><div class="meta-topo"><div><small>Vendas concluídas em ${nomeMes(m, { month: 'long' })}</small><strong>${reais(feito)}</strong></div>
    <div class="meta-lado">${meta > 0 && html`<b>${porcento(feito, meta)}</b><small>de ${reais(meta)}</small>`}</div></div>
    ${meta > 0 && barra(feito, meta, `${porcento(feito, meta)} da meta`)}<footer><p>${nota}</p>${link && meta ? html`<a class="link" href="#/vendas/metas">Ver metas</a>` : html`<button class="botao" data-a="definirMetas">${meta ? 'Mudar meta' : 'Definir meta'}</button>`}</footer>
    ${planta && html`<div class="clareira" aria-hidden="true">${arvore('ipe', meta ? Math.min(1, feito / meta) : 0)}</div>`}</section>`;
};

// ---------- telas ----------
export function telaVendas(aba, v) {
  const abas = [['', 'Funil'], ['contatos', 'Contatos'], ['metas', 'Metas']];
  return html`<header class="titulo"><div class="frase"><h1>Vendas</h1></div>
    <nav class="abas" aria-label="Partes de vendas">${abas.map(([a, t]) => html`<a href="#/vendas${a && `/${a}`}" ${aba === a && html`aria-current="page"`}>${t}</a>`)}</nav>${aba === 'contatos' ? html`<button class="botao" data-a="novoContato">Novo contato</button>` : podeVender() && html`<button class="botao" data-a="novaVenda">Nova venda</button>`}</header>
    ${aba === 'contatos' ? contatos(v) : aba === 'metas' ? metas(v) : funil(v)}`;
}

function funil(v) {
  const este = mesDe(hoje());
  const meus = S.negocios.filter((n) => v.quem === 'todos' || n.dono === S.eu), falta = somarValor(meus.filter(andando));
  // Quem tem meta vê a sua. Quem não tem vê a do time.
  return html`${minhasMetas(este) || cartaoMeta(este, true)}
    <div class="ferramentas"><p class="resumo">${falta > 0 && html`<b>${reais(falta)}</b> para terminar`}</p>
      <div class="troca" role="group" aria-label="Vendas de quem">${[['todos', 'Do time'], ['eu', 'Minhas']].map(([k, t]) => html`<button data-a="filtrarVendas" data-v="${k}" aria-pressed="${v.quem === k}">${t}</button>`)}</div></div>
    ${recado() && html`<p class="nota parte">${recado()}</p>`}<div class="quadro funil" data-rola="funil">${ORDEM.map((f) => {
    // Vendas fechadas de outros meses ficam nas Metas, para as colunas não crescerem sem fim. As fechadas agora vêm primeiro.
    const ns = meus.filter((n) => passo(n) === f && (!fechada(n) || mesDe(n.fechado) === este));
    if (fechada({ fase: f })) ns.reverse();
    return html`<section class="lista ${f}" data-fase="${f}" aria-label="${FASES[f]}"><header><h2>${FASES[f]}</h2><span>${ns.length > 0 && ns.length}</span></header>
      ${f === 'novo' && podeVender() && html`<form class="rapida" data-f="contatoRapido"><label class="so-leitor" for="contato-rapido">Com quem você falou?</label><input id="contato-rapido" name="cliente" maxlength="80" placeholder="Com quem você falou?" autocomplete="off" enterkeyhint="done"><button class="botao forte" aria-label="Adicionar">${icone('mais')}</button></form>`}
      <div class="cartoes" data-rola="f${f}">${ns.map(cartaoVenda)}</div></section>`;
  })}</div>`;
}
function cartaoVenda(n) {
  const c = contatoDe(n), prox = seguinte(n), marco = ['vendido', 'ganho'].includes(prox), quem = c ? c.empresa || c.nome : '';
  const mexe = podeMover(n, n.fase), inicia = andando(n) && !projetoDaVenda(n), passa = prox && podeMover(n, prox);
  return html`<div class="cartao venda" draggable="${String(mexe)}" data-negocio="${n.id}" data-id="${n.id}"><button data-a="abrirVenda" data-id="${n.id}"><b>${n.titulo}</b>${quem && quem !== n.titulo && html`<small>${quem}</small>`}<span class="rodape">${n.valor > 0 && html`<strong>${reais(n.valor)}</strong>`}${aberto(n) && n.proximo && html`<span><span class="so-leitor">Retornar: </span>${prazo(n.proximo)}</span>`}<span class="cresce"></span>${n.dono && avatar(n.dono, 'p')}</span></button>
    ${(passa || inicia) && html`<div class="passar">${inicia && html`<button class="botao forte" data-a="iniciarProjeto" data-id="${n.id}" aria-label="${n.titulo}: iniciar projeto">Iniciar projeto</button>`}${passa && html`<button class="botao ${marco && !inicia && 'forte'}" data-a="avancarVenda" data-id="${n.id}" aria-label="${n.titulo}: passar para ${FASES[prox]}">${FASES[prox]}${!marco && icone('depois')}</button>`}${passa && prox === 'vendido' && html`<button class="link" data-a="naoVendeu" data-id="${n.id}" aria-label="${n.titulo}: não vendeu">Não vendeu</button>`}</div>`}</div>`;
}
// Depois de vender ou terminar: diz como ficou a meta de quem cuida da venda.
export function andamento(p, tipo) {
  const x = metasDe(mesDe(hoje()), p).find((y) => y.tipo === tipo);
  return !x ? '' : x.feito >= x.alvo ? ' Meta batida!' : ` ${x.tipo === 'valor' ? reais(x.feito) : x.feito} de ${TIPOS_META[x.tipo].diz(x.alvo)}.`;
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

// Quem não tem meta em dinheiro mas vendeu continua com o valor à vista.
function metas(v) {
  const m = v.mes ?? mesDe(hoje());
  const gente = S.todas.map((p) => ({ p: p.id, saiu: p.saiu, metas: metasDe(m, p.id), feito: somarValor(ganhas(m, p.id)) })).filter((x) => !x.saiu || x.metas.length || x.feito);
  const repete = !S.pessoas.some((p) => metasDe(m, p.id).length) && metasDoMesAntes(m).length > 0;
  const fechadas = ganhas(m).sort((a, b) => b.fechado.localeCompare(a.fechado));
  return html`<div class="ferramentas"><div class="passo"><button class="so-icone" data-a="andarMes" data-m="${andarMes(m, -1)}" aria-label="Mês anterior">${icone('antes')}</button><h2 aria-live="polite">${nomeMes(m)}</h2><button class="so-icone" data-a="andarMes" data-m="${andarMes(m, 1)}" aria-label="Próximo mês">${icone('depois')}</button></div></div>
    ${cartaoMeta(m)}
    <div class="colunas"><section><div class="cabeca"><h2>Metas por pessoa</h2>${repete && html`<button class="botao" data-a="repetirMetas" data-mes="${m}">Repetir do mês passado</button>`}</div><ul class="gente-metas">${gente.map((x) => html`<li class="cartela" data-id="${x.p}"><header>${avatar(x.p)}<b class="cresce">${nome(x.p)}</b>${!x.saiu && html`<button class="botao" data-a="novaMeta" data-id="${x.p}" data-mes="${m}" aria-label="Adicionar meta para ${nome(x.p)}">${icone('mais')}Meta</button>`}</header>
      ${x.metas.map((y) => linhaMeta(m, x.p, y))}${!x.metas.length && html`<p class="nota">Sem meta neste mês.</p>`}${x.feito > 0 && !x.metas.some((y) => y.tipo === 'valor') && html`<p class="nota">${reais(x.feito)} em vendas concluídas.</p>`}</li>`)}</ul></section>
      ${cartaoFunil()}</div>
    ${grafico(m)}
    <h2>Vendas concluídas</h2>${fechadas.length ? html`<ul class="linhas folha">${fechadas.map((n) => html`<li><button data-a="abrirVenda" data-id="${n.id}"><span class="cresce"><b>${n.titulo}</b><small>${[contatoDe(n)?.nome, formatar(n.fechado)].filter(Boolean).join(', ')}</small></span><b>${reais(n.valor)}</b></button></li>`)}</ul>` : html`<p class="vazio">Nenhuma venda concluída neste mês.</p>`}`;
}

// ---------- painel de Hoje ----------
// Doze meses até "m": o mês escolhido em verde, os outros em verde claro, e um traço na meta.
function grafico(m, classe = '') {
  const meses = Array.from({ length: 12 }, (_, i) => andarMes(m, i - 11)).map((x) => ({ m: x, feito: somarValor(ganhas(x)), meta: metaDe(x) }));
  const total = meses.reduce((t, x) => t + x.feito, 0), melhor = meses.reduce((a, b) => (b.feito > a.feito ? b : a)), comMeta = meses.filter((x) => x.meta);
  // Escala redonda, para os números do lado serem fáceis de ler.
  const maior = Math.max(1e5, ...meses.flatMap((x) => [x.feito, x.meta])), casa = 10 ** Math.floor(Math.log10(maior));
  const teto = [1, 1.5, 2, 3, 4, 5, 7.5, 10].map((k) => k * casa).find((k) => k >= maior);
  const vendeu = meses.filter((x) => x.feito).length;
  const fatos = [['Concluído em 12 meses', reais(total)], ['Média dos meses com venda', vendeu ? reais(Math.round(total / vendeu / 100) * 100) : 'Sem vendas'], ['Melhor mês', melhor.feito ? `${nomeMes(melhor.m, { month: 'short' })}, ${reais(melhor.feito)}` : 'Sem vendas'], ['Meses na meta', comMeta.length ? `${comMeta.filter((x) => x.feito >= x.meta).length} de ${comMeta.length}` : 'Sem metas']];
  return html`<section class="cartela p-grafico ${classe}"><header><h2>Vendas concluídas e meta</h2><small class="legenda"><i></i>Meta do mês</small></header>
    <dl class="fatos">${fatos.map(([t, x]) => html`<div><dt>${t}</dt><dd>${x}</dd></div>`)}</dl>
    <div class="grafico"><div class="eixo" aria-hidden="true">${[1, 0.5, 0].map((k) => html`<span>${curto(teto * k)}</span>`)}</div>
      <ol class="meses">${meses.map((x) => html`<li class="${x.m === m && 'este'}"><span class="coluna-mes" role="img" aria-label="${nomeMes(x.m)}: ${reais(x.feito)}${x.meta ? `, meta de ${reais(x.meta)}` : ''}" title="${nomeMes(x.m)}: ${reais(x.feito)}"><i style="height:${(x.feito / teto) * 100}%"></i>${x.meta > 0 && html`<em style="bottom:${(x.meta / teto) * 100}%"></em>`}</span><small>${nomeMes(x.m, { month: 'short' })[0]}<span>${nomeMes(x.m, { month: 'short' }).slice(1)}</span></small></li>`)}</ol></div></section>`;
}
function numeros(m) {
  const antes = andarMes(m, -1), abertas = S.negocios.filter(aberto);
  const taxa = (x) => { const g = vendidas(x).length, p = S.negocios.filter((n) => n.fase === 'perdido' && mesDe(n.fechado) === x).length; return g + p ? g / (g + p) : null; };
  const media = (x) => { const g = ganhas(x); return g.length ? somarValor(g) / g.length : null; };
  const t = taxa(m), t0 = taxa(antes), k = media(m), k0 = media(antes), ativos = S.projetos.filter((p) => !p.arquivado);
  const muda = (n, sufixo) => n !== 0 && html`<span class="muda ${n > 0 ? 'sobe' : 'desce'}" title="Comparado com o mês passado">${n > 0 ? '+' : '−'}${Math.abs(n)}${sufixo}</span>`;
  const cartao = (ic, nome, valor, selo, href) => html`<a class="numero-k" href="${href}"><span>${icone(ic)}${nome}</span><strong>${valor}</strong>${selo}</a>`;
  return html`<div class="cartela p-numeros">
    ${cartao('vendas', 'Em aberto', reais(somarValor(abertas)), abertas.length > 0 && html`<span class="muda">${abertas.length} ${abertas.length === 1 ? 'venda' : 'vendas'}</span>`, '#/vendas')}
    ${cartao('alvo', 'Taxa de venda', t === null ? 'Sem dados' : `${Math.round(t * 100)}%`, t !== null && t0 !== null && muda(Math.round((t - t0) * 100), ' pontos'), '#/vendas/metas')}
    ${cartao('recibo', 'Valor médio', k === null ? 'Sem dados' : reais(Math.round(k / 100) * 100), k && k0 && muda(Math.round((k / k0 - 1) * 100), '%'), '#/vendas/metas')}
    ${cartao('projetos', 'Projetos ativos', ativos.length, '', '#/projetos')}</div>`;
}
function cartaoFunil() {
  const abertas = S.negocios.filter(aberto), por = ORDEM.slice(0, 5).map((f) => { const ns = f === 'ganho' ? ganhas(mesDe(hoje())) : S.negocios.filter((n) => passo(n) === f); return { f, n: ns.length, v: somarValor(ns) }; });
  const teto = Math.max(1, ...por.map((x) => x.v)), atrasados = abertas.filter((n) => n.proximo && n.proximo < hoje()).length;
  return html`<section class="cartela p-funil"><header><h2>Vendas do mês</h2></header>
    <ul class="fases">${por.map((x) => html`<li><span><b>${FASES[x.f]}</b> <small>${x.n} ${x.n === 1 ? 'venda' : 'vendas'}</small></span><b>${reais(x.v)}</b><div class="fio-fase"><i style="width:${(x.v / teto) * 100}%"></i></div></li>`)}</ul>
    <footer><p>${atrasados ? `${atrasados} ${atrasados === 1 ? 'retorno atrasado' : 'retornos atrasados'} no time` : 'Nenhum retorno atrasado'}</p><a class="link" href="#/vendas">Abrir vendas</a></footer></section>`;
}
function minhasMetas(m) {
  const l = metasDe(m, S.eu);
  return l.length > 0 && html`<section class="cartela p-minhas"><header><h2>Suas metas em ${nomeMes(m, { month: 'long' })}</h2></header><div class="grade-metas">${l.map((x) => linhaMeta(m, S.eu, x))}</div></section>`;
}
export function painel() {
  const m = mesDe(hoje());
  return { meta: cartaoMeta(m, true, true), numeros: numeros(m), funil: cartaoFunil(), minhas: minhasMetas(m), grafico: grafico(m), retornos: retornos() };
}
// Retornos vencidos ou de hoje, com o seu nome.
function retornos() {
  const l = S.negocios.filter((n) => aberto(n) && n.dono === S.eu && n.proximo && n.proximo <= hoje()).sort((a, b) => a.proximo.localeCompare(b.proximo));
  return l.length > 0 && html`<h3 class="quando">Clientes para retornar</h3><ul class="linhas">${l.map((n) => html`<li><button data-a="abrirVenda" data-id="${n.id}"><span class="cresce"><b>${contatoDe(n)?.nome ?? n.titulo}</b><small>${n.titulo}, ${reais(n.valor)}</small></span>${prazo(n.proximo)}</button></li>`)}</ul>`;
}

// ---------- janelas ----------
const nomeContato = (c) => (c.empresa ? `${c.nome} (${c.empresa})` : c.nome);
const emOrdem = () => [...S.contatos].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
export function janelaVenda(contato) {
  const c = S.contatos.find((x) => x.id === contato);
  abrir(base('Nova venda', 'venda', '', html`
    <label>Cliente<input name="cliente" list="lista-contatos" required maxlength="120" autocomplete="off" autofocus value="${c && nomeContato(c)}" placeholder="Com quem você falou?"></label><datalist id="lista-contatos">${emOrdem().map((x) => html`<option value="${nomeContato(x)}"></option>`)}</datalist>
    <label>O que está vendendo<input name="titulo" maxlength="120" placeholder="Opcional"></label>
    <div class="dois">${campoValor('Valor', html`name="valor"`)}<label>Quem cuida<select name="dono">${selPessoa(S.eu)}</select></label></div>`, 'Criar venda'));
}
// Vendeu ou terminou sem valor: pergunta. Dá para pular.
export function janelaVendido(n, para) {
  abrir(html`<form class="janela menor vendido" data-f="vendido" data-id="${n.id}" data-para="${para}">${topo(para === 'ganho' ? 'Terminou. Qual foi o valor?' : 'Vendido por quanto?')}<p>${n.titulo}</p>${campoValor('Valor da venda', html`name="valor" autofocus`)}<p class="erro" role="alert"></p><footer><span class="cresce"></span><button type="button" class="botao" data-a="pularValor" data-id="${n.id}" data-para="${para}">Pular</button><button class="botao forte">${FASES[para]}</button></footer></form>`);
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
    const p = projetoDaVenda(n);
    const muda = podeMudar(n), fases = Object.entries(FASES).filter(([k]) => k === passo(n) || podeMover(n, k));
    const campo = (k) => html`id="vd-${k}" data-c="campoVenda" data-id="${id}" name="${k}" ${!muda && 'disabled'}`;
    return html`<div class="janela larga">${topo('Venda')}${!muda && html`<p class="nota">${recado()}</p>`}
      <label><span class="so-leitor">O que está vendendo</span><textarea class="titulo-cartao" rows="1" ${campo('titulo')} maxlength="120">${n.titulo}</textarea></label>
      <div class="quatro"><label>Fase<select id="vd-fase" data-c="moverVenda" data-id="${id}" ${fases.length < 2 && 'disabled'}>${opcoes(fases, passo(n))}</select></label>${campoValor('Valor', campo('valor'), n.valor)}
        <label>Cliente<select ${campo('contato')}><option value="">Nenhum</option>${opcoes(emOrdem().map((x) => [x.id, nomeContato(x)]), n.contato)}</select></label><label>Quem cuida<select ${campo('dono')}>${selPessoa(n.dono)}</select></label>
        ${aberto(n) ? html`<label>Retornar em<input type="date" ${campo('proximo')} value="${n.proximo}"></label>` : fechada(n) && html`<label>${n.fase === 'ganho' ? 'Terminada em' : 'Fechada em'}<input type="date" ${campo('fechado')} value="${n.fechado}" required></label>`}
        ${n.fase === 'perdido' && html`<label>Por que perdeu<input ${campo('motivo')} value="${n.motivo}" maxlength="300" autocomplete="off"></label>`}</div>
      ${(c || n.vendido_em) && html`<div class="par">${p ? html`<a class="botao" href="#/projeto/${p.id}" data-a="irFechando">Abrir projeto</a>` : n.vendido_em && html`<button class="botao forte" data-a="iniciarProjeto" data-id="${id}">Iniciar projeto</button>`}${c && html`<button class="botao" data-a="abrirContato" data-id="${c.id}">Ver contato</button>`}${w && html`<a class="botao" href="${w}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`}</div>`}
      <h3>Histórico</h3>
      <form class="falar anotar" data-f="registro" data-negocio="${id}"><label class="so-leitor" for="tipo-registro">Tipo</label><select id="tipo-registro" name="tipo">${opcoes(Object.entries(TIPOS), 'nota')}</select><label class="so-leitor" for="novo-registro">Anotação</label><input id="novo-registro" name="texto" maxlength="2000" placeholder="O que foi combinado" autocomplete="off"><button class="botao">Anotar</button></form>
      <ul class="falas">${hist.map((r) => html`<li data-id="${r.id}">${avatar(r.pessoa)}<div><b>${nome(r.pessoa)}</b> <small>${r.tipo !== 'sistema' && `${TIPOS[r.tipo]}, `}${faz(r.quando)}</small><p>${textoRegistro(r)}</p></div></li>`)}</ul>
      <p class="erro" role="alert"></p>${muda && html`<footer><button class="botao perigo" data-a="excluirVenda" data-id="${id}">Excluir venda</button></footer>`}</div>`;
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
    ${c && html`<div><h3>Vendas</h3>${vs.length ? html`<ul class="linhas">${vs.map((n) => html`<li><button type="button" data-a="abrirVenda" data-id="${n.id}"><span class="cresce"><b>${n.titulo}</b><small>${FASES[passo(n)]}</small></span><b>${reais(n.valor)}</b></button></li>`)}</ul>` : html`<p class="vazio">Nenhuma venda com este contato.</p>`}${podeVender() && html`<button type="button" class="link" data-a="novaVenda" data-contato="${c.id}">Nova venda</button>`}</div>`}`,
  c ? 'Salvar' : 'Criar contato', c && html`<button type="button" class="botao perigo" data-a="excluirContato" data-id="${c.id}">Excluir</button>`));
}

export function janelaMetas(m = mesDe(hoje())) {
  abrir(base(`Meta do time em ${nomeMes(m)}`, 'metas', html`data-mes="${m}"`, html`${campoValor('Quanto o time quer concluir em vendas', html`name="time" autofocus`, metaDe(m) || metaDe(andarMes(m, -1)))}<p class="nota">Soma das vendas terminadas do time. As metas de cada pessoa ficam em Metas por pessoa.</p>`, 'Salvar meta'));
}
export function janelaMeta(m, p, tipo) {
  const atual = tipo && metasDe(m, p).find((x) => x.tipo === tipo), usados = metasDe(m, p).map((x) => x.tipo);
  // Já sugere um tipo que a pessoa ainda não tem.
  const escolhido = tipo ?? Object.keys(TIPOS_META).find((t) => !usados.includes(t)) ?? 'valor';
  abrir(base(`${atual ? 'Mudar meta' : 'Nova meta'} de ${pessoa(p).nome}`, 'meta', html`data-mes="${m}" data-id="${p}" data-tipo="${tipo ?? ''}"`, html`
    <fieldset class="tipos-meta"><legend>O que vai ser medido em ${nomeMes(m, { month: 'long' })}</legend>${Object.entries(TIPOS_META).map(([k, t]) => html`<label><input type="radio" name="tipo" value="${k}" ${k === escolhido && 'checked'}><span><b>${t.nome}</b><small>${t.nota}</small></span></label>`)}</fieldset>
    <label>Quanto até o fim do mês<span class="dinheiro"><i aria-hidden="true">R$</i><input name="valor" inputmode="decimal" autocomplete="off" maxlength="16" required placeholder="0" value="${atual && (tipo === 'valor' ? noCampo(atual.alvo) : atual.alvo)}"></span></label>
    ${!atual && usados.length > 0 && html`<p class="nota">Se escolher um tipo que a pessoa já tem, a meta antiga é trocada.</p>`}`, atual ? 'Salvar' : 'Criar meta', atual && html`<button type="button" class="botao perigo" data-a="tirarMeta" data-id="${p}" data-tipo="${tipo}" data-mes="${m}">Tirar meta</button>`));
}
export function lerMeta(d, p, antigo) {
  const n = d.tipo === 'valor' ? lerReais(d.valor) : Number(d.valor.trim().replace(/\.(?=\d{3}\b)/g, ''));
  if (d.tipo !== 'valor' && !(Number.isInteger(n) && n >= 0 && n <= 100000)) throw new Error('Escreva a quantidade só com números, como 10.');
  if (!n) throw new Error('A meta precisa ser maior que zero.');
  return [...(antigo && antigo !== d.tipo ? [{ pessoa: p, tipo: antigo, valor: 0 }] : []), { pessoa: p, tipo: d.tipo, valor: n }];
}
export const metasDoMesAntes = (m) => S.metas.filter((x) => x.mes === andarMes(m, -1) && TIPOS_META[x.tipo ?? 'valor'] && S.pessoas.some((p) => p.id === x.pessoa)).map((x) => ({ pessoa: x.pessoa, tipo: x.tipo ?? 'valor', valor: x.valor }));
