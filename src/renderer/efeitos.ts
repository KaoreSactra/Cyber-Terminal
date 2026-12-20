const semMovimento = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sequência de inicialização de cerca de 1,2 s; qualquer clique ou tecla pula. */
export function inicializar(caixa: HTMLElement, aoTerminar: () => void): void {
  const linhas = [
    '> CYBER.TERMINAL v0.1',
    '> carregando implante ......... ok',
    '> abrindo canal do shell ...... ok',
    '> sistema online',
  ];
  const saida = caixa.querySelector('pre');
  let timer = 0;
  const terminar = (): void => {
    clearInterval(timer);
    removeEventListener('keydown', terminar, true);
    caixa.remove();
    aoTerminar();
  };
  if (semMovimento() || !saida) return terminar();

  let i = 0;
  timer = window.setInterval(() => {
    const linha = linhas[i++];
    if (linha === undefined) return terminar();
    saida.textContent += `${linha}\n`;
  }, 240);
  addEventListener('keydown', terminar, true);
  caixa.addEventListener('click', terminar, { once: true });
}
