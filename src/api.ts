/** Contrato entre o processo principal e a janela (exposto pelo preload). */
export interface CyberTerminalApi {
  pty: {
    create(cols: number, rows: number): Promise<number>;
    write(id: number, data: string): void;
    resize(id: number, cols: number, rows: number): void;
    kill(id: number): void;
    onData(listener: (id: number, data: string) => void): void;
    onExit(listener: (id: number) => void): void;
  };
  janela: {
    minimizar(): void;
    alternarMaximo(): void;
    fechar(): void;
    redimensionar(largura: number, altura: number): void;
    onMaximo(listener: (maximizada: boolean) => void): void;
  };
  clipboard: {
    ler(): Promise<string>;
    escrever(texto: string): void;
  };
}
