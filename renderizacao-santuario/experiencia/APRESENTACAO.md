# Botanical Sanctuary · Presentation Refinement

## Percurso de apresentação

Execute `npm start` na raiz, com as dependências existentes. Clique na bancada ou em **Explorar montagem**. Na Montagem, clique na peça, navegue pelos marcadores com `Tab` ou abra **Componentes**. Na inspeção, **Anterior** e **Próxima** seguem a ordem dos sete capítulos. As setas do teclado fazem a mesma troca. `Esc` fecha o menu ou retorna um nível. `H` oculta e restaura a interface. O retorno de uma peça preserva a vista, o zoom e a seleção da Montagem.

O menu **Mais** reúne as utilidades existentes. Para ensaiar com dados simulados, escolha **Demonstração** na fonte de dados. A origem permanece visível no topo. Durante perda ou pausa de telemetria, o estado atual deixa de ser apresentado e a última observação permanece identificada com horário, quando disponível.

## Revisão das peças

| Peça | Mudança e evidência disponível |
| --- | --- |
| Bomba | Corpo cilíndrico branco, bocal lateral, emenda e saída do cabo. Geometria baseada na foto inserida no documento. A posição de trabalho da bomba ainda precisa ser conferida. |
| Boia | Flutuador, batente, porca, rosca, vedação vermelha e dois fios amarelos. A peça fica apoiada no tampo na composição. A posição e a fixação em operação dependem da montagem física. |
| Relé | Caixa de um canal, placa fina, três bornes, parafusos, pinos e indicadores discretos. As inscrições do módulo ficaram reservadas para quando houver uma foto que permita confirmá-las. |
| Arduino | Geometria e detalhes do CAD Uno R3 DIP preservados. Os mapas de face ganharam o azul visto na foto. A revisão exata da placa física ainda precisa ser conferida. |
| LCD | PCB verde com quatro furos e moldura preta, janela azul sem caracteres e segunda vista do backpack I2C. O firmware informa disponibilidade. A disposição detalhada dos componentes do backpack é ilustrativa. |
| Reservatório e mangueira | Pote transparente com cantos arredondados, tampa translúcida, aba e vedação escura. Uma única mangueira aparece no percurso ilustrativo da Montagem. A quantidade de água na imagem e o caminho físico final da mangueira dependem da instalação. |
| Aquário e jiboia | A geometria aprovada do aquário e da planta compartilha um capítulo e duas vistas. A medida física de referência do aquário é 15 cm de lado. |

O circuito, a fonte externa, os jumpers e a protoboard das fotos pertencem ao contexto de testes. A composição da apresentação usa somente os elementos identificados no documento e mantém a passagem da mangueira ilustrativa. O registro de capítulos contém a sequência boia → Arduino → relé → bomba → aquário para futura explicação. A demonstração existente continua disponível no seletor de origem.

## Direção de arte e autoria

- O quadro de Need for Speed Payback fornecido no documento orientou três decisões de iluminação e composição. Piso grafite que escurece até fundir com o fundo, sombras de contato sob o tampo e iluminação ampla para revelar vidro, madeira, plástico e metal. O estudo ficou nas formas de iluminação e enquadramento.
- A galeria de The Room ajudou a definir a passagem de escala entre montagem e peça isolada. [Galeria da Fireproof Games](https://www.fireproofgames.com/games/the-room)
- A interação contextual de Detroit inspirou os nomes que aparecem quando o visitante aponta para uma peça ou chega a ela pelo teclado. [Artigo da PlayStation, seção 7](https://blog.playstation.com/archive/2018/04/23/7-things-youll-notice-in-your-first-30-minutes-of-detroit-become-human/)
- O enquadramento frontal e traseiro do Mac mini orientou a separação entre a descrição lateral e o objeto, e o uso de uma vista alternativa para mostrar a traseira do LCD. [Fotos de produto da Apple](https://www.apple.com/mac-mini/)

A bancada e a estufa usam a mesma biblioteca em `hardware.py`, camadas do protótipo aprovado e o CAD reaproveitado do Inspection Studio. Os comparativos usam os recortes fotográficos que vieram no documento. As licenças dos derivados do CAD e dos mapas de luz e piso permanecem registradas. [Créditos e licenças](ASSETS.md)

### Reproduzir as vistas

Use o Blender 4.3.2, o pacote local do protótipo, o GLB do Inspection Studio, os mapas do estúdio e Python com Pillow. Os `.blend` na pasta de evidências contêm as peças editáveis. O script usa três saídas conforme as opções de câmera e iluminação.

```powershell
blender -b --python-exit-code 2 --python renderizacao-santuario/experiencia/renderizar.py -- Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py documentacao-visual/17-inspection-studio/uno-r3.glb story_studio_02_1k.hdr concrete_floor_02_bump_1k.jpg saida/bancada --largura 2560 --amostras 32
blender -b --python-exit-code 2 --python renderizacao-santuario/experiencia/renderizar.py -- Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py documentacao-visual/17-inspection-studio/uno-r3.glb story_studio_02_1k.hdr concrete_floor_02_bump_1k.jpg saida/pecas --largura 1808 --amostras 34 --pecas
blender -b --python-exit-code 2 --python renderizacao-santuario/experiencia/renderizar.py -- Botanical_Sanctuary_Codex/02_cena_3d/render_scene.py documentacao-visual/17-inspection-studio/uno-r3.glb story_studio_02_1k.hdr concrete_floor_02_bump_1k.jpg saida/estufa --largura 1600 --amostras 36 --estufa
python renderizacao-santuario/experiencia/otimizar.py saida/bancada recursos/apresentacao --largura 1440 --qualidade 89 --fundo-preto
python renderizacao-santuario/experiencia/otimizar.py saida/pecas recursos/apresentacao --largura 1440 --qualidade 89 --fundo-preto
python renderizacao-santuario/experiencia/otimizar.py saida/estufa recursos/apresentacao --qualidade 88
python renderizacao-santuario/experiencia/manifestos.py saida/bancada/ancoras.json saida/pecas/pecas.json santuario-3d/experiencia
```

O WebP da estufa usa 1600 px de largura. As demais vistas usam 1440 px de largura e encerram a queda do piso nas bordas da própria imagem. O aplicativo retém até duas imagens decodificadas, preaquece uma próxima quando ocioso e limpa o cache do percurso ao voltar ao Santuário. A transição dura 200 ms com movimento ativo. A opção de movimento reduzido exibe a vista assim que estiver pronta. O módulo de órbita do Arduino permanece nos checkpoints e no código do Inspection Studio.

## Testes e medições locais

Ambiente de desenvolvimento com Windows 11, i5-11400F, 16 GB, RTX 2060 e Electron 43.4.1. Os ensaios comparáveis usaram compositor em software confirmado pelo estado de recursos do Chromium, WebGL indisponível, rede HTTP(S) bloqueada, resolução 1366 × 768 e perfil novo. A câmera e as vistas partiram de arquivos locais. O Arduino físico esteve fora do ensaio.

| Mesmo roteiro de sete vistas alternativas e dez ciclos | Base `0b2ab12` | Presentation Refinement |
| --- | ---: | ---: |
| Abertura | 2,63 s | 2,68 s |
| Primeira entrada na Montagem | 790 ms | 313 ms |
| Troca quente de vista, p95 em sete amostras | 294,5 ms | 210,8 ms |
| Ciclo Santuário → Montagem → peça → Montagem → Santuário | 1.645–1.674 ms | 932–983 ms |
| RSS do renderer na abertura | 213,2 MiB | 211,9 MiB |
| Pico de RSS do renderer | 367,3 MiB | 312,6 MiB |
| Acréscimo do renderer sobre a própria abertura | 154,1 MiB | 100,7 MiB |
| Pico aproximado da soma dos processos | 734,5 MiB | 683,8 MiB |
| Pedidos de contexto WebGL no percurso | 0 | 0 |

O RSS vem de `app.getAppMetrics()` a cada 100 ms. A soma pode contar memória compartilhada em mais de um processo. O roteiro comparativo foi executado sem captura de vídeo ou tela. A medição histórica de cerca de 175 MiB usava outro roteiro e outra base para o acréscimo. As medições desta tabela usam trajetos equivalentes nas duas versões. Os 19 WebP entregues somam 1,48 MB, com variação de tamanho conforme a quantidade de detalhe e a área escura.

Os 37 testes da base passaram antes das alterações. A suíte atual tem 39 testes. O ensaio do Electron cobriu sete capítulos e sete fases do V5, entrada sem placa, seleção direta de Arduino e bomba, movimento reduzido, retorno por teclado, pausa, desconexão, reconexão, diagnóstico, demonstração e troca de origem. Foram conferidas a janela de 1366 × 768, a de 1440 × 900, a de 390 × 820 e a ampliação de 125%. A regressão incluiu Estação, fila, favoritos, modo imersivo, miniplayer, retomada e música durante a abertura configurada, além de Ambiente, Contemplar, Configurações e Painel clássico.

Antes da apresentação, a equipe ainda precisa conferir o encaixe e a posição física de boia e bomba, projetar o texto e a imagem na sala, escutar o áudio e medir o desempenho no computador do SENAC. A reprodução musical automatizada usou WAVs de teste com saída silenciada.
