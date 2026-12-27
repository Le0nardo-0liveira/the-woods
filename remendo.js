// Atualiza a tela mudando só o que mudou. O resto fica como está: foco, rolagem, texto digitado e animações.
const CHAVES = ['id', 'data-tela', 'data-cartao', 'data-a', 'data-id', 'data-lista', 'href'];
const chave = (n) => (n.nodeType === 1 ? CHAVES.map((k) => n.getAttribute(k) ?? '').join('|') : '');
const VAZIA = '|'.repeat(CHAVES.length - 1);
const iguais = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && chave(a) === chave(b);

export function remendar(alvo, conteudo) {
  const molde = document.createElement('template');
  molde.innerHTML = conteudo;
  filhos(alvo, molde.content);
}
function filhos(velho, novo) {
  let v = velho.firstChild;
  for (let n = novo.firstChild, prox; n; n = prox) {
    prox = n.nextSibling;
    if (v && iguais(v, n)) { no(v, n); v = v.nextSibling; continue; }
    // O item pode só ter mudado de lugar na lista.
    let achado = null;
    if (n.nodeType === 1 && chave(n) !== VAZIA) for (let x = v?.nextSibling; x; x = x.nextSibling) if (iguais(x, n)) { achado = x; break; }
    if (achado) { velho.insertBefore(achado, v); no(achado, n); } else velho.insertBefore(n, v);
  }
  while (v) { const x = v.nextSibling; v.remove(); v = x; }
}
function no(v, n) {
  if (v.nodeType !== 1) { if (v.data !== n.data) v.data = n.data; return; }
  if (v.isEqualNode(n) && !v.matches('input, select, textarea') && !v.querySelector('input, select, textarea')) return;
  const valor = v.getAttribute('value'), texto = v.nodeName === 'TEXTAREA' && v.defaultValue;
  for (const a of n.attributes) if (v.getAttribute(a.name) !== a.value) v.setAttributeNode(a.cloneNode());
  for (const { name } of [...v.attributes]) if (!n.hasAttribute(name) && name !== 'data-ocupado') v.removeAttribute(name);
  filhos(v, n);
  // O que a pessoa está digitando nunca é trocado.
  if (v.nodeName === 'SELECT') { if (v.value !== n.value) v.value = n.value; }
  else if (v.type === 'checkbox' || v.type === 'radio') v.checked = n.hasAttribute('checked');
  else if (v === document.activeElement) return;
  else if (v.nodeName === 'TEXTAREA') { if (texto !== n.defaultValue) v.value = n.defaultValue; }
  else if (v.nodeName === 'INPUT' && valor !== n.getAttribute('value')) v.value = n.getAttribute('value') ?? '';
}
