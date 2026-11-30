# Medição local

A comparação usou a mesma máquina Windows com Intel Core i5-11400F, Electron do projeto, viewport de 1366 × 768, perfil temporário, Serial simulada e HTTP e HTTPS bloqueados. A aceleração gráfica foi desativada nas duas execuções.

| Medida | Antes · 5366da2 | Depois · horta-equilibrio |
| --- | ---: | ---: |
| Abertura até a interface principal | 3,20 s | 2,77 s |
| Primeira troca Santuário → Estação | 553 ms | 404 ms |
| Trocas seguintes, mediana de quatro | 546 ms | 328 ms |
| Pico do working set agregado | 654,1 MiB | 630,3 MiB |

A abertura foi medida a partir da rotina de automação Electron até a classe que sinaliza a exposição da interface principal. As trocas foram medidas até a estabilização da página de destino. O working set agrega a memória observada nos processos Electron, inclusive utilitários, com uma amostra a cada 100 ms durante a navegação. Cada coluna representa uma execução local com cinco trocas para a Estação. A medição compara este ambiente e não representa um teste na máquina do SENAC.

O compositor informou `disabled_software`. A prova instrumentada verificou zero pedidos de contexto WebGL nas áreas principais e na exploração padrão. No cabeçalho Claro, a combinação medida atingiu 15,5:1 para o texto principal e 5,6:1 para os rótulos secundários.

O Electron abriu e reproduziu a [gravação](navegacao.webm), com 10,9 s em 1240 × 697. As evidências podem ser consultadas no [índice](INDEX.md) e nos [resultados brutos](medicoes.json).
