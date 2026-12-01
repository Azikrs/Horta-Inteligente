# Landscape Edition

## Base e retomada

- Branch local `horta-landscape-edition`, criada em `bd45822`. A Living Edition permanece na branch de origem.
- 48 testes passaram antes da edição. O par de renders carregado pelo Electron foi reproduzido com perfil descartável e sem placa física.
- Os WebP de partida estão em `recursos/apresentacao/`. A fonte comum é `Documents/Horta-Living-Edition-Autoria/living.blend`, com masters PNG 2560 × 1600. A fonte da bancada e as inspeções da documentação 20 e 22 permanecem disponíveis.
- Na base, a trepadeira cruza quase todo o plano posterior, há céu entre várias massas sem conexão visível com o chão e a Estação ainda repete parte da silhueta do Santuário. A montagem usa os grupos originais de aquário, boia, jiboia, Arduino, LCD, relé, bomba, mangueira, reservatório e cabos. O mapa do LCD usa quatro pontos por câmera em `santuario-3d/experiencia/visor-estufa.js`.
- A sequência local registrou base, paisagismo, fotografia e integração em checkpoints separados.

## Paisagismo

O estudo em argila confirma as aberturas do fundo. As prévias seguintes incorporam a poda, espécies de silhuetas diferentes, árvores enraizadas e terreno em vários planos. O mesmo arquivo Blender mantém as duas câmeras, a arquitetura e a montagem.

- [Estudo em argila](01-estudo-silhuetas.jpg)
- [Prévia refinada](02-previas-refinadas.jpg)
- [Matriz de referências](referencias.md)
## Fotografia

A bancada ocupa a parte direita nos dois planos. O Santuário conserva a câmera de estabelecimento. A Estação passou a 47 mm e ganhou um ponto de vista mais baixo e lateral, entre folhas próximas. O jardim visto pelas janelas tem terreno, trilha de saibro, sub-bosque, copas em distâncias distintas e aberturas para o céu. Dia, entardecer e noite compartilham as duas câmeras e diferem pela posição, energia e temperatura da luz no Blender.

- [Antes e depois · Santuário](03-comparativo-santuario.jpg) e [Estação](03-comparativo-estacao.jpg)
- Renders limpos de [dia](04-renders-dia.jpg), [entardecer](04-renders-entardecer.jpg) e [noite](04-renders-noite.jpg)
- Recortes na escala do master de [vidro e água](05-close-vidro-agua.png), [jiboia](05-close-jiboia.png), [módulos de controle](05-close-controle.png) e [reservatório](05-close-reservatorio.png)
- [Cena Blender editável](landscape.blend), [inventário e receita de exportação](ATIVOS.md), [projeções do LCD](cameras.json) e [assinaturas da montagem](geometria.json)

O vidro do aquário usa refração e iluminação indireta. A remoção dos painéis de preenchimento dos raios de transmissão corrigiu o reflexo branco identificado na Estação. O brilho residual da água e o contorno do vidro permanecem visíveis. Os recortes conservam a linha do nível ilustrativo, a boia, a saída submersa da bomba, o LCD neutro, os fios e a mangueira. Os 13 grupos físicos passaram pela comparação de posição, vértices e faces com a Living Edition, com SHA-256 igual em cada grupo.

## Aplicativo

Capturas do Electron a 1366 × 768 e 1440 × 900. A porta Arduino e a telemetria V5 foram simuladas. O mesmo comando de reposição e os mesmos seis segundos restantes aparecem nas duas câmeras. Ao perder a telemetria, a Estação volta ao LCD neutro.

| Período | Santuário | Estação |
| --- | --- | --- |
| Dia | [HUD e LCD](06-santuario-dia-lcd.png) | [HUD e LCD](06-estacao-dia-lcd.png) |
| Entardecer | [HUD e LCD](06-santuario-entardecer-lcd.png) | [HUD e LCD](06-estacao-entardecer-lcd.png) |
| Noite | [HUD e LCD](06-santuario-noite-lcd.png) | [HUD e LCD](06-estacao-noite-lcd.png) |

- [Estação com telemetria interrompida](06-estacao-desconectada.png)
- [Log de períodos, fallback e fases V5](cenarios-validacao.jsonl)
- [Capturas da base no Electron](00-base-electron.jpg)

- [Estação em reprodução a 1920 × 1080](07-estacao-em-reproducao-1920.png)
- [Regressão da navegação, inspeção e player](regressao-validacao.jsonl)

## Validação

[Relatório de desempenho e regressão](medicoes.md), com cinco partidas por versão, memória por ciclo e método de medição. Os resultados são locais. O PC, o projetor e o Arduino do SENAC ainda precisam da conferência presencial.

Os recortes mostram a simplificação das malhas procedurais em algumas folhas e pedras. Os contatos físicos, o nível de água e as rotas dos fios ainda precisam ser conferidos na montagem do SENAC. Os seis masters PNG estão em `Documents/Horta-Landscape-Edition-Autoria`.
