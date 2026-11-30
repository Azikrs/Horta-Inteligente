# Checklist de entrega — Botanical Sanctuary

## Antes de editar
- [ ] Verificar branch, trabalho local, checkpoints e suite de referência; registrar resultado real.
- [ ] Abrir protótipo e capturas. Estudar HUD normal e reposição; registrar referências acessíveis.
- [ ] Confirmar versão e contrato do firmware local, sem alterar.

## Aceitação visual
- [ ] A estufa aprovada continua reconhecível, com o enquadramento e a iluminação preservados.
- [ ] Cena permanece bonita sem animação; nenhum fundo substituído por plataforma genérica.
- [ ] Título editorial, leitura do estado, marcadores e dock periférico correspondem ao estudo e à matriz de referências.
- [ ] Texto técnico legível e contraste AA; foco visível, comandos acessíveis por teclado.
- [ ] 1440×900 e 1366×768 sem sobreposição entre marcadores, leituras, navegação, métricas ou miniplayer. Layout estreito oferece alternativa funcional.
- [ ] Sem deslocamento do layout por mudança de fase; animações localizadas e não excessivas; modo movimento reduzido.
- [ ] Comparação lado a lado com `01_prototipo/preview.png` e `03_alvo_visual/HUD_normal.png`. Não aprovar só por testes passando.

## Funcional
- [ ] Sete fases V5, proteção/rearme, desconexão, dados antigos, retomada, pausa e simulação claramente identificada.
- [ ] LCD indisponível independente da conexão; diagnóstico e porta totalmente legíveis.
- [ ] Contagens recebidas e limites confirmados; sem falsa medição de fluxo, nível percentual ou ação física.
- [ ] Painel clássico, configurações, temas, acessibilidade, atalhos, Foco/Apresentação e modos existentes preservados.
- [ ] Player, fila, favoritos, biblioteca, controles, miniplayer, áudio e inicialização sem Arduino preservados.
- [ ] Aplicativo inicia offline; todos os assets necessários locais; fallback sem WebGL; animação suspensa quando oculta.
- [ ] Suíte de testes antes/depois; smoke test Electron com Serial simulada, claramente identificado.
- [ ] Hardware físico ainda pendente: SENAC, porta COM, placa real, boia, relé e bomba supervisionados; não apresentar simulação como teste físico.

## Entrega
- [ ] Checkpoint local de painel e integração; preservar checkpoints anteriores.
- [ ] Capturas de normal, reposição, proteção, desconexão, diagnóstico, clássico, 1366×768 e 1440×900; demais superfícies somente se alteradas.
- [ ] Gravações curtas de animações, se viável; indicar se mudas.
- [ ] Relatório: referências consultadas, origem/licença dos assets adicionados, limitações, desempenho observado na máquina testada, testes e commits.
- [ ] Sem push, sem novas funcionalidades, solicitar avaliação visual do usuário.
