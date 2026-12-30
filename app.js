// Liga tudo: rotas, cliques, formulários, arrastar cartões e tempo real.
import { S, html, chamar, carregar, limparDados, nome, projeto, hoje, somar, horarioLivre, minutos, relogio, paraData, paraTexto } from './base.js?v=0ad80fefbb';
import { naNuvem, escutarNuvem } from './nuvem.js?v=0ad80fefbb';
import { medir, fluir } from './fluido.js?v=0ad80fefbb';
import { remendar } from './remendo.js?v=0ad80fefbb';
import { adiantar } from './adiantar.js?v=0ad80fefbb';
import { conferir } from './fecho.js?v=0ad80fefbb';
import { tocar } from './som.js?v=0ad80fefbb';
import { ligarAvisos, desligarAvisos, conferirAvisos } from './sino.js?v=0ad80fefbb';
import * as T from './telas.js?v=0ad80fefbb';
import * as D from './dialogos.js?v=0ad80fefbb';
import * as V from './vendas.js?v=0ad80fefbb';
import * as F from './ficha.js?v=0ad80fefbb';

const app = document.getElementById('app');
const avisos = document.getElementById('avisos');
let tokenSenha = /^#\/senha\/([\w-]+)$/.exec(location.hash)?.[1] ?? null;
let inicio = null, modoEntrada = 'entrar', conta = null, parar = null, arrastando = null, pendente = false;
const cal = { modo: matchMedia('(max-width: 760px)').matches ? 'equipe' : 'semana', data: hoje(), ocultos: new Set() };
const vendas = { quem: 'todos', busca: '', mes: null };
const filtro = { quem: 'mim', tipo: 'tudo' };

// ---------- desenhar ----------
function rota() {
  const [, pagina = 'hoje', id, aba = ''] = location.hash.split('/');
  return { pagina: pagina || 'hoje', id: Number(id), sub: id ?? '', aba };
}
let desenhado = 0;
function desenhar() {
  desenhado = Date.now();
  if (!S) { app.innerHTML = T.entrada(inicio, tokenSenha ? 'nova' : modoEntrada, conta); if (['codigo', 'time'].includes(modoEntrada) && matchMedia('(hover: hover)').matches) document.getElementById('codigo-entrada')?.focus(); return; }
  const r = rota();
  const tela = r.pagina === 'projetos' ? T.telaProjetos() : r.pagina === 'projeto' ? T.telaProjeto(r.id, r.aba)
    : r.pagina === 'calendario' ? T.telaCalendario(cal) : r.pagina === 'pedidos' ? T.telaPedidos(filtro) : r.pagina === 'vendas' ? V.telaVendas(r.sub, vendas) : T.telaHoje(V.painel());
  // Guarda foco e rolagem, para a tela não "pular" quando chega uma novidade.
  const foco = document.activeElement?.id;
  const rolagens = [...app.querySelectorAll('[data-rola]')].map((e) => [e.dataset.rola, e.scrollLeft, e.scrollTop]);
  const menu = medir();
  remendar(app, T.moldura(r.pagina === 'projeto' ? `projeto${r.id}` : r.pagina, tela));
  fluir(menu);
  for (const [k, x, y] of rolagens) { const e = app.querySelector(`[data-rola="${k}"]`); if (e) { e.scrollLeft = x; e.scrollTop = y; } }
  if (foco && document.activeElement?.id !== foco && !document.getElementById('dialogo').open) document.getElementById(foco)?.focus();
}
function novidade() {
  if (arrastando) { pendente = true; return; }
  pendente = false;
  desenhar();
  D.atualizar();
}
addEventListener('hashchange', () => {
  if (location.hash.startsWith('#/senha/')) return location.reload();
  if (S) { desenhar(); scrollTo(0, 0); } });

function avisar(texto, erro, botao) {
  const a = document.createElement('p');
  a.textContent = texto;
  if (erro) a.className = 'ruim';
  if (botao) {
    const b = document.createElement('button');
    b.textContent = botao.texto;
    b.onclick = () => { a.remove(); botao.acao(); };
    a.append(b);
  }
  avisos.append(a);
  setTimeout(() => a.remove(), 6000);
  return a;
}

// ---------- concluir com um toque ----------
// Volta o cartão para a lista e o lugar de onde saiu.
async function reabrir(id) {
  const r = T.recentes.get(id);
  if (!r) return;
  esquecer(id);
  const antes = r.antes.find((x) => S.cartoes.some((c) => c.id === x && c.lista === r.lista)) ?? null;
  try { await fazer('cartao.mover', { id, lista: r.lista, antes }); } catch (e) { mostrarErro(e); }
}
function esquecer(id) {
  const r = T.recentes.get(id);
  if (!r) return;
  T.recentes.delete(id);
  clearTimeout(r.fim);
  r.aviso.remove();
}
async function concluir(id) {
  if (T.recentes.has(id)) return reabrir(id);
  const c = S.cartoes.find((x) => x.id === id);
  const final = c && S.listas.find((l) => l.projeto === c.projeto && l.final);
  if (!final) return;
  const lista = S.cartoes.filter((x) => x.lista === c.lista).map((x) => x.id);
  T.recentes.set(id, {
    lista: c.lista, antes: lista.slice(lista.indexOf(id) + 1),
    aviso: avisar('Tarefa concluída.', false, { texto: 'Desfazer', acao: () => reabrir(id) }),
    fim: setTimeout(() => { esquecer(id); if (S) novidade(); }, 6000),
  });
  try { await fazer('cartao.mover', { id, lista: final.id }); } catch (e) { esquecer(id); if (S) novidade(); throw e; }
}

// ---------- dados e tempo real ----------
let buscando = null, denovo = false, enviando = 0, ultimaBusca = 0, marcada = null, vistos = null;
// Vários avisos seguidos viram uma busca só.
function sincronizar() {
  if (buscando) { denovo = true; return buscando; }
  buscando = (async () => {
    try {
      let mudou = false;
      do {
        denovo = false;
        ultimaBusca = Date.now();
        // Uma resposta antiga não apaga o que a pessoa acabou de fazer: quem envia busca de novo no fim.
        if (await carregar(() => !enviando)) { mudou = true; contarNovidades(); }
      } while (denovo);
      // Sem novidade, só atualiza os textos que dependem da hora ("há 5 min").
      if (mudou || Date.now() - desenhado > 60e3) novidade();
    } catch (e) {
      if (e.codigo === 401) return encerrar();
      if (e.codigo === 403) return comecar(); // foi removido do time
      avisar(e.message, true);
    } finally { buscando = null; }
  })();
  return buscando;
}
// Aviso de que o time mudou algo. Em uma rajada de mudanças, busca no máximo uma vez a cada 0,8 segundo.
function avisoDoTime() {
  if (marcada) return;
  marcada = setTimeout(() => { marcada = null; if (S) sincronizar(); }, Math.max(0, ultimaBusca + 800 - Date.now()));
}
function contarNovidades() {
  const antes = vistos;
  vistos = { dono: S.dono, pedidos: S.pedidos.map((p) => ({ id: p.id, vez: p.vez, status: p.status })), etapas: S.etapas.map((e) => ({ id: e.id, status: e.status })) };
  if (!antes) return;
  if (antes.dono !== S.eu && S.dono === S.eu) avisar('Agora você administra o time. Veja em Configurações.');
  const velhos = new Map(antes.pedidos.map((p) => [p.id, p]));
  for (const p of S.pedidos) {
    const v = velhos.get(p.id);
    if (p.vez === S.eu && v?.vez !== S.eu) avisar(v ? `${nome(p.de === S.eu ? p.para : p.de)} propôs outro horário: ${p.titulo}` : `${p.urgente ? 'Urgente. ' : ''}${nome(p.de)} pediu: ${p.titulo}`);
    else if (v && p.de === S.eu && v.status !== p.status && ['aceito', 'recusado', 'concluido'].includes(p.status) && !(v.status === 'concluido')) avisar(`${nome(p.para)} ${{ aceito: 'aceitou', recusado: 'recusou', concluido: 'concluiu' }[p.status]}: ${p.titulo}`);
  }
  const etapas = new Map(antes.etapas.map((e) => [e.id, e.status]));
  for (const e of S.etapas) {
    const a = e.depende && S.etapas.find((x) => x.id === e.depende);
    if (a && e.dono === S.eu && e.status === 'fila' && a.status === 'pronto' && etapas.has(a.id) && etapas.get(a.id) !== 'pronto') avisar(`${a.nome} ficou pronto. Você já pode começar ${e.nome} em ${projeto(e.projeto).nome}.`);
  }
}
// Passa a venda para outro passo. O aviso diz como ficou a meta e deixa desfazer.
async function passarVenda(n, para) {
  const { id, titulo, dono, fase: de } = n;
  await fazer('negocio.mover', { id, fase: para });
  document.querySelectorAll('#avisos .de-venda').forEach((a) => a.remove());
  // O cartão já mudou de lugar, e um aviso cobriria o próximo botão. Só os marcos avisam.
  if (['conversa', 'fazendo'].includes(para)) return;
  avisar(para === 'vendido' ? `Vendido!${V.andamento(dono, 'vendas')}` : para === 'ganho' ? `Terminado! ${n.valor ? `${V.reais(achar('negocios', id).valor)} nas vendas concluídas.` : 'Conta nas vendas concluídas.'}${V.andamento(dono, 'valor')}` : `${titulo}: ${V.FASES[para]}.`, false, { texto: 'Desfazer', acao: () => fazer('negocio.mover', { id, fase: de }).catch(mostrarErro) }).classList.add('de-venda');
  // Vendeu: já pergunta o que a Produção precisa saber.
  const v = S.negocios.find((x) => x.id === id);
  if (para === 'vendido' && v && !F.projetoDaVenda(v)) F.janelaIniciar(v);
}
async function fazer(acao, dados) {
  const desfazer = adiantar(acao, dados);
  if (desfazer) novidade();
  enviando++;
  let r;
  try { r = await chamar(acao, dados); } catch (e) {
    if (desfazer) { desfazer(); if (S) novidade(); }
    throw e;
  } finally { enviando--; }
  await sincronizar();
  return r;
}
// "pronto": espera a animação da entrada enquanto os dados já vêm chegando.
async function comecar(pronto) {
  vistos = null;
  try { await carregar(); contarNovidades(); await pronto; } catch (e) {
    await pronto;
    // Tem conta, mas ainda não entrou no time.
    if (e.codigo !== 403) throw e;
    parar?.();
    parar = null;
    D.fechar();
    limparDados();
    modoEntrada = 'time';
    return desenhar();
  }
  desenhar();
  parar?.();
  parar = null;
  parar = await (naNuvem ? escutarNuvem : escutarLocal)(avisoDoTime);
  conferirAvisos().catch(() => {});
}
function escutarLocal(aoMudar) {
  const canal = new EventSource('/api/aovivo');
  // A primeira mensagem depois de uma queda também busca tudo: nada se perde.
  canal.onmessage = (e) => { if (e.data === 'mudou' || canal.caiu) aoMudar(); canal.caiu = false; };
  canal.onerror = () => { canal.caiu = true; };
  return () => canal.close();
}
async function encerrar() {
  desligarAvisos(false).catch(() => {});
  parar?.();
  parar = null;
  D.fechar();
  limparDados();
  conta = null;
  modoEntrada = 'entrar';
  inicio = await chamar('inicio');
  desenhar();
}

// ---------- cliques ----------
const projetoAberto = () => (rota().pagina === 'projeto' ? rota().id : null);
const num = (el, k = 'id') => Number(el.dataset[k]);
const achar = (lista, id) => S[lista].find((x) => x.id === id);
const acoes = {
  demo: async (el) => { await chamar('demo', { id: num(el) }); await comecar(); },
  modoEntrada: (el) => { modoEntrada = el.dataset.modo; desenhar(); },
  avisosAparelho: async (el) => { try { await (el.dataset.v ? ligarAvisos() : desligarAvisos()); } finally { D.verAvisos(); } },
  verSenha: (el) => {
    const c = document.getElementById('senha-entrada'), ver = c.type === 'password';
    c.type = ver ? 'text' : 'password';
    el.textContent = ver ? 'Esconder' : 'Mostrar';
    el.setAttribute('aria-pressed', ver);
    verCodigo(c);
    c.focus();
  },
  colarCodigo: async () => {
    const c = document.getElementById('codigo-entrada');
    c.focus();
    try { c.value = (await navigator.clipboard.readText()).trim().slice(0, 60); verCodigo(c); } catch { avisar('Toque no campo e escolha Colar.'); }
  },
  sair: async () => { await desligarAvisos().catch(() => {}); await chamar('sair', {}); await encerrar(); },
  pular: () => document.getElementById('conteudo').focus(),
  fechar: D.fechar,
  criar: () => D.menuCriar(projetoAberto()),
  buscar: D.janelaBusca,
  perfil: D.janelaPerfil,
  tema: (el) => {
    window.tema.mudar(el.dataset.v);
    // Só marca o botão, sem redesenhar: o que já foi digitado na janela continua lá.
    el.parentNode.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === el));
  },
  trocarSenha: D.janelaSenha,
  acessos: D.janelaAcessos,
  linkSenha: async (el) => { const p = achar('pessoas', num(el)); const r = await chamar('senha.link', { id: p.id }); D.janelaLink(p, `${location.origin}${location.pathname}#/senha/${r.token}`); },
  passarAdmin: (el) => {
    const p = achar('pessoas', num(el));
    D.confirmar(`Tornar ${p.nome} administrador do time?`, `${p.nome} passa a ver o código da equipe e a gerar links de senha. Você deixa de poder fazer isso, e só ${p.nome} poderá devolver a função.`, 'Passar administração', async () => { await fazer('admin.passar', { id: p.id }); avisar(`${p.nome} agora administra o time.`); });
  },
  removerPessoa: (el) => {
    const p = achar('pessoas', num(el));
    D.confirmar(`Remover ${p.nome} do time?`, `${p.nome} perde o acesso agora. As tarefas em aberto ficam sem responsável, os pedidos pendentes são cancelados e a pessoa sai das próximas reuniões. O histórico continua.${S.codigo ? ' Depois, troque o código da equipe, porque essa pessoa já conhece o atual.' : ''}`, 'Remover do time', async () => { await fazer('pessoa.remover', { id: p.id }); avisar(`${p.nome} saiu do time.${S.codigo ? ' Troque o código em Configurações.' : ''}`); });
  },
  voltarPessoa: async (el) => { await fazer('pessoa.voltar', { id: num(el) }); D.janelaAcessos(); },
  copiarLink: async () => { const c = document.getElementById('link'); c.select(); try { await navigator.clipboard.writeText(c.value); avisar('Link copiado.'); } catch { avisar('Aperte Ctrl+C ou Cmd+C para copiar.'); } },
  concluir: (el) => concluir(num(el)),
  irFechando: (el) => { D.fechar(); location.hash = el.getAttribute('href'); },
  verPedido: () => { D.fechar(); Object.assign(filtro, { quem: 'todos', tipo: 'tudo' }); location.hash = '#/pedidos'; desenhar(); },

  novoProjeto: () => D.janelaProjeto(),
  editarProjeto: (el) => D.janelaProjeto(projeto(num(el))),
  arquivar: async (el) => { await fazer('projeto.editar', { id: num(el), arquivado: !!el.dataset.v }); D.fechar(); },
  excluirProjeto: (el) => {
    const p = projeto(num(el)), n = S.cartoes.filter((c) => c.projeto === p.id).length, e = S.etapas.filter((x) => x.projeto === p.id).length;
    D.confirmar(`Apagar ${p.nome}?`, `Somem para o time todo: ${e} ${e === 1 ? 'etapa' : 'etapas'}, ${n} ${n === 1 ? 'cartão' : 'cartões'}, conversas e atividade. As reuniões continuam no calendário. Não dá para desfazer. Para só guardar, use Arquivar.`, 'Apagar projeto', async () => {
      await fazer('projeto.excluir', { id: p.id });
      if (projetoAberto() === p.id) location.hash = '#/projetos';
      avisar(`${p.nome} foi apagado.`);
    });
  },
  novaEtapa: (el) => D.janelaEtapa(num(el)),
  editarEtapa: (el) => { const e = achar('etapas', num(el)); D.janelaEtapa(e.projeto, e); },
  excluirEtapa: (el) => { const id = num(el); D.confirmar('Excluir etapa?', `A etapa ${achar('etapas', id).nome} será apagada. Não dá para desfazer.`, 'Excluir', () => fazer('etapa.excluir', { id })); },

  editarLista: (el) => D.janelaLista(achar('listas', num(el))),
  excluirLista: async (el) => { await fazer('lista.excluir', { id: num(el) }); D.fechar(); },
  abrirCartao: (el) => D.janelaCartao(num(el)),
  excluirCartao: (el) => { const id = num(el); D.confirmar('Excluir cartão?', `“${achar('cartoes', id).titulo}” será apagado com os passos e a conversa. Não dá para desfazer.`, 'Excluir', () => fazer('cartao.excluir', { id })); },
  excluirItem: async (el) => { await fazer('item.excluir', { id: num(el) }); },

  calAndar: (el) => {
    const n = num(el, 'n');
    if (cal.modo === 'mes') { const d = paraData(cal.data); cal.data = paraTexto(new Date(d.getFullYear(), d.getMonth() + n, 1)); } else cal.data = somar(cal.data, n * (cal.modo === 'semana' ? 7 : 1));
    desenhar();
  },
  calHoje: () => { cal.data = hoje(); desenhar(); },
  calModo: (el) => { cal.modo = el.dataset.modo; desenhar(); },
  calDia: (el) => { cal.modo = 'equipe'; cal.data = el.dataset.data; desenhar(); },
  calPessoa: (el) => { const id = num(el); if (!cal.ocultos.delete(id)) cal.ocultos.add(id); desenhar(); },
  novaReuniao: () => D.janelaReuniao(rota().pagina === 'calendario' && cal.data > hoje() ? { data: cal.data, inicio: '09:00', fim: '10:00' } : {}),
  abrirEvento: (el) => D.janelaReuniao(achar('eventos', num(el))),
  excluirEvento: (el) => { const id = num(el); D.confirmar('Cancelar reunião?', 'Ela sai da agenda de todos os participantes. Não dá para desfazer.', 'Cancelar reunião', () => fazer('evento.excluir', { id })); },
  sugerir: () => {
    const a = D.lerAgenda();
    const livre = horarioLivre(a.pessoas, a.data, D.duracao(a), a.f.dataset.f === 'reuniao' ? a.ignorar : undefined, a.inicio ? minutos(a.inicio) : 0);
    if (!livre) return avisar('Nenhum horário livre para todos nos próximos 60 dias.', true);
    for (const k of ['data', 'inicio', 'fim']) a.f.elements[k].value = livre[k];
    D.verAgenda();
  },

  // ---------- vendas ----------
  novaVenda: (el) => V.janelaVenda(num(el, 'contato')),
  abrirVenda: (el) => V.verVenda(num(el)),
  avancarVenda: (el) => { const n = achar('negocios', num(el)), para = V.seguinte(n); return ['vendido', 'ganho'].includes(para) && !n.valor ? V.janelaVendido(n, para) : passarVenda(n, para); },
  pularValor: (el) => { D.fechar(); return passarVenda(achar('negocios', num(el)), el.dataset.para); },
  naoVendeu: (el) => passarVenda(achar('negocios', num(el)), 'perdido'),
  excluirVenda: (el) => { const n = achar('negocios', num(el)); D.confirmar('Excluir venda?', `“${n.titulo}” será apagada com o histórico${n.fase === 'ganho' ? ' e sai das vendas concluídas' : ''}. Não dá para desfazer.`, 'Excluir', () => fazer('negocio.excluir', { id: n.id })); },
  iniciarProjeto: (el) => F.janelaIniciar(achar('negocios', num(el))),
  editarFicha: (el) => F.janelaFicha(projeto(num(el))),
  fichaVoltar: (el) => F.voltar(el.closest('form')),
  filtrarVendas: (el) => { vendas.quem = el.dataset.v; desenhar(); },
  novoContato: () => V.janelaContato(),
  abrirContato: (el) => V.janelaContato(achar('contatos', num(el))),
  excluirContato: (el) => { const c = achar('contatos', num(el)); D.confirmar('Excluir contato?', `${c.nome} sai da lista. As vendas continuam, sem cliente. Não dá para desfazer.`, 'Excluir', () => fazer('contato.excluir', { id: c.id })); },
  definirMetas: () => V.janelaMetas(vendas.mes ?? undefined),
  novaMeta: (el) => V.janelaMeta(el.dataset.mes, num(el)),
  editarMeta: (el) => V.janelaMeta(el.dataset.mes, num(el), el.dataset.tipo),
  tirarMeta: async (el) => { await fazer('meta.definir', { mes: el.dataset.mes, metas: [{ pessoa: num(el), tipo: el.dataset.tipo, valor: 0 }] }); D.fechar(); avisar('Meta tirada.'); },
  repetirMetas: async (el) => { await fazer('meta.definir', { mes: el.dataset.mes, metas: V.metasDoMesAntes(el.dataset.mes) }); avisar('Metas do mês passado repetidas.'); },
  andarMes: (el) => { vendas.mes = el.dataset.m; desenhar(); },

  pedirTarefa: () => D.janelaPedido({ projeto: projetoAberto() }),
  remarcar: (el) => D.janelaRemarcar(achar('pedidos', num(el))),
  responder: (el) => fazer('pedido.responder', { id: num(el), resposta: el.dataset.r }),
  apagarPedidos: (el) => {
    const ids = el.dataset.ids.split(',').map(Number);
    const um = ids.length === 1;
    D.confirmar(um ? 'Apagar este pedido?' : `Apagar ${ids.length} pedidos resolvidos?`, `${um ? 'Ele some' : 'Eles somem'} para todos os envolvidos. Cartões e reuniões criados a partir ${um ? 'dele' : 'deles'} continuam. Não dá para desfazer.`, 'Apagar', async () => { await fazer('pedido.apagar', { ids }); avisar(um ? 'Pedido apagado.' : 'Pedidos resolvidos apagados.'); });
  },
  filtrarPedidos: (el) => { filtro[el.dataset.chave] = el.dataset.v; desenhar(); },
};

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-a]');
  if (el) {
    if (el.tagName === 'A') e.preventDefault();
    if (el.dataset.ocupado) return;
    el.dataset.ocupado = 1;
    try { await acoes[el.dataset.a](el); } catch (erro) { mostrarErro(erro, el); } finally { delete el.dataset.ocupado; }
    return;
  }
  // Clique em horário vazio do calendário abre a reunião já preenchida.
  const vago = e.target.closest('[data-novo]');
  if (vago) {
    const r = vago.getBoundingClientRect();
    const parte = vago.dataset.pessoa && !vago.dataset.eixo ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    const m = Math.min(Math.floor((T.INICIO_DIA + parte * (T.FIM_DIA - T.INICIO_DIA)) / 30) * 30, T.FIM_DIA - 60);
    const p = Number(vago.dataset.pessoa);
    D.janelaReuniao({ data: vago.dataset.novo, inicio: relogio(m), fim: relogio(m + 60), pessoas: [...new Set([S.eu, p || S.eu])] });
  }
});
function mostrarErro(erro, el) {
  if (erro.codigo === 401 && S) return encerrar();
  const lugar = (el?.isConnected ? el.closest('dialog, .porta') : el?.dataset?.f === 'frase' ? document.getElementById('dialogo') : !S && app)?.querySelector?.('.erro');
  // Senha ou código recusado: as cápsulas se separam, a tinta escorre e o traço vira "!".
  if (!S && /senha|código/i.test(erro.message)) { const c = app.querySelector('.codigo'); c?.classList.remove('errou'); void c?.offsetWidth; c?.classList.add('errou'); tocar('erro'); }
  if (lugar) lugar.textContent = erro.message; else avisar(erro.message, true);
}

// Desenha nas cápsulas o que está no campo. Código longo demais aparece como texto comum.
function verCodigo(c) {
  const caixa = c.closest('.codigo');
  caixa.classList.remove('errou');
  caixa.classList.toggle('longo', T.codigoLongo(c.value));
  // Só a vaga que mudou é trocada: assim só a letra nova anima.
  const cheias = () => caixa.querySelectorAll('.cheia').length, antes = cheias(), letras = Number(caixa.dataset.letras ?? 0);
  remendar(caixa.querySelector('.capsulas'), T.capsulas(c.value, c.type === 'password', c.id === 'senha-entrada'));
  caixa.dataset.letras = c.value.length;
  if (cheias() > antes) tocar('cheia'); else if (c.value.length !== letras) tocar(c.value.length > letras ? 'tecla' : 'apaga');
}

// ---------- formulários ----------
const formularios = {
  entrar: async (d, f) => { const { pronto } = await conferir(f, () => chamar('entrar', d)); await comecar(pronto); },
  // Primeiro os dados da conta, depois o código da equipe. A senha fica só na memória, até a conta ser criada.
  conta: (d) => { conta = d; modoEntrada = 'codigo'; desenhar(); },
  cadastrar: async (d, f) => {
    const dados = { ...conta, ...d };
    let certo;
    try { certo = await conferir(f, () => chamar('cadastrar', dados)); } catch (e) {
      const codigoErrado = /Código da equipe/.test(e.message);
      // Na internet a conta já foi criada: falta só acertar o código. Outro erro volta para os dados da conta.
      if (codigoErrado && naNuvem) { conta = { nome: dados.nome, funcao: dados.funcao, email: dados.email }; modoEntrada = 'time'; f.dataset.f = 'participar'; const b = app.querySelector('.pe .fraco'); b.dataset.a = 'sair'; b.textContent = 'Usar outra conta'; }
      else if (!codigoErrado && modoEntrada === 'codigo') { modoEntrada = 'criar'; desenhar(); }
      throw e;
    }
    conta = null;
    await comecar(certo.pronto);
  },
  participar: async (d, f) => { const { pronto } = await conferir(f, () => chamar('participar', { ...conta, ...d })); conta = null; await comecar(pronto); },
  codigo: async (d) => { await fazer('codigo.trocar', d); avisar('Código da equipe trocado.'); D.janelaAcessos(); },
  redefinir: async (d, f) => { const { pronto } = await conferir(f, () => chamar('redefinir', { ...d, token: tokenSenha })); tokenSenha = null; history.replaceState(null, '', '#/hoje'); await comecar(pronto); },
  senha: async (d) => { await chamar('senha.trocar', d); D.fechar(); avisar('Senha trocada.'); await comecar(); },
  confirmar: async (d, f) => { await f.acao(); D.fechar(); },
  perfil: (d) => salvar('perfil.editar', d),
  projeto: async (d, f) => {
    if (f.dataset.id) return salvar('projeto.editar', { ...d, id: num(f) });
    const r = await salvar('projeto.criar', d);
    location.hash = `#/projeto/${r.id}`;
  },
  ficha: async (d, f) => {
    if (F.avancar(f)) return;
    const ficha = F.lerFicha(d);
    const r = await fazer(f.dataset.id ? 'projeto.ficha' : 'projeto.iniciar', f.dataset.id ? { id: num(f), ficha } : { negocio: num(f, 'negocio'), nome: d.nome, cliente: d.cliente, especie: F.especieNova(), ficha });
    F.esquecer(f);
    D.fechar();
    if (f.dataset.id) return avisar('Informações salvas.');
    location.hash = `#/projeto/${r.id}/cliente`;
    avisar('Projeto criado com as informações do cliente.');
  },
  etapa: (d, f) => salvar(f.dataset.id ? 'etapa.editar' : 'etapa.criar', { ...d, id: num(f), projeto: num(f, 'projeto') }),
  lista: (d, f) => salvar('lista.editar', { ...d, id: num(f) }),
  // Fecha na hora. Se não der certo, a janela volta com tudo o que foi escrito.
  frase: async (d) => {
    if (d.tipo === 'reuniao') return D.reuniaoDaFrase(d.frase);
    const lista = S.listas.find((l) => l.projeto === Number(d.projeto) && !l.final);
    if (!d.titulo.trim()) throw new Error('Escreva o que precisa ser feito.');
    if (!lista) throw new Error('Escolha o projeto.');
    const p = projeto(lista.projeto);
    D.fechar();
    try { await fazer('cartao.criar', { lista: lista.id, titulo: d.titulo, dono: d.dono, entrega: d.entrega }); } catch (e) {
      if (!S) throw e;
      D.menuCriar(null, d);
      throw e;
    }
    avisar(`Tarefa criada em ${p.nome}${d.dono ? `, para ${Number(d.dono) === S.eu ? 'você' : nome(Number(d.dono))}` : ''}.`);
  },
  novaLista: async (d, f) => { if (d.nome.trim()) { f.reset(); await fazer('lista.criar', { ...d, projeto: num(f, 'projeto') }); } },
  novoCartao: async (d, f) => { if (d.titulo.trim()) { f.reset(); await fazer('cartao.criar', { ...d, lista: num(f, 'lista') }); } },
  novoItem: async (d, f) => { if (d.texto.trim()) { f.reset(); await fazer('item.criar', { ...d, cartao: num(f, 'cartao') }); } },
  comentar: async (d, f) => { if (d.texto.trim()) { f.reset(); await fazer('comentario.criar', { ...d, cartao: num(f, 'cartao') }); } },
  reuniao: (d, f, v) => salvar(f.dataset.id ? 'evento.editar' : 'evento.criar', { ...d, id: num(f), pessoas: v.getAll('pessoas') }),
  // Um nome e Enter: já entra em "Entrei em contato".
  contatoRapido: async (d, f) => { if (d.cliente.trim()) { f.reset(); await fazer('negocio.criar', { titulo: d.cliente.trim(), dono: S.eu, valor: 0, cliente: '', ...V.lerCliente(d.cliente) }); } },
  vendido: async (d, f) => {
    const n = achar('negocios', num(f)), valor = V.lerReais(d.valor);
    if (valor) await fazer('negocio.editar', { id: n.id, valor });
    D.fechar();
    await passarVenda(n, f.dataset.para);
  },
  venda: (d) => salvar('negocio.criar', { ...d, titulo: d.titulo.trim() || d.cliente.trim(), ...V.lerCliente(d.cliente), cliente: V.lerCliente(d.cliente).cliente ?? '', valor: V.lerReais(d.valor) }),
  registro: async (d, f) => { if (d.texto.trim()) { f.reset(); await fazer('registro.criar', { ...d, negocio: num(f, 'negocio') }); } },
  contato: (d, f) => salvar(f.dataset.id ? 'contato.editar' : 'contato.criar', { ...d, id: num(f) }),
  metas: (d, f) => salvar('meta.definir', { mes: f.dataset.mes, metas: [{ pessoa: null, valor: V.lerReais(d.time) }] }),
  meta: (d, f) => salvar('meta.definir', { mes: f.dataset.mes, metas: V.lerMeta(d, num(f), f.dataset.tipo) }),
  pedido: async (d) => { await salvar('pedido.criar', { ...d, tipo: 'tarefa' }); avisar('Pedido enviado.'); },
  remarcar: (d, f) => salvar('pedido.responder', { ...d, id: num(f), resposta: 'remarcar' }),
};
async function salvar(acao, dados) { const r = await fazer(acao, dados); D.fechar(); return r; }

document.addEventListener('submit', async (e) => {
  const f = e.target;
  e.preventDefault();
  if (f.dataset.ocupado) return;
  f.dataset.ocupado = 1;
  const v = new FormData(f);
  const e0 = f.querySelector('.erro');
  if (e0) e0.textContent = '';
  try { await formularios[f.dataset.f](Object.fromEntries(v), f, v); } catch (erro) { mostrarErro(erro, f); } finally { delete f.dataset.ocupado; }
});

const mudancas = {
  statusEtapa: (el) => fazer('etapa.editar', { id: num(el), status: el.value }),
  campoCartao: (el) => fazer('cartao.editar', { id: num(el), [el.name]: el.value }),
  moverCartao: (el) => fazer('cartao.mover', { id: num(el), lista: Number(el.value) }),
  parteVenda: async (el) => { const p = achar('pessoas', num(el)); await fazer('pessoa.vendas', { id: p.id, vendas: el.value }); avisar(`Em Vendas, ${p.nome} mexe em: ${V.PARTES[el.value]}.`); },
  moverVenda: (el) => fazer('negocio.mover', { id: num(el), fase: el.value }),
  campoVenda: (el) => fazer('negocio.editar', { id: num(el), [el.name]: el.name === 'valor' ? V.lerReais(el.value) : el.value }),
  marcarItem: (el) => fazer('item.marcar', { id: num(el), feito: el.checked }),
};
document.addEventListener('change', async (e) => {
  if (e.target.closest('form[data-agenda]')) D.verAgenda();
  const m = mudancas[e.target.dataset.c];
  if (m) try { await m(e.target); } catch (erro) { mostrarErro(erro, e.target); desenhar(); }
});
document.addEventListener('input', (e) => {
  if (e.target.form?.dataset.f === 'ficha') F.guardar(e.target.form);
  if (e.target.dataset.i === 'codigo') verCodigo(e.target);
  if (e.target.dataset.i === 'buscar') D.buscar(e.target.value);
  if (e.target.dataset.i === 'contatos') { vendas.busca = e.target.value; desenhar(); }
  if (e.target.dataset.i === 'frase') D.lerFrase();
  else if (e.target.closest('#entendido')) e.target.dataset.mexido = 1;
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && S && !e.target.matches('input, textarea, select') && !document.getElementById('dialogo').open) { e.preventDefault(); D.janelaBusca(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role=button]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.matches('[data-i=frase]')) { e.preventDefault(); e.target.form.requestSubmit(); }
  if (e.key === 'Enter' && e.target.matches('.titulo-cartao')) { e.preventDefault(); e.target.blur(); }
});

// ---------- arrastar cartões ----------
// A tela muda na hora; se o servidor recusar, os dados reais voltam.
const vizinho = (area, y) => [...area.querySelectorAll('.cartao:not(.arrastado)')].find((c) => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
document.addEventListener('dragstart', (e) => {
  const c = e.target.closest?.('.cartao');
  if (!c) return;
  arrastando = c;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', c.querySelector('b').textContent);
  requestAnimationFrame(() => c.classList.add('arrastado'));
});
document.addEventListener('dragover', (e) => {
  const l = arrastando && e.target.closest?.('.lista');
  if (!l) return;
  e.preventDefault();
  const area = l.querySelector('.cartoes');
  const antes = vizinho(area, e.clientY) ?? null;
  if (arrastando.parentNode !== area || arrastando.nextElementSibling !== antes) area.insertBefore(arrastando, antes);
});
document.addEventListener('drop', async (e) => {
  const l = arrastando && e.target.closest?.('.lista');
  if (!l) return;
  e.preventDefault();
  const c = arrastando;
  const venda = !!c.dataset.negocio, chave = venda ? 'negocio' : 'cartao';
  const dados = { id: num(c, chave), antes: c.nextElementSibling ? num(c.nextElementSibling, chave) : null, ...(venda ? { fase: l.dataset.fase } : { lista: num(l, 'lista') }) };
  soltar(c);
  if (venda && !V.podeMover(achar('negocios', dados.id), dados.fase)) { avisar(V.recado(), true); return desenhar(); }
  try { await fazer(`${chave}.mover`, dados); } catch (erro) { mostrarErro(erro); desenhar(); }
});
document.addEventListener('dragend', () => { if (arrastando) { soltar(arrastando); desenhar(); } });
function soltar(c) { c.classList.remove('arrastado'); arrastando = null; }

// ---------- versão nova ----------
// O navegador guarda o site por alguns minutos. Aqui ele pergunta se há versão nova e se atualiza,
// mas nunca no meio de uma digitação ou com uma janela aberta.
const VERSAO = document.querySelector('meta[name=versao]').content;
async function verVersao() {
  if (VERSAO === 'local' || document.visibilityState !== 'visible') return;
  try {
    const r = await fetch('versao.txt', { cache: 'no-store' });
    const nova = r.ok && (await r.text()).trim();
    if (!/^[0-9a-f]{10}$/.test(nova || '') || nova === VERSAO) return;
    if (document.getElementById('dialogo').open || [...document.querySelectorAll('#app input')].some((i) => i.value)) return;
    // Tenta uma vez por versão, para nunca ficar recarregando sem parar.
    if (sessionStorage.getItem('woods-versao') === nova) return;
    sessionStorage.setItem('woods-versao', nova);
    location.replace(`${location.pathname}?v=${nova}${location.hash}`);
  } catch {}
}
document.addEventListener('visibilitychange', verVersao);
setInterval(verVersao, 60e3);
verVersao();

// ---------- início ----------
try {
  inicio = await chamar('inicio');
  if (inicio.logado && !tokenSenha) await comecar(); else desenhar();
} catch (e) {
  app.innerHTML = html`<p class="abrindo">${e.message}</p>`;
}
