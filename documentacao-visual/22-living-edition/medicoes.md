# Desempenho e reprodução da prova

Windows, Intel Core i5-11400F, Node 22.16.0 e Electron 43.4.1 do projeto. O viewport foi 1366 × 768. As duas versões usaram o mesmo computador, perfil temporário novo, rede HTTP e HTTPS bloqueada e aceleração desligada. Cada uma fez cinco inicializações frias e dez idas e voltas entre Santuário e Estação por inicialização. A primeira entrada foi agrupada separadamente.

| Medida | Base aa4fb3a | Living Edition | Meta |
| --- | ---: | ---: | --- |
| Abertura fria, mediana de cinco | 2,63 s | 2,64 s | ≤ 3,1 s |
| Primeira troca Santuário → Estação, mediana | 398 ms | 401 ms | registrada |
| Troca quente, mediana de 45 | 327 ms | 327 ms | ≤ 400 ms |
| Troca quente, p95 de 45 | 330 ms | 330 ms | registrado |
| Pico agregado máximo | 645,1 MiB | 656,6 MiB | ≤ 700 MiB |
| Working set após dez ciclos, mediana | — | 587,2 MiB | registrado |

A abertura vai do início do roteiro Electron até a exibição da interface principal. A troca vai da ação ao fim da animação da área de destino. A p95 usa o percentil por ordem. O working set soma os processos ativos do Electron, com amostragem a cada 100 ms. Páginas compartilhadas podem aparecer em mais de um working set. A retenção foi amostrada após os dez ciclos e uma espera de 600 ms, ao final do mesmo percurso. A coleta anterior não registrou essa amostra adicional.

A medição separada de fluidez contou quadros distintos entregues pelo screencast de depuração, em 800 × 460, em três travessias por transição. A fusão para a Estação veio entre 81,9 e 89,6 quadros/s. A entrada na bancada veio entre 80,8 e 82,9 quadros/s. São entregas locais nesse método, que inclui a amostragem do Chromium. Os callbacks de animação foram registrados separadamente e não foram usados como taxa de quadros apresentados.

A regressão detectou zero pedidos de contextos WebGL nas quatro áreas e na inspeção por fotografias. A coleta registrou zero pedidos de rede externa. Os seis WebP da estufa pesam entre 249 e 381 KiB por vista. As alternativas da cena são carregadas sob demanda. O ensaio de memória inclui o percurso sem ambientação opcional. A convolução foi validada separadamente no ensaio de áudio.

A estimativa conservadora do contraste do texto secundário sobre o material compartilhado foi de 7,3:1 com textura branca atrás do vidro escuro e 6,0:1 com textura preta atrás do vidro claro. A opção de reduzir transparência usa a alternativa opaca. As cores do cabeçalho Claro foram conferidas no renderer, e a inspeção visual comparou as vistas diurna e noturna.

A gravação foi decodificada e reproduzida no Electron. A duração verificada é 13,7 s, com 1240 × 697. [Vídeo](navegacao.webm) · [Dados brutos](medicoes.json)

Essas medidas são da máquina de trabalho. O teste com Arduino, áudio, projeção e computador do SENAC permanece pendente.
