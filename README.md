# Horta Inteligente

Software desktop local para acompanhar uma horta automatizada no CaseMod. No Electron, o painel recebe as leituras reais do Arduino pela porta serial. Abrir `index.html` diretamente no navegador mantém a demonstração com dados simulados.

## Preparar um computador novo

Instale o [Node.js LTS](https://nodejs.org/) e o Git. O Node 24.19.0 que foi separado para o SENAC é compatível com este projeto. O Visual Studio Code é opcional para executar, mas é recomendado para editar. Depois clone o repositório pelo GitHub Desktop ou pelo Git e abra um terminal na pasta clonada.

```powershell
npm.cmd ci
npm.cmd start
```

`npm.cmd start` abre a janela Electron em tela cheia real. Não abre uma página da internet. Para sair, use `Alt + F4`.

Na primeira preparação, `npm.cmd ci` precisa de internet para baixar as dependências descritas no `package-lock.json`. Depois disso, `npm.cmd start` funciona localmente. Rode `npm.cmd ci` novamente quando `package.json` ou `package-lock.json` mudar.

Não é necessário instalar Python. A Arduino IDE é usada para enviar o código à placa; feche seu Monitor Serial e Plotter Serial antes de abrir o aplicativo, pois a porta só pode ser utilizada por um programa de cada vez.

## Verificar o projeto

```powershell
npm.cmd test
```

Esse comando confirma os arquivos essenciais, verifica a sintaxe dos JavaScripts e testa interpretação dos pacotes V5, fragmentação, porta ocupada, reconexão e estados do painel, sem alterar configurações ou a biblioteca musical.

## Música local

Na Estação, você pode escolher qualquer pasta externa pelo próprio aplicativo. As faixas originais não são copiadas nem enviadas para a internet; somente um índice é salvo nos dados locais do Electron.

No computador do SENAC, abra **Configurações → Estação → Alterar pasta** e selecione a pasta sincronizada pelo Drive. Se o caminho dessa pasta mudar entre computadores, basta escolhê-la novamente. As músicas e suas capas incorporadas permanecem fora do projeto e do GitHub.

## Arduino V5

O painel abre mesmo com o Arduino desconectado. A busca USB usa **9600 baud** e só confirma o dispositivo depois de um pacote V5 válido. O sketch V5 fica em [`arduino/Horta_Codigo/Horta_Codigo.ino`](arduino/Horta_Codigo/Horta_Codigo.ino) e corresponde ao `Horta_V5.ino` do pacote de entrega.

```text
NIVEL=NORMAL; BOMBA=DESLIGADA; ESTADO=AGUARDANDO; ACIONAMENTOS=0; TEMPO_LIGADO_S=4; DESDE_ULTIMO_S=NA; FASE=NORMAL; RESTANTE_S=NA; LCD=OK
```

O firmware envia telemetria a cada segundo e quando muda de estado, com terminadores LF ou CRLF. `FASE` informa a etapa da automação. `BOMBA` informa o comando ao relé. `ACIONAMENTOS` e `TEMPO_LIGADO_S` valem desde o boot. `DESDE_ULTIMO_S` conta desde o início do último acionamento. `NA` indica ausência de valor. A contagem é fornecida pela placa durante reposição (até o corte de segurança) e rearme. `ERRO LCD` e `ERRO I2C` são diagnósticos independentes.

A aplicação observa os dados e mantém até cinco transições recentes em memória. Pausar suspende a apresentação da telemetria e conserva a coleta. Em ausência de dados, mostra a última observação com horário e retira a contagem. A demonstração do navegador percorre as fases, uma falha do LCD e uma desconexão com dados fictícios.

Feche o Monitor Serial e o Plotter Serial da Arduino IDE antes de abrir o aplicativo. A busca testa uma porta de cada vez, prioriza a última identificada e espera até **12 s** por telemetria válida. Após a conexão, passados **3 s** sem pacote válido, os dados vencem na tela e a porta permanece aberta para permitir retomada sem reiniciar o Uno. Após **12 s** sem pacote válido, o serviço volta a enumerar as portas, com intervalo de **3 s** entre rodadas. Uma mensagem legada reconhecível pode indicar firmware incompatível. Erros isolados do LCD não confirmam a placa.

Para fixar uma porta antes de abrir o aplicativo no PowerShell:

```powershell
$env:HORTA_PORTA_SERIAL = "COM8"
npm.cmd start
```

Para restaurar a busca automática em uma próxima execução, use `Remove-Item Env:HORTA_PORTA_SERIAL -ErrorAction SilentlyContinue`. O firmware V5 ainda precisa ser validado em bancada no SENAC.

## Arquivos principais

- `aplicativo.js`: processo principal e janela segura do Electron.
- `precarregamento.js`: ponte restrita entre Electron e interface.
- `configuracoes-aplicativo.js` e `configuracoes.js`: validação, persistência e uso das preferências.
- `biblioteca-musical.js` e `estacao.js`: índice local e player de música.
- `serial-arduino.js` e `fonte-serial.js`: leitura serial do Arduino e entrega ao painel.
- `telemetria-v5.js`: contrato compartilhado das sete fases, dos campos e da validade dos dados.
- `simulador.js`: demonstração ao abrir o HTML diretamente no navegador.
- `principal.js`: contrato, validação e atualização do painel.
- `interface-sistema.js`: navegação, temas, Configurações e overlays.
- `sons.js`: identidade sonora sintetizada localmente.

## Checklist para levar ao SENAC

Antes de sair de casa:

1. confira no GitHub Desktop se todos os arquivos-fonte desta versão foram adicionados ao commit;
2. faça o commit e o `Push origin`;
3. confirme no site do GitHub que arquivos como `estacao.js`, `sons.js`, `biblioteca-musical.js`, `precarregamento.js` e `package-lock.json` aparecem no repositório;
4. se quiser um plano B no pendrive, faça um clone novo ou baixe o ZIP do GitHub depois do push.

No computador do SENAC:

```powershell
npm.cmd ci
npm.cmd test
npm.cmd start
```

Não copie a pasta atual inteira para o pendrive. `node_modules/`, `out/` e o histórico `.git/` local são grandes e reproduzíveis; um clone novo é menor e comprova que o projeto não depende de arquivos escondidos no seu computador.

## Git e builds

O código-fonte, o `package-lock.json`, os ícones e este guia devem ir para o GitHub. Não envie `node_modules/`, `out/`, bibliotecas musicais pessoais ou instaladores. Esses itens são grandes ou reproduzíveis e continuam protegidos pelo `.gitignore`.

Para gerar um build futuramente, use `npm.cmd run make`. O diretório `out/` gerado continua fora do GitHub.
