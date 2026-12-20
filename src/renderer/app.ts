import '@xterm/xterm/css/xterm.css';
import './style.css';
import { Terminal, type ITheme } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { inicializar } from './efeitos';

const api = window.cyberterm;

function el<T extends HTMLElement>(id: string): T {
  const achado = document.getElementById(id);
  if (!achado) throw new Error(`Elemento #${id} ausente`);
  return achado as T;
}

const tema: ITheme = {
  background: '#00000000',
  foreground: '#e6fbff',
  cursor: '#fcee0a',
  cursorAccent: '#050505',
  selectionBackground: '#8214be',
  scrollbarSliderBackground: '#ff2d78aa',
  scrollbarSliderHoverBackground: '#19e6ff',
  scrollbarSliderActiveBackground: '#fcee0a',
  overviewRulerBorder: '#00000000',
  black: '#100820', red: '#ff2d78', green: '#39ff9c', yellow: '#fcee0a',
  blue: '#4d7cff', magenta: '#b44cff', cyan: '#19e6ff', white: '#c9dde6',
  brightBlack: '#6f5f8f', brightRed: '#ff6a9e', brightGreen: '#8cffc4', brightYellow: '#fff766',
  brightBlue: '#85a6ff', brightMagenta: '#d08cff', brightCyan: '#7df3ff', brightWhite: '#ffffff',
};

interface Aba {
  id: number;
  term: Terminal;
  fit: FitAddon;
  caixa: HTMLDivElement;
  botao: HTMLDivElement;
  titulo: HTMLSpanElement;
}

const abas: Aba[] = [];
/** Saída que chegou antes de a aba existir (o shell escreve assim que abre). */
const pendente = new Map<number, string>();
let ativa: Aba | undefined;

function ativar(aba: Aba): void {
  ativa = aba;
  for (const a of abas) {
    a.caixa.classList.toggle('ativa', a === aba);
    a.botao.classList.toggle('ativa', a === aba);
  }
  aba.fit.fit();
  aba.term.focus();
}

/** Tira os enfeites que o prompt do Oh My Posh põe no título. */
const limparTitulo = (t: string): string =>
  t.replace(/[◢◤]|\/\//g, '').replace(/^.*\\(powershell)\.exe$/i, '$1').trim();

/** Como no console do Windows: selecionar com o botão esquerdo copia, clicar com o direito cola. */
function ligarMouse(caixa: HTMLDivElement, term: Terminal): void {
  caixa.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    // no window: o arrasto pode terminar fora do terminal; o timeout espera o xterm fechar a seleção
    window.addEventListener(
      'mouseup',
      () => setTimeout(() => term.hasSelection() && api.clipboard.escrever(term.getSelection())),
      { once: true },
    );
  });
  caixa.addEventListener(
    'contextmenu',
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      term.clearSelection();
      void api.clipboard.ler().then((texto) => term.paste(texto));
      term.focus();
    },
    true,
  );
}

async function novaAba(): Promise<void> {
  const caixa = document.createElement('div');
  caixa.className = 'term';
  el('terminais').append(caixa);

  const term = new Terminal({
    theme: tema,
    allowTransparency: true,
    fontFamily: '"CyberTerm NF", "CaskaydiaCove NF", "CaskaydiaCove Nerd Font", Consolas, monospace',
    fontSize: 14,
    cursorBlink: true,
    rightClickSelectsWord: false,
    cursorStyle: 'block',
    scrollback: 5000,
    overviewRuler: { width: 9 }, // largura da barra de rolagem
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(caixa);
  ligarMouse(caixa, term);
  fit.fit();

  const id = await api.pty.create(term.cols, term.rows);

  const botao = document.createElement('div');
  botao.className = 'aba';
  const numero = document.createElement('span');
  const titulo = document.createElement('span');
  titulo.className = 'aba-titulo';
  titulo.textContent = 'powershell';
  const x = document.createElement('button');
  x.className = 'aba-x';
  x.textContent = '✕';
  x.title = 'Fechar aba (Ctrl+Shift+W)';
  botao.append(numero, titulo, x);
  el('abas').append(botao);

  const aba: Aba = { id, term, fit, caixa, botao, titulo };
  abas.push(aba);
  numerar();

  botao.addEventListener('click', () => ativar(aba));
  x.addEventListener('click', (e) => {
    e.stopPropagation();
    api.pty.kill(id);
  });
  term.onData((dados) => api.pty.write(id, dados));
  term.onResize(({ cols, rows }) => api.pty.resize(id, cols, rows));
  term.onTitleChange((t) => (titulo.textContent = limparTitulo(t) || 'powershell'));
  term.attachCustomKeyEventHandler((e) => atalho(e, term));

  term.write(pendente.get(id) ?? '');
  pendente.delete(id);
  ativar(aba);
}

function numerar(): void {
  abas.forEach((a, i) => {
    const numero = a.botao.firstElementChild;
    if (numero) numero.textContent = `${String(i + 1).padStart(2, '0')} //`;
  });
}

function removerAba(id: number): void {
  const i = abas.findIndex((a) => a.id === id);
  const aba = abas[i];
  if (!aba) return;
  abas.splice(i, 1);
  aba.term.dispose();
  aba.caixa.remove();
  aba.botao.remove();
  numerar();
  const vizinha = abas[Math.min(i, abas.length - 1)];
  if (!vizinha) api.janela.fechar();
  else if (ativa === aba) ativar(vizinha);
}

/** Devolve false quando a tecla é um atalho do app e não deve ir para o shell. */
function atalho(e: KeyboardEvent, term: Terminal): boolean {
  if (e.type !== 'keydown' || !e.ctrlKey || e.altKey) return true;
  const tecla = e.key.toLowerCase();
  let acao: (() => void) | undefined;

  if (tecla === 'c' && term.hasSelection()) {
    acao = () => {
      api.clipboard.escrever(term.getSelection());
      term.clearSelection();
    };
  } else if (tecla === 'v') {
    acao = () => void api.clipboard.ler().then((texto) => term.paste(texto));
  } else if (e.shiftKey && tecla === 't') {
    acao = () => void novaAba();
  } else if (e.shiftKey && tecla === 'w') {
    acao = () => ativa && api.pty.kill(ativa.id);
  } else if (tecla === 'tab') {
    acao = () => {
      if (!ativa) return;
      const passo = e.shiftKey ? abas.length - 1 : 1;
      const proxima = abas[(abas.indexOf(ativa) + passo) % abas.length];
      if (proxima) ativar(proxima);
    };
  }
  if (!acao) return true;
  e.preventDefault();
  acao();
  return false;
}

function ligarAlca(): void {
  const alca = el('alca');
  alca.addEventListener('pointerdown', (e) => {
    alca.setPointerCapture(e.pointerId);
    const inicio = { x: e.screenX, y: e.screenY, l: innerWidth, a: innerHeight };
    const mover = (m: PointerEvent): void =>
      api.janela.redimensionar(inicio.l + m.screenX - inicio.x, inicio.a + m.screenY - inicio.y);
    alca.addEventListener('pointermove', mover);
    alca.addEventListener('lostpointercapture', () => alca.removeEventListener('pointermove', mover), { once: true });
  });
}

function relogio(): void {
  const agora = new Date();
  el('relogio').textContent = `// ${agora.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}  ${agora.toLocaleTimeString('pt-BR')} //`;
}

api.pty.onData((id, dados) => {
  const aba = abas.find((a) => a.id === id);
  if (aba) aba.term.write(dados);
  else pendente.set(id, (pendente.get(id) ?? '') + dados);
});
api.pty.onExit(removerAba);
api.janela.onMaximo((sim) => document.body.classList.toggle('maximizada', sim));

el('nova').addEventListener('click', () => void novaAba());
el('min').addEventListener('click', () => api.janela.minimizar());
el('max').addEventListener('click', () => api.janela.alternarMaximo());
el('fechar').addEventListener('click', () => api.janela.fechar());
new ResizeObserver(() => ativa?.fit.fit()).observe(el('terminais'));
ligarAlca();
relogio();
setInterval(relogio, 1000);
inicializar(el('boot'), () => ativa?.term.focus());

// espera a fonte para o xterm medir as colunas certas
void document.fonts.load('14px "CyberTerm NF"').then(novaAba, novaAba);
