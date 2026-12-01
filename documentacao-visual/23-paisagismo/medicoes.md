# Validação e desempenho

Mesma máquina nas duas versões, com Intel Core i5-11400F e 16 GB de RAM. O Electron do projeto foi executado com aceleração e APIs 3D desativadas, rede externa bloqueada e um perfil descartável por partida. A enumeração e as mensagens da porta Serial foram simuladas. Os renders Blender foram produzidos offline na RTX 2060 da máquina de autoria.

Abertura medida da espera pela janela à primeira interface acessível. A troca termina quando a transição do cenário e da página acaba. São cinco processos novos por versão, dez trocas por processo e 45 amostras de troca quente. A memória é a soma amostrada dos conjuntos residentes expostos por `app.getAppMetrics()`, em MiB. O roteiro da base abriu o período noturno e a Landscape abriu o diurno, seguindo a hora local de cada ensaio.

| Medida | Living Edition | Landscape Edition |
| --- | ---: | ---: |
| Abertura mediana | 2,65 s | 2,65 s |
| Primeiro acesso à Estação, mediana (máximo) | 393 ms (410 ms) | 396 ms (400 ms) |
| Troca quente, mediana | 327 ms | 327 ms |
| Troca quente, p95 | 330 ms | 330 ms |
| Pico agregado máximo | 660,2 MiB | 621,0 MiB |
| Memória ao fim do roteiro, mediana | 591,0 MiB | 591,3 MiB |

Em uma execução instrumentada à parte, o conjunto residente ao voltar ao Santuário após cada troca foi 617,8 · 618,9 · 620,8 · 621,9 · 622,5 · 622,9 · 565,4 · 560,5 · 561,4 · 561,0 MiB. O pico dessa execução foi 624,2 MiB. As amostras caíram após o sexto ciclo. A décima primeira amostra no log corresponde ao retorno depois de testar Ambiente e Configurações.

- `npm.cmd test` passou com 48 testes antes e depois da integração.
- O relógio local foi simulado a 12h, 17h e 20h. As seis combinações de câmera e horário mantiveram a leitura do LCD. As sete fases V5 ocorreram nas duas vistas. LCD indisponível e desconexão removeram a sobreposição. O bloqueio da variante do entardecer conservou a vista diurna.
- O percurso também cobriu os sete capítulos de inspeção, retorno por Esc, os três temas, teclado, texto ampliado, miniplayer, fila e reprodução contínua. Foram verificadas as janelas de 1366 × 768 e 1440 × 900 e uma projeção simulada a 1920 × 1080.
- O percurso padrão registrou zero solicitações HTTP/HTTPS e zero tentativas de contexto WebGL. A autoria, as evidências e Blender ficam fora do pacote instalado.

Medições locais. A projeção física, o PC e o Arduino do SENAC ainda pendem de validação.

[Base bruta](base-medicoes.jsonl) · [Landscape bruta](final-medicoes.jsonl) · [Memória por ciclo](memoria-por-ciclo.jsonl) · [Cenários e LCD](cenarios-validacao.jsonl) · [Regressão de interface](regressao-validacao.jsonl)
