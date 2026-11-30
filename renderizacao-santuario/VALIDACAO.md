# Botanical Sanctuary · validação do refinamento

## Lotes

| Lote | Checkpoint | Arquivos centrais |
| --- | --- | --- |
| Cena | `bc729f4` | `renderizacao-santuario/renderizar.py`, `recursos/santuario-cycles.jpg`, `santuario.css` |
| Shell e HUD | `6b2eda5` | `index.html`, `santuario.js`, `santuario-refino.css` |
| Música | `be420b6` | `index.html`, `estacao.js`, `santuario.js`, `santuario-refino.css` |
| Continuidade | `189a8cc` | `index.html`, `santuario.js`, `santuario-refino.css` |

## Comparação da cena

A [comparação A/B](../documentacao-visual/15-sanctuary-refinamento/02-comparacao-cena.png) mantém a câmera e mostra o JPEG do pacote à esquerda e o novo render à direita. Madeira, pedra e pintura receberam materiais procedurais. O aquário e o reservatório usam placas de vidro e volumes de água. A bancada ganhou arestas suavizadas e ferragens. A folhagem distante perdeu os volumes arredondados dominantes do primeiro candidato. Os cinco pontos de ancoragem coincidem com os valores do pacote.

A iluminação do candidato fica mais neutra e fria que a do JPEG original, sobretudo no piso. Em troca, o vidro, a madeira e os componentes têm separação mais clara de materiais. O equipamento ainda tem a precisão de um diorama procedural. A imagem continua sendo uma representação artística da montagem.

O Blender portátil 4.3.2 foi usado apenas para gerar o JPEG de 2560 × 1600, com 48 amostras e denoise. O asset final tem 1.025.135 bytes. Não foram incorporados modelos, texturas, logotipos, músicas ou fontes de terceiros. O pacote original não indica licença pública. O refinamento está em `renderizar.py` e sua entrada continua sendo a geometria do pacote.

- A escala do vidro, das pedras e da vegetação foi comparada aos materiais apresentados em [Aqueous Eden](https://muhammadawaisazhar.artstation.com/projects/K31q0B). A organização da estufa, dos vasos e da luz usou a galeria de [Botany Manor](https://www.botanymanor.com/).
- A separação entre ambiente e ferramentas segue [Spirit City](https://mooncubegames.com/home/spirit-city-lofi-sessions-press-kit/). O indicador e a posição do dock seguem [visionOS Ornaments](https://developer.apple.com/design/human-interface-guidelines/ornaments). O tratamento de capa e os controles musicais foram comparados ao material oficial do [Plexamp](https://www.plex.tv/plexamp/).
- A ondulação usa o próprio render dentro de uma máscara da superfície da água. A ideia de efeitos locais foi cruzada com a descrição pública de [After Rain](https://github.com/HiliMor/after-rain). Não executei seu código no produto.
- Bisous, 84—24 e San Rita continuam como referências de composição, contraste e chamadas cartográficas já analisadas para o Santuário. As capturas fornecidas no documento foram usadas como controle visual. O manual de passes do Blender retornou HTTP 402 nesta consulta e o render foi validado diretamente na ferramenta.

## Validação local

- `npm test` passou com 24 de 24 antes e depois.
- Electron com portas COM simuladas. Exercitei as sete fases, contagem por firmware, pausa, dados antigos, troca de COM, LCD indisponível, diagnóstico, Fluxo e retorno ao Painel clássico. A demonstração foi executada separadamente no navegador com a origem identificada.
- Abri o Electron com HTTP e HTTPS bloqueados. Ao bloquear também o JPEG refinado, o app continuou usando o JPEG original. Conferi movimento reduzido, viewport estreita, tema Claro no Painel clássico, Estação, gavetas independentes, reorganização da fila e Escape no Imersivo.
- A correção da fila foi confirmada após reproduzir a abertura rápida de uma gaveta logo depois de fechar a outra. O Modo Ambiente foi capturado com relógio ativo e retorno testado por teclado e mouse. Contemplar foi capturado separadamente com indicação de proteção.

### Medições

Windows, Intel Core i5-11400F, GeForce RTX 2060 e cerca de 16 GiB de RAM. Electron em 1440 × 900, com portas simuladas e requisições web bloqueadas.

| Medida | Resultado | Método |
| --- | --- | --- |
| Abertura até Painel visível | 2,462–2,514 s em três recargas | `performance.now()` na primeira sondagem após Painel visível e imagem decodificada |
| Memória residente do renderer | 177,6 MiB | `app.getAppMetrics()` logo após abertura e amostragem |
| Intervalo das chamadas de quadro | mediana 6,1 ms e p95 6,2 ms | 120 diferenças consecutivas de `requestAnimationFrame` com HUD aberta |
| Renderização offline da imagem | cerca de 80 s | log do Cycles com CUDA, em 2560 × 1600 e 48 amostras |

A amostra de quadros mede os intervalos dos callbacks, sem medir a taxa de quadros durante toda a sessão. As gravações são mudas. Áudio escutado, Arduino físico e desempenho no equipamento do SENAC continuam pendentes.
