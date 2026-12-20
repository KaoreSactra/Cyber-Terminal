import { contextBridge, ipcRenderer } from 'electron';
import type { CyberTerminalApi } from './api';

const api: CyberTerminalApi = {
  pty: {
    create: (cols, rows) => ipcRenderer.invoke('pty:create', cols, rows),
    write: (id, data) => ipcRenderer.send('pty:write', id, data),
    resize: (id, cols, rows) => ipcRenderer.send('pty:resize', id, cols, rows),
    kill: (id) => ipcRenderer.send('pty:kill', id),
    onData: (listener) => void ipcRenderer.on('pty:data', (_e, id: number, data: string) => listener(id, data)),
    onExit: (listener) => void ipcRenderer.on('pty:exit', (_e, id: number) => listener(id)),
  },
  janela: {
    minimizar: () => ipcRenderer.send('janela:minimizar'),
    alternarMaximo: () => ipcRenderer.send('janela:maximo'),
    fechar: () => ipcRenderer.send('janela:fechar'),
    redimensionar: (largura, altura) => ipcRenderer.send('janela:tamanho', largura, altura),
    onMaximo: (listener) => void ipcRenderer.on('janela:maximo', (_e, sim: boolean) => listener(sim)),
  },
  clipboard: {
    ler: () => ipcRenderer.invoke('clipboard:ler'),
    escrever: (texto) => ipcRenderer.send('clipboard:escrever', texto),
  },
};

contextBridge.exposeInMainWorld('cyberterm', api);
