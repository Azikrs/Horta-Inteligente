# Experience Edition · Validação

## Executar e inspecionar

Na raiz do projeto, execute `npm start` com as dependências existentes. No Santuário, clique na bancada ou em **Explorar montagem**. Selecione um ponto na imagem ou use **Detalhes**. **Vistas** troca a câmera e oferece zoom. `+` e `-` também ajustam a aproximação. `Esc` fecha o menu ou volta um nível. `H` oculta a interface. Na inspeção do Arduino, **Vistas → Órbita 3D** usa aceleração se estiver disponível e dentro do orçamento.

Em modo de demonstração, a origem permanece identificada no topo. Para confirmar a montagem física, abra **Mais → Diagnóstico** e acompanhe a conexão e a primeira telemetria. Valide a retirada e a retomada do USB, a reposição e o rearme usando o procedimento físico da equipe. A interface mostra o comando da bomba e a disponibilidade do LCD.

## Revisão visual

- O Santuário preservou o enquadramento da estufa. O menu concentrou utilidades e desobstruiu a planta e a bancada. Conexão e origem permanecem visíveis no topo. Na inspeção, o dock mantém a posição e troca apenas suas ações.
- A bancada isolada foi comparada com a cena interativa anterior e o enquadramento do documento. A iluminação lateral alonga os reflexos no vidro e no metal, o piso desaparece no fundo preto e os pés têm contato legível. A HUD deixa a bancada central e o piso livres. A revisão também reduziu a granulação do plástico, assentou a boia no piso e separou o enquadramento da jiboia do do aquário.
- As versões em 1366 × 768, 1440 × 900 e 400 × 820 foram conferidas no Electron. Na mais estreita, os marcadores deslocados usam conectores curtos e a lista de peças continua no mesmo dock. A preferência **Aumentar textos** foi exercitada na própria Central de Configurações.
- O ponto de inspeção do Arduino usa o CAD Uno R3 DIP. Os demais componentes permanecem identificados como ilustrativos. O contraste sob projeção e a coincidência do modelo com o equipamento físico ainda dependem de verificação local.

## Referências aplicadas

| Técnica | Aplicação |
| --- | --- |
| Composição de fotografia de produto | O material de Need for Speed Payback incluído no documento guiou a posição periférica dos controles, a sombra de contato e a passagem de concreto para preto. A composição usa a geometria da Horta. |
| Ornamentos da Apple | Ações relacionadas agrupadas numa base periférica estável em cada etapa. [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/ornaments) |
| Tooltip to Gallery | Decodificação da imagem antes de entrar, escala e opacidade com origem no ponto de seleção, transição cancelável e versão imediata em movimento reduzido. A técnica foi implementada com Web Animations API. [Demonstração](https://tympanus.net/Development/TooltipTransition/) · [Código publicado](https://github.com/codrops/TooltipTransition/) |
| Anotações do model-viewer | Pontos normalizados em cada fotografia. Na órbita, âncoras projetadas com oclusão por raio e câmera orientada por detalhe. [Exemplo](https://modelviewer.dev/examples/annotations/index.html) |
| Luz de ambiente, contato e preparação de materiais | Iluminação e contato calculados no Cycles nas imagens. No modelo interativo, HDR pré-filtrado por PMREM, mapas do CAD existentes e sombra de piso já calculada pelo material. [HDR](https://threejs.org/examples/webgl_materials_envmaps_hdr.html) · [Contato](https://threejs.org/examples/webgl_shadow_contact.html) · [Manual de bake](https://docs.blender.org/manual/en/5.0/render/cycles/baking.html) |
| Render sob demanda | Um único renderer na órbita, com limite de resolução e frequência, ciclo de vida próprio e desmontagem ao sair. [Render sob demanda](https://threejs.org/manual/pages/rendering-on-demand.html) · [Liberação de recursos](https://threejs.org/manual/pages/cleanup.html) |

A demonstração do Codrops e o repositório foram acessados. O servidor respondeu com erro ao abrir alguns artigos e manuais diretamente. Nesses casos, foram consultadas as versões indexadas publicadas pelas próprias fontes. Os exemplos Three.js de HDR e sombra foram abertos como páginas de demonstração. A validação gráfica executada para esta entrega foi a do Electron local.

## Regressão e desempenho

Ambiente local com Windows 11, Intel Core i5-11400F, 16 GB de RAM, RTX 2060, Electron 43.4.1 e Node 22.16.0 para a suíte. O percurso 2D foi exercitado com a aceleração da aplicação desabilitada, confirmação pelo estado do compositor do Chromium e rede HTTP(S) bloqueada no renderer. O processo de teste substituiu a porta Serial por uma simulação e o áudio usou arquivos WAV temporários com a saída silenciada.

| Prova | Resultado |
| --- | --- |
| Suíte do repositório | 33 testes na base e 37 na entrega. |
| Base `13909dc` no compositor em software | Abertura em 2,66 s sem Arduino. Conjunto residente do renderer de 233,6 MiB após a abertura. |
| Experience Edition 2D em software a 1366 × 768 | Abertura em 2,69 s e primeira entrada na bancada em 796 ms, incluindo a transição de 655 ms. Nas dez entradas repetidas com movimento reduzido, 6–23 ms no roteiro com cache aquecido. |
| Ritmo e memória no percurso 2D em software | p95 de 12,1 ms entre callbacks de renderização do Chromium em 1.534 amostras, sem captura em paralelo. É um indicador de cadência, com 0 contextos WebGL. RSS máximo observado de 408,2 MiB, cerca de 174,6 MiB acima da versão base em software. |
| Órbita do Arduino a 1366 × 768 com RTX 2060 | 38 draw calls, 44.174 triângulos, DPR 1. Durante 12 s de interação, aproximadamente 30 fps e p95 de 37,1 ms entre quadros na execução final. Perda real de contexto e dez ciclos exercitados, com pico de 370,8 MiB no renderer e aumento de 233,0 MiB sobre o início dessa execução. |
| Sem aceleração WebGL | Alternativa em imagem na mesma vista, com aviso breve e sem modal. Verificada com SwiftShader e com criação de WebGL indisponível. |
| Recursos visuais | 31 WebP locais com 4,18 MB. Pastas `recursos` e `santuario-3d` somam cerca de 34,1 MB, incluindo os recursos legados. |

O percurso principal cobriu entrada com clique na bancada, seleção das nove peças, vistas, foco no retorno, `Esc`, zoom, interface oculta e fontes ampliadas. A simulação cobriu as sete fases V5, reposição, proteção, pausa, desconexão, retorno de telemetria, troca de origem, diagnóstico e Painel clássico. A regressão musical cobriu biblioteca, favoritos, fila, continuidade da faixa, miniplayer, Ambiente, retomada sem reprodução automática e música durante a inicialização configurada.

A memória foi obtida em KiB por `app.getAppMetrics()` no processo `Tab` e convertida para MiB. O pico considera amostras ao longo da jornada e o encerramento do percurso. A medição da órbita usou intervalos entre quadros WebGL durante arraste. O teste em software usa o mesmo computador local e não substitui a aferição no computador do SENAC. A escuta em caixas físicas, o projetor e a validação do Arduino permanecem pendentes.
