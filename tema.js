// Modo claro ou escuro. Carrega antes da página aparecer, para a tela não piscar na cor errada.
// "auto" segue o aparelho. A escolha fica guardada só neste navegador.
{
  const CHAVE = 'woods-tema';
  const escuro = matchMedia('(prefers-color-scheme: dark)');
  const ler = () => {
    try {
      const t = localStorage.getItem(CHAVE);
      return t === 'claro' || t === 'escuro' ? t : 'auto';
    } catch { return 'auto'; }
  };
  let atual = ler();
  const aplicar = () => {
    if (atual === 'auto') delete document.documentElement.dataset.tema;
    else document.documentElement.dataset.tema = atual;
    // Cor da barra do navegador no celular.
    const noite = atual === 'escuro' || (atual === 'auto' && escuro.matches);
    document.querySelector('meta[name=theme-color]').content = noite ? '#000000' : '#f5f5f7';
  };
  window.tema = {
    ler: () => atual,
    mudar(t) {
      atual = t;
      try { t === 'auto' ? localStorage.removeItem(CHAVE) : localStorage.setItem(CHAVE, t); } catch {}
      aplicar();
    },
  };
  escuro.addEventListener('change', aplicar);
  addEventListener('storage', (e) => { if (e.key === CHAVE || e.key === null) { atual = ler(); aplicar(); } });
  aplicar();
}
