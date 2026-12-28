// Liga e desliga os avisos neste aparelho.
import { S, chamar } from './base.js?v=cfe567ab80';

const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pode = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const deB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const registro = () => navigator.serviceWorker.getRegistration(new URL('./', import.meta.url));
let atual = null; // endereço deste aparelho, se os avisos estiverem ligados

// O que dizer em Configurações. null: o banco ainda não tem avisos.
export function situacaoDosAvisos() {
  if (!S?.avisos) return null;
  if (iPhone && !instalado) return { nota: 'No iPhone: toque em Compartilhar e em Adicionar à Tela de Início. Abra o The Woods por lá, entre na conta e volte aqui.' };
  if (!pode) return { nota: 'Este navegador não recebe avisos.' };
  if (Notification.permission === 'denied') return { nota: 'Os avisos estão bloqueados. Libere nos ajustes do navegador ou do celular.' };
  return { ligado: Notification.permission === 'granted' && S.avisos.aparelhos.includes(atual) };
}

const guardar = async (i) => {
  const { endpoint, keys } = i.toJSON();
  await chamar('avisos.ligar', { endpoint, p256dh: keys.p256dh, auth: keys.auth });
  atual = endpoint;
  if (S?.avisos && !S.avisos.aparelhos.includes(endpoint)) S.avisos.aparelhos.push(endpoint);
};
export async function ligarAvisos() {
  // A pergunta do navegador vem primeiro: o iPhone só aceita logo depois do toque.
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Sem a permissão do aparelho, os avisos não chegam.');
  await navigator.serviceWorker.register(new URL('./vigia.js', import.meta.url), { scope: new URL('./', import.meta.url), updateViaCache: 'none' });
  const r = await navigator.serviceWorker.ready;
  // Quem já está registrado continua com o mesmo registro: desfazer e refazer em seguida pode calar o iPhone.
  let i = await r.pushManager.getSubscription();
  const chave = deB64(S.avisos.chave), dela = new Uint8Array(i?.options?.applicationServerKey ?? []);
  if (i && (dela.length !== chave.length || dela.some((x, n) => x !== chave[n]))) { await desligarAvisos(); i = null; }
  const jaEstava = i && S.avisos.aparelhos.includes(i.endpoint);
  if (jaEstava) atual = i.endpoint;
  else {
    try { await guardar(i ?? await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave })); } catch (e) {
      await (await r.pushManager.getSubscription())?.unsubscribe();
      throw e.name === 'AbortError' || e.name === 'NotAllowedError' ? new Error('O navegador não conseguiu ligar os avisos. Tente de novo.') : e;
    }
  }
  // Mostrada pelo próprio aparelho, sem internet: se não aparecer, o bloqueio está nos ajustes do aparelho.
  await r.showNotification('Avisos ligados', { body: 'Este aparelho vai receber os avisos do The Woods.', icon: 'icone192.png', badge: 'selo.png', lang: 'pt-BR', tag: 'ligado', data: { rota: '#/hoje' } });
}
// Também roda ao sair da conta: o próximo a usar o aparelho não recebe avisos de outra pessoa.
export async function desligarAvisos(contar = true) {
  if (!pode) return;
  const i = await (await registro())?.pushManager.getSubscription();
  atual = null;
  if (!i) return;
  if (S?.avisos) S.avisos.aparelhos = S.avisos.aparelhos.filter((x) => x !== i.endpoint);
  if (contar) await chamar('avisos.desligar', { endpoint: i.endpoint }).catch(() => {});
  await i.unsubscribe();
}
// Ao abrir: o navegador pode ter trocado o endereço deste aparelho.
export async function conferirAvisos() {
  if (!pode || !S?.avisos || Notification.permission !== 'granted') return;
  const i = await (await registro())?.pushManager.getSubscription();
  if (!i || !S) return;
  if (S.avisos.aparelhos.includes(i.endpoint)) atual = i.endpoint;
  else await guardar(i);
}
if (pode) navigator.serviceWorker.addEventListener('message', (e) => { if (/^#\/[\w/]*$/.test(e.data?.rota)) location.hash = e.data.rota; });
