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
    document.querySelector('meta[name=theme-color]').content = noite ? '#100e17' : '#f4f0fb';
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
// A letra vem de fora: carrega sem segurar a página.
{
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap';
  document.head.append(l);
}
