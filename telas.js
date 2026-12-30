// As telas. Cada função lê os dados (S) e devolve o HTML.
import { telaFicha } from './ficha.js?v=0ad80fefbb';
import {
  S, html, icone, avatar, prazo, nome, pessoa, projeto, etapasDe, cartoesDe, pronto, progresso, inicioDa, dataImpossivel,
  eventosDe, eventosEm, naLista, itensDe, falasDe, choques, hoje, somar, formatar, segunda, paraData, minutos, perto, faz,
} from './base.js?v=0ad80fefbb';
import { arvore } from './arvores.js?v=0ad80fefbb';

export const ETIQUETAS = { design: 'Design', front: 'Front', back: 'Back', conteudo: 'Conteúdo', erro: 'Erro' };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const maiuscula = (s) => s[0].toUpperCase() + s.slice(1);

// ---------- entrada ----------
const MARCA = html`<svg class="simbolo" viewBox="0 0 32 28" aria-hidden="true"><path d="M12 3 4 25h16z"/><path d="M22 10l-7 15h14z"/></svg>`;
const cabeca = (t, s) => html`${MARCA}<h1>${t}</h1><p>${s}</p>`;
const campoNome = (c) => html`<label>Nome<input name="nome" value="${c?.nome}" required maxlength="40" autocomplete="name"></label>
  <label>O que você faz no time<input name="funcao" value="${c?.funcao}" maxlength="40" placeholder="Design, front, back…"></label>`;
// Senha e código da equipe em duas cápsulas. O campo de verdade fica por cima, transparente: colar, apagar, gerenciador de senhas e leitor de tela funcionam como em qualquer campo.
const VAGAS = 8, VAGAS_MAX = 12;
// Na senha sempre sobra uma vaga: assim ninguém pensa que ela acaba em 8.
export function capsulas(v, oculta, senha) {
  const letras = [...v], usadas = letras.length + (senha ? 1 : 0), n = Math.max(VAGAS, usadas + (usadas % 2)), meio = n / 2;
  // Com "oculta", a letra nunca vai para o desenho: só um ponto.
  const vaga = (i) => html`<i class="${i === letras.length ? 'vez' : ''}" style="--i:${i}">${i < letras.length ? html`<em class="${oculta ? 'oculta' : ''}">${oculta ? '' : letras[i]}</em>` : html`<u></u>`}</i>`;
  const grupo = (de) => html`<span class="${letras.length >= de + meio && 'cheia'}">${Array.from({ length: meio }, (_, k) => vaga(de + k))}</span>`;
  return html`${grupo(0)}<b></b>${grupo(meio)}`;
}
export const codigoLongo = (v) => [...v].length > VAGAS_MAX;
const campoCodigo = html`<div class="codigo solto"><input id="codigo-entrada" name="codigo" data-i="codigo" aria-label="Código da equipe" required maxlength="60" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"><div class="capsulas" aria-hidden="true">${capsulas('')}</div></div>`;
const campoSenha = (rotulo, nova) => html`<div class="campo"><div class="campo-topo"><label for="senha-entrada">${rotulo}</label><button type="button" class="link" data-a="verSenha" aria-pressed="false">Mostrar</button></div>
  <div class="codigo"><input id="senha-entrada" name="senha" type="password" data-i="codigo" required minlength="${nova ? 8 : 1}" maxlength="72" autocomplete="${nova ? 'new-password' : 'current-password'}"><div class="capsulas" aria-hidden="true">${capsulas('')}</div></div><small>${nova ? '8 letras ou mais' : 'Pode ter mais de 8 letras'}</small></div>`;

export function entrada({ demo, codigo }, modo, conta) {
  const criar = modo === 'criar';
  const corpo = demo
    ? html`${cabeca('The Woods', 'Escolha quem você é nesta demonstração.')}
        <div class="quem">${demo.map((p) => html`<button data-a="demo" data-id="${p.id}"><span class="avatar c${p.cor} g" aria-hidden="true">${p.nome[0]}</span><b>${p.nome}</b><small>${p.funcao}</small></button>`)}</div>
        <p class="nota">Pessoas e projetos são exemplos. Nada é salvo ao fechar o servidor.</p>`
    : modo === 'nova' ? html`${cabeca('Escolha sua senha nova', 'Este link vale uma vez.')}<form data-f="redefinir">${campoSenha('Senha nova', true)}<p class="erro" role="alert"></p><button class="botao forte">Salvar e entrar</button></form>`
    : modo === 'codigo' || modo === 'time' ? html`${cabeca('Digite o código da equipe', conta?.email ? html`Falta só isto para entrar como<br><b>${conta.email}</b>` : 'Sua conta está pronta. Falta entrar no time.')}
        <form data-f="${modo === 'time' ? 'participar' : 'cadastrar'}">${modo === 'time' && !conta && campoNome()}${campoCodigo}<p class="erro" role="alert"></p><button class="botao forte">Entrar no time</button></form>
        <div class="pe"><button class="link" data-a="colarCodigo">${icone('colar')}Colar código</button>${modo === 'time' ? html`<button class="link fraco" data-a="sair">Usar outra conta</button>` : html`<button class="link fraco" data-a="modoEntrada" data-modo="criar">Voltar</button>`}</div>
        <p class="nota">Não tem o código? Peça a quem administra o time.</p>`
    : html`${cabeca(criar ? 'Crie sua conta' : 'Entre na sua conta', criar ? 'Depois, é só o código da equipe.' : 'Use seu e-mail e sua senha.')}
        <form data-f="${criar && codigo ? 'conta' : criar ? 'cadastrar' : 'entrar'}">${criar && campoNome(conta)}
          <label>E-mail<input name="email" type="email" value="${criar && conta?.email}" required maxlength="120" autocomplete="username"></label>
          ${campoSenha('Senha', criar)}
          <p class="erro" role="alert"></p>
          <button class="botao forte">${criar ? 'Continuar' : 'Entrar'}</button></form>
        <div class="pe"><button class="link" data-a="modoEntrada" data-modo="${criar ? 'entrar' : 'criar'}">${criar ? 'Já tenho conta' : 'Criar uma conta'}</button></div>
        ${!criar && html`<p class="nota">Esqueceu a senha? Peça um link novo a quem administra o time.</p>`}`;
  return html`<main class="entrada"><section class="porta">${corpo}</section></main>`;
}

// ---------- moldura ----------
export const minhaVez = () => S.pedidos.filter((p) => p.status === 'aberto' && p.vez === S.eu);
export function moldura(rota, tela) {
  const n = minhaVez().length;
  const aba = rota.startsWith('projeto') ? 'projetos' : rota;
  const itens = [['hoje', 'Hoje'], ['projetos', 'Projetos'], ['vendas', 'Vendas'], ['calendario', 'Calendário'], ['pedidos', 'Pedidos']];
  return html`<a class="pular" href="#conteudo" data-a="pular">Ir para o conteúdo</a>
  <aside class="lado">
    <a class="marca" href="#/hoje" aria-label="The Woods, ir para Hoje"><svg viewBox="0 0 32 28" aria-hidden="true"><path d="M12 3 4 25h16z"/><path d="M22 10l-7 15h14z"/></svg></a>
    <nav aria-label="Principal"><div class="gotas" aria-hidden="true"><i></i></div>${itens.map(([id, t]) => html`<a href="#/${id}" data-aba="${id}" ${aba === id && html`data-ativa aria-current="${rota === id ? 'page' : 'true'}"`}>${icone(id)}<span>${t}</span>${id === 'pedidos' && n > 0 && html`<b class="conta" aria-label="${n} esperando você">${n}</b>`}</a>`)}${(S.eu === S.dono || (pessoa(S.eu).vendas ?? 'tudo') !== 'producao') && html`<a href="https://le0nardo-0liveira.github.io/meus-clientes/" target="_blank" rel="noopener" title="Meus Clientes abre em outra aba">${icone('fala')}<span>Meus Clientes</span></a>`}</nav>
    <div class="eu"><button class="so-icone" data-a="perfil" aria-label="Configurações" title="Configurações">${icone('config')}</button><button data-a="perfil" title="Seu perfil">${avatar(S.eu)}<b>${pessoa(S.eu).nome}</b></button></div>
  </aside>
  <main id="conteudo" data-tela="${rota}" tabindex="-1">
    <div class="topo"><button class="buscar" data-a="buscar">${icone('busca')}<span>Buscar</span><kbd>/</kbd></button>
      <button class="botao forte" data-a="criar">${icone('mais')}Criar</button><button class="so-icone eu-topo" data-a="perfil" aria-label="Configurações">${icone('config')}</button></div>
    ${tela}</main>`;
}

// ---------- hoje ----------
// Tarefas concluídas agora há pouco: ficam riscadas na lista enquanto dá para desfazer.
export const recentes = new Map();
function grupos(itens) {
  const h = hoje(), domingo = somar(segunda(h), 6);
  const g = [['Atrasadas', 'atrasado'], ['Hoje', 'perto'], ['Esta semana', ''], ['Mais adiante', ''], ['Sem data', '']].map(([nome, tom]) => ({ nome, tom, itens: [] }));
  for (const x of itens) g[!x.entrega ? 4 : x.entrega < h ? 0 : x.entrega === h ? 1 : x.entrega <= domingo ? 2 : 3].itens.push(x);
  return g.filter((x) => x.itens.length);
}
const linhaTarefa = (x) => (x.status
  ? html`<li><a href="#/projeto/${x.projeto}"><span class="ponto ${inicioDa(x).tipo}"></span><span class="cresce"><b>${x.nome}</b><small>${projeto(x.projeto).nome}. ${inicioDa(x).texto}</small></span>${prazo(x.entrega)}</a></li>`
  : html`<li class="tarefa ${pronto(x) && 'feita'}" data-id="${x.id}"><button class="concluir" data-a="concluir" data-id="${x.id}" role="checkbox" aria-checked="${String(pronto(x))}" aria-label="Concluir: ${x.titulo}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg></button><button data-a="abrirCartao" data-id="${x.id}"><span class="cresce"><b>${x.titulo}</b><small>${projeto(x.projeto).nome}</small></span>${prazo(x.entrega, pronto(x))}</button></li>`);

const cartela = (titulo, corpo, classe = '', extra = '') => html`<section class="cartela ${classe}"><header><h2>${titulo}</h2>${extra}</header>${corpo}</section>`;
export function telaHoje(v) {
  const h = new Date().getHours(), relogio = new Date().toTimeString().slice(0, 5);
  const vez = minhaVez();
  const agenda = eventosDe(S.eu, hoje());
  // Em destaque: a reunião que está acontecendo ou a próxima.
  const vem = agenda.find((e) => e.fim > relogio);
  const ativos = S.projetos.filter((p) => !p.arquivado);
  const ids = new Set(ativos.map((p) => p.id));
  const tarefas = S.cartoes.filter((c) => c.dono === S.eu && ids.has(c.projeto) && (!pronto(c) || recentes.has(c.id)));
  const etapas = S.etapas.filter((e) => e.dono === S.eu && ids.has(e.projeto) && e.status !== 'pronto');
  const porData = grupos([...etapas, ...tarefas].sort((a, b) => (a.entrega ?? '9').localeCompare(b.entrega ?? '9')));
  return html`<header class="titulo"><div class="frase"><h1>${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}${`, ${pessoa(S.eu).nome.split(' ')[0]}`}</h1>
    <p>${maiuscula(formatar(hoje(), { weekday: 'long', day: 'numeric', month: 'long' }))}. ${vez.length ? `${plural(vez.length, 'pedido espera', 'pedidos esperam')} sua resposta.` : 'Nenhum pedido espera sua resposta.'}</p></div></header>
  <div class="painel">
    ${v.meta}
    ${cartela('Agenda de hoje', agenda.length ? html`<ol class="agenda">${agenda.map((e) => html`<li><button class="${e === vem && 'vem'}" data-a="abrirEvento" data-id="${e.id}"><time>${e.inicio}</time><span class="cresce"><b>${e.titulo}</b><small>${e === vem && e.inicio <= relogio ? 'Agora, ' : ''}até ${e.fim}</small></span><span class="gente">${e.pessoas.slice(0, 3).map((p) => avatar(p, 'p'))}</span></button></li>`)}</ol>` : html`<p class="vazio">Dia livre de reuniões.</p>`, 'p-agenda', html`<a class="link" href="#/calendario">Ver tudo</a>`)}
    ${v.minhas}
    ${v.numeros}
    ${vez.length > 0 && html`<section class="p-tudo pedir"><h2>Esperando você</h2><div class="grade pedidos">${vez.map(pedido)}</div></section>`}
    ${cartela('Suas tarefas', html`${porData.length ? porData.map((g) => html`<h3 class="quando ${g.tom}">${g.nome}</h3><ul class="linhas">${g.itens.map(linhaTarefa)}</ul>`) : html`<p class="vazio">Nada com seu nome agora.</p>`}${v.retornos}`, 'p-tarefas')}
    ${cartela('Time agora', html`<ul class="linhas time">${S.pessoas.map((p) => { const s = situacao(p.id); return html`<li><div>${avatar(p.id)}<span class="cresce"><b>${nome(p.id)}</b><small>${s.texto}</small></span><span class="selo ${s.ocupado ? 'ocupado' : 'livre'}">${s.ocupado ? 'Ocupado' : 'Livre'}</span></div></li>`; })}</ul>`, 'p-time')}
    ${ativos.length ? html`<section class="bosque p-tudo" aria-label="Projetos">${ativos.map((p) => { const g = progresso(p.id); return html`<a href="#/projeto/${p.id}">${arvore(p.especie, g.parte)}<span class="chao"><b>${p.nome}</b><small>${g.total ? `${Math.round(g.parte * 100)}% pronto` : 'Acabou de ser plantado'}</small></span></a>`; })}</section>`
    : html`<section class="vazio-grande p-tudo">${arvore('pinheiro', 0)}<h2>Plante o primeiro projeto</h2><p>Cada projeto vira uma árvore. Ela cresce quando o time entrega.</p><button class="botao forte" data-a="novoProjeto">Criar projeto</button></section>`}
    ${v.grafico}${v.funil}
  </div>`;
}
function situacao(id) {
  const agora = new Date().toTimeString().slice(0, 5);
  const evs = eventosDe(id, hoje());
  const atual = evs.find((e) => e.inicio <= agora && e.fim > agora);
  if (atual) return { ocupado: true, texto: `${atual.titulo}, até ${atual.fim}` };
  const prox = evs.find((e) => e.inicio > agora);
  return { texto: prox ? `Próxima reunião às ${prox.inicio}` : 'Sem mais reuniões hoje' };
}

// ---------- projetos ----------
export function telaProjetos() {
  const cartao = (p) => {
    const g = progresso(p.id);
    const prox = etapasDe(p.id).filter((e) => e.status !== 'pronto' && e.entrega).sort((a, b) => a.entrega.localeCompare(b.entrega))[0];
    const gente = [...new Set([...etapasDe(p.id), ...cartoesDe(p.id)].map((x) => x.dono).filter(Boolean))];
    return html`<a class="pasta" href="#/projeto/${p.id}">${arvore(p.especie, g.parte)}
      <div><h2>${p.nome}</h2><p>${p.cliente || 'Projeto interno'}</p>
      <p class="proxima">${prox ? html`Próxima entrega: <b>${prox.nome}</b> ${prazo(prox.entrega)}` : 'Sem entrega marcada'}</p>
      <div class="barra" role="img" aria-label="${g.feitos} de ${g.total} itens prontos"><i style="width:${g.parte * 100}%"></i></div>
      <footer><span>${g.feitos} de ${g.total} prontos</span><span class="gente">${gente.map((x) => avatar(x, 'p'))}</span></footer></div></a>`;
  };
  const ativos = S.projetos.filter((p) => !p.arquivado), velhos = S.projetos.filter((p) => p.arquivado);
  return html`<header class="titulo"><div class="frase"><h1>Projetos</h1></div><button class="botao" data-a="novoProjeto">Novo projeto</button></header>
    ${ativos.length ? html`<div class="grade">${ativos.map(cartao)}</div>` : html`<p class="vazio">Nenhum projeto ainda.</p>`}
    ${velhos.length > 0 && html`<h2>Arquivados</h2><div class="grade velhos">${velhos.map(cartao)}</div>`}`;
}

export function telaProjeto(id, aba) {
  const p = projeto(id);
  if (!p) return html`<header class="titulo"><div class="frase"><h1>Projeto não encontrado</h1><p><a href="#/projetos">Ver todos os projetos</a></p></div></header>`;
  const g = progresso(id);
  const abas = [['', 'Acompanhar'], ['quadro', 'Quadro'], ['cliente', 'Cliente'], ['atividade', 'Atividade']];
  return html`<header class="titulo projeto"><div class="frase">${arvore(p.especie, g.parte)}<div><h1>${p.nome}</h1><p>${p.cliente || 'Projeto interno'}. ${g.feitos} de ${g.total} itens prontos.${p.arquivado ? ' Arquivado.' : ''}</p></div></div>
    <nav class="abas" aria-label="Partes do projeto">${abas.map(([a, t]) => html`<a href="#/projeto/${id}${a && `/${a}`}" ${aba === a && html`aria-current="page"`}>${t}</a>`)}</nav><button class="botao" data-a="editarProjeto" data-id="${id}">Editar</button></header>
    ${aba === 'quadro' ? quadro(id) : aba === 'atividade' ? atividade(id) : aba === 'cliente' ? telaFicha(id) : acompanhar(id)}`;
}

const NOME_STATUS = { fila: 'Na fila', fazendo: 'Fazendo', pronto: 'Pronto' };
function acompanhar(id) {
  const etapas = etapasDe(id);
  const abertos = cartoesDe(id).filter((c) => !pronto(c));
  const listas = Object.fromEntries(S.listas.map((l) => [l.id, l.nome]));
  const donos = [...new Set([...etapas.filter((e) => e.status !== 'pronto'), ...abertos].map((x) => x.dono))].sort((a, b) => (a ? 0 : 1) - (b ? 0 : 1));
  return html`<section><div class="cabeca"><h2>Entregas</h2><button class="botao" data-a="novaEtapa" data-id="${id}">Nova etapa</button></div>
    ${etapas.length ? html`<ol class="trilha">${etapas.map((e) => {
    const i = inicioDa(e), ruim = dataImpossivel(e);
    return html`<li class="${i.tipo}"><button class="etapa" data-a="editarEtapa" data-id="${e.id}"><span class="no"></span><h3>${e.nome}</h3>
        <span class="data">${e.entrega ? formatar(e.entrega) : 'Sem data'}</span>
        <span class="quem-faz">${avatar(e.dono, 'p')}${e.dono ? nome(e.dono) : 'Sem responsável'}</span>
        <span class="inicio">${i.texto}</span>
        ${ruim && html`<span class="alerta">A entrega é antes de ${ruim.nome} ficar pronto</span>`}</button>
        <label class="mudar"><span class="so-leitor">Situação de ${e.nome}</span><select id="st${e.id}" data-c="statusEtapa" data-id="${e.id}">${Object.entries(NOME_STATUS).map(([k, t]) => html`<option value="${k}" ${e.status === k && 'selected'}>${t}</option>`)}</select></label></li>`;
  })}</ol>` : html`<p class="vazio">Crie etapas como Design, Front e Back. Cada uma mostra quando a próxima pode começar.</p>`}</section>
  <section><h2>Quem está fazendo o quê</h2>
    ${donos.length ? html`<div class="fazendo">${donos.map((d) => html`<article><h3>${avatar(d)}${d ? nome(d) : 'Sem responsável'}</h3>
      <ul class="linhas">${etapas.filter((e) => e.dono === d && e.status === 'fazendo').map((e) => html`<li><div><span class="ponto indo"></span><span class="cresce"><b>Etapa ${e.nome}</b><small>Em andamento</small></span>${prazo(e.entrega)}</div></li>`)}
      ${abertos.filter((c) => c.dono === d).map((c) => html`<li><button data-a="abrirCartao" data-id="${c.id}"><span class="ponto"></span><span class="cresce"><b>${c.titulo}</b><small>${listas[c.lista]}</small></span>${prazo(c.entrega)}</button></li>`)}
      ${!abertos.some((c) => c.dono === d) && !etapas.some((e) => e.dono === d && e.status === 'fazendo') && html`<li><div><small>Esperando a vez: ${etapas.filter((e) => e.dono === d && e.status === 'fila').map((e) => e.nome).join(', ')}</small></div></li>`}</ul></article>`)}</div>`
    : html`<p class="vazio">Nada em aberto neste projeto.</p>`}</section>`;
}

function quadro(id) {
  return html`<div class="quadro" data-rola="quadro">${S.listas.filter((l) => l.projeto === id).map((l) => {
    const cs = naLista(l.id);
    return html`<section class="lista ${l.final && 'final'}" data-lista="${l.id}" aria-label="${l.nome}"><header><button class="nome-lista" data-a="editarLista" data-id="${l.id}" title="Editar lista">${l.nome}</button><span>${cs.length}</span></header>
      <div class="cartoes" data-rola="l${l.id}">${cs.map((c) => cartao(c, l.final))}</div>
      <form data-f="novoCartao" data-lista="${l.id}"><label class="so-leitor" for="nc${l.id}">Novo cartão em ${l.nome}</label><input id="nc${l.id}" name="titulo" placeholder="Adicionar cartão" maxlength="200" autocomplete="off"></form></section>`;
  })}<form class="nova-lista" data-f="novaLista" data-projeto="${id}"><label class="so-leitor" for="nl">Nova lista</label><input id="nl" name="nome" placeholder="Nova lista" maxlength="40" autocomplete="off"></form></div>`;
}
function cartao(c, final) {
  const itens = itensDe(c.id), falas = falasDe(c.id).length;
  return html`<div class="cartao" role="button" tabindex="0" draggable="true" data-a="abrirCartao" data-id="${c.id}" data-cartao="${c.id}">
    ${c.etiqueta && html`<span class="etiqueta ${c.etiqueta}">${ETIQUETAS[c.etiqueta]}</span>`}<b>${c.titulo}</b>
    <span class="rodape">${prazo(c.entrega, final)}${itens.length > 0 && html`<span>${icone('lista')}${itens.filter((i) => i.feito).length}/${itens.length}</span>`}${falas > 0 && html`<span>${icone('fala')}${falas}</span>`}<span class="cresce"></span>${c.dono && avatar(c.dono, 'p')}</span></div>`;
}

function atividade(id) {
  const lista = S.atividade.filter((a) => a.projeto === id);
  return lista.length ? html`<ol class="historia">${lista.map((a) => html`<li>${avatar(a.pessoa)}<p><b>${nome(a.pessoa)}</b> ${a.texto}<small>${faz(a.quando)}</small></p></li>`)}</ol>` : html`<p class="vazio">O que o time fizer neste projeto aparece aqui.</p>`;
}

// ---------- calendário ----------
export const INICIO_DIA = 7 * 60, FIM_DIA = 21 * 60;
const pct = (m) => ((Math.min(Math.max(m, INICIO_DIA), FIM_DIA) - INICIO_DIA) / (FIM_DIA - INICIO_DIA)) * 100;
export const faixa = (inicio, fim) => { const a = pct(minutos(inicio)), b = pct(minutos(fim)); return { a, t: Math.max(b - a, 2) }; };

export function telaCalendario(c) {
  const seg = segunda(c.data);
  const mes = formatar(c.data, { month: 'long', year: 'numeric' });
  const t = c.modo === 'mes' ? mes : c.modo === 'semana' ? `${formatar(seg)} a ${formatar(somar(seg, 6))}` : formatar(c.data, { weekday: 'long', day: 'numeric', month: 'long' });
  return html`<header class="titulo"><div class="frase"><h1>Calendário</h1></div><button class="botao" data-a="novaReuniao">Marcar reunião</button></header>
    <div class="ferramentas"><div class="passo"><button class="so-icone" data-a="calAndar" data-n="-1" aria-label="Voltar">${icone('antes')}</button><button class="botao" data-a="calHoje">Hoje</button><button class="so-icone" data-a="calAndar" data-n="1" aria-label="Avançar">${icone('depois')}</button></div>
      <h2 aria-live="polite">${maiuscula(t)}</h2>
      <div class="troca" role="group" aria-label="Visão">${[['equipe', 'Equipe'], ['semana', 'Semana'], ['mes', 'Mês']].map(([k, n]) => html`<button data-a="calModo" data-modo="${k}" aria-pressed="${c.modo === k}">${n}</button>`)}</div></div>
    ${c.modo !== 'equipe' && html`<div class="filtro" role="group" aria-label="Mostrar pessoas">${S.pessoas.map((p) => html`<button data-a="calPessoa" data-id="${p.id}" aria-pressed="${!c.ocultos.has(p.id)}">${avatar(p.id, 'p')}${nome(p.id)}</button>`)}</div>`}
    ${c.modo === 'mes' ? mesInteiro(c) : c.modo === 'semana' ? html`${semanaEmLista(c, seg)}${semana(c, seg)}` : equipe(c.data)}`;
}
const visiveis = (c, data) => eventosEm(data).filter((e) => e.pessoas.some((p) => !c.ocultos.has(p)));
const corDe = (e) => (e.urgente ? 'urgente' : e.pessoas.length > 2 ? 'grupo' : `c${pessoa(e.pessoas[0])?.cor}`);

function mesInteiro(c) {
  const primeiro = `${c.data.slice(0, 7)}-01`;
  const ini = segunda(primeiro);
  const semanas = Math.ceil((((paraData(primeiro).getDay() + 6) % 7) + new Date(+c.data.slice(0, 4), +c.data.slice(5, 7), 0).getDate()) / 7);
  return html`<div class="mes"><div class="nomes" aria-hidden="true">${['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((d) => html`<span>${d}</span>`)}</div>
    <div class="dias">${Array.from({ length: semanas * 7 }, (_, i) => {
    const d = somar(ini, i), evs = visiveis(c, d), entregas = S.etapas.filter((e) => e.entrega === d && !projeto(e.projeto).arquivado && !(e.dono && c.ocultos.has(e.dono)));
    const todos = [...entregas.map((e) => html`<a class="chip entrega" href="#/projeto/${e.projeto}" title="Entrega: ${e.nome}, ${projeto(e.projeto).nome}">${e.nome}, ${projeto(e.projeto).nome}</a>`),
      ...evs.map((e) => html`<button class="chip ${corDe(e)}" data-a="abrirEvento" data-id="${e.id}"><time>${e.inicio}</time> ${e.titulo}</button>`)];
    return html`<div class="dia ${d.slice(0, 7) !== c.data.slice(0, 7) && 'fora'} ${d === hoje() && 'hoje'}"><button class="numero" data-a="calDia" data-data="${d}" aria-label="Ver equipe em ${formatar(d, { day: 'numeric', month: 'long' })}">${+d.slice(8)}</button>${todos.slice(0, 3)}${todos.length > 3 && html`<button class="mais" data-a="calDia" data-data="${d}">mais ${todos.length - 3}</button>`}</div>`;
  })}</div></div>`;
}

// Reuniões no mesmo horário dividem a largura do dia.
function emColunas(evs) {
  const r = [];
  let grupo = [], fim = '';
  const fechar = () => { const n = Math.max(...grupo.map((g) => g.col)) + 1; grupo.forEach((g) => r.push({ ...g, n })); grupo = []; };
  for (const e of evs) {
    if (grupo.length && e.inicio >= fim) { fechar(); fim = ''; }
    let col = 0;
    while (grupo.some((g) => g.col === col && g.e.fim > e.inicio)) col++;
    grupo.push({ e, col });
    if (e.fim > fim) fim = e.fim;
  }
  if (grupo.length) fechar();
  return r;
}
const curto = (e) => minutos(e.fim) - minutos(e.inicio) < 60 && 'curto';
const HORAS = Array.from({ length: (FIM_DIA - INICIO_DIA) / 60 }, (_, i) => INICIO_DIA / 60 + i);
function semana(c, seg) {
  const ds = Array.from({ length: 7 }, (_, i) => somar(seg, i));
  return html`<div class="rolagem deitado" data-rola="semana"><div class="semana"><div class="cab"></div>${ds.map((d) => html`<button class="cab ${d === hoje() && 'hoje'}" data-a="calDia" data-data="${d}">${formatar(d, { weekday: 'short' })}<b>${+d.slice(8)}</b></button>`)}
    <div class="horas" aria-hidden="true">${HORAS.map((h) => html`<span>${h}h</span>`)}</div>
    ${ds.map((d) => html`<div class="coluna" data-novo="${d}">${emColunas(visiveis(c, d)).map(({ e, col, n }) => { const f = faixa(e.inicio, e.fim); return html`<button class="bloco ${corDe(e)} ${curto(e)}" style="top:${f.a}%;height:${f.t}%;left:${(col / n) * 100}%;width:${100 / n}%" data-a="abrirEvento" data-id="${e.id}" title="${e.titulo}, ${e.inicio} a ${e.fim}: ${e.pessoas.map(nome).join(', ')}"><b>${e.titulo}</b><small>${e.inicio} a ${e.fim}</small></button>`; })}${d === hoje() && agora('top')}</div>`)}</div></div>`;
}
// No celular a semana vira uma lista de dias: sete colunas não cabem sem rolar para o lado.
const semanaEmLista = (c, seg) => html`<ol class="em-pe folha dias-lista">${Array.from({ length: 7 }, (_, i) => somar(seg, i)).map((d) => { const evs = visiveis(c, d); return html`<li class="${d === hoje() && 'hoje'}"><button class="dia-nome" data-a="calDia" data-data="${d}" aria-label="Ver equipe em ${formatar(d, { day: 'numeric', month: 'long' })}">${formatar(d, { weekday: 'short' })}<b>${+d.slice(8)}</b></button><div>${evs.length ? evs.map((e) => html`<button class="linha-evento ${corDe(e)}" data-a="abrirEvento" data-id="${e.id}"><time>${e.inicio}</time><span class="cresce">${e.titulo}</span></button>`) : html`<small>Livre</small>`}</div></li>`; })}</ol>`;
const agora = (lado) => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m > INICIO_DIA && m < FIM_DIA && html`<i class="agora" style="${lado}:${pct(m)}%"></i>`; };

// No celular: pessoas lado a lado e o dia descendo, para caber todo mundo sem rolar para o lado.
function equipeEmPe(data) {
  return html`<div class="rolagem em-pe" data-rola="em-pe"><div class="semana time" style="--n:${S.pessoas.length}"><div class="cab"></div>${S.pessoas.map((p) => html`<div class="cab">${avatar(p.id)}<span>${nome(p.id)}</span></div>`)}
    <div class="horas" aria-hidden="true">${HORAS.map((h) => html`<span>${h}h</span>`)}</div>
    ${S.pessoas.map((p) => html`<div class="coluna" data-novo="${data}" data-pessoa="${p.id}" data-eixo="y">${emColunas(eventosDe(p.id, data)).map(({ e, col, n }) => { const f = faixa(e.inicio, e.fim); return html`<button class="bloco ${e.urgente ? 'urgente' : `c${p.cor}`} ${curto(e)}" style="top:${f.a}%;height:${f.t}%;left:${(col / n) * 100}%;width:${100 / n}%" data-a="abrirEvento" data-id="${e.id}" title="${e.titulo}, ${e.inicio} a ${e.fim}"><b>${e.titulo}</b><small>${e.inicio}</small></button>`; })}${data === hoje() && agora('top')}</div>`)}</div></div>`;
}
function equipe(data) {
  return html`${equipeEmPe(data)}<div class="rolagem deitado" data-rola="equipe"><div class="equipe"><div class="regua" aria-hidden="true"><span></span><div>${HORAS.map((h) => html`<span>${h}h</span>`)}</div></div>
    ${S.pessoas.map((p) => { const evs = eventosDe(p.id, data); return html`<div class="raia"><div class="quem-e">${avatar(p.id)}<span><b>${nome(p.id)}</b><small>${evs.length ? plural(evs.length, 'reunião', 'reuniões') : 'Dia livre'}</small></span></div>
      <div class="linha-tempo" data-novo="${data}" data-pessoa="${p.id}">${emColunas(evs).map(({ e, col, n }) => { const f = faixa(e.inicio, e.fim); return html`<button class="bloco ${e.urgente ? 'urgente' : `c${p.cor}`} ${curto(e)}" style="left:${f.a}%;width:${f.t}%;top:${10 + (col / n) * 80}%;height:${80 / n}%" data-a="abrirEvento" data-id="${e.id}" title="${e.titulo}, ${e.inicio} a ${e.fim}"><b>${e.titulo}</b><small>${e.inicio} a ${e.fim}</small></button>`; })}${data === hoje() && agora('left')}</div></div>`; })}</div></div>
    <p class="nota">Clique em um espaço livre para marcar uma reunião com a pessoa naquele horário.</p>`;
}

// Miniatura da agenda usada dentro dos formulários de reunião.
export function disponibilidade(pessoas, data, inicio, fim, ignorar) {
  if (!data || !pessoas.length) return html`<p class="nota">Escolha as pessoas e o dia para ver quem está livre.</p>`;
  const f = inicio < fim && faixa(inicio, fim);
  return html`<div class="dispo"><div class="escala" aria-hidden="true">${[8, 12, 16, 20].map((h) => html`<span style="left:${pct(h * 60)}%">${h}h</span>`)}</div>${pessoas.map((p) => html`<div><span>${nome(p)}</span><div class="fio">${eventosDe(p, data).filter((e) => e.id !== ignorar).map((e) => { const x = faixa(e.inicio, e.fim); return html`<i class="c${pessoa(p).cor}" style="left:${x.a}%;width:${x.t}%" title="${e.titulo}"></i>`; })}${f && html`<em style="left:${f.a}%;width:${f.t}%"></em>`}</div></div>`)}</div>`;
}

// ---------- pedidos ----------
// Resolvido: ninguém precisa fazer mais nada no pedido.
const resolvido = (p) => !['aberto', 'aceito'].includes(p.status) || (p.tipo === 'reuniao' && p.status === 'aceito');
const possoApagar = (p) => resolvido(p) && (S.eu === S.dono || p.de === S.eu || p.para === S.eu);
const SITUACAO = { aberto: 'Esperando resposta', aceito: 'Aceito', recusado: 'Recusado', concluido: 'Concluído', cancelado: 'Cancelado' };
export function pedido(p) {
  const minha = p.status === 'aberto' && p.vez === S.eu;
  const reuniao = p.tipo === 'reuniao';
  const choque = minha && reuniao ? choques([S.eu], p.data, p.inicio, p.fim) : [];
  const remarcado = reuniao && p.status === 'aberto' && p.vez === p.de;
  const b = (r, t, forte) => html`<button class="botao ${forte && 'forte'}" data-a="responder" data-id="${p.id}" data-r="${r}">${t}</button>`;
  return html`<article class="pedido ${p.urgente && p.status === 'aberto' && 'urgente'}">
    <div class="rota">${avatar(p.de)}<svg viewBox="0 0 24 10" aria-hidden="true"><path d="M1 5h20M17 1l4 4-4 4"/></svg>${avatar(p.para)}<span><b>${nome(p.de)}</b> pediu ${reuniao ? 'uma reunião com' : 'para'} <b>${p.para === S.eu ? 'você' : nome(p.para)}</b></span>${p.urgente ? html`<strong class="selo urgente">Urgente</strong>` : ''}</div>
    <h3>${p.titulo}</h3>${p.detalhes && html`<p>${p.detalhes}</p>`}
    <p class="info">${reuniao ? html`<b>${maiuscula(perto(p.data))}, ${p.inicio} a ${p.fim}</b>` : p.data ? html`Entrega: <b>${perto(p.data)}</b>` : 'Sem prazo'}${p.projeto && html`<a href="#/projeto/${p.projeto}">${projeto(p.projeto).nome}</a>`}<span class="selo ${p.status}">${remarcado ? `${nome(p.para)} propôs este horário` : SITUACAO[p.status]}</span></p>
    ${choque.length > 0 && html`<p class="alerta">Nesse horário você já tem ${choque.map((c) => `${c.evento.titulo} (${c.evento.inicio} a ${c.evento.fim})`).join(' e ')}.</p>`}
    <div class="acoes">
      ${minha && html`${b('aceito', 'Aceitar', true)}${reuniao && html`<button class="botao" data-a="remarcar" data-id="${p.id}">Propor outro horário</button>`}${b('recusado', 'Recusar')}`}
      ${p.status === 'aberto' && p.de === S.eu && !minha && b('cancelado', 'Cancelar pedido')}
      ${p.status === 'aceito' && !reuniao && p.para === S.eu && b('concluido', 'Marcar como concluído', true)}
      ${p.cartao && html`<button class="botao" data-a="abrirCartao" data-id="${p.cartao}">Ver cartão</button>`}
      ${p.evento && html`<button class="botao" data-a="abrirEvento" data-id="${p.evento}">Ver no calendário</button>`}
      ${possoApagar(p) && html`<button class="botao" data-a="apagarPedidos" data-ids="${p.id}">Apagar</button>`}</div></article>`;
}
export function telaPedidos(f) {
  const quem = { mim: (p) => p.para === S.eu || p.vez === S.eu, eu: (p) => p.de === S.eu, todos: () => true }[f.quem];
  const lista = S.pedidos.filter((p) => quem(p) && (f.tipo === 'tudo' || p.tipo === f.tipo || !S.pedidos.some((x) => x.tipo === 'reuniao')));
  const abertos = lista.filter((p) => !resolvido(p)).sort((a, b) => b.urgente - a.urgente || b.id - a.id);
  const fim = lista.filter((p) => !abertos.includes(p));
  const apagaveis = fim.filter(possoApagar);
  const troca = (chave, ops, rotulo) => html`<div class="troca" role="group" aria-label="${rotulo}">${ops.map(([k, t]) => html`<button data-a="filtrarPedidos" data-chave="${chave}" data-v="${k}" aria-pressed="${f[chave] === k}">${t}</button>`)}</div>`;
  return html`<header class="titulo"><div class="frase"><h1>Pedidos</h1></div><div class="par"><button class="botao" data-a="pedirTarefa">Pedir tarefa</button></div></header>
    <div class="ferramentas">${troca('quem', [['mim', 'Para mim'], ['eu', 'Que eu fiz'], ['todos', 'Do time']], 'De quem')}${S.pedidos.some((p) => p.tipo === 'reuniao') && troca('tipo', [['tudo', 'Tudo'], ['tarefa', 'Tarefas'], ['reuniao', 'Reuniões']], 'Tipo')}</div>
    ${abertos.length ? html`<div class="grade pedidos">${abertos.map(pedido)}</div>` : html`<p class="vazio">Nenhum pedido em aberto aqui.</p>`}
    ${fim.length > 0 && html`<div class="cabeca resolvidos"><h2>Resolvidos</h2>${apagaveis.length > 0 && html`<button class="botao" data-a="apagarPedidos" data-ids="${apagaveis.map((p) => p.id).join(',')}">Apagar resolvidos</button>`}</div><div class="grade pedidos passados">${fim.map(pedido)}</div>`}`;
}
