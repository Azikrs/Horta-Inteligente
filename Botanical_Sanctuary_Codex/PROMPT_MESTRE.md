# HORTA INTELIGENTE — BOTANICAL SANCTUARY
## Autorização de implementação experimental / versão de apresentação

O usuário aprovou a ambientação da estufa do protótipo produzido pelo ChatGPT, mas quer uma interface mais sofisticada. As últimas tentativas fracassaram por simplificarem demais o produto ou aplicarem efeitos superficiais. Aqui existe um cenário concreto a preservar. Não redesenhe o projeto inteiro e não interprete esta tarefa como autorização para inventar funcionalidades.

## 1. Escopo e proteção
- Leia o README e a matriz de referências do pacote. Abra o HTML do protótipo e compare as três capturas com os dois estudos de HUD novos.
- Verifique `git status`, branches e os commits existentes. Trabalhe numa nova branch local `horta-botanical-sanctuary`, idealmente a partir de `000c60e` (Living System) se presente e íntegro. Se não estiver disponível, registre a divergência e use um checkpoint V5 funcional compatível, sem descartar trabalho não salvo.
- Preserve `eb26508`, `da39b79`, `5db41ab`, `5761f27`, `945f8f6`, `d9b8a78` e `000c60e` quando existentes. Não force reset, rebase destrutivo ou push. A versão do SENAC ainda será recuperada pelo usuário; não faça suposições de que coincide com a base local.
- Mantenha firmware, parser, Serial, IPC, temporizadores, automação e player intactos. Reutilize seus estados e serviços. O modo clássico continua funcional e acessível. A cena nunca impede a abertura ou a reconexão. Sem dependência de internet no runtime.
- Não copie a implementação de simulação ou player do protótipo para o sistema real. O HTML independente é referência de apresentação. Não mova o app para outro framework.

## 2. Ordem de investimento
1. Integrar **a imagem exata da estufa aprovada**, e a HUD reconstruída. Uma primeira versão funcional do Santuário é o primeiro checkpoint.
2. Refinar o cenário, se houver melhora visual comprovável. Não trocar a composição por uma demonstração de Three.js. Não gastar o lote reconstruindo a cena inteira.
3. Integrar sete fases e perda de comunicação. Verificar dados reais e simulação separadamente. Segundo checkpoint.
4. Somente após a aceitação visual interna e testes, adaptar Estação, Ambiente e inicialização com a mesma cena, preservando funcionalidades. Terceiro checkpoint, se houver recursos. Não avançar para novas funcionalidades.

Se o lote ficar sem créditos, concluir o conjunto em andamento e registrar o último estado recuperável. Prioridade de entrega: cenário aprovado + HUD funcional + telemetria, não quantidade de telas.

## 3. Cenário: composição bloqueada, acabamento livre com evidência
Use `02_cena_3d/sanctuary.jpg` como asset local da primeira implementação. A bancada ocupa a metade direita, aquário com jibóia ao centro-direita, Arduino/LCD e bomba/relé próximos, reservatório separado à direita. A arquitetura de estufa, perspectiva, vegetação, luz dourada natural, piso e profundidade são essenciais. Reserve a esquerda para leituras, conforme `HUD_normal.png`. Câmera fixa. Nenhum controle orbital obrigatório.

A cena pode ser aprimorada com materiais e geometria existentes em `render_scene.py`, texturas locais licenciadas, sombras, variação de vegetação, vidro e reflexos. Se o novo render perder a qualidade ou o enquadramento aprovado, mantenha a imagem original. Pré-render é a solução inicial preferida: não exige GPU potente. Three.js/WebGL só como aprimoramento opcional, com fallback pronto. Não confundir um PNG renderizado com uma cena em tempo real. Não exigir Blender, VTK ou Python para o usuário executar Electron.

A representação artística da montagem não é um esquema elétrico. A boia mede estado discreto no aquário; a bomba recebe comando via relé e possui alimentação externa. O reservatório é separado. Sem Grow Light, sensor de umidade, recirculação, sensores de vazão ou adições fictícias. Não derivar especificações físicas da imagem gerada.

## 4. HUD: construção a partir das referências, não do gosto genérico do agente
Leia `04_referencias/MATRIZ_REFERENCIAS.md`. Spirit City define a experiência; Bisous a hierarquia editorial; 84—24 a integração legível com 3D; San Rita os pontos de informação; visionOS os controles periféricos. Não misture referências indiscriminadamente nem importe suas marcas.

`03_alvo_visual/HUD_normal.png` e `HUD_reposicao.png` concretizam a direção. O estudo é uma composição estática, com dados fictícios. Os controles precisam ser reconstruídos usando os componentes reais. Não preservar defeitos de escala ou alinhamento da maquete. O alvo é a combinação de foto/render protagonista, tipografia editorial, instrumento de estado, etiquetas cartográficas e dock contextual.

### Layout desktop (1440 × 900, referência; adaptar a 1366 × 768)
- Margens 42px horizontal / 30px vertical; header com identidade à esquerda e fonte da telemetria, comunicação, som, pausa e configurações à direita. Não duplicar navegação. O dock inferior central concentra Santuário, Estação, Ambiente e Painel clássico. Manter acessos existentes a Foco, Apresentação, Imersivo, comandos e configurações, onde fizer sentido.
- Coluna de leituras: largura aproximada 340–360px; título editorial em duas linhas, 52–56px na resolução de referência, reduzido quando necessário. Títulos em serifada editorial semelhante a Georgia/EB Garamond (usar fontes locais já disponíveis ou fontes redistribuíveis, documentar licença). Dados Inter ou fallback sem serifa, 13–15px. Nada de tipo medieval em métricas.
- Estado: título 23–26px; selo de 80–88px em SVG, sem porcentagem decorativa. No normal, ícone funcional, não medidor. Em reposição e rearme, arco proporcional ao RESTANTE_S e limite confirmado no firmware atual, número em 28px. Fixar altura suficiente para a troca de estados, inclusive proteção e rearme longo. Sem layout shift a cada pacote. Separar aviso/última observação do título.
- Leituras com ícones lineares, rótulos e valores alinhados; 40–44px por linha. Diagnóstico e Contemplar com feedback claro de foco. Se Contemplar reduzir a HUD, preserve indicação de origem/estado crítico e retorno inequívoco.
- Marcadores de componentes com ponto, linha de chamada e texto de 12–13px. Use `anchors.json` como referência inicial; corrigir para a posição real de cada objeto na imagem e para o recorte responsivo. Em `object-fit: cover`, compute escala `max(largura/1600, altura/1000)` e offsets centrais; converta posições originais para pixels da área renderizada, não percentuais arbitrários do viewport. Os marcadores não devem cobrir componentes nem sair da tela. Seleção contextual sem mover a câmera, oculta por comando; alternativa de lista via teclado. O HTML de estudo tem posições ilustrativas, não coordenadas finais.
- Faixa de métricas inferior esquerda, 3 indicadores, números tabulares, sem três cards separados. Atividade recente em gaveta/painel com fechamento por Esc, foco restaurado e acesso a Fluxo existente. Dock separado da paisagem, com fundo local suficientemente opaco e controles acessíveis. Não criar um segundo player. Simulação em menu recolhível somente quando a origem é demonstração.
- Preferência de contraste: #f1eee1 (marfim), #bfcbbd (secundário), #14241e (superfície), #c9dfaa (normal), azul aquático para reposição, âmbar atenção, vermelho proteção; validar contrastes AA. As cores de tema e personalização existentes continuam valendo nos modos convencionais; o Santuário pode manter a paleta ambiental própria sem destruir os temas existentes. Sem preenchimento dourado em todos os controles. Use gradiente de contraste localizado na esquerda, topo e base; não escurecer todo o aquário.
- 1366 × 768: diminuir espaços e título proporcionalmente, não reduzir áreas de ação abaixo do necessário; conteúdo técnico não pode ser ocultado. Em janelas estreitas, migrar para composição empilhada ou painel convencional, sem cortar informações. Evitar sobreposição entre dock, métricas e player. A maquete desktop não é responsividade pronta.

### Microinterações
Navegação e seleção 160–240ms, conteúdo contextual 200–280ms com easing suave, nada de flashes por pacote. Distinguir foco, hover, seleção e estado crítico. Arcadas de tempo atualizam somente com telemetria válida. Movimento reduzido desliga animações não essenciais. Não prender input durante transições.

## 5. Ambientação
Aplique movimentos localizados: água em máscara da superfície com ondulações leves; brilho/reflexo de baixa amplitude; folhas em camadas separadas somente se for possível manter o contorno coerente; luz difusa lentamente variável. Use render pré-calculado e mapa de profundidade para separar planos, se isso melhorar o resultado. Não deformar toda a foto, não gerar partículas genéricas ou neon permanente. A composição deve impressionar sem movimento. Suspender renderização quando oculto; manter estado e UI atualizados. Não criar animação de enchimento baseada em porcentagem fictícia.

## 6. Integração sem nova lógica operacional
Veja `05_validacao/CONTRATO_V5.md`. Use a mesma fonte de dados/estado já implementada no app. Não acione a bomba por UI. Dado expirado/pausa não mantém comando visual ativo nem contagem. Última observação com hora e rótulo. A água e a luz ambientais são artísticas, não medições. Efeito de sinal ou fluxo na reposição representa apenas **comando de reposição**, com legenda disponível. Não declarar vazão ou sucesso físico. Sem sensores imaginários. As sete fases e a desconexão possuem estados distinguíveis também sem cores.

## 7. Demais superfícies (apenas após checkpoint do painel)
**Estação**: mesmo mundo, não outra dashboard. Capa verdadeira em destaque, player flutuante inspirado em Plexamp/visionOS; fila e biblioteca acessíveis por painel que deixa o cenário visível. Preservar capa real, audio, busca, filtros, favoritos, volume, repetição, aleatório, miniplayer e modo imersivo. Não use música de terceiros sem licença, não recrie áudio a cada navegação. Quando a capa fornecer paleta, influenciar apenas os controles, não alterar a paisagem de maneira agressiva.

**Ambiente**: relógio/data discretos em área escura legível, estado essencial e origem de dados, faixa atual e retorno. Cena dominante. Não usar relógio preto sobre fundo vazio.

**Inicialização**: utilizar a própria estufa como destino. Revelar iluminação, marca e elementos da HUD em sequência breve, com continuidade espacial. Não adicionar espera artificial, progresso fictício nem bloqueio aguardando placa. Permitir interrupção, respeitar movimento reduzido e preservar música na abertura. Não criar outra vinheta independente de logo genérico.

**Som**: preservar motor e preferências existentes. Som ambiente opcional só com assets locais licenciados e volume independente conforme arquitetura, sem comprometer player. Não alegar aprovação auditiva de vídeo mudo.

## 8. Método e aceitação
Antes de implementar efeitos novos, consultar a demonstração, artigo ou código disponível listado na matriz. Extrair a técnica específica, não copiar o produto. Registrar acesso real, licença e resultado; se acesso bloqueado, registrar e usar o alvo visual fornecido. Nenhum asset externo é obrigatório para a primeira entrega. Não gastar créditos reconstruindo todos os sites. Se uma técnica avançada não for possível, escolher alternativa de qualidade visual comparável, não uma imitação genérica.

Executar a suíte existente antes e depois, mais smoke tests reais do Electron. Comparar screenshots do app com as capturas de referência, avaliar a 1440 × 900 e 1366 × 768, normal, reposição, proteção, desconexão, origem simulação e painel clássico. Conferir acessibilidade, teclado, foco, performance e offline. Capturar gravação curta da mudança de estado e da abertura se alterada. Sem promessa de performance do SENAC nem confirmação física do Arduino.

Aceitação artística: o cenário permanece o protagonista, a UI tem identidade própria, a tela é bonita sem movimento, as informações são claras. Reprovar cards genéricos espalhados sobre wallpaper, HUD medieval caricata, neon, placeholders e regressão do enquadramento. Não considerar cumprimento de testes como aprovação artística. Enviar capturas para aprovação do usuário. Não publicar e não ampliar escopo. Siga `05_validacao/CHECKLIST.md`.
