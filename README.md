# Éden

Éden é um Projeto Integrador do SENAC que reúne um computador CaseMod, uma jiboia cultivada na água e um circuito para repor a água do aquário. O aplicativo desktop mostra o estado da automação e permite explorar a montagem. A Estação toca músicas que já estão no computador.

## Como funciona

A boia avisa ao Arduino se o nível está baixo ou normal. O Arduino comanda o relé e a bomba, limita o tempo de reposição e entra em proteção quando necessário. O LCD exibe o estado do circuito. O Éden recebe a telemetria pela USB a 9600 baud e mostra o comando do relé. A montagem não mede vazão nem a quantidade de água restante no reservatório.

O circuito continua funcionando com o aplicativo fechado, desde que o Arduino e a bomba estejam alimentados. Com o circuito ausente, escolha **Continuar sem Arduino** na abertura. Para apresentar estados simulados, selecione **Demonstração** em **Configurações → Sistema → Fonte de dados**.

| Componente | Montagem do projeto |
| --- | --- |
| Aquário de 15 × 15 × 15 cm | Abriga a jiboia, as pedras e a água, mantida em torno de 7 cm no projeto. |
| Boia de nível | Ligada a D2 e GND, com `INPUT_PULLUP`. O sketch interpreta `LOW` como nível baixo. |
| Arduino Uno | Executa a automação e envia as leituras por USB. |
| Relé | Comandado por D13, ativo em `HIGH`. |
| Bomba de 5 V, reservatório e mangueira | A bomba usa fonte externa e repõe a água do reservatório no aquário. |
| LCD 16 × 2 com I²C | Usa o endereço `0x27`, com SDA em A4 e SCL em A5. |

## Baixar e abrir no Windows

Baixe [Éden.exe na release 1.2.0](https://github.com/Azikrs/Horta-Inteligente/releases/tag/v1.2.0) e abra em um Windows 10 ou 11 de 64 bits. Na primeira abertura, o portátil extrai seus arquivos no perfil do Windows. Depois do download, funciona offline e dispensa Node.js, npm e Git. Para encerrar e liberar a porta USB, use **Alt+F4**. [Guia rápido para o SENAC](GUIA_SENAC.md)

As preferências ficam em `%APPDATA%\Éden` ou, em instalações herdadas, em `%APPDATA%\Horta Inteligente`. Para usar músicas próprias, abra a biblioteca na Estação e selecione uma pasta local. O Éden guarda o índice e as preferências no perfil. As faixas permanecem na pasta escolhida e ficam fora do Git e do portátil.

## Clonar e executar pelo código-fonte

Em um Windows com Git e Node.js **22.12 ou superior**, abra o PowerShell e execute os comandos abaixo. O `npm.cmd ci` usa o lockfile e precisa de rede na primeira preparação para baixar as dependências e o Electron.

```powershell
git clone --branch v1.2.0 https://github.com/Azikrs/Horta-Inteligente.git Eden
cd Eden
npm.cmd ci
npm.cmd test
npm.cmd start
```

A branch de manutenção desta entrega é `eden-final-release`. O arquivo `index.html` aberto no navegador usa demonstração e não oferece a conexão Serial do Electron. Os recursos usados pelo aplicativo estão no repositório. O histórico de desenvolvimento e os projetos de renderização ficam fora do executável.

## Preparar o Arduino Uno

1. Se a placa já estiver com o V6 revisado e comunicando, mantenha o firmware atual.
2. No Arduino IDE, instale **Arduino AVR Boards** e a biblioteca **LiquidCrystal I2C** de Frank de Brabander, versão **1.1.2**. A biblioteca `Wire` vem no pacote AVR. [Biblioteca no catálogo Arduino](https://docs.arduino.cc/libraries/liquidcrystal-i2c/)
3. Abra [Horta_V6_Revisado.ino](arduino/Horta_V6_Revisado/Horta_V6_Revisado.ino), selecione **Arduino Uno** e clique em **Verificar**. A compilação foi validada com o core AVR **1.8.8**.
4. Para gravar, confirme que a COM pertence à placa do projeto, desligue a alimentação da bomba e feche o Éden, o Monitor Serial e o Plotter. Use **Carregar** somente na placa identificada. Depois, faça a verificação física do circuito antes de religar a bomba.

Para compilar pelo terminal sem gravar a placa, com as ferramentas instaladas:

```powershell
arduino-cli compile --fqbn arduino:avr:uno arduino/Horta_V6_Revisado
```

O V5 permanece compatível com o Painel. A entrada automática pelo Arduino na abertura exige V6 recente. [Firmware, campos e temporização](arduino/PROTOCOLO.md) · [Comando de compilação](https://docs.arduino.cc/arduino-cli/commands-reference/arduino-cli_compile)

## Gerar o portátil Windows x64

Na raiz do clone preparado com `npm.cmd ci`, execute:

```powershell
npm.cmd run package -- --platform win32 --arch x64
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ferramentas/portatil/empacotar.ps1
```

O Forge gera `out/Éden-win32-x64/`. O script empacota o Electron, os assets locais e os módulos nativos SerialPort em `out/Éden.exe`. Também cria `out/Éden.lnk` como atalho local. Para distribuir, leve apenas o `.exe`. Publique binários na release e mantenha-os fora dos commits. [Licenças e créditos dos recursos](THIRD_PARTY_NOTICES.md)

## Resolver problemas de comunicação

| Situação | O que conferir |
| --- | --- |
| O Windows não mostra uma COM ao conectar a placa | Confira **Gerenciador de Dispositivos → Portas (COM e LPT)**. Teste outro cabo USB de dados ou outra entrada USB. Se a placa aparecer como dispositivo desconhecido, confirme o driver apropriado com a equipe do laboratório. |
| Porta ocupada | Feche o Monitor Serial, o Plotter e qualquer outro aplicativo ligado à COM. O Éden procura novamente de forma automática. |
| Porta aberta sem dados válidos | Abra **Painel → Diagnóstico → Detalhes da comunicação**. A placa pode reiniciar ao abrir a porta. Se persistir, feche o Éden e verifique no Monitor Serial se chegam linhas `HORTA_V6;` a 9600 baud. Feche o Monitor antes de reabrir o Éden. |
| Várias portas USB ou detecção automática indisponível | Em **Painel → Diagnóstico → Detalhes da comunicação**, digite a COM e clique em **Aplicar**. Limpe o campo e aplique para retomar a busca automática. A seleção vale até fechar o aplicativo. |
| O LCD físico não liga | Confirme se o Painel recebe telemetria. O V6 transmite o conteúdo do visor virtual mesmo sem o LCD físico. A telemetria V6 não informa a disponibilidade elétrica do LCD. |

## Estrutura do projeto

- `aplicativo.js`, `precarregamento.js` e `configuracoes-aplicativo.js` cuidam da janela, da integração Electron e das preferências locais.
- `serial-arduino.js`, `parser-v6.js`, `telemetria-v5.js` e `principal.js` recebem, validam e exibem a telemetria.
- `estacao.js`, `biblioteca-musical.js` e `paisagem-sonora.js` cuidam da música e do som local.
- `recursos/apresentacao/` e `santuario-3d/experiencia/` contêm as perspectivas usadas no Santuário e na Montagem. `renderizacao-santuario/` mantém os arquivos de autoria.
- [PROGRESSO.md](PROGRESSO.md) registra os checkpoints. [arduino/PROTOCOLO.md](arduino/PROTOCOLO.md) acompanha o firmware oficial.
