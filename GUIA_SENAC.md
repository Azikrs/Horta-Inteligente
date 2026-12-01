# Horta Inteligente no SENAC

## Abrir no Windows

1. Na seção **Assets** da release, baixe **Horta-Inteligente-Windows-x64-Portatil.exe**. [Release SENAC](https://github.com/Azikrs/Horta-Inteligente/releases/tag/v1.1.0-senac.1)
2. Abra o arquivo no Windows 10 ou 11 de 64 bits. Na primeira execução, aguarde a extração dos arquivos no seu perfil do Windows. Depois de baixar, o aplicativo funciona offline e dispensa Node.js, npm e Git.
3. Conecte o Arduino Uno com o firmware V5 por USB, usando um **cabo de dados**. Feche o Monitor Serial, o Plotter Serial e qualquer outra instância da Horta. No **Painel → Diagnóstico**, aguarde **Telemetria recebida**. A busca é automática a 9600 baud.

## Se a comunicação falhar

| O que aparece | O que verificar |
| --- | --- |
| Aguardando Arduino | Confira **Gerenciador de Dispositivos → Portas (COM e LPT)**. Se nenhuma porta surgir ao conectar a placa, teste outra entrada USB e outro cabo de dados. Se aparecer um dispositivo desconhecido, peça à equipe do laboratório para conferir o driver USB da placa. |
| Porta ocupada ou acesso negado | Feche Monitor Serial, Plotter Serial e outros aplicativos que possam usar a COM. O aplicativo tenta novamente. |
| Porta aberta sem telemetria ou protocolo incompatível | Confira se a placa está com o sketch V5. Se usar o Monitor Serial para conferir, abra em **9600 baud** e procure linhas iniciadas por `NIVEL=` e com `FASE=`. Feche o Monitor antes de voltar à Horta. [Sketch V5](arduino/Horta_Codigo/Horta_Codigo.ino) |
| LCD indisponível | Confira se o diagnóstico também mostra telemetria recebida. O LCD físico pode falhar enquanto o Arduino continua transmitindo ao aplicativo. |

Se o Windows listar a placa mas a busca automática não a detectar, feche o aplicativo e execute no PowerShell, na pasta do download. Troque `COM5` pela COM que apareceu no Windows.

```powershell
$env:HORTA_PORTA_SERIAL = 'COM5'
.\Horta-Inteligente-Windows-x64-Portatil.exe
```

Para voltar à busca automática, reabra o executável pelo Explorador. Se precisar apresentar sem a placa, selecione **Demonstração** nas configurações.

## Alternativa pelo código-fonte

Em um Windows com Node.js 22.12 ou superior, baixe o **Source code (zip)** da mesma release, extraia e abra o PowerShell na pasta que contém `package.json`. O primeiro comando precisa de internet para baixar as dependências.

```powershell
npm.cmd ci
npm.cmd start
```
