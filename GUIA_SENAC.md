# Éden no SENAC

## Abrir no Windows

1. Baixe **Éden.exe** na [release 1.2.0](https://github.com/Azikrs/Horta-Inteligente/releases/tag/v1.2.0). A [release anterior](https://github.com/Azikrs/Horta-Inteligente/releases/tag/v1.2.0-beta.2) também permanece disponível.
2. Abra o arquivo no Windows 10 ou 11 de 64 bits. Na primeira execução, aguarde a extração dos arquivos no seu perfil do Windows. Depois de baixar, o aplicativo funciona offline e dispensa Node.js, npm e Git.
3. Conecte o Arduino Uno com o firmware V6 revisado ou V5 por USB, usando um **cabo de dados**. Feche o Monitor Serial, o Plotter Serial e qualquer outra instância do Éden. No **Painel → Diagnóstico**, aguarde **Telemetria recebida**. A busca é automática a 9600 baud.

## Se a comunicação falhar

| O que aparece | O que verificar |
| --- | --- |
| Aguardando Arduino | Confira **Gerenciador de Dispositivos → Portas (COM e LPT)**. Se nenhuma porta surgir ao conectar a placa, teste outra entrada USB e outro cabo de dados. Se aparecer um dispositivo desconhecido, peça à equipe do laboratório para conferir o driver USB da placa. |
| Porta ocupada ou acesso negado | Feche Monitor Serial, Plotter Serial e outros aplicativos que possam usar a COM. O aplicativo tenta novamente. |
| Porta aberta sem telemetria ou protocolo incompatível | Em **Detalhes da comunicação**, confira bytes, pacotes válidos e motivo da última rejeição. Com o aplicativo fechado, o Monitor Serial em **9600 baud** deve mostrar linhas iniciadas por `HORTA_V6;` na versão nova. Feche o Monitor antes de voltar ao Éden. [Firmware oficial](arduino/Horta_V6_Revisado/Horta_V6_Revisado.ino) |
| LCD físico apagado | Confira se o diagnóstico mostra telemetria recebida. No V6, o conteúdo do visor é transmitido independentemente do LCD físico. |

Se a busca automática não detectar uma placa listada pelo Windows, abra **Painel → Diagnóstico → Detalhes da comunicação**, digite a COM (por exemplo, COM5) e clique em **Aplicar**. Apague o valor e aplique para voltar à busca automática. A seleção vale até fechar o aplicativo.

Se for necessário testar a automação ou gravar o firmware, peça acompanhamento à equipe do laboratório. Primeiro valide a comunicação e o sinal do relé com a bomba desconectada. O software apenas monitora a placa. Para mostrar o aplicativo sem hardware, selecione **Demonstração**.

## Alternativa pelo código-fonte

Em um Windows com Node.js 22.12 ou superior, baixe o **Source code (zip)** da mesma release, extraia e abra o PowerShell na pasta que contém `package.json`. O primeiro comando precisa de internet para baixar as dependências.

```powershell
npm.cmd ci
npm.cmd start
```
