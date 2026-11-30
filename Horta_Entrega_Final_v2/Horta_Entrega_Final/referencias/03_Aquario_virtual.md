# Horta Inteligente — 03 / Aquário virtual

> **ARQUIVADO / NÃO IMPLEMENTAR NESTA ENTREGA.** O PROMPT_MESTRE v2 prevalece: omitir inclusive slot e placeholder. Só avaliar foto própria estática em tarefa posterior autorizada. O restante deste arquivo é referência histórica.

**Status:** especificação funcional e visual parcial. Não implementar nem criar arte definitiva até existir foto confirmada da montagem real. A direção estética v1.0 aprovada e o documento 02 são vinculantes. Nenhuma alteração no hardware.

## Referências concretas

| ID | Referência | Aplicação delimitada |
|---|---|---|
| A01 | [Home Assistant — Picture Elements](https://www.home-assistant.io/dashboards/picture-elements/) | Demonstração “A functional floorplan powered by picture elements”: base visual estática com estados de entidades posicionados sobre ela. Somente leitura, sem ações sobre a bomba. |
| A02 | [Home Assistant — Picture Entity](https://www.home-assistant.io/dashboards/picture-entity/) | `state_image` demonstra a separação entre imagem e estado. Aqui a imagem não muda de nível por falta de medida contínua. |
| A03 | [ADA — Cube Garden](https://www.adana.co.jp/en/contents/products/na_tank/detail01.html) | Fotografia de produto com enquadramento limpo, vidro transparente e ausência de elementos decorativos de interface. Não é o aquário do projeto nem referência dimensional. |
| A04 | [IBM Carbon — Pictograms](https://www.carbondesignsystem.com/building-blocks/foundations/pictograms/guidelines) | Seção Productive versus expressive: representação simples, sem efeitos expressivos. Não copiar pictogramas nem substituir ícones Lucide. |
| A05 | [Wikimedia — folhas de Epipremnum aureum](https://commons.wikimedia.org/wiki/Category:Epipremnum_aureum_leaves) | Referência botânica auxiliar para reconhecer a jiboia; não inventar formato, quantidade de folhas ou raízes da muda real. |
| A06 | [Lucide — droplet](https://lucide.dev/icons/droplet), [shield-alert](https://lucide.dev/icons/shield-alert), [timer](https://lucide.dev/icons/timer) | Marcadores semânticos existentes. |

Links diretos para consulta visual (material de referência, não incorporar ao aplicativo):
- A01: https://www.home-assistant.io/images/dashboards/picture_elements.gif (a página foi consultada; o GIF não pôde ser aberto pelo leitor web).
- A03: https://www.adana.co.jp/en/contents/products/na_tank/img_01/2_00.jpg (imagem oficial consultada).
- A04: https://cdn.carbondesignsystem.com/cxp-prod-payload-cms/pictograms_usage_example.png (exemplo oficial de pictogramas produtivos consultado).

## Decisão de composição

A representação deve partir de **uma foto própria da horta montada**. Preferir fotografia estática bem enquadrada com camada de estado em HTML/CSS; não pedir ao Codex que invente uma ilustração. Caso seja posteriormente aprovada uma versão SVG, traçar a partir da foto e congelar o SVG aprovado antes da implementação. Não utilizar arte generativa, fotos de outro aquário como se fossem do projeto, WebGL, modelos 3D, água animada contínua, partículas, brilhos ou gradientes.

Foto: enquadramento frontal ou ligeiramente oblíquo, fundo neutro, luz difusa, aquário e planta completos, boia e mangueira visíveis quando possível. A montagem prevista é cubo de vidro 150×150×150 mm, jiboia com raízes na água e pedras; posição final da boia, suporte, mangueira, planta e reservatório deve ser confirmada por foto. Os 70 mm são alvo de montagem, não dado de telemetria. Não inferir posição física nem desenhar peças ainda não confirmadas.

## Contrato de layout (base documento 02)

- Manter as 7 colunas da esquerda e a automação à direita. Fundo Sage 2, contorno Sage 6 de 1px, raio 8px, sem sombra, padding 24px (16px em compacto).
- Título 'Jiboia', 18/26px, peso 600. Área visual com altura mínima de 240px em desktop, imagem `object-fit: contain`, sem cortar a planta. Altura total da seção segue o documento 02; permitir crescimento natural em compacto.
- Legenda obrigatória sob imagem: 'Representação ilustrativa' ou, se usada fotografia, 'Foto de referência · não é uma imagem ao vivo'. 12/18px, Sage 11. Sem escala de nível, porcentagem, litros, previsão de enchimento ou indicador de saúde da planta.
- Uma linha de estado abaixo da imagem: ícone Lucide 16px + rótulo 14/22px. Sem cápsula, halo ou fundo colorido. O painel de automação é a fonte principal dos detalhes/contagens, sem duplicar temporizadores.
- Não colocar controles de ação na imagem. O aplicativo não comanda a bomba.
- Se a foto ainda não estiver disponível, conservar apenas slot com texto 'Foto da montagem pendente'. Não inventar arte provisória que possa virar definitiva.

## Estados de telemetria

A imagem é fixa, apenas o rótulo de estado muda. A cor é semântica e aplicada ao ícone/linha de estado, não a toda a imagem.

| FASE | Rótulo | Semântica |
|---|---|---|
| NORMAL | Nível normal | Grass 11 |
| CONFIRMACAO | Confirmando nível baixo | Amber 11 |
| REPOSICAO | Reposição comandada | Blue 11 |
| REARME | Aguardando rearme | Amber 11 |
| AGUARDA_NIVEL | Aguardando nível normal | Amber 11 |
| PROTECAO | Proteção ativa | Red 11 |
| REARME_PROTECAO | Rearme da proteção | Amber 11 |
| Sem dados atuais | Estado indisponível | Sage 11 |
| Pausado | Visualização pausada | Sage 11 |

Priorizar a indisponibilidade do transporte sobre a fase antiga. Não representar fluxo de água como comprovado: BOMBA indica comando. Não variar altura da água nem inventar quantidade de folhas, estado do reservatório, volume ou saúde da planta. Demonstração identificada globalmente em todos os modos. Mudança de estado usa transição aprovada de 150ms; com movimento reduzido, sem transição. Não animar a cada pacote.

## Critérios de aceitação

1. Conferir fotografia com montagem real antes de aprovar a arte. Se usada foto, guardar original e cópia local aprovada; nenhuma busca remota em runtime. Se usada SVG posterior, preservar arquivo aprovado byte a byte ou exigir nova aprovação visual.
2. Testar sete fases, desconexão, pausa e demonstração. A legenda permanece visível e nenhum estado indica medida contínua.
3. Verificar tema claro, escuro, Cultivo, alto contraste, 1366×768 e compacto 390×844; imagem não recorta planta, texto não depende de cor e não encobre controles.
4. Não adicionar dependências nem comandos de hardware. Não alterar identidade do documento 01 ou composição do 02.

**Pendência real:** foto da montagem final. O restante do design pode avançar independentemente dessa foto. Nenhuma autorização de implementação nesta etapa.
