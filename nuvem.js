// Conversa com o Supabase. Responde às mesmas chamadas que o servidor local, então as telas não mudam.
import { SUPABASE_URL, SUPABASE_CHAVE } from './config.js?v=2c1eab50c6';

export const naNuvem = !!(SUPABASE_URL && SUPABASE_CHAVE);
let cliente = null;
function conectar() {
  return (cliente ??= new Promise((ok, ruim) => {
    const s = document.createElement('script');
    s.src = new URL('./supabase.js?v=2c1eab50c6', import.meta.url);
    s.onload = () => ok(window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE, { auth: { storageKey: 'the-woods', detectSessionInUrl: false } }));
    s.onerror = () => { cliente = null; ruim(falha('Sem conexão. Tente de novo.')); };
    document.head.append(s);
  }));
}
const falha = (msg, codigo) => Object.assign(new Error(msg), { codigo });

const CONTA = {
  invalid_credentials: 'E-mail ou senha incorretos.',
  user_already_exists: 'Já existe uma conta com esse e-mail.',
  email_exists: 'Já existe uma conta com esse e-mail.',
  weak_password: 'Senha fraca. Use pelo menos 8 letras e números.',
  same_password: 'A senha nova precisa ser diferente da atual.',
  email_address_invalid: 'E-mail inválido.',
  email_not_confirmed: 'Este e-mail ainda não foi confirmado. Avise quem administra o time.',
  signup_disabled: 'Novas contas estão desligadas. Avise quem administra o time.',
  over_request_rate_limit: 'Muitas tentativas. Espere alguns minutos.',
};
function conferir({ data, error }) {
  if (!error) return data;
  if (error.name === 'AuthRetryableFetchError') throw falha('Sem conexão. Tente de novo.');
  throw falha(CONTA[error.code] ?? 'Não deu certo. Tente de novo.', error.status);
}
async function banco(funcao, dados) {
  const { data, error, status } = await (await conectar()).rpc(funcao, dados);
  if (!error) return data;
  if (!status) throw falha('Sem conexão. Tente de novo.');
  // Só mensagens escritas no supabase.sql aparecem na tela.
  if (error.code === 'P0001' || /^PT\d{3}$/.test(error.code ?? '')) throw falha(error.message, status === 400 ? 400 : Number(error.code.slice(2)) || status);
  if (status === 401 || error.code === '42501') throw falha('Entre na sua conta.', 401);
  console.error(error);
  throw falha('Algo deu errado no banco de dados.', status);
}
const auth = async () => (await conectar()).auth;

const chamadas = {
  async inicio() {
    const { session } = conferir(await (await auth()).getSession());
    return { logado: !!session, codigo: true, demo: null };
  },
  estado: () => banco('woods_estado'),
  async entrar({ email, senha }) { conferir(await (await auth()).signInWithPassword({ email, password: senha })); },
  async cadastrar({ nome, funcao, email, senha, codigo }) {
    const { session } = conferir(await (await auth()).signUp({ email, password: senha }));
    if (!session) throw falha(CONTA.email_not_confirmed);
    await banco('woods_participar', { codigo, nome, funcao });
  },
  participar: ({ codigo, nome, funcao }) => banco('woods_participar', { codigo, nome, funcao }),
  'avisos.ligar': (d) => banco('woods_avisos_ligar', d),
  'avisos.desligar': (d) => banco('woods_avisos_desligar', d),
  async sair() { await (await auth()).signOut({ scope: 'local' }); },
  async redefinir({ token, senha }) {
    const email = await banco('woods_redefinir', { token, senha });
    conferir(await (await auth()).signInWithPassword({ email, password: senha }));
  },
  async 'senha.trocar'({ atual, senha }) {
    const a = await auth();
    const { session } = conferir(await a.getSession());
    try { conferir(await a.signInWithPassword({ email: session.user.email, password: atual })); } catch (e) {
      throw e.message === CONTA.invalid_credentials ? falha('A senha atual está incorreta.') : e;
    }
    conferir(await a.updateUser({ password: senha }));
    await a.signOut({ scope: 'others' });
  },
};
export async function chamarNuvem(acao, dados) {
  return (await (Object.hasOwn(chamadas, acao) ? chamadas[acao](dados) : banco('woods_fazer', { acao, dados }))) ?? {};
}

// Avisa a cada mudança do time e a cada reconexão. Devolve a função que desliga.
export async function escutarNuvem(aoMudar) {
  const c = await conectar();
  let primeira = true;
  const canal = c.channel('woods')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'woods_pulso' }, () => document.visibilityState === 'visible' && aoMudar())
    .subscribe((s) => { if (s === 'SUBSCRIBED') { if (!primeira) aoMudar(); primeira = false; } });
  // Em segundo plano, não gasta internet nem bateria: ao voltar para a tela, busca tudo.
  const voltou = () => document.visibilityState === 'visible' && aoMudar();
  document.addEventListener('visibilitychange', voltou);
  return () => { document.removeEventListener('visibilitychange', voltou); c.removeChannel(canal); };
}
