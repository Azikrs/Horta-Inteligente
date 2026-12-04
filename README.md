# Éden

Software desktop local para acompanhar uma horta automatizada no CaseMod. No Electron, o painel recebe as leituras reais do Arduino pela porta serial. Abrir `index.html` diretamente no navegador mantém a demonstração com dados simulados.

## Executar ou retomar o projeto

- Para usar no laboratório, abra `Éden.exe`, o portátil Windows x64 descrito abaixo. A [release Core Solidification](https://github.com/Azikrs/Horta-Inteligente/releases/tag/v1.2.0-beta.2) contém a edição anterior. Veja o [guia rápido SENAC](GUIA_SENAC.md).
- Para desenvolver em outro computador, peça ao Codex que clone a referência abaixo. Use Node.js 22.12 ou superior e Git no ambiente de desenvolvimento. Um Node portátil atende quando o computador já dispõe dele.

```powershell
git clone --branch horta-core-solidification https://github.com/Azikrs/Horta-Inteligente.git
cd Horta-Inteligente
npm.cmd ci
npm.cmd test
npm.cmd start
```

`npm.cmd ci` precisa de rede na preparação inicial, assim como a primeira inicialização caso o binário Electron ainda não esteja no cache. Após a preparação, o app funciona offline. Use Alt+F4 para sair. Leia [PROGRESSO.md](PROGRESSO.md) para o checkpoint e a próxima ação. Atualize clones existentes preservando alterações locais.

## Música local

Na Estação, você pode escolher qualquer pasta externa pelo próprio aplicativo. As faixas originais não são copiadas nem enviadas para a internet; somente um índice é salvo nos dados locais do Electron.

No computador do SENAC, abra **Configurações → Estação → Alterar pasta** e selecione a pasta sincronizada pelo Drive. Se o caminho dessa pasta mudar entre computadores, basta escolhê-la novamente. As músicas e suas capas incorporadas permanecem fora do projeto e do GitHub.

## Arduino e comunicação

O aplicativo aceita o V6 revisado e mantém compatibilidade explícita com o V5. Ligue o Arduino com um cabo USB de dados, feche o Monitor Serial e confira **Painel → Diagnóstico do Arduino → Detalhes da comunicação**. Use ali a seleção manual de COM se necessário. A marca de conexão só muda quando chega telemetria válida. [Contrato de telemetria e firmware](arduino/PROTOCOLO.md)

## Arquivos principais

- `aplicativo.js`: processo principal e janela segura do Electron.
- `precarregamento.js`: ponte restrita entre Electron e interface.
- `configuracoes-aplicativo.js` e `configuracoes.js`: validação, persistência e uso das preferências.
- `biblioteca-musical.js` e `estacao.js`: índice local e player de música.
- `serial-arduino.js` e `fonte-serial.js`: leitura serial do Arduino e entrega ao painel.
- `telemetria-v5.js`: contratos V5 e V6 e validade da observação.
- `simulador.js`: demonstração ao abrir o HTML diretamente no navegador.
- `principal.js`: contrato, validação e atualização do painel.
- `interface-sistema.js`: navegação, temas, Configurações e overlays.
- `sons.js`: identidade sonora sintetizada localmente.

## Gerar o portátil Windows

```powershell
npm.cmd run package -- --platform win32 --arch x64
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ferramentas/portatil/empacotar.ps1
```

O executável `out/Éden.exe` inclui Electron e os módulos nativos SerialPort. O GitHub recebe os binários como assets de release. O atalho local `out/Éden.lnk` aponta para o portátil. Músicas particulares, `node_modules/` e `out/` ficam fora do controle de versão.
