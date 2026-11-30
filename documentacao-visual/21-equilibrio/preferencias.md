
# Auditoria de preferências

A comparação parte do commit `5366da2`. A interface anterior tinha oito categorias. A nova central tem três. Os controles retirados da central não tiveram suas chaves apagadas. Valores salvos continuam passando pela normalização existente. A redefinição explícita continua disponível com confirmação.

| Opção anterior | Local anterior | Efeito real | Decisão e destino |
| --- | --- | --- | --- |
| Perfil Padrão | Experiência | Reaplica o conjunto de padrões visuais e de comportamento. | **Remover da interface.** Padrão único na criação e na redefinição. |
| Perfil Apresentação | Experiência | Combina modo apresentação com preferências de visibilidade e movimento. | **Ocultar perfil.** O modo continua disponível na paleta. |
| Perfil Noturno | Experiência | Aplica em lote ajustes de tema, intensidade e som. | **Ocultar.** Tema e som permanecem ajustáveis separadamente. |
| Perfil Foco | Experiência | Combina modo Foco com a redução de elementos da interface. | **Ocultar perfil.** O modo continua disponível na paleta. |
| Perfil Música | Experiência | Aplica em lote preferências da Estação e da interface. | **Ocultar.** Os controles de reprodução estão na Estação. |
| Nome do sistema | Experiência | Substitui o texto em pontos de presença com `data-nome-sistema`. | **Ocultar.** A marca compartilhada identifica o aplicativo. |
| Tema | Aparência | Escolhe Sistema, Cultivo, Claro ou Escuro. | **Manter** em Geral. |
| Cor principal | Aparência | Deriva destaque e superfícies dos controles a partir da escala selecionada. | **Ocultar.** A aparência padrão é suficiente e preferências existentes continuam válidas. |
| Cor personalizada | Aparência | Substitui a cor de destaque por um valor hexadecimal. | **Ocultar.** Mesmo motivo da cor principal. |
| Intensidade visual | Aparência | Altera a intensidade de efeitos decorativos via CSS. | **Ocultar.** A direção aprovada usa superfícies com baixa distração. |
| Conforto noturno automático | Aparência | Ativa o tratamento noturno no intervalo configurado. | **Ocultar.** O seletor de tema permanece em Geral. |
| Início noturno | Aparência | Limite inicial do mesmo intervalo. | **Ocultar** junto ao ajuste automático. |
| Fim noturno | Aparência | Limite final do mesmo intervalo. | **Ocultar** junto ao ajuste automático. |
| Silencioso | Áudio | Aplica preset de áudio com efeitos e volumes definidos em lote. | **Remover da interface.** As preferências mestre e de acessibilidade cobrem o uso direto. |
| Discreto | Áudio | Aplica preset com volumes e efeitos discretos. | **Ocultar.** Volume do sistema disponível no ajuste direto. |
| Imersivo | Áudio | Aplica preset com volumes mais altos e ambiente ativo. | **Ocultar.** Preferências associadas permanecem armazenadas. |
| Personalizado | Áudio | Seleciona o perfil editável sem alterar a biblioteca. | **Remover da interface.** Os controles diretos seguem editáveis. |
| Som geral | Áudio | Liga ou desliga a saída pelo controle mestre e guarda as escolhas individuais. | **Manter** como Som do aplicativo em Música e som. |
| Efeitos sonoros | Áudio | Habilita ou silencia o canal de efeitos. | **Manter recolhido** em Preferências de áudio e reprodução. Permite reativar o canal se um perfil antigo o tiver silenciado. |
| Volume dos efeitos | Áudio | Ajusta o ganho dos efeitos de interface e automação. | **Manter** em Música e som. |
| Som ambiente | Áudio | Liga ou desliga o canal sonoro ambiente da abertura. | **Manter** como Som da abertura em Preferências de áudio e reprodução. |
| Volume ambiente | Áudio | Ajusta separadamente o ganho do som ambiente. | **Ocultar.** O canal pode ser desativado no ajuste de abertura. |
| Música | Áudio | Habilita a saída musical da Estação. | **Manter** em Preferências de reprodução para restaurar ou alterar essa escolha. |
| Volume da música | Áudio | Ajusta o mesmo volume oferecido pelo player. | **Fundir** com o controle de volume da Estação. |
| Pasta atual | Estação | Mostra a origem local, contagem e data da última indexação. | **Manter** em Biblioteca e músicas de abertura. |
| Alterar pasta | Estação | Escolhe e indexa arquivos locais. | **Manter** junto à identificação da biblioteca. |
| Reescanear | Estação | Atualiza o índice da pasta selecionada. | **Manter** junto à identificação da biblioteca. |
| Iniciar com música | Estação | Prioriza a lista de abertura durante a inicialização. | **Manter** em Música e som. |
| Aleatório padrão | Estação | Define o modo inicial de sorteio da fila. | **Fundir** com o controle da Estação. |
| Repetição padrão | Estação | Define repetição da biblioteca, faixa ou desativada. | **Fundir** com o controle da Estação. |
| Retomar sessão anterior | Estação | Restaura faixa e fila sem disparar reprodução por si só. | **Manter** em Preferências de reprodução. |
| Retomar posição anterior | Estação | Retoma o ponto gravado quando o usuário reproduz. | **Ocultar.** O padrão existente retoma a posição. |
| Mostrar mini-player | Estação | Habilita os controles de música fora da Estação. | **Manter** em Preferências de reprodução. O dock e o Ambiente têm prioridade visual. |
| Mostrar visualizador | Estação | Permite o visualizador na Estação. | **Fundir na interface** com Ocultar visualizador de música em Acessibilidade. |
| Escolher faixas de abertura | Estação | Define o conjunto do sorteio de abertura. | **Manter** em Biblioteca e músicas de abertura. |
| Selecionar todas | Estação | Inclui as faixas indexadas na lista da abertura. | **Manter** junto ao seletor. |
| Limpar seleção | Estação | Remove a seleção da abertura sem remover arquivos. | **Manter** junto ao seletor. |
| Animações | Interface | Habilita transições e efeitos definidos no runtime. | **Fundir na interface** com Reduzir movimentos. |
| Intensidade das animações | Interface | Seleciona intensidade de efeitos visuais legados. | **Ocultar.** A navegação tem tempos fixos e alternativa reduzida. |
| Efeitos de fundo | Interface | Oculta camadas decorativas de fundo e animações relacionadas. | **Ocultar.** As cenas aprovadas são fotografias locais. |
| Microinterações | Interface | Habilita respostas visuais de ações. | **Ocultar.** Redução de movimento permanece à vista. |
| Visualizador de música | Interface | Segunda chave para habilitar análise visual do áudio. | **Fundir na interface** com Ocultar visualizador de música. |
| Indicador de nova leitura | Interface | Permite destaque curto no indicador após pacote atual. | **Ocultar.** O Painel mantém hora e estado da telemetria. |
| Modo ambiente após | Interface | Agenda a entrada do Ambiente após inatividade. | **Manter** em Geral com rótulo explícito. |
| Nome da planta | Horta | Guarda o rótulo de identificação do cultivo. A montagem aprovada usa rótulos próprios. | **Ocultar.** Um campo de cadastro isolado não ajuda a operação atual. |
| Reduzir movimentos | Acessibilidade | Reduz ou desabilita movimentos do aplicativo, combinado com a preferência do sistema. | **Manter** em Acessibilidade. |
| Alto contraste | Acessibilidade | Reforça contraste de textos e indicadores. | **Manter** em Acessibilidade. |
| Aumentar textos | Acessibilidade | Habilita a escala de texto ampliado. | **Manter** em Acessibilidade. |
| Desativar efeitos translúcidos | Acessibilidade | Favorece fundos opacos. | **Manter** em Acessibilidade. |
| Desativar visualizador | Acessibilidade | Desliga a visualização reativa do áudio. | **Manter** como Ocultar visualizador de música. |
| Silenciar todos os sons | Acessibilidade | Silêncio prioritário sobre ajustes de canal. | **Manter** em Acessibilidade. |
| Versão do software | Sistema | Exibe a versão fornecida pelo aplicativo. | **Remover da central.** Versão disponível nos metadados do aplicativo. |
| Fonte de dados | Sistema | Repete a origem Serial ou Demonstração. | **Mover a leitura** para o cabeçalho comum. A escolha fica no Painel. |
| Estado do Arduino | Sistema | Repete o rótulo técnico da comunicação. | **Mover a leitura** para o cabeçalho e para o diagnóstico do Painel. |
| Biblioteca musical | Sistema | Repete a quantidade de faixas locais. | **Fundir** com o resumo da biblioteca na Estação e em Música e som. |
| Última leitura | Sistema | Exibe horário do último pacote conhecido. | **Fundir** com a última telemetria válida no Painel. |
| Tempo de execução | Sistema | Exibe o tempo decorrido do aplicativo, distinto do contador V5. | **Remover da interface.** Indicadores da sessão do Arduino ficam no Painel. |
| Abrir pasta de dados do aplicativo | Sistema | Pede ao Electron que abra a pasta local de dados. | **Ocultar.** A ação fica no código para compatibilidade, sem acesso no menu cotidiano. |
| Leituras da sessão do aplicativo | Sistema | Mostra a contagem de leituras processadas pelo aplicativo. | **Remover da interface.** O Painel já mostra atualidade e atividade. |
| Faixas ouvidas | Sistema | Conta eventos de reprodução da sessão do aplicativo. | **Remover da interface.** Recentes continua na Biblioteca. |
| Busca de configurações | Cabeçalho da central | Filtra itens e categorias por termos. | **Remover da interface.** Três grupos navegáveis por teclado. |
| Redefinir ajustes | Rodapé da central | Restaura preferências com confirmação. | **Manter** no rodapé. Biblioteca, fila e favoritos são independentes. |

As categorias usam setas, Home e End no teclado. A paleta permanece em Ctrl+K. A saída e os diálogos mantêm Esc, conforme o contexto.
