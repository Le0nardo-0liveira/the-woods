// Liga tudo: rotas, cliques, formulários, arrastar cartões e tempo real.
import { S, html, chamar, carregar, limparDados, nome, projeto, hoje, somar, horarioLivre, minutos, relogio, paraData, paraTexto } from './base.js?v=5b10658a6e';
import { naNuvem, escutarNuvem } from './nuvem.js?v=5b10658a6e';
import { medir, fluir } from './fluido.js?v=5b10658a6e';
import { remendar } from './remendo.js?v=5b10658a6e';
import { adiantar } from './adiantar.js?v=5b10658a6e';
import { ligarAvisos, desligarAvisos, conferirAvisos } from './sino.js?v=5b10658a6e';
import * as T from './telas.js?v=5b10658a6e';
import * as D from './dialogos.js?v=5b10658a6e';

const app = document.getElementById('app');
const avisos = document.getElementById('avisos');
let tokenSenha = /^#\/senha\/([\w-]+)$/.exec(location.hash)?.[1] ?? null;
let inicio = null, modoEntrada = 'entrar', parar = null, arrastando = null, pendente = false;
const cal = { modo: matchMedia('(max-width: 760px)').matches ? 'equipe' : 'semana', data: hoje(), ocultos: new Set() };
const filtro = { quem: 'mim', tipo: 'tudo' };

// ---------- desenhar ----------
function rota() {
  const [, pagina = 'hoje', id, aba = ''] = location.hash.split('/');
  return { pagina: pagina || 'hoje', id: Number(id), aba };
}
let desenhado = 0;
function desenhar() {
  desenhado = Date.now();
  if (!S) { app.innerHTML = T.entrada(inicio, tokenSenha ? 'nova' : modoEntrada); return; }
  const r = rota();
  const tela = r.pagina === 'projetos' ? T.telaProjetos() : r.pagina === 'projeto' ? T.telaProjeto(r.id, r.aba)
    : r.pagina === 'calendario' ? T.telaCalendario(cal) : r.pagina === 'pedidos' ? T.telaPedidos(filtro) : T.telaHoje();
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
async function comecar() {
  vistos = null;
  try { await carregar(); contarNovidades(); } catch (e) {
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

  pedirTarefa: () => D.janelaPedido('tarefa', { projeto: rota().pagina === 'projeto' ? rota().id : null }),
  pedirReuniao: () => D.janelaPedido('reuniao', { projeto: rota().pagina === 'projeto' ? rota().id : null }),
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
  if (lugar) lugar.textContent = erro.message; else avisar(erro.message, true);
}

// ---------- formulários ----------
const formularios = {
  entrar: async (d) => { await chamar('entrar', d); await comecar(); },
  cadastrar: async (d) => {
    try { await chamar('cadastrar', d); } catch (e) {
      // A conta foi criada, mas o código não conferiu: pede só o código.
      if (!naNuvem || !/Código da equipe/.test(e.message)) throw e;
      modoEntrada = 'time';
      desenhar();
      throw e;
    }
    await comecar();
  },
  participar: async (d) => { await chamar('participar', d); await comecar(); },
  codigo: async (d) => { await fazer('codigo.trocar', d); avisar('Código da equipe trocado.'); D.janelaAcessos(); },
  redefinir: async (d) => { await chamar('redefinir', { ...d, token: tokenSenha }); tokenSenha = null; history.replaceState(null, '', '#/hoje'); await comecar(); },
  senha: async (d) => { await chamar('senha.trocar', d); D.fechar(); avisar('Senha trocada.'); await comecar(); },
  confirmar: async (d, f) => { await f.acao(); D.fechar(); },
  perfil: (d) => salvar('perfil.editar', d),
  projeto: async (d, f) => {
    if (f.dataset.id) return salvar('projeto.editar', { ...d, id: num(f) });
    const r = await salvar('projeto.criar', d);
    location.hash = `#/projeto/${r.id}`;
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
  pedido: async (d, f) => { await salvar('pedido.criar', { ...d, tipo: f.dataset.tipo }); avisar('Pedido enviado.'); },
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
  marcarItem: (el) => fazer('item.marcar', { id: num(el), feito: el.checked }),
};
document.addEventListener('change', async (e) => {
  if (e.target.closest('form[data-agenda]')) D.verAgenda();
  const m = mudancas[e.target.dataset.c];
  if (m) try { await m(e.target); } catch (erro) { mostrarErro(erro, e.target); desenhar(); }
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.i === 'buscar') D.buscar(e.target.value);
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
  const dados = { id: num(c, 'cartao'), lista: num(l, 'lista'), antes: c.nextElementSibling ? num(c.nextElementSibling, 'cartao') : null };
  soltar(c);
  try { await fazer('cartao.mover', dados); } catch (erro) { mostrarErro(erro); desenhar(); }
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
