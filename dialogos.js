// Janelas: criar e editar projeto, etapa, cartão, reunião e pedido.
import { S, html, icone, avatar, nome, pessoa, projeto, etapasDe, itensDe, falasDe, hoje, somar, formatar, minutos, relogio, choques, faz } from './base.js?v=e84be33152';
import { remendar } from './remendo.js?v=e84be33152';
import { ESPECIES, arvore } from './arvores.js?v=e84be33152';
import { ETIQUETAS, disponibilidade } from './telas.js?v=e84be33152';
import { entenderFrase } from './frase.js?v=e84be33152';
import { situacaoDosAvisos } from './sino.js?v=e84be33152';
import { podeVender, PARTES } from './vendas.js?v=e84be33152';

const dlg = document.getElementById('dialogo');
let refazer = null; // redesenha a janela aberta quando os dados mudam

export function abrir(conteudo, aoMudar = null) {
  refazer = aoMudar;
  dlg.innerHTML = conteudo;
  if (!dlg.open) dlg.showModal();
}
export const fechar = () => dlg.open && dlg.close();
// O aviso de fechamento chega atrasado: se outra janela já abriu, não apaga o conteúdo dela.
dlg.addEventListener('close', () => { if (!dlg.open) { refazer = null; dlg.innerHTML = ''; } });
// Clique fora fecha, mas só se o clique também começou fora (não ao selecionar texto).
let comecouFora = false;
dlg.addEventListener('pointerdown', (e) => { comecouFora = e.target === dlg; });
dlg.addEventListener('click', (e) => { if (e.target === dlg && comecouFora) fechar(); });

export function atualizar() {
  if (!dlg.open || !refazer) return;
  const c = refazer();
  if (!c) return fechar();
  remendar(dlg, c);
}

// ---------- peças ----------
export const opcoes = (lista, atual) => lista.map(([v, t]) => html`<option value="${v}" ${String(v) === String(atual ?? '') && 'selected'}>${t}</option>`);
export const selPessoa = (atual, vazio = 'Sem responsável', filtro = () => true) => html`${vazio && html`<option value="">${vazio}</option>`}${opcoes(S.pessoas.filter(filtro).map((p) => [p.id, p.id === S.eu ? `${p.nome} (você)` : p.nome]), atual)}`;
const selProjeto = (atual) => html`<option value="">Nenhum</option>${opcoes(S.projetos.filter((p) => !p.arquivado || p.id === atual).map((p) => [p.id, p.nome]), atual)}`;
export const topo = (t) => html`<header><h2 id="dlg-titulo">${t}</h2><button type="button" class="so-icone" data-a="fechar" aria-label="Fechar">${icone('fechar')}</button></header>`;
export const base = (t, f, attrs, corpo, botao, extra = '') => html`<form class="janela" data-f="${f}" ${attrs}>${topo(t)}${corpo}<p class="erro" role="alert"></p><footer>${extra}<span class="cresce"></span><button type="button" class="botao" data-a="fechar">Cancelar</button><button class="botao forte">${botao}</button></footer></form>`;
const horas = (d) => html`<div class="tres"><label>Dia<input type="date" name="data" value="${d.data}" required></label><label>Início<input type="time" name="inicio" value="${d.inicio}" step="300" required></label><label>Fim<input type="time" name="fim" value="${d.fim}" step="300" required></label></div>`;
const proximaHora = () => {
  const m = (new Date().getHours() + 1) * 60;
  return m > 1080 || m < 480 ? { data: m > 1080 ? somar(hoje(), 1) : hoje(), inicio: '09:00', fim: '10:00' } : { data: hoje(), inicio: relogio(m), fim: relogio(m + 60) };
};

// Criar: uma frase vira tarefa ou reunião. Os botões de sempre ficam embaixo.
let projetoDaTela = null;
export function menuCriar(aberto = null, volta = null) {
  projetoDaTela = aberto;
  const v = volta ?? {};
  abrir(html`<div class="janela menor criar">${topo('Criar')}
    ${S.projetos.some((p) => !p.arquivado) && html`<form data-f="frase"><label><span>Escreva ou fale</span><textarea id="frase" name="frase" data-i="frase" rows="2" maxlength="300" autocomplete="off" enterkeyhint="done" ${matchMedia('(hover: hover)').matches && 'autofocus'} placeholder="${exemplo()}">${v.frase}</textarea></label>
      <input type="hidden" name="tipo" value="tarefa">
      <div id="entendido" hidden>
        <div class="so-tarefa"><label>Tarefa<input name="titulo" maxlength="200" autocomplete="off"></label>
          <div class="dois"><label>Quem faz<select name="dono">${selPessoa()}</select></label><label>Entrega<input type="date" name="entrega"></label></div>
          <label>Projeto<select name="projeto"><option value="">Escolha</option>${opcoes(S.projetos.filter((p) => !p.arquivado).map((p) => [p.id, p.nome]))}</select></label></div>
        <p class="so-reuniao" id="resumo-reuniao"></p>
        <p class="erro" role="alert"></p>
        <button class="botao forte"><span class="so-tarefa">Criar tarefa</span><span class="so-reuniao">Conferir reunião</span></button></div></form>`}
    <div class="menu">${[['pedirTarefa', 'Pedir tarefa', 'Peça algo a alguém do time'], ['novaReuniao', 'Marcar reunião', 'Entra direto na agenda de todos'], ...(podeVender() ? [['novaVenda', 'Nova venda', 'Entra no funil de vendas']] : []), ['novoProjeto', 'Novo projeto', 'Pasta com entregas e quadro']].map(([a, t, s]) => html`<button data-a="${a}"><b>${t}</b><small>${s}</small></button>`)}</div></div>`);
  if (!volta) return;
  lerFrase();
  const c = dlg.querySelector('form').elements;
  for (const k of ['titulo', 'dono', 'entrega', 'projeto']) { c[k].value = v[k]; c[k].dataset.mexido = 1; }
}
function exemplo() {
  const p = S.projetos.find((x) => !x.arquivado), outra = S.pessoas.find((x) => x.id !== S.eu);
  return `${outra ? outra.nome.split(' ')[0] : 'Eu'} revisar textos de ${p.nome} até sexta`;
}
const entender = (frase) => entenderFrase(frase, { pessoas: S.pessoas, projetos: S.projetos.filter((p) => !p.arquivado), eu: S.eu, hoje: hoje() });
export function lerFrase() {
  const f = dlg.querySelector('form[data-f=frase]'), c = f.elements;
  const r = entender(c.frase.value);
  const vazia = !c.frase.value.trim();
  document.getElementById('entendido').hidden = vazia;
  dlg.querySelector('.menu').hidden = !vazia;
  f.querySelector('.erro').textContent = '';
  c.tipo.value = f.dataset.tipo = r.tipo;
  const ativos = S.projetos.filter((p) => !p.arquivado);
  // Sem projeto na frase: vale o que está aberto na tela ou, se só houver um, ele mesmo.
  const projetoId = r.projeto ?? ativos.find((p) => p.id === projetoDaTela)?.id ?? (ativos.length === 1 ? ativos[0].id : '');
  // O que a pessoa corrigiu à mão não é trocado.
  for (const [k, v] of Object.entries({ titulo: r.titulo, dono: r.dono, entrega: r.data, projeto: projetoId })) if (!c[k].dataset.mexido) c[k].value = v ?? '';
  if (r.tipo === 'reuniao') document.getElementById('resumo-reuniao').innerHTML = html`<b>${r.titulo}</b><br>${r.data ? formatar(r.data, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Sem dia'}${r.hora ? ` às ${r.hora}` : ''}. Com ${r.pessoas.filter((p) => p !== S.eu).map(nome).join(', ') || 'mais ninguém por enquanto'}.`;
}
export function reuniaoDaFrase(frase) {
  const r = entender(frase);
  const p = proximaHora();
  const inicio = r.hora ?? (r.data && r.data !== p.data ? '09:00' : p.inicio);
  janelaReuniao({ titulo: r.titulo, data: r.data ?? p.data, inicio, fim: relogio(Math.min(minutos(inicio) + 60, 1439)), pessoas: [...new Set([S.eu, ...r.pessoas])], projeto: r.projeto });
}

// ---------- projeto ----------
export function janelaProjeto(p, novo = {}) {
  const especie = p?.especie ?? Object.keys(ESPECIES)[S.projetos.length % 3];
  abrir(base(p ? 'Editar projeto' : 'Novo projeto', 'projeto', html`data-id="${p?.id}"`, html`
    <label>Nome<input name="nome" value="${p?.nome ?? novo.nome}" required maxlength="80" autofocus placeholder="Site de contabilidade"></label>
    <label>Cliente<input name="cliente" value="${p?.cliente ?? novo.cliente}" maxlength="80" placeholder="Opcional"></label>
    <fieldset class="especies"><legend>Árvore do projeto</legend>${Object.entries(ESPECIES).map(([k, t]) => html`<label><input type="radio" name="especie" value="${k}" ${k === especie && 'checked'}>${arvore(k, 1)}${t}</label>`)}</fieldset>
    ${!p && html`<label>Começar com<select name="modelo"><option value="site">Etapas de site: Design, Front, Back, Publicação</option><option value="">Sem etapas</option></select></label>`}`,
  p ? 'Salvar' : 'Criar projeto', p && html`<button type="button" class="botao" data-a="arquivar" data-id="${p.id}" data-v="${p.arquivado ? '' : 1}">${p.arquivado ? 'Desarquivar' : 'Arquivar'}</button>${(S.eu === S.dono || p.criado_por === S.eu) && html`<button type="button" class="botao perigo" data-a="excluirProjeto" data-id="${p.id}">Apagar</button>`}`));
}

export function janelaEtapa(idProjeto, e) {
  const outras = etapasDe(idProjeto).filter((x) => x.id !== e?.id);
  abrir(base(e ? `Etapa ${e.nome}` : 'Nova etapa', 'etapa', html`data-id="${e?.id}" data-projeto="${idProjeto}"`, html`
    <label>Nome<input name="nome" value="${e?.nome}" required maxlength="60" placeholder="Front"></label>
    <div class="dois"><label>Quem faz<select name="dono">${selPessoa(e?.dono)}</select></label><label>Entrega<input type="date" name="entrega" value="${e?.entrega}"></label></div>
    <label>Só começa depois de<select name="depende"><option value="">Nenhuma, pode começar já</option>${opcoes(outras.map((x) => [x.id, x.entrega ? `${x.nome} (${formatar(x.entrega)})` : x.nome]), e ? e.depende : outras.at(-1)?.id)}</select></label>`,
  e ? 'Salvar' : 'Criar etapa', e && html`<button type="button" class="botao perigo" data-a="excluirEtapa" data-id="${e.id}">Excluir</button>`));
}

export const janelaLista = (l) => abrir(base('Editar lista', 'lista', html`data-id="${l.id}"`, html`<label>Nome<input name="nome" value="${l.nome}" required maxlength="40"></label>${l.final ? html`<p class="nota">Cartões nesta lista contam como prontos e fazem a árvore crescer.</p>` : ''}`, 'Salvar', !l.final && html`<button type="button" class="botao perigo" data-a="excluirLista" data-id="${l.id}">Excluir</button>`));

// ---------- cartão ----------
export function janelaCartao(id) {
  const desenhar = () => {
    const c = S.cartoes.find((x) => x.id === id);
    if (!c) return null;
    const itens = itensDe(id), falas = falasDe(id), ped = S.pedidos.find((p) => p.cartao === id);
    const campo = (n) => html`id="cc-${n}" data-c="campoCartao" data-id="${id}" name="${n}"`;
    return html`<div class="janela larga">${topo(projeto(c.projeto).nome)}
      <label><span class="so-leitor">Título</span><textarea class="titulo-cartao" rows="1" ${campo('titulo')} maxlength="200">${c.titulo}</textarea></label>
      ${ped && html`<p class="nota">Pedido de ${nome(ped.de)} para ${nome(ped.para)}, ${faz(ped.criado)}.</p>`}
      <div class="quatro"><label>Quem faz<select ${campo('dono')}>${selPessoa(c.dono)}</select></label><label>Entrega<input type="date" ${campo('entrega')} value="${c.entrega}"></label>
        <label>Lista<select id="cc-lista" data-c="moverCartao" data-id="${id}">${opcoes(S.listas.filter((l) => l.projeto === c.projeto).map((l) => [l.id, l.nome]), c.lista)}</select></label>
        <label>Tipo<select ${campo('etiqueta')}><option value="">Nenhum</option>${opcoes(Object.entries(ETIQUETAS), c.etiqueta)}</select></label></div>
      <label>Descrição<textarea rows="3" ${campo('descricao')} maxlength="5000" placeholder="Detalhes, links, combinados…">${c.descricao}</textarea></label>
      <h3>Passos${itens.length > 0 && html` <small>${itens.filter((i) => i.feito).length} de ${itens.length}</small>`}</h3>
      <ul class="passos">${itens.map((i) => html`<li data-id="${i.id}"><label><input type="checkbox" id="it${i.id}" data-c="marcarItem" data-id="${i.id}" ${!!i.feito && 'checked'}><span>${i.texto}</span></label><button class="so-icone" data-a="excluirItem" data-id="${i.id}" aria-label="Excluir passo: ${i.texto}">${icone('fechar')}</button></li>`)}</ul>
      <form data-f="novoItem" data-cartao="${id}"><label class="so-leitor" for="ni">Novo passo</label><input id="ni" name="texto" maxlength="200" placeholder="Adicionar passo" autocomplete="off"></form>
      <h3>Conversa</h3><ul class="falas">${falas.map((f) => html`<li>${avatar(f.pessoa)}<div><b>${nome(f.pessoa)}</b> <small>${faz(f.quando)}</small><p>${f.texto}</p></div></li>`)}</ul>
      <form class="falar" data-f="comentar" data-cartao="${id}"><label class="so-leitor" for="nf">Comentar</label><input id="nf" name="texto" maxlength="2000" placeholder="Escreva um comentário" autocomplete="off"><button class="botao">Enviar</button></form>
      <p class="erro" role="alert"></p><footer><button class="botao perigo" data-a="excluirCartao" data-id="${id}">Excluir cartão</button></footer></div>`;
  };
  const c = desenhar();
  if (c) abrir(c, desenhar);
}

// ---------- reunião ----------
export function janelaReuniao(e = {}) {
  const novo = !e.id;
  const d = { ...proximaHora(), ...e };
  const marcadas = new Set(e.pessoas ?? [S.eu]);
  const pode = novo || e.criado_por === S.eu || e.pessoas.includes(S.eu);
  if (!pode) {
    return abrir(html`<div class="janela">${topo(e.titulo)}<p><b>${formatar(e.data, { weekday: 'long', day: 'numeric', month: 'long' })}, ${e.inicio} a ${e.fim}</b></p>
      ${e.projeto && html`<p>Projeto: ${projeto(e.projeto).nome}</p>`}<ul class="presentes">${e.pessoas.map((p) => html`<li>${avatar(p)}${nome(p)}</li>`)}</ul><p class="nota">Só quem participa pode alterar.</p></div>`);
  }
  abrir(base(novo ? 'Marcar reunião' : 'Reunião', 'reuniao', html`data-id="${e.id}" data-agenda="1"`, html`
    <label>Assunto<input name="titulo" value="${e.titulo}" required maxlength="120"></label>
    ${horas(d)}
    <fieldset class="escolher"><legend>Quem precisa participar</legend>${S.pessoas.map((p) => html`<label><input type="checkbox" name="pessoas" value="${p.id}" ${marcadas.has(p.id) && 'checked'}>${avatar(p.id, 'p')}${nome(p.id)}</label>`)}</fieldset>
    <div id="agenda-form"></div>
    <label>Projeto<select name="projeto">${selProjeto(e.projeto)}</select></label>`,
  novo ? 'Marcar' : 'Salvar', !novo && html`<button type="button" class="botao perigo" data-a="excluirEvento" data-id="${e.id}">Cancelar reunião</button>`));
  verAgenda();
}

// ---------- pedidos ----------
export function janelaPedido(d = {}) {
  abrir(base('Pedir tarefa', 'pedido', '', html`
    <label>Para quem<select name="para" required>${selPessoa(d.para, 'Escolha', (p) => p.id !== S.eu)}</select></label>
    <label>O que precisa ser feito<input name="titulo" required maxlength="120" placeholder="Imagem para a página inicial"></label>
    <div class="dois"><label>Para quando<input type="date" name="data" min="${hoje()}"></label><label>Projeto<select name="projeto">${selProjeto(d.projeto)}</select></label></div>
    <label>Detalhes<textarea name="detalhes" rows="3" maxlength="2000" placeholder="Opcional"></textarea></label>
    <label class="chave"><input type="checkbox" name="urgente" value="1"><span>Urgente</span></label>
    <p class="nota">Com um projeto escolhido, o pedido aceito vira um cartão no quadro.</p>`, 'Enviar pedido'));
}
export function janelaRemarcar(p) {
  abrir(base('Propor outro horário', 'remarcar', html`data-id="${p.id}" data-agenda="1" data-pessoas="${p.de},${p.para}"`, html`<p><b>${p.titulo}</b></p>${horas(p)}<div id="agenda-form"></div>`, 'Propor'));
  verAgenda();
}

// Quem participa e quando, lido do formulário aberto.
export function lerAgenda() {
  const f = dlg.querySelector('form[data-agenda]');
  if (!f) return null;
  const v = new FormData(f);
  const pessoas = f.dataset.pessoas ? f.dataset.pessoas.split(',').map(Number)
    : v.getAll('pessoas').map(Number);
  return { f, pessoas, data: v.get('data'), inicio: v.get('inicio'), fim: v.get('fim'), ignorar: Number(f.dataset.id) || undefined };
}
export function verAgenda() {
  const a = lerAgenda();
  if (!a) return;
  const ignorar = a.f.dataset.f === 'reuniao' ? a.ignorar : undefined;
  const c = choques(a.pessoas, a.data, a.inicio, a.fim, ignorar);
  document.getElementById('agenda-form').innerHTML = html`${disponibilidade(a.pessoas, a.data, a.inicio, a.fim, ignorar)}
    ${a.data && a.pessoas.length > 0 && html`<div class="veredito ${c.length ? 'choque' : 'ok'}" role="status"><span>${!(a.inicio < a.fim) ? 'O fim precisa ser depois do início.' : c.length ? c.map(({ p, evento }) => `${nome(p)} já tem ${evento.titulo} (${evento.inicio} a ${evento.fim}).`).join(' ') : a.pessoas.length > 1 ? 'Todos livres neste horário.' : 'Horário livre.'}</span>
    <button type="button" class="link" data-a="sugerir">Achar horário livre</button></div>`}`;
}
export const duracao = (a) => (a.inicio < a.fim ? minutos(a.fim) - minutos(a.inicio) : 60);

const TEMAS = { auto: 'Automático', claro: 'Claro', escuro: 'Escuro' };
function linhaAvisos() {
  const s = situacaoDosAvisos();
  return s && html`<div class="tema" role="group" aria-labelledby="avisos-nome"><span id="avisos-nome">Avisos neste aparelho</span>${s.nota ? html`<p class="nota">${s.nota}</p>` : html`<div>${[[1, 'Ligados'], ['', 'Desligados']].map(([v, t]) => html`<button type="button" data-a="avisosAparelho" data-v="${v}" aria-pressed="${String(s.ligado === !!v)}">${t}</button>`)}</div>`}</div>`;
}
// Troca só esta linha: o que já foi digitado na janela continua lá.
export const verAvisos = () => { const l = document.getElementById('linha-avisos'); if (l) l.innerHTML = linhaAvisos() ?? ''; };
export const janelaPerfil = () => abrir(base('Configurações', 'perfil', '', html`
    <label>Nome<input name="nome" value="${pessoa(S.eu).nome}" required maxlength="40"></label>
    <label>O que você faz no time<input name="funcao" value="${pessoa(S.eu).funcao}" maxlength="40"></label>
    <fieldset><legend>Conta</legend><div class="par"><button type="button" class="botao" data-a="trocarSenha">Trocar senha</button>${S.eu === S.dono && html`<button type="button" class="botao" data-a="acessos">Administrar time</button>`}<button type="button" class="botao" data-a="sair">Sair da conta</button></div></fieldset>
    <div id="linha-avisos">${linhaAvisos()}</div>
    <div class="tema" role="group" aria-labelledby="tema-nome"><span id="tema-nome">Aparência</span><div>${Object.entries(TEMAS).map(([k, t]) => html`<button type="button" data-a="tema" data-v="${k}" aria-pressed="${window.tema.ler() === k}">${t}</button>`)}</div></div>`, 'Salvar'));
export const janelaSenha = () => abrir(base('Trocar senha', 'senha', '', html`<label>Senha atual<input name="atual" type="password" required maxlength="200" autocomplete="current-password"></label><label>Senha nova<input name="senha" type="password" required minlength="8" maxlength="72" autocomplete="new-password"></label><p class="nota">Seus outros aparelhos vão pedir a senha nova.</p>`, 'Trocar'));
export const janelaAcessos = () => abrir(html`<div class="janela">${topo('Administrar time')}${S.codigo && html`<form class="falar" data-f="codigo"><label class="cresce">Código da equipe<input id="codigo-equipe" name="codigo" value="${S.codigo}" required minlength="8" maxlength="60" autocomplete="off"></label><button class="botao">Trocar</button></form><p class="nota">Mande o endereço do site e este código para quem vai entrar no time. Trocar não afeta quem já entrou.</p>`}<p class="nota">Para quem esqueceu a senha: gere um link e mande só para a pessoa. Vale por 24 horas, uma vez.</p>${S.pessoas.some((p) => p.vendas) && html`<p class="nota">Em Vendas, o <b>Comercial</b> cuida até Vendido, e a <b>Produção</b> cuida de Fazendo e Terminado. Todos veem tudo.</p>`}<ul class="linhas acessos">${S.pessoas.filter((p) => p.id !== S.eu).map((p) => html`<li><div>${avatar(p.id)}<span class="cresce"><b>${p.nome}</b><small>${p.funcao}</small></span>${p.vendas && html`<label class="parte-venda"><span>Em Vendas, mexe em</span><select id="pv${p.id}" data-c="parteVenda" data-id="${p.id}">${opcoes(Object.entries(PARTES), p.vendas)}</select></label>`}<button class="botao" data-a="linkSenha" data-id="${p.id}">Gerar link</button><button class="botao" data-a="passarAdmin" data-id="${p.id}">Tornar administrador</button><button class="botao perigo" data-a="removerPessoa" data-id="${p.id}">Remover do time</button></div></li>`)}</ul>${S.pessoas.length < 2 && html`<p class="vazio">Só você está no time.</p>`}${S.todas.some((p) => p.saiu) && html`<h3>Removidos</h3><ul class="linhas">${S.todas.filter((p) => p.saiu).map((p) => html`<li><div>${avatar(p.id)}<b class="cresce">${p.nome}</b><button class="botao" data-a="voltarPessoa" data-id="${p.id}">Trazer de volta</button></div></li>`)}</ul>`}<p class="erro" role="alert"></p></div>`);
export const janelaLink = (p, link) => abrir(html`<div class="janela">${topo(`Link para ${p.nome}`)}<label>Mande só para essa pessoa<input id="link" readonly value="${link}"></label><footer><button class="botao forte" data-a="copiarLink">Copiar link</button></footer></div>`);

export function confirmar(titulo, texto, botao, acao) {
  abrir(html`<form class="janela menor" data-f="confirmar">${topo(titulo)}<p>${texto}</p><p class="erro" role="alert"></p><footer><span class="cresce"></span><button type="button" class="botao" data-a="fechar">Voltar</button><button class="botao forte perigo">${botao}</button></footer></form>`);
  dlg.querySelector('form').acao = acao;
}

// ---------- busca ----------
export function janelaBusca() {
  abrir(html`<div class="janela busca"><h2 id="dlg-titulo" class="so-leitor">Buscar</h2><label class="so-leitor" for="q">Buscar</label><input id="q" type="search" data-i="buscar" placeholder="Buscar projeto, cartão, venda ou contato" autocomplete="off"><ul class="linhas" id="achados"></ul></div>`);
  buscar('');
}
const simples = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function buscar(q) {
  const t = simples(q.trim());
  const acha = (s) => simples(s).includes(t);
  const r = [
    ...S.projetos.filter((p) => acha(`${p.nome} ${p.cliente}`)).map((p) => html`<li><a href="#/projeto/${p.id}" data-a="irFechando"><span class="cresce"><b>${p.nome}</b><small>Projeto</small></span></a></li>`),
    ...(t ? S.cartoes.filter((c) => acha(`${c.titulo} ${c.descricao}`)).map((c) => html`<li><button data-a="abrirCartao" data-id="${c.id}"><span class="cresce"><b>${c.titulo}</b><small>Cartão em ${projeto(c.projeto).nome}</small></span></button></li>`) : []),
    ...(t ? S.negocios.filter((n) => acha(n.titulo)).map((n) => html`<li><button data-a="abrirVenda" data-id="${n.id}"><span class="cresce"><b>${n.titulo}</b><small>Venda</small></span></button></li>`) : []),
    ...(t ? S.contatos.filter((c) => acha(`${c.nome} ${c.empresa}`)).map((c) => html`<li><button data-a="abrirContato" data-id="${c.id}"><span class="cresce"><b>${c.nome}</b><small>Contato${c.empresa && `, ${c.empresa}`}</small></span></button></li>`) : []),
    ...(t ? S.eventos.filter((e) => acha(e.titulo)).map((e) => html`<li><button data-a="abrirEvento" data-id="${e.id}"><span class="cresce"><b>${e.titulo}</b><small>Reunião, ${formatar(e.data)} às ${e.inicio}</small></span></button></li>`) : []),
    ...(t ? S.pedidos.filter((p) => acha(p.titulo)).map((p) => html`<li><a href="#/pedidos" data-a="verPedido"><span class="cresce"><b>${p.titulo}</b><small>Pedido de ${nome(p.de)} para ${nome(p.para)}</small></span></a></li>`) : []),
  ].slice(0, 12);
  document.getElementById('achados').innerHTML = r.length ? r.join('') : html`<li class="vazio">Nada encontrado para “${q}”.</li>`;
}
