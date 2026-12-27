// Entende uma frase como "Gabriel fazer ícones da loja de mudas até sexta". Só lê: quem confirma é a pessoa.
const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const NUMEROS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12 };
const N = `\\d{1,2}|${Object.keys(NUMEROS).join('|')}`;
const numero = (s) => NUMEROS[s] ?? Number(s);
const dois = (n) => String(n).padStart(2, '0');
const texto = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Sem acento e em minúsculas, com o mesmo tamanho do original: as posições continuam valendo.
const simples = (s) => [...s].map((c) => { const b = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return b.length === c.length ? b : c; }).join('');
// Começo e fim de palavra, também com letras acentuadas.
const A = '(?<![\\p{L}\\d])', Z = '(?![\\p{L}\\d])';
const re = (s) => new RegExp(A + s + Z, 'u');

function lerData(t, hoje) {
  const [ano, mes, dia] = hoje.split('-').map(Number);
  const mais = (n) => texto(new Date(ano, mes - 1, dia + n));
  const valida = (a, m, d) => { const x = new Date(a, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d ? texto(x) : null; };
  // Sem ano escrito, vale a próxima vez que a data acontece.
  const proxima = (m, d) => { const x = valida(ano, m, d); return x && x < hoje ? valida(ano + 1, m, d) : x; };
  const P = '(?:(?:ate|para|pra|pro|no|na|em|a partir de)\\s+)?(?:(?:o|a)\\s+)?';
  const semana = new Date(ano, mes - 1, dia).getDay();
  const regras = [
    [`${P}depois de amanha`, () => mais(2)],
    [`${P}amanha`, () => mais(1)],
    [`${P}hoje`, () => hoje],
    [`(?:daqui a|dentro de|em)\\s+(${N})\\s+(dias?|semanas?)`, (m) => mais(numero(m[1]) * (m[2][0] === 's' ? 7 : 1))],
    [`${P}(proxim[oa]\\s+)?(${DIAS.join('|')})([- ]feira)?(\\s+que vem|\\s+(?:da\\s+)?semana que vem)?`, (m) => {
      const alvo = DIAS.indexOf(m[2]);
      // "a segunda página" não é dia: sem "até", "na" ou "-feira", o dia precisa fechar a ideia.
      const depois = t.slice(m.index + m[0].length);
      if (!m[1] && !m[3] && !m[4] && !/^(?:ate|para|pra|pro|no|na|em)\s/.test(m[0]) && !/^\s*(?:$|[,.;\d]|as\s|a\s+tarde|de\s+(?:manha|tarde|noite)|com\s)/.test(depois)) return null;
      if (/semana/.test(m[4] ?? '')) return mais((((8 - semana) % 7) || 7) + ((alvo + 6) % 7));
      return mais(((alvo - semana + 7) % 7) || 7);
    }],
    [`${P}(?:semana que vem|proxima semana)`, () => mais(((8 - semana) % 7) || 7)],
    [`${P}(?:dia\\s+)?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?`, (m) => (m[3] ? valida(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]) : proxima(+m[2], +m[1]))],
    [`${P}(?:dia\\s+)?(\\d{1,2}|primeiro)\\s+de\\s+(${MESES.join('|')})`, (m) => proxima(MESES.indexOf(m[2]) + 1, m[1] === 'primeiro' ? 1 : +m[1])],
    [`${P}dia\\s+(\\d{1,2}|primeiro)(?!/)`, (m) => {
      const d = m[1] === 'primeiro' ? 1 : +m[1];
      const x = valida(ano, mes, d);
      return x && x >= hoje ? x : mes === 12 ? valida(ano + 1, 1, d) : valida(ano, mes + 1, d);
    }],
  ];
  for (const [r, f] of regras) {
    const m = re(r).exec(t);
    const data = m && f(m);
    if (data) return { data, de: m.index, ate: m.index + m[0].length };
  }
  return null;
}

function lerHora(t) {
  const P = '(?:(?:as|a|das|de|pelas)\\s+)?';
  const m = re(`${P}(\\d{1,2})(?::(\\d{2})|\\s*h(?:oras?|s)?\\s*(\\d{2})?)(?:\\s+(da manha|da tarde|da noite))?`).exec(t)
    ?? re(`(?:as|a|pelas)\\s+(${N})()()(?:\\s+(da manha|da tarde|da noite|e meia))?`).exec(t)
    ?? re('(?:ao\\s+)?(meio[- ]dia)').exec(t);
  if (!m) return null;
  let h = m[1].startsWith('meio') ? 12 : numero(m[1]);
  const min = m[4] === 'e meia' ? 30 : Number(m[2] || m[3] || 0);
  if (/tarde|noite/.test(m[4] ?? '') && h < 12) h += 12;
  // "Às 3" quer dizer 3 da tarde: ninguém marca reunião de madrugada.
  if (h > 0 && h < 7 && !/manha/.test(m[4] ?? '')) h += 12;
  if (h > 23 || min > 59) return null;
  return { hora: `${dois(h)}:${dois(min)}`, de: m.index, ate: m.index + m[0].length };
}

// Ações dirigidas a alguém: "ligar para Gabriel" é a tarefa, não o responsável.
const DIRIGIDO = /(?:ligar|enviar|mandar|falar|perguntar|mostrar|responder|entregar|escrever|avisar|apresentar|passar|explicar|devolver)(?:\s+\S+){0,4}\s+$/;
const PEDIR = '(?:(?:pedir|pede|peca|passar|passa)\\s+)?(?:(?:para|pra|pro|ao?)\\s+)?(?:(?:o|a)\\s+)?';

export function entenderFrase(frase, { pessoas, projetos, eu, hoje }) {
  let original = frase.replace(/\s+/g, ' ').trim();
  let t = simples(original);
  // Tira um pedaço já entendido. O que sobra vira o título.
  const tirar = (de, ate) => { original = `${original.slice(0, de)} ${original.slice(ate)}`; t = `${t.slice(0, de)} ${t.slice(ate)}`; };
  const r = { tipo: 'tarefa', titulo: '', dono: null, projeto: null, data: null, hora: null, pessoas: [] };

  if (/^(?:marcar?\s+|agendar?\s+)?(?:uma\s+)?(?:reuniao|call|conversa)(?![\p{L}\d])/u.test(t)) r.tipo = 'reuniao';

  // Projeto primeiro: o nome dele pode conter um dia, um número ou o nome de alguém.
  const nomes = projetos.map((p) => ({ id: p.id, n: simples(p.nome.replace(/\s+/g, ' ').trim()) })).sort((a, b) => b.n.length - a.n.length);
  const LIGA = '(?:(?:n[oa]|d[oa]|em|de|para|pra|pro|para [oa])\\s+)?(?:projeto\\s+)?';
  let achado = null;
  for (const p of nomes) { const m = re(LIGA + escapar(p.n)).exec(t); if (m) { achado = { p, m }; break; } }
  if (!achado) {
    // Só o começo do nome ("da loja"), quando nenhum outro projeto começa igual.
    for (const p of nomes) {
      const um = p.n.split(' ')[0];
      if (um.length < 4 || nomes.filter((x) => x.n.split(' ')[0] === um).length > 1) continue;
      const m = re(`(?:(?:n[oa]|d[oa]|pro|para [oa])\\s+(?:projeto\\s+)?|projeto\\s+)${escapar(um)}`).exec(t);
      if (m) { achado = { p, m }; break; }
    }
  }
  if (achado) { r.projeto = achado.p.id; tirar(achado.m.index, achado.m.index + achado.m[0].length); }

  const d = lerData(t, hoje);
  if (d) { r.data = d.data; tirar(d.de, d.ate); }
  if (r.tipo === 'reuniao') { const h = lerHora(t); if (h) { r.hora = h.hora; tirar(h.de, h.ate); } }

  // Pessoas pelo nome inteiro ou pelo primeiro nome, se só uma tiver esse nome.
  const gente = pessoas.flatMap((p) => {
    const n = simples(p.nome.trim()), um = n.split(' ')[0];
    const so = pessoas.filter((x) => simples(x.nome.trim()).split(' ')[0] === um).length === 1;
    return [{ id: p.id, n }, ...(so && um !== n ? [{ id: p.id, n: um }] : [])];
  }).sort((a, b) => b.n.length - a.n.length);
  if (r.tipo === 'reuniao') {
    for (const p of gente) {
      if (r.pessoas.includes(p.id)) continue;
      const m = re(`(?:(?:com|e|,)\\s*)?(?:(?:o|a)\\s+)?${escapar(p.n)}`).exec(t);
      if (m) { r.pessoas.push(p.id); tirar(m.index, m.index + m[0].length); }
    }
  } else {
    const donos = [...gente, { id: eu, n: 'mim' }];
    for (const p of donos) {
      const n = escapar(p.n);
      // "Gabriel fazer…", "pedir para o Gabriel fazer…"
      let m = new RegExp(`^\\s*${PEDIR}${n}${Z}\\s*[:,]?\\s*(?:(?:vai|precisa|deve|tem (?:que|de))(?:\\s+|$))?`, 'u').exec(t);
      // "…para Gabriel"
      if (!m) { m = re(`(?:para|pra|pro|com)\\s+(?:(?:o|a)\\s+)?${n}`).exec(t); if (m && (DIRIGIDO.test(t.slice(0, m.index)) || (m[0].startsWith('com') && t.slice(m.index + m[0].length).trim()))) m = null; }
      if (m) { r.dono = p.id; tirar(m.index, m.index + m[0].length); break; }
    }
    const m = !r.dono && /^\s*(?:eu\s+(?:vou\s+|preciso\s+|tenho que\s+)?|preciso\s+|(?:me\s+)?lembrar\s+de\s+)/u.exec(t);
    if (m) { r.dono = eu; tirar(m.index, m.index + m[0].length); }
  }

  let titulo = original.replace(/\s+/g, ' ').replace(/\s+([,.;:])/g, '$1').trim();
  // Sobras nas pontas: "fazer o logo até", ", revisar textos".
  const PONTA = /(?:^|\s)(?:até|ate|para|pra|pro|no|na|em|de|do|da|com|e|às|as|o|a)$/i;
  for (let antes; antes !== titulo;) { antes = titulo; titulo = titulo.replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '').replace(PONTA, '').trim(); }
  if (r.tipo === 'reuniao') {
    titulo = titulo.replace(/^(?:marcar?|agendar?)\s+(?:uma\s+)?/i, '');
    const sobre = /^(?:reuni[ãa]o|call|conversa)\s+(?:sobre|para|pra)\s+(.+)$/i.exec(titulo);
    if (sobre) titulo = sobre[1];
  }
  r.titulo = titulo && titulo[0].toUpperCase() + titulo.slice(1);
  return r;
}
