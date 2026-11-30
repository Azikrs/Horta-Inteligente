# Horta Inteligente — 02 / Dashboard principal

**Status:** especificação de design para revisão; não executar mudanças ainda. A direção estética v1.0 foi aprovada pelo responsável do projeto e é vinculante. Este documento detalha somente o painel; as decisões de composição abaixo são delegadas ao planejamento de design, não ao Codex. Base: commit eb26508, inventário pp. 2, 10–21, 86–98 e firmware Horta_V5.ino. O protótipo HTML anexo é um modelo de composição, com dados fictícios e espaço reservado para o aquário, não uma captura de referência externa.

## Referências vinculantes

| ID | Página oficial | Elemento específico a estudar |
|---|---|---|
| D01 | https://linear.app/now/behind-the-latest-design-refresh | Comparações de navegação, abas e bordas: hierarquia e separação discreta. Não importar marca nem layout inteiro. |
| D02 | https://plausible.io/docs/guided-tour | Seção Top Graph: métricas agrupadas, alinhamento de valores e rótulos. Não importar métricas de tráfego. |
| D03 | https://www.radix-ui.com/themes/docs/components/progress | Exemplos Variant: surface, Size: 2, With controlled value; barra de tempo restante, não nível. |
| D04 | https://www.radix-ui.com/themes/docs/components/data-list | Pares rótulo/valor na área de estado e diagnóstico. |
| D05 | https://www.radix-ui.com/themes/docs/components/table | Linhas de atividade, divisórias, dados alinhados. |
| D06 | https://www.radix-ui.com/themes/docs/components/callout | Alerta contextual, sem caixa brilhante. |
| D07 | https://www.home-assistant.io/dashboards/picture-elements/ | Imagem física com estados associados. Somente referência funcional, não estética; não copiar controles de atuadores. |
| D08 | https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/visualizations/state-timeline/ | Histórico discreto e lacunas em dados ausentes. Referência funcional de uma evolução, não adicionar gráfico obrigatório no painel inicial. |

Links diretos para imagens oficiais identificadas (o acesso ao binário falhou no ambiente; abrir a página oficial se necessário):
- Linear sidebar: https://webassets.linear.app/images/ornj730p/production/b6d6be14c96978b10553cfb9205be1065087e793-3904x2720.png?auto=format&dpr=2&q=95
- Linear bordas: https://webassets.linear.app/images/ornj730p/production/67561baa677fbc429d94edd080e95aecabb6bae2-3904x2720.png?auto=format&dpr=2&q=95
- Home Assistant demonstração Picture Elements: https://www.home-assistant.io/images/dashboards/picture_elements.gif
- Plausible: consultar a imagem de Top Graph na documentação D02 (a abertura direta da página expirou na pesquisa; a documentação foi localizada, não afirmar inspeção do print). Não usar imagens conceituais de IA como substitutas. Não embutir assets de terceiros no software.

## Layout normativo para desktop

Manter cabeçalho horizontal existente (Painel, Estação, Configurações) nesta etapa; não criar sidebar permanente. A navegação será refinada em documento separado. Sem slogan, eyebrow, texto publicitário ou relógio gigante no painel. Cabeçalho 64px de altura, margem horizontal 32px, navegação compacta, identidade Horta Inteligente, indicação de origem/conexão à direita. Controles existentes de som e pausa permanecem acessíveis; não confundir pausa visual com parada da bomba. Em telas largas limitar conteúdo a 1440px, centralizado. Margens 32px, 24px entre seções. Grid de 12 colunas com gap 24px. Em 1440px: área de conteúdo 1376px; duas colunas 7/5 (aprox. 793/559px); em 1366px mesma lógica. No topo H1 Painel (28/36, 600) e subtítulo opcional único 'Monitoramento da horta' (14/22) — omitir se redundante. 

1. Área principal: duas colunas, em uma composição contínua. Esquerda, aquário (7 colunas). Direita, estado da automação (5 colunas). Altura mínima proposta 320px. Sem cards dentro de cards. Um fundo de superfície opcional para a figura, raio 8, sem sombra ou gradiente; bloco de estado sobre fundo principal, sem cartão extra. Aquário é um slot reservado: não desenhar arte definitiva nesta etapa. No futuro deve ser fiel às fotos da montagem real. Rótulo permanente 'Representação ilustrativa'.
2. Faixa de três métricas em superfície única (D02), altura mínima 104px, padding 24px, divisores verticais apenas se necessários. Ordem: Acionamentos nesta sessão | Arduino em operação | Desde o último acionamento. Valores 40/48, rótulos 12/18; fonte numérica tabular. Zero é valor real; NA exibe '—' e explicação. Dias e durações longas podem quebrar para texto legível. Sessão = desde a inicialização do Arduino, não sessão do aplicativo. Não confundir acionamento com reposição bem-sucedida.
3. Atividade recente: título 18/26, tabela simples D05, colunas Hora / Evento, até 5 eventos observados, mais recentes primeiro, linhas de pelo menos 40px, separador 1px. Link 'Ver histórico' só se destino existir e estiver funcional. Sem eventos: 'Nenhum evento registrado nesta sessão.' Se histórico persistente for implementado, declarar origem e alcance. Não criar falsa atividade para preencher espaço.
4. Diagnóstico de conexão: resumo compacto no cabeçalho; detalhes disponíveis via botão 'Diagnóstico', reutilizando diálogo existente ou futura área especificada. Não criar novo painel de diagnóstico completo nesta etapa. Exibir porta, idade do pacote, LCD e fase bruta no detalhe, com mensagens diagnósticas separadas.

Em 1366x768 o objetivo é ver estado, aquário, faixa de métricas e início da atividade sem rolar; permitir rolagem em vez de reduzir legibilidade ou esconder alertas. Abaixo de 960px: empilhar aquário, automação, métricas e atividade; preservar navegação compacta existente. Abaixo de 620px: margem 16px, gaps 16px, métricas empilhadas ou em linhas sem truncar duração; navegação inferior sem cobrir conteúdo ou miniplayer. Em apresentação: aumentar texto/valores (título 32, valor 48), manter origem e alarmes visíveis; em foco, ocultar atividade, nunca estado ou conexão. Testar 1440×900, 1366×768, 900×820, 390×844 e zoom 200%. 

## Componentes e tokens

Não alterar identidade aprovada. Aplicar aliases do documento v1.0: Sage 1 fundo, Sage 2 superfície, Sage 6 divisória, Sage 11 texto secundário, Sage 12 principal; Grass 11 normal, Blue 11 reposição, Amber 11 atenção/rearme, Red 11 proteção. Cores personalizadas não mudam semântica. Obter valores oficiais e versão; validar contraste em todos os temas. Inter 400/500/600 com fallback existente. Ícones Lucide 16–20px, sem fundo individual. Raio 8px superfície, 6px botão; botão 36px desktop; foco visível. Sem neon, vidro, anéis, decoração, sombras em rotina, cards internos. Animações conforme v1.0, sem atividade contínua. O protótipo usa cores ilustrativas da direção v1; não copiar seus hex como tokens oficiais.

## Estado da automação: conteúdo literal e regras

Título fixo de seção 'Automação'. Mostrar nome da fase em 28/36 (600), descrição curta em 14/22, cor apenas no ícone/rótulo relevante. Lista D04 com Nível da água, Bomba (comando), LCD. Bomba: 'Ligada' ou 'Desligada' conforme telemetria; não afirmar fluxo. LCD: 'Disponível' / 'Indisponível'. O estado global e o transporte são independentes.

| FASE | Título | Descrição | Barra |
|---|---|---|---|
| NORMAL | Nível normal | Sistema pronto para uma nova reposição. | Oculta |
| CONFIRMACAO | Confirmando nível baixo | Aguardando a confirmação da boia. | Oculta |
| REPOSICAO | Repondo água | A bomba está acionada. | Tempo até o corte de segurança · RESTANTE_S s |
| REARME | Rearme | Aguardando nível normal contínuo para liberar outro ciclo. | Tempo até o rearme · RESTANTE_S s |
| AGUARDA_NIVEL | Aguardando nível normal | A bomba permanece desligada até o nível voltar ao normal. | Oculta |
| PROTECAO | Proteção ativa | Limite de funcionamento atingido. Aguardando nível normal. | Oculta |
| REARME_PROTECAO | Rearme da proteção | Confirmando nível normal antes de liberar a bomba. | Tempo até sair da proteção · RESTANTE_S s |

Barra horizontal D03, altura 6px, raio 3px, trilho Sage 4, preenchimento semântico. O preenchimento representa tempo restante (restante / limite × 100); limite V5 atual 10s reposição e 5s rearme. O limite é parâmetro documentado da versão, não um ajuste que controla o Arduino; confirmar após calibração. Se duração não for conhecida, mostrar só segundos. Nunca interpolar nível, inventar porcentagem ou prever fim do abastecimento; não animar o relógio localmente. Atualizar a partir de pacotes válidos; sem som a cada segundo. As duas contagens de rearme são independentes do estado da reposição. NA significa sem contagem. Se um pacote é inválido ou RESTANTE_S é incoerente, não exibir barra fabricada.

## Transporte e estados especiais

- Antes do primeiro pacote: título 'Aguardando Arduino'; campos '—'; permitir acesso à Estação e Configurações. Não simular automaticamente em caso de falha.
- Desconectado / desatualizado: faixa D06 'Conexão interrompida' / 'Dados desatualizados'; congelar histórico observado, retirar contagem e usar 'Último estado observado: …' com hora. Não mostrar bomba desligada por suposição. Aquário perde indicação atual de nível.
- Pausa visual: 'Visualização pausada — o Arduino continua autônomo enquanto alimentado.' Capturar eventos independentemente da renderização; não apresentar valores pausados como atuais. Ao retomar, exibir último estado válido.
- Demonstração: texto 'Demonstração' persistente em todos os modos; dados simulados isolados dos reais. Proibido registrar eventos sintéticos como reais.
- LCD indisponível: indicação independente e aviso somente quando relevante. Não declarar falha da bomba por falha de LCD.
- Não registrar cada pacote como evento. Registrar transições observadas; nunca inferir eventos durante lacunas. Histórico não pode ser derivado de renderização agregada. Desconexão encerra intervalo observado e marca lacuna. Se futuramente houver timeline D08, não estender barras por período sem observação. Duração observada não equivale necessariamente à duração física.

## Mapa do legado e aceitação

Inventário p.10–21: substituir umidade, limites, Grow Light, gráfico contínuo e atuadores antigos pelos blocos acima. P.22–25: preservar acesso a detalhes úteis; retirar detalhes de sensor/iluminação obsoletos apenas após migração. P.26–36: preservar paleta, diálogos e menus. P.52–65: preservar temas, acessibilidade e modos. P.66–85: não alterar lógica do player e miniplayer. P.86–92: estados de disponibilidade explícitos. P.93–98: preservar compactação. Não excluir informações de comunicação; mover para diagnóstico.

Testes: 7 fases V5, estado inicial, NA, pacote inválido, LCD falho, perda durante contagem, retomada, pausa visual, reinício, demo isolada, 3 temas + alto contraste, teclado, movimento reduzido e responsividade. Comparar prints antes/depois com as páginas indicadas e o protótipo. Manter arquitetura HTML/CSS/JS. Não instalar Radix React, Grafana ou Home Assistant; são referências, não dependências. Nenhum trabalho no firmware, player ou repositório sem autorização. Não inventar nova funcionalidade nem completar lacuna de design silenciosamente.

**Pendências deliberadas:** ilustração final do aquário (foto de montagem real), navegação definitiva, detalhes de histórico/diagnóstico, SFX e duração física calibrada. Não bloquear o planejamento do restante por essas pendências. Antes de implementação, reunir os demais documentos e confirmar escopo em etapas.

**Maquete HTML:** cenários selecionáveis, sem relógio real; navegação e histórico são exemplos estáticos. Os controles de som, pausa, diagnóstico e detalhes não estão implementados na maquete e devem seguir esta especificação e o guia v1.0 na implementação real.
