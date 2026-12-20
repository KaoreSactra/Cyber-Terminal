# Cyber Terminal

Terminal para Windows com visual cyberpunk HUD, feito em Electron, xterm.js e node-pty. Roda o PowerShell com prompt, cores e fonte próprios, sem precisar do Oh My Posh.

![Cyber Terminal aberto, com o prompt e dois comandos](docs/terminal.png)

![Duas abas abertas](docs/abas.png)

## Instalar

Abra o `CyberTerminal-Setup-<versão>.exe`. A instalação é só para o usuário atual e não pede administrador.

- O instalador não é assinado: se o Windows avisar, clique em **Mais informações** e **Executar assim mesmo**.
- O "Clonar aqui" precisa do [Git](https://git-scm.com) instalado.

## Usar

No botão direito de uma pasta, ou do fundo dela (no Windows 11, em **Mostrar mais opções**):

- **Abrir no Terminal**: abre o Cyber Terminal naquela pasta.
- **Clonar aqui**: copie antes o link SSH ou HTTPS do repositório. Numa pasta vazia, os arquivos vão direto para ela; numa pasta com arquivos, o Git cria uma subpasta com o nome do repositório.

### Mouse

Selecionar um texto com o botão esquerdo já copia. O botão direito cola.

### Atalhos

| Tecla | Ação |
|---|---|
| `Ctrl+Shift+T` | Nova aba |
| `Ctrl+Shift+W` | Fechar aba |
| `Ctrl+Tab` / `Ctrl+Shift+Tab` | Próxima aba / aba anterior |
| `Ctrl+C` (com texto selecionado) | Copiar |
| `Ctrl+V` | Colar |

## Desenvolver

Requer Windows e [Node.js](https://nodejs.org).

```powershell
npm install
```

```powershell
npm start
```

| Comando | O que faz |
|---|---|
| `npm run check` | Checa os tipos |
| `npm run build` | Compila para `dist/` |
| `npm run instalador` | Gera o `.exe` em `instalador/` |

### Menus a partir do código

Para usar o botão direito sem instalar o app:

- `menu-contexto.ps1`: itens do menu clássico.
- `menu-novo.ps1`: submenu "Terminal" no menu novo do Windows 11. Precisa do Modo de Desenvolvedor e do .NET SDK 10. Depois, reinicie o Explorer e confira se "Cyber Terminal" está ativado em **Menu de contexto**, nas configurações.

Os dois aceitam `-Remover` para desfazer.

### Problema conhecido

Se o npm disser que `'node' não é reconhecido`, há uma aspa sobrando no `Path` do Windows. Corrija nas variáveis de ambiente ou, só na janela atual:

```powershell
$env:Path = $env:Path -replace '"',''
```

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `src/` | Processo principal, preload e interface |
| `assets/` | Ícone, fonte e o prompt (`prompt.ps1`) |
| `extensao/` | Extensão do menu do Windows 11 (C#) |
| `instalador.nsh` | Itens do botão direito criados pelo instalador |

## Créditos

Fonte CaskaydiaCove Nerd Font, sob a [SIL Open Font License 1.1](https://openfontlicense.org).
