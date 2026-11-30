# Inventário visual da Horta Inteligente

Versão 1.0.2 · commit eb26508 · 29 de novembro de 2026

97 capturas em PNG, organizadas em nove pastas. O PDF reúne uma captura por página após o sumário.

As capturas usam a interface original renderizada pelo Chrome, automatizado pelo Chrome DevTools Protocol em perfil isolado. O simulador do projeto gera as leituras de demonstração. Nos cenários de conexão e música, uma ponte de teste fornece pacotes do protocolo legado, estados de transporte e um acervo fictício. A captura da primeira etapa da abertura segurou o avanço pelo depurador para deixar a mensagem legível.

[Abrir o PDF](Inventario-visual-Horta-Inteligente.pdf)

## Pastas

- [00 · Panoramas completos](#00-panoramas)
- [01 · Inicialização](#01-inicializacao)
- [02 · Painel de monitoramento](#02-painel)
- [03 · Diálogos e menus](#03-dialogos)
- [04 · Configurações](#04-configuracoes)
- [05 · Temas e modos](#05-temas-e-modos)
- [06 · Estação musical](#06-estacao)
- [07 · Comunicação e disponibilidade](#07-comunicacao)
- [08 · Resoluções e layouts](#08-resolucoes)

<a id="00-panoramas"></a>

## 00 · Panoramas completos

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Painel completo](00-panoramas/01-painel-inteiro.png) | Documento inteiro na largura de desktop. Permite comparar a ordem e a proporção de todos os cartões. | Abrir o Painel e percorrer a página. | Simulador do aplicativo |
| [Estação completa](00-panoramas/02-estacao-inteira.png) | Documento inteiro com palco, fila e biblioteca. A faixa em destaque usa a arte gerada pelo aplicativo. | Abrir a Estação com biblioteca e reproduzir uma faixa. | Simulador + acervo fictício |

<a id="01-inicializacao"></a>

## 01 · Inicialização

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Preparação do sistema](01-inicializacao/01-iniciando.png) | Primeiro estado do controlador. Uma pausa do depurador durante a transição permitiu registrar a preparação. | Iniciar o aplicativo. | Serial simulada · tempo de abertura retido |
| [Espera pela primeira leitura](01-inicializacao/02-aguardando.png) | O aplicativo mantém a abertura visível enquanto procura uma fonte válida. | Iniciar sem uma leitura disponível. | Serial simulada |
| [Configurações durante a espera](01-inicializacao/03-ajustes-na-abertura.png) | O atalho da própria abertura permite consultar preferências mesmo nesta etapa. | Na abertura, clicar na engrenagem. | Serial simulada |
| [Sincronização](01-inicializacao/04-sincronizando.png) | A porta já abriu e a primeira leitura completa ainda está pendente. | Abrir a porta e aguardar uma leitura válida. | Serial simulada |
| [Conexão confirmada](01-inicializacao/05-sistema-online.png) | A abertura confirma o primeiro pacote antes de revelar o painel. | Receber uma leitura válida. | Serial simulada |
| [Falha ao iniciar](01-inicializacao/06-falha.png) | Exceção de preparação da fonte, com a mensagem de diagnóstico visível após a animação de entrada. | Simular uma exceção ao registrar a fonte. | Falha induzida na ponte |

<a id="02-painel"></a>

## 02 · Painel de monitoramento

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Painel de monitoramento](02-painel/01-visao-geral.png) | Cabeçalho, resumo do cultivo e cartões principais na primeira dobra. | Abrir o painel após a primeira leitura. | Simulador do aplicativo |
| [Iluminação, dispositivo e atualização](02-painel/02-dispositivo-e-ciclo.png) | Detalhes intermediários com relógio, ciclo de iluminação, placa e última leitura. | No Painel, rolar até o cartão do Arduino. | Simulador do aplicativo |
| [Histórico e atividade](02-painel/03-historico-e-atividade.png) | Gráfico de umidade e lista dos acontecimentos recentes. | Rolar até o histórico, com a aba Atividade ativa. | Simulador do aplicativo |
| [Inspeção do gráfico pelo teclado](02-painel/04-amostra-em-foco.png) | O cursor e o balão identificam uma amostra e seu horário. | Focar o gráfico e usar Home ou as setas. | Simulador do aplicativo |
| [Fluxo dos dados](02-painel/05-fluxo.png) | A segunda aba ilustra fonte, contrato de dados e destino. | No cartão Atividade do sistema, selecionar Fluxo. | Simulador do aplicativo |
| [Monitoramento pausado](02-painel/06-pausa.png) | A faixa de aviso e o botão Retomar identificam a pausa local. | Selecionar Pausar no cabeçalho. | Simulador do aplicativo |
| [Classificação · Nível crítico](02-painel/07-critico.png) | Leitura sintética de 12%. O medidor, a legenda e os atuadores acompanham o pacote. | No Painel, receber uma leitura na faixa Nível crítico. | Pacotes legados sintéticos |
| [Classificação · Solo seco](02-painel/08-seco.png) | Leitura sintética de 38%. O medidor, a legenda e os atuadores acompanham o pacote. | No Painel, receber uma leitura na faixa Solo seco. | Pacotes legados sintéticos |
| [Classificação · Faixa ideal](02-painel/09-ideal.png) | Leitura sintética de 60%. O medidor, a legenda e os atuadores acompanham o pacote. | No Painel, receber uma leitura na faixa Faixa ideal. | Pacotes legados sintéticos |
| [Classificação · Solo úmido](02-painel/10-umido.png) | Leitura sintética de 79%. O medidor, a legenda e os atuadores acompanham o pacote. | No Painel, receber uma leitura na faixa Solo úmido. | Pacotes legados sintéticos |
| [Classificação · Excesso de água](02-painel/11-excesso.png) | Leitura sintética de 93%. O medidor, a legenda e os atuadores acompanham o pacote. | No Painel, receber uma leitura na faixa Excesso de água. | Pacotes legados sintéticos |
| [Controle mestre de som desligado](02-painel/12-som-desligado.png) | O cabeçalho indica o silêncio geral no painel. | Desativar som no cabeçalho ou pelo perfil Silencioso. | Simulador do aplicativo |

<a id="03-dialogos"></a>

## 03 · Diálogos e menus

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Detalhes · Umidade do solo](03-dialogos/01-detalhes-umidade.png) | Diálogo com interpretação, métricas e visualização específica do cartão. | No Painel, abrir os detalhes do cartão Umidade do solo. | Simulador do aplicativo |
| [Detalhes · Atuadores](03-dialogos/02-detalhes-automacao.png) | Diálogo com interpretação, métricas e visualização específica do cartão. | No Painel, abrir os detalhes do cartão Atuadores. | Simulador do aplicativo |
| [Detalhes · Ciclo da Grow Light](03-dialogos/03-detalhes-iluminacao.png) | Diálogo com interpretação, métricas e visualização específica do cartão. | No Painel, abrir os detalhes do cartão Ciclo da Grow Light. | Simulador do aplicativo |
| [Detalhes · Comunicação do Arduino](03-dialogos/04-detalhes-arduino.png) | Diálogo com interpretação, métricas e visualização específica do cartão. | No Painel, abrir os detalhes do cartão Comunicação do Arduino. | Simulador do aplicativo |
| [Paleta de comandos](03-dialogos/05-paleta.png) | Lista de comandos rápidos, busca e navegação por teclado. | Pressionar Ctrl+K fora da Central. | Simulador do aplicativo |
| [Comandos filtrados](03-dialogos/06-paleta-filtrada.png) | Busca por “modo” e seleção com seta para baixo. | Abrir a paleta, digitar modo e usar ↓. | Simulador do aplicativo |
| [Confirmar redefinição](03-dialogos/07-confirmacao.png) | O diálogo explica o alcance do reset e apresenta as duas ações. | Em Configurações, selecionar Redefinir ajustes. | Simulador + acervo fictício |
| [Seletor · Tema](03-dialogos/08-menu-tema.png) | Menu aberto com as opções disponíveis para Tema. | Configurações → Aparência → Tema. Clicar no seletor. | Simulador + acervo fictício |
| [Seletor · Cor principal](03-dialogos/09-menu-cor.png) | Menu aberto com as opções disponíveis para Cor principal. | Configurações → Aparência → Cor principal. Clicar no seletor. | Simulador + acervo fictício |
| [Seletor · Intensidade visual](03-dialogos/10-menu-intensidade-visual.png) | Menu aberto com as opções disponíveis para Intensidade visual. | Configurações → Aparência → Intensidade visual. Clicar no seletor. | Simulador + acervo fictício |
| [Seletor · Repetição padrão](03-dialogos/11-menu-repeticao.png) | Menu aberto com as opções disponíveis para Repetição padrão. | Configurações → Estação → Repetição padrão. Clicar no seletor. | Simulador + acervo fictício |
| [Seletor · Intensidade das animações](03-dialogos/12-menu-intensidade-animacoes.png) | Menu aberto com as opções disponíveis para Intensidade das animações. | Configurações → Interface → Intensidade das animações. Clicar no seletor. | Simulador + acervo fictício |
| [Seletor · Modo ambiente após](03-dialogos/13-menu-tempo-ambiente.png) | Menu aberto com as opções disponíveis para Modo ambiente após. | Configurações → Interface → Modo ambiente após. Clicar no seletor. | Simulador + acervo fictício |
| [Seletor · Início noturno](03-dialogos/14-menu-horario.png) | Campo de horário do conforto noturno na aparência da interface de captura. | Configurações → Aparência → Dia e noite → clicar no ícone de relógio do campo Início noturno. | Simulador do aplicativo |
| [Seletor · Cor personalizada](03-dialogos/15-menu-cor-personalizada.png) | Controle de Cor personalizada aberto no navegador de captura. | Configurações → Aparência → Cor personalizada. Clicar no seletor. | Simulador + acervo fictício |

<a id="04-configuracoes"></a>

## 04 · Configurações

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Experiência](04-configuracoes/01a-experiencia.png) | Perfis Padrão, Apresentação, Noturno, Foco e Música e nome do sistema. | Abrir Configurações → Experiência. | Simulador + acervo fictício |
| [Aparência](04-configuracoes/02a-aparencia.png) | Tema, cor de destaque, intensidade visual e conforto noturno. | Abrir Configurações → Aparência. | Simulador + acervo fictício |
| [Aparência · continuação](04-configuracoes/02b-aparencia-continuacao.png) | Opções abaixo da primeira área visível da categoria Aparência. | Abrir Configurações → Aparência. Rolar dentro da Central. | Simulador + acervo fictício |
| [Áudio](04-configuracoes/03a-audio.png) | Perfis de áudio, chave geral, efeitos, ambiente e música. | Abrir Configurações → Áudio. | Simulador + acervo fictício |
| [Áudio · continuação](04-configuracoes/03b-audio-continuacao.png) | Opções abaixo da primeira área visível da categoria Áudio. | Abrir Configurações → Áudio. Rolar dentro da Central. | Simulador + acervo fictício |
| [Estação](04-configuracoes/04a-estacao.png) | Biblioteca, pasta, retomada, miniplayer e faixas de abertura. | Abrir Configurações → Estação. | Simulador + acervo fictício |
| [Estação · continuação](04-configuracoes/04b-estacao-continuacao.png) | Opções abaixo da primeira área visível da categoria Estação. | Abrir Configurações → Estação. Rolar dentro da Central. | Simulador + acervo fictício |
| [Interface](04-configuracoes/05a-interface.png) | Animações, microinterações, visualizador, indicador de leitura e modos. | Abrir Configurações → Interface. | Simulador + acervo fictício |
| [Interface · continuação](04-configuracoes/05b-interface-continuacao.png) | Opções abaixo da primeira área visível da categoria Interface. | Abrir Configurações → Interface. Rolar dentro da Central. | Simulador + acervo fictício |
| [Horta](04-configuracoes/06a-horta.png) | Nome da planta, faixa de umidade, Grow Light e preferência de automação. | Abrir Configurações → Horta. | Simulador + acervo fictício |
| [Acessibilidade](04-configuracoes/07a-acessibilidade.png) | Movimento, contraste, tamanho do texto, transparência, visualizador e silêncio. | Abrir Configurações → Acessibilidade. | Simulador + acervo fictício |
| [Sistema](04-configuracoes/08a-sistema.png) | Versão, fonte, Arduino, biblioteca, sessão e pasta de dados. | Abrir Configurações → Sistema. | Simulador + acervo fictício |
| [Busca nas configurações](04-configuracoes/09-busca.png) | Opções encontradas em várias categorias para o termo visualizador. | Digitar visualizador na busca da Central. | Simulador + acervo fictício |
| [Busca sem correspondência](04-configuracoes/10-busca-vazia.png) | Mensagem de busca vazia da Central. | Digitar um termo sem correspondência. | Simulador + acervo fictício |
| [Perfil de áudio silencioso](04-configuracoes/11-perfil-silencioso.png) | Preferências após acionar o perfil Silencioso. | Configurações → Áudio → Silencioso. | Simulador do aplicativo |

<a id="05-temas-e-modos"></a>

## 05 · Temas e modos

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Tema Cultivo](05-temas-e-modos/01-cultivo.png) | Mesma área do painel com a paleta Cultivo. | Em Configurações → Aparência → Tema, escolher Cultivo. | Simulador do aplicativo |
| [Tema Escuro](05-temas-e-modos/02-escuro.png) | Mesma área do painel com a paleta Escuro. | Em Configurações → Aparência → Tema, escolher Escuro. | Simulador do aplicativo |
| [Tema Claro](05-temas-e-modos/03-claro.png) | Mesma área do painel com a paleta Claro. | Em Configurações → Aparência → Tema, escolher Claro. | Simulador do aplicativo |
| [Tema Sistema](05-temas-e-modos/04-sistema.png) | Tema Sistema sob preferência escura emulada no navegador. | Em Configurações → Aparência → Tema, escolher Sistema. | Simulador do aplicativo |
| [Acento Violeta Tecnologia](05-temas-e-modos/05-violeta.png) | Mudança da cor principal aplicada sobre a base Cultivo. | Configurações → Aparência → Cor principal → Violeta Tecnologia. | Simulador do aplicativo |
| [Modo Foco](05-temas-e-modos/06-foco.png) | A composição privilegia os indicadores e reduz o conteúdo secundário. | Configurações → Experiência → Foco. | Simulador do aplicativo |
| [Modo Apresentação](05-temas-e-modos/07-apresentacao.png) | Tipografia e números ampliados para observação à distância. | Configurações → Experiência → Apresentação. | Simulador do aplicativo |
| [Modo Ambiente](05-temas-e-modos/08-ambiente.png) | Relógio, data, resumo passivo do cultivo e área musical em repouso. | Ctrl+K → Entrar no Modo Ambiente, ou aguardar a inatividade configurada. | Simulador do aplicativo |
| [Contraste, texto ampliado e superfícies sólidas](05-temas-e-modos/09-acessivel.png) | Três preferências de acessibilidade aplicadas em conjunto sobre o painel. | Configurações → Acessibilidade → ativar alto contraste, aumentar textos e desativar efeitos translúcidos. | Simulador do aplicativo |
| [Acento Ciano Circuito](05-temas-e-modos/10-acento-ciano.png) | Aplicação da cor de destaque sobre o tema Cultivo. | Configurações → Aparência → Cor principal → Ciano Circuito. | Simulador do aplicativo |
| [Acento Azul Precisão](05-temas-e-modos/11-acento-azul.png) | Aplicação da cor de destaque sobre o tema Cultivo. | Configurações → Aparência → Cor principal → Azul Precisão. | Simulador do aplicativo |
| [Acento Âmbar Solar](05-temas-e-modos/12-acento-ambar.png) | Aplicação da cor de destaque sobre o tema Cultivo. | Configurações → Aparência → Cor principal → Âmbar Solar. | Simulador do aplicativo |
| [Acento Rosa Botânico](05-temas-e-modos/13-acento-rosa.png) | Aplicação da cor de destaque sobre o tema Cultivo. | Configurações → Aparência → Cor principal → Rosa Botânico. | Simulador do aplicativo |
| [Acento Personalizada](05-temas-e-modos/14-acento-personalizada.png) | Aplicação da cor de destaque sobre o tema Cultivo. | Configurações → Aparência → Cor principal → Personalizada. | Simulador do aplicativo |

<a id="06-estacao"></a>

## 06 · Estação musical

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Estação sem acervo](06-estacao/01-vazia.png) | Estado inicial com formatos compatíveis e escolha de pasta. | Abrir Estação antes de selecionar uma pasta. | Simulador + acervo fictício |
| [Leitura da biblioteca](06-estacao/02-indexando.png) | Aviso de indexação de três entre seis faixas e barra de progresso. | Escolher pasta e aguardar a indexação. | Progresso de biblioteca simulado |
| [Falha ao abrir pasta](06-estacao/03-erro-pasta.png) | Notificação de erro sobre a Estação ainda vazia. | Induzir uma falha de leitura durante a seleção da pasta. | Simulador + acervo fictício |
| [Biblioteca conectada](06-estacao/04-biblioteca-conectada.png) | O palco recebe as faixas e a notificação confirma a importação. | Concluir a seleção da pasta da Estação. | Simulador + acervo fictício |
| [Reprodução com arte generativa](06-estacao/05-tocando.png) | Faixa sintética em reprodução, arte alternativa, visualizador, progresso e fila. | Escolher uma faixa sem capa. | Simulador + acervo fictício |
| [Pausa e controles selecionados](06-estacao/06-pausada.png) | Capa fornecida pelo acervo de teste, favorita, mudo e modos de reprodução. | Favoritar a faixa, alternar modos, silenciar e pausar. | Simulador + acervo fictício |
| [Biblioteca · Todas](06-estacao/07-todas.png) | Linhas da biblioteca com artista, álbum, duração, favoritos e fila. | Abrir Estação → Biblioteca → Todas. | Simulador + acervo fictício |
| [Biblioteca · Artistas](06-estacao/08-artistas.png) | Biblioteca agrupada por artista. | Abrir Estação → Biblioteca → Artistas. | Simulador + acervo fictício |
| [Biblioteca · Álbuns](06-estacao/09-albuns.png) | Biblioteca agrupada por álbum. | Abrir Estação → Biblioteca → Álbuns. | Simulador + acervo fictício |
| [Biblioteca · Favoritas](06-estacao/10-favoritas.png) | Coleção reduzida à faixa marcada com coração. | Abrir Estação → Biblioteca → Favoritas. | Simulador + acervo fictício |
| [Biblioteca · Recentes](06-estacao/11-recentes.png) | Faixas reproduzidas nesta sessão em ordem recente. | Abrir Estação → Biblioteca → Recentes. | Simulador + acervo fictício |
| [Busca de música](06-estacao/12-busca.png) | Uma faixa corresponde ao termo Chuva. | Na biblioteca, digitar Chuva. | Simulador + acervo fictício |
| [Nenhuma faixa encontrada](06-estacao/13-busca-vazia.png) | Mensagem de busca sem resultados no acervo. | Pesquisar um termo ausente. | Simulador + acervo fictício |
| [Estação imersiva](06-estacao/14-imersivo.png) | Capa, controles, fila e resumo de cultivo sem a navegação normal. | Na Estação, selecionar Modo imersivo. | Simulador + acervo fictício |
| [Miniplayer no painel](06-estacao/15-miniplayer.png) | A música acompanha a mudança de página com capa, progresso e controles compactos. | Reproduzir uma faixa e voltar ao Painel. | Simulador + acervo fictício |
| [Modo Ambiente com faixa ativa](06-estacao/16-ambiente-com-musica.png) | A área musical passiva identifica a faixa e o artista. | Com a Estação tocando, entrar no Modo Ambiente. | Simulador + acervo fictício |
| [Seleção de músicas da abertura](06-estacao/17-musicas-de-abertura.png) | Lista de candidatas e seleção individual do acervo. | Em Configurações → Estação, ativar Iniciar com música e marcar uma faixa. | Simulador + acervo fictício |
| [Áudio carregando](06-estacao/18-carregando-audio.png) | A interface prepara uma faixa cuja resposta de áudio foi atrasada na fonte de teste. | Selecionar uma faixa com carregamento demorado. | Simulador + acervo fictício |
| [Arquivo de música indisponível](06-estacao/19-arquivo-indisponivel.png) | Erro real do elemento de áudio provocado por mídia de teste ausente. A Estação tenta a próxima faixa. | Selecionar uma entrada de biblioteca cujo arquivo esteja indisponível. | Simulador + acervo fictício |
| [Estação no navegador sem ponte de arquivos](06-estacao/20-navegador.png) | No demonstrador HTML, a tentativa de escolher músicas informa que a seleção de pastas requer o Electron. | Abrir o HTML no navegador → Estação → Escolher pasta de músicas. | Simulador do aplicativo |

<a id="07-comunicacao"></a>

## 07 · Comunicação e disponibilidade

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Telemetria incompleta](07-comunicacao/01-estados-ausentes.png) | Umidade presente, com estados da bomba e da iluminação não informados. | Receber um pacote aceito que omita o estado da bomba. | Pacote legado sintético |
| [Atuadores sem confirmação](07-comunicacao/02-detalhes-sem-atuadores.png) | O diálogo evita confirmar repouso quando faltam estados. | Em Atuadores, abrir os detalhes. | Pacote legado sintético |
| [Desconexão após leitura](07-comunicacao/03-desconectado.png) | O painel conserva os dados recebidos e sinaliza a interrupção. | Após a primeira leitura, interromper a conexão. | Serial simulada |
| [Erro de acesso à porta](07-comunicacao/04-erro-porta.png) | O aviso informa o problema de abertura da porta. | Durante a busca, provocar erro de abertura. | Serial simulada |
| [Nova sincronização no painel](07-comunicacao/05-reconectando.png) | Estado intermediário da retomada antes de um novo pacote válido. | Disponibilizar a porta após a desconexão. | Serial simulada |
| [Leitura retomada](07-comunicacao/06-reconectado.png) | O aviso desaparece e o painel recebe nova leitura com a saída da bomba ligada. | Entregar um novo pacote após a reconexão. | Serial simulada |
| [Dados desatualizados](07-comunicacao/07-dados-desatualizados.png) | A ausência de novos pacotes alcança o limite de tempo do painel. | Interromper as leituras enquanto a interface permanece aberta. | Serial simulada |

<a id="08-resolucoes"></a>

## 08 · Resoluções e layouts

| Captura | O que mostra | Como acessar ou reproduzir | Origem |
| --- | --- | --- | --- |
| [Painel em 1366 × 768](08-resolucoes/01-painel-1366.png) | Composição de desktop com altura reduzida. | Abrir o painel nessa área útil. | Simulador do aplicativo |
| [Navegação inferior em 900 × 820](08-resolucoes/02-painel-900.png) | A navegação se desloca para a barra inferior e os cartões se reorganizam. | Reduzir a largura abaixo de 960 px. | Simulador do aplicativo |
| [Painel em 390 × 844](08-resolucoes/03-painel-390.png) | Primeira dobra em uma coluna, com dock e controles compactos. | Abrir o painel em janela estreita. | Simulador do aplicativo |
| [Central em 390 × 844](08-resolucoes/04-central-390.png) | Categorias em faixa horizontal, busca e controles em disposição compacta. | Abrir Configurações → Aparência em janela estreita. | Simulador + acervo fictício |
| [Estação imersiva em 390 × 844](08-resolucoes/05-imersivo-390.png) | Primeira dobra do palco musical compacto. | Ativar o modo imersivo em janela estreita. | Simulador + acervo fictício |
| [Miniplayer e dock compactos](08-resolucoes/06-miniplayer-390.png) | Os controles de reprodução dividem a base da tela com a navegação. | Voltar ao Painel com uma faixa ativa em janela estreita. | Simulador + acervo fictício |

## Limites da documentação

- O aplicativo desktop empacotado, a moldura e os menus do Electron, o seletor de pastas do Windows e a abertura da pasta de dados no Explorador ficaram fora. As dependências locais do projeto estavam ausentes. Os menus e seletores aqui registrados pertencem ao Chrome usado na captura.
- As falhas de transporte, a indexação e o acervo musical foram reproduzidos na interface por dados de teste. A busca de portas COM, a comunicação física, a leitura de metadados de uma pasta real e a integração de disco por IPC ficaram fora da execução.
- O firmware V5, as fases da reposição de água e o diagnóstico do LCD ainda carecem de superfícies próprias nesta versão do software.
- As imagens registram quadros de um estado. A duração das transições, os efeitos sonoros e a mixagem, o gesto completo de arrastar a fila e a restauração entre sessões não são documentados como sequências.
- Foram amostrados quatro tamanhos de janela e combinações representativas de temas, acentos, estados e acessibilidade. Escala do Windows e renderização no monitor físico do CaseMod ficaram fora da medição.
