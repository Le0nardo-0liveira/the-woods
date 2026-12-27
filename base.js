// Ferramentas comuns: HTML seguro, datas, dados e chamadas ao servidor.

import { naNuvem, chamarNuvem } from './nuvem.js?v=8b543fc05c';

// ---------- HTML seguro ----------
// Tudo que entra em ${} é tratado como texto. Só outro html`` passa como marcação.
class Marcacao {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
const TROCA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const seguro = (v) =>
  v instanceof Marcacao ? v.s
    : Array.isArray(v) ? v.map(seguro).join('')
      : v == null || v === false ? ''
        : String(v).replace(/[&<>"']/g, (c) => TROCA[c]);
export const html = (partes, ...valores) => new Marcacao(partes.reduce((a, p, i) => a + seguro(valores[i - 1]) + p));

// ---------- datas ----------
// Datas são texto "2026-01-31" e horários "09:30", sempre no fuso de quem usa.
const doisDigitos = (n) => String(n).padStart(2, '0');
export const paraTexto = (d) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
export const paraData = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
export const hoje = () => paraTexto(new Date());
export const somar = (s, n) => { const d = paraData(s); d.setDate(d.getDate() + n); return paraTexto(d); };
export const dias = (de, ate) => Math.round((paraData(ate) - paraData(de)) / 864e5);
export const formatar = (s, opcoes = { day: 'numeric', month: 'short' }) => paraData(s).toLocaleDateString('pt-BR', opcoes).replace(/\./g, '');
export const segunda = (s) => somar(s, -((paraData(s).getDay() + 6) % 7));
export const minutos = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const relogio = (m) => `${doisDigitos(Math.floor(m / 60))}:${doisDigitos(m % 60)}`;
export function perto(s) {
  const n = dias(hoje(), s);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  return n > 1 && n < 7 ? formatar(s, { weekday: 'long' }) : formatar(s);
}
export function faz(ms) {
  const m = Math.round((Date.now() - ms) / 6e4);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  if (m < 1440) return `há ${Math.round(m / 60)} h`;
  return perto(paraTexto(new Date(ms)));
}

// ---------- dados ----------
export let S = null;
export async function chamar(acao, corpo) {
  if (naNuvem) return chamarNuvem(acao, corpo);
  let r;
  try {
    r = await fetch(`/api/${acao}`, corpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  } catch {
    throw new Error('Sem conexão com o servidor. Tente de novo.');
  }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.erro || 'Algo deu errado.'), { codigo: r.status });
  return d;
}
export async function carregar() {
  const s = await chamar('estado');
  // Quem saiu some das escolhas, mas o nome continua aparecendo no que já fez.
  S = { ...s, todas: s.pessoas, pessoas: s.pessoas.filter((p) => !p.saiu) };
  return S;
}
export const limparDados = () => { S = null; };

export const pessoa = (id) => S.todas.find((p) => p.id === id);
export const nome = (id) => (id === S.eu ? 'Você' : pessoa(id)?.nome ?? 'Ninguém');
export const projeto = (id) => S.projetos.find((p) => p.id === id);
export const etapasDe = (id) => S.etapas.filter((e) => e.projeto === id);
export const cartoesDe = (id) => S.cartoes.filter((c) => c.projeto === id);
const finais = () => new Set(S.listas.filter((l) => l.final).map((l) => l.id));
export const pronto = (c) => finais().has(c.lista);
export function progresso(id) {
  const f = finais();
  const e = etapasDe(id), c = cartoesDe(id);
  const total = e.length + c.length;
  const feitos = e.filter((x) => x.status === 'pronto').length + c.filter((x) => f.has(x.lista)).length;
  return { total, feitos, parte: total ? feitos / total : 0 };
}

// Quando a etapa pode começar, olhando a entrega da etapa anterior.
export function inicioDa(e) {
  if (e.status === 'pronto') return { tipo: 'feito', texto: 'Entregue' };
  const a = e.depende && S.etapas.find((x) => x.id === e.depende);
  if (e.status === 'fazendo') return { tipo: 'indo', texto: 'Em andamento' };
  if (!a) return { tipo: 'livre', texto: 'Pode começar agora' };
  if (a.status === 'pronto') return { tipo: 'livre', texto: `${a.nome} entregue. Pode começar agora` };
  if (!a.entrega) return { tipo: 'espera', texto: `Espera ${a.nome}, ainda sem data` };
  if (a.entrega < hoje()) return { tipo: 'atraso', texto: `Espera ${a.nome}, que está atrasado` };
  return { tipo: 'espera', texto: `Começa em ${formatar(somar(a.entrega, 1))}, depois de ${a.nome}` };
}
// A entrega marcada antes da entrega da etapa anterior não fecha.
export const dataImpossivel = (e) => {
  const a = e.depende && S.etapas.find((x) => x.id === e.depende);
  return e.status !== 'pronto' && a && a.status !== 'pronto' && e.entrega && a.entrega && e.entrega <= a.entrega ? a : null;
};

// ---------- agenda ----------
export const eventosDe = (p, data) => S.eventos.filter((e) => e.data === data && e.pessoas.includes(p));
export const choques = (pessoas, data, inicio, fim, ignorar) =>
  !data || !(inicio < fim) ? [] : pessoas.flatMap((p) => eventosDe(p, data).filter((e) => e.id !== ignorar && e.inicio < fim && e.fim > inicio).map((evento) => ({ p, evento })));
// Primeiro horário, a partir do escolhido, em que todos estão livres, em dias úteis, das 8h às 18h.
export function horarioLivre(pessoas, data, duracao, ignorar, aPartirDe = 0) {
  const agora = new Date();
  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  let d = data < hoje() ? hoje() : data;
  for (let i = 0; i < 60; i++, d = somar(d, 1)) {
    if ([0, 6].includes(paraData(d).getDay())) continue;
    for (let m = 480; m + duracao <= 1080; m += 30) {
      if ((d === hoje() && m < agoraMin) || (d === data && m < aPartirDe)) continue;
      if (!choques(pessoas, d, relogio(m), relogio(m + duracao), ignorar).length) return { data: d, inicio: relogio(m), fim: relogio(m + duracao) };
    }
  }
  return null;
}

// ---------- pedaços de tela ----------
export const avatar = (id, tam = '') => {
  const p = pessoa(id);
  return p
    ? html`<span class="avatar c${p.cor} ${tam}" title="${p.nome}" aria-hidden="true">${[...p.nome][0].toUpperCase()}</span>`
    : html`<span class="avatar vazio ${tam}" title="Sem responsável" aria-hidden="true"></span>`;
};
export const prazo = (data, feito) => data && html`<span class="prazo ${!feito && data < hoje() ? 'atrasado' : !feito && data <= somar(hoje(), 1) ? 'perto' : ''}">${!feito && data < hoje() ? 'Atrasado: ' : ''}${perto(data)}</span>`;

const TRACOS = {
  hoje: 'M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
  projetos: 'M12 3 5 14h14zM12 9l-7 9h14zM12 18v3',
  calendario: 'M5 6h14v14H5zM5 10h14M9 3v4M15 3v4',
  pedidos: 'M4 13V6h16v7M4 13h5l1.5 3h3L15 13h5v6H4z',
  mais: 'M12 5v14M5 12h14',
  busca: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM15.5 15.5 20 20',
  fechar: 'M6 6l12 12M18 6 6 18',
  antes: 'M14 6l-6 6 6 6',
  depois: 'M10 6l6 6-6 6',
  config: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  sair: 'M10 5H5v14h5M14 8l4 4-4 4M18 12H9',
  lista: 'M9 7h10M9 12h10M9 17h10M5 7h.01M5 12h.01M5 17h.01',
  fala: 'M5 6h14v10h-8l-4 3v-3H5z',
  editar: 'M5 19l1-4L16 5l3 3L9 18z',
};
export const icone = (n) => html`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACOS[n]}"/></svg>`;
