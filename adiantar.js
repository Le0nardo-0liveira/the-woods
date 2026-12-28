// Mostra o resultado na hora, antes de o servidor responder. Se ele recusar, tudo volta como estava.
import { S, indexar, hoje } from './base.js?v=2c1eab50c6';

let provisorio = 0;
const acha = (lista, id) => S[lista].find((x) => x.id === Number(id));
// Muda campos e devolve como desfazer.
const mudar = (x, novo) => {
  if (!x) return null;
  const antes = Object.fromEntries(Object.keys(novo).map((k) => [k, x[k]]));
  Object.assign(x, novo);
  return () => Object.assign(x, antes);
};
const trocarLista = (nome, nova) => {
  const s = S, antes = s[nome];
  s[nome] = nova;
  return () => { s[nome] = antes; };
};
const tirar = (nome, ids) => trocarLista(nome, S[nome].filter((x) => !ids.includes(x.id)));
// Id negativo: ainda não existe no servidor. O estilo deixa apagado e sem toque até existir.
const por = (nome, x) => trocarLista(nome, [...S[nome], { id: --provisorio, ...x }]);

const CAMPOS = { titulo: (v) => v.trim(), descricao: (v) => v.trim(), dono: (v) => Number(v) || null, entrega: (v) => v || null, etiqueta: (v) => v };
const previsoes = {
  'item.marcar': (d) => mudar(acha('itens', d.id), { feito: d.feito ? 1 : 0 }),
  'item.excluir': (d) => tirar('itens', [Number(d.id)]),
  'item.criar': (d) => por('itens', { cartao: Number(d.cartao), texto: d.texto.trim(), feito: 0 }),
  'comentario.criar': (d) => por('comentarios', { cartao: Number(d.cartao), pessoa: S.eu, texto: d.texto.trim(), quando: Date.now() }),
  'cartao.criar': (d) => por('cartoes', { lista: Number(d.lista), projeto: acha('listas', d.lista)?.projeto, titulo: d.titulo.trim(), descricao: '', dono: Number(d.dono) || null, entrega: d.entrega || null, etiqueta: '' }),
  'cartao.editar': (d) => {
    const novo = Object.fromEntries(Object.entries(CAMPOS).filter(([k]) => k in d).map(([k, f]) => [k, f(d[k])]));
    return novo.titulo === '' ? null : mudar(acha('cartoes', d.id), novo);
  },
  'cartao.excluir': (d) => tirar('cartoes', [Number(d.id)]),
  'cartao.mover': (d) => {
    const c = acha('cartoes', d.id);
    if (!c) return null;
    const outros = S.cartoes.filter((x) => x !== c);
    const i = d.antes ? outros.findIndex((x) => x.id === Number(d.antes)) : -1;
    outros.splice(i < 0 ? outros.length : i, 0, c);
    const a = mudar(c, { lista: Number(d.lista) }), b = trocarLista('cartoes', outros);
    return () => { a(); b(); };
  },
  'negocio.mover': (d) => {
    const n = acha('negocios', d.id);
    if (!n) return null;
    const outros = S.negocios.filter((x) => x !== n);
    const i = d.antes ? outros.findIndex((x) => x.id === Number(d.antes)) : -1;
    outros.splice(i < 0 ? outros.length : i, 0, n);
    const fechou = ['ganho', 'perdido'].includes(d.fase);
    const a = mudar(n, { fase: d.fase, fechado: d.fase === n.fase ? n.fechado : fechou ? hoje() : null, vendido_em: ['vendido', 'fazendo', 'ganho'].includes(d.fase) ? n.vendido_em ?? hoje() : null }), b = trocarLista('negocios', outros);
    return () => { a(); b(); };
  },
  'negocio.excluir': (d) => tirar('negocios', [Number(d.id)]),
  'registro.criar': (d) => por('registros', { negocio: Number(d.negocio), pessoa: S.eu, tipo: d.tipo, texto: d.texto.trim(), quando: Date.now() }),
  // Só a troca de situação: o formulário da etapa espera a resposta, porque pode ser recusado.
  'etapa.editar': (d) => ('nome' in d ? null : mudar(acha('etapas', d.id), { status: d.status })),
  'pedido.responder': (d) => (d.resposta === 'remarcar' ? null : mudar(acha('pedidos', d.id), { status: d.resposta, vez: null })),
  'pedido.apagar': (d) => tirar('pedidos', d.ids.map(Number)),
};
export function adiantar(acao, dados) {
  const desfazer = S && Object.hasOwn(previsoes, acao) && previsoes[acao](dados);
  if (!desfazer) return null;
  indexar();
  return () => { desfazer(); if (S) indexar(); };
}
