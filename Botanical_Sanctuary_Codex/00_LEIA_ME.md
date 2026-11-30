# Botanical Sanctuary — pacote de implementação

**Objetivo:** integrar o cenário aprovado pelo usuário e elevar a HUD usando as referências escolhidas, sem reconstruir a lógica do aplicativo.

## Ordem de leitura do Codex
1. `PROMPT_MESTRE.md` — autorização, escopo, critérios de parada.
2. `03_alvo_visual/HUD_normal.png` e `HUD_reposicao.png` — estudo novo da composição de interface; não é a implementação final.
3. `01_prototipo/Botanical_Sanctuary.html` — abrir localmente; o cenário está incorporado. `preview.png`, `refill.png`, `ambiente.png` são capturas reais desse protótipo.
4. `04_referencias/MATRIZ_REFERENCIAS.md` — aplicação concreta de cada referência, com links e restrições.
5. `02_cena_3d/` — imagem final, renders intermediários, mapa de profundidade, pontos de ancoragem e código Python/VTK que gera a geometria original.
6. `05_validacao/CHECKLIST.md` — aceitação visual e funcional.

## O que é aprovado e o que é proposto
- A estufa e seu enquadramento, do protótipo original, foram aprovados pelo usuário.
- A nova maquete de HUD é uma proposta de direção visual da assistência, ainda não avaliada pelo usuário. Usá-la como composição inicial, não como teto artístico. O HTML `HUD_estudo.html` é estático (controles ilustrativos). As duas capturas mostram estados fictícios e não foram obtidas do Arduino. Para ver a reposição no HTML, acrescente `?estado=reposicao` à URL local.
- O cenário é um render de geometria 3D, não uma cena 3D em tempo real. As interações do protótipo são HTML/CSS/JS, e seus efeitos ambientais são 2D. Não confundir os modelos procedurais com GLB/PBR profissionais.
- O Caderno do usuário contém apenas a imagem conceitual do projeto; as demais referências são links. A imagem conceitual não é uma representação fiel da montagem física.
- O pacote não altera o repositório nem contém o código atualizado das branches locais do Codex. O V5 incluso é exclusivamente uma cópia de referência para conferência, nunca para gravação automática.

## Como usar
Extraia a pasta `Botanical_Sanctuary_Codex` na raiz do repositório local. Envie ao Codex a instrução curta indicada na resposta do ChatGPT. Não publique no GitHub; preserve a versão disponível no SENAC.

## Reconstrução do cenário (opcional)
A imagem `02_cena_3d/sanctuary.jpg` está pronta e pode ser utilizada sem Python. Para reproduzir o render: Python, vtk, numpy, Pillow e opencv-python, em ambiente isolado com suporte à renderização offscreen. Execute `render_scene.py` e `grade.py` na pasta `02_cena_3d`. Não adicione essas bibliotecas ao runtime do Electron. O `template.html` tem um marcador `__IMAGE__`, substituível por data URI JPEG. O `test.py` é apenas um exemplo de teste do protótipo em Chromium, com caminho Linux; adaptar ao ambiente local. Não é teste da aplicação Electron.
