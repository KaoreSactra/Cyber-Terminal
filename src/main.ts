import { app, BrowserWindow, clipboard, ipcMain, screen, type Rectangle } from 'electron';
import { spawn, type IPty } from 'node-pty';
import { readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const terminais = new Map<number, IPty>();
let proximoId = 1;
let janela: BrowserWindow | null = null;
/** Tamanho anterior enquanto a janela está maximizada. */
let restaurar: Rectangle | null = null;

const inteiro = (v: unknown, min: number, max: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : min;

/** Pasta recebida em --pasta= (menu do botão direito); sem ela, a do usuário. */
function pastaInicial(): string {
  const prefixo = '--pasta=';
  const arg = process.argv.find((a) => a.startsWith(prefixo));
  if (!arg) return homedir();
  const pasta = resolve(arg.slice(prefixo.length));
  try {
    return statSync(pasta).isDirectory() ? pasta : homedir();
  } catch {
    return homedir();
  }
}

/** --clonar (menu "Clonar aqui") vale só para o primeiro terminal. */
let clonar = process.argv.includes('--clonar');

/** git@host:dono/repo, ssh:// ou https://, sem espaços. */
const URL_GIT = /^(?:[\w.-]+@[\w.-]+:|(?:ssh|https):\/\/)[\w.@:/~%+-]+$/;

/** Comando do PowerShell que clona o link copiado na pasta; a URL vai por variável de ambiente, nunca no comando. */
async function comandoClone(pasta: string): Promise<{ comando: string; env: Record<string, string> }> {
  const url = (await clipboard.readText()).trim();
  const aviso = URL_GIT.test(url) ? '' : 'Copie o link SSH ou HTTPS do repositorio e tente de novo.';
  // pasta vazia recebe os arquivos direto; com conteúdo, o git cria a subpasta do repositório
  const destino = readdirSync(pasta).length === 0 ? ' .' : '';
  const comando = aviso ? 'Write-Warning $env:CYBERTERM_AVISO' : `git clone -- $env:CYBERTERM_URL${destino}`;
  return { comando, env: { CYBERTERM_URL: url, CYBERTERM_AVISO: aviso } };
}

function enviar(canal: string, ...args: unknown[]): void {
  if (janela && !janela.isDestroyed()) janela.webContents.send(canal, ...args);
}

// visual próprio, carregado depois do perfil; como bloco, não depende da política de scripts da máquina
const CARREGAR_VISUAL = '. ([scriptblock]::Create((Get-Content -Raw -Encoding UTF8 -LiteralPath $env:CYBERTERM_PROMPT)))';

async function criarTerminal(cols: unknown, rows: unknown): Promise<number> {
  const id = proximoId++;
  const pasta = pastaInicial();
  const pedido = clonar;
  clonar = false;
  const clone = pedido ? await comandoClone(pasta) : null;
  const pty = spawn('powershell.exe', ['-NoLogo', '-NoExit', '-Command', clone ? `${CARREGAR_VISUAL}; ${clone.comando}` : CARREGAR_VISUAL], {
    name: 'xterm-256color',
    cols: inteiro(cols, 2, 500),
    rows: inteiro(rows, 1, 200),
    cwd: pasta,
    env: { ...(process.env as Record<string, string>), ...clone?.env, CYBERTERM_PROMPT: join(__dirname, '..', 'assets', 'prompt.ps1').replace('app.asar', 'app.asar.unpacked') },
  });
  terminais.set(id, pty);
  pty.onData((dados) => enviar('pty:data', id, dados));
  pty.onExit(() => {
    terminais.delete(id);
    enviar('pty:exit', id);
  });
  return id;
}

// Janela transparente não maximiza direito no Windows: fazemos pela área útil da tela.
function alternarMaximo(): void {
  if (!janela) return;
  if (restaurar) {
    janela.setBounds(restaurar);
    restaurar = null;
  } else {
    restaurar = janela.getBounds();
    janela.setBounds(screen.getDisplayMatching(restaurar).workArea);
  }
  enviar('janela:maximo', restaurar !== null);
}

function registrarIpc(): void {
  ipcMain.handle('pty:create', (_e, cols: unknown, rows: unknown) => criarTerminal(cols, rows));
  ipcMain.on('pty:write', (_e, id: number, dados: unknown) => {
    if (typeof dados === 'string') terminais.get(id)?.write(dados);
  });
  ipcMain.on('pty:resize', (_e, id: number, cols: unknown, rows: unknown) => {
    terminais.get(id)?.resize(inteiro(cols, 2, 500), inteiro(rows, 1, 200));
  });
  ipcMain.on('pty:kill', (_e, id: number) => terminais.get(id)?.kill());

  ipcMain.on('janela:minimizar', () => janela?.minimize());
  ipcMain.on('janela:maximo', alternarMaximo);
  ipcMain.on('janela:fechar', () => janela?.close());
  ipcMain.on('janela:tamanho', (_e, largura: unknown, altura: unknown) => {
    if (!janela || restaurar) return;
    janela.setBounds({ ...janela.getBounds(), width: inteiro(largura, 520, 8000), height: inteiro(altura, 320, 8000) });
  });

  ipcMain.handle('clipboard:ler', () => clipboard.readText());
  ipcMain.on('clipboard:escrever', (_e, texto: unknown) => {
    if (typeof texto === 'string') clipboard.writeText(texto);
  });
}

function criarJanela(): void {
  janela = new BrowserWindow({
    width: 1100,
    height: 680,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false, // redimensionamento feito pela alça do canto
    maximizable: false,
    title: 'Cyber Terminal',
    icon: join(__dirname, '..', 'assets', 'icone.ico'),
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  janela.webContents.on('will-navigate', (e) => e.preventDefault());
  janela.on('closed', () => {
    janela = null;
  });
  void janela.loadFile(join(__dirname, 'index.html'));
}

app.setAppUserModelId('com.gus.cyberterminal');

app.whenReady().then(() => {
  registrarIpc();
  criarJanela();
});

app.on('window-all-closed', () => {
  for (const pty of terminais.values()) pty.kill();
  app.quit();
});
