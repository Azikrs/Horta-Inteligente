# Horta Inteligente — 04 / Navegação e comandos

Status: especificação delegada; não é autorização de implementação. Aplicar integralmente os tokens, fontes e curvas aprovados no documento 01. Compatível com 02. Base: versão 1.0.2, commit eb26508; inventário pp. 10, 26–27, 37, 59, 79–81, 93–98; auditoria técnica anterior. Manter HTML/CSS/JS e os controladores existentes.

## Referências concretas e prints

| ID | Fonte oficial | Aplicação exclusiva |
|---|---|---|
| N01 | [Linear — refresh](https://linear.app/now/behind-the-latest-design-refresh), seção “What changed in the interface”, comparação da barra de abas | Abas horizontais compactas, navegação subordinada ao conteúdo, ícones discretos; não importar a sidebar. |
| N02 | [Radix Tab Nav](https://www.radix-ui.com/themes/docs/components/tab-nav), exemplos Size e Color | Navegação em linha, seleção por texto e traço inferior. |
| N03 | [Raycast v2](https://manual.raycast.com/new-in-v2), “Fresh Design”, imagem Root Search | Campo de busca, lista vertical, destaque neutro, atalhos no rodapé. Não copiar Liquid Glass ou funções de IA. |
| N04 | [Radix Dialog](https://www.radix-ui.com/themes/docs/components/dialog) e [primitivo Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) | Camada modal, foco, fechamento e retorno de foco. |
| N05 | [Lucide](https://lucide.dev/icons/) e [Radix Tooltip](https://www.radix-ui.com/themes/docs/components/tooltip) | Ícones e explicações de botões de ação. |

Prints oficiais identificados: [Linear — comparação das abas](https://webassets.linear.app/images/ornj730p/production/51c8d03e31853bae9491d8ac5f05bdf1d7921236-3904x2160.png?auto=format&dpr=2&q=95); [Raycast — Root Search](https://manual.raycast.com/_next/image?q=90&url=https%3A%2F%2Ffz1sd71lwhbqy6sh.public.blob.vercel-storage.com%2Fraycast%2Fimages%2Fapp%2Fnew-in-v2%2Fmac-newinv2-hero.jpg&w=3840). As páginas oficiais foram consultadas; a abertura direta dos dois binários falhou. Usar as imagens indicadas nas próprias páginas, não substituir por imagens geradas. Valores dimensionais abaixo são decisões da Horta, não medidas alegadamente extraídas dos prints.

## Cabeçalho desktop (>= 960px)

Uma única barra horizontal de 64px, fundo Sage 1, borda inferior Sage 6 de 1px, sem transparência ou sombra. Conteúdo máximo 1440px, margem horizontal 32px conforme documento 02. Alinhar verticalmente ao centro. Três grupos em ordem: marca → navegação → estado e ações. Gap entre grupos 24px; permitir reduzir para 16px em largura intermediária. Não acrescentar sidebar, breadcrumbs, slogan ou segundo menu.

- Marca: conservar símbolo existente aprovado, 24x24px; texto 'Horta Inteligente' 14/22px peso 600, gap 8px. Sem cápsula/halo. Nome personalizado existente continua funcionando.
- Navegação: Painel, Estação, Configurações, nessa ordem. Altura 40px, padding horizontal 12px, texto 14/22px peso 500, gap 4px. Ativo Sage 12 e traço inferior de 2px Grass 9; inativo Sage 11; hover Sage 3, raio 6px; sem fundo verde constante. Configurações abre o diálogo existente, não uma página nova. Ao fechar, retornar à página anterior; não perder posição nem reiniciar coleta/player. Estado de aba ativa corresponde à página visível, não ao diálogo.
- Grupo direito: texto de origem/conexão (14/22px ou 12/18px em compacto); ícone semântico de 16px; botão de diagnóstico, som e pausa visual. Botões de ícone 36x36px, raio 6px, gap 4px, título acessível e tooltip. Ícones Lucide `activity`, `volume-2`/`volume-x`, `pause`/`play`. Rótulo de pausa: 'Pausar visualização' ou 'Retomar visualização'. Nunca enviar comandos ao Arduino.
- Mostrar sempre origem 'Demonstração' quando simulada, inclusive em apresentação; mostrar conexão atual com texto (Arduino conectado / Aguardando Arduino / Conexão interrompida / Dados desatualizados). Não exibir um selo de conectado se dados estiverem vencidos. Aplicar documento 02 para alertas de transporte e de proteção. Não competir com o estado da automação no painel. Se não couber, quebrar a linha de status, não truncar origem/alerta.

## Compacto (< 960px)

Preservar comportamento existente de navegação inferior (inventário pp.94–98). Barra 60px, fundo Sage 2, borda superior de 1px Sage 6; três destinos de largura igual, ícone Lucide 20px + texto 12/18px, área clicável >=44px. Ativo traço Grass 9 de 2px no topo e texto Sage 12; inativo Sage 11. Cabeçalho compacto mantém marca e origem; controles de som/pausa/diagnóstico continuam acessíveis em linha adicional caso necessário. Reservar espaço inferior igual à soma da barra, área segura e miniplayer quando visível; nenhuma sobreposição ao conteúdo. No zoom alto, permitir rolagem. Não esconder funções importantes por estética.

## Paleta de comandos (Ctrl+K)

Referência N03 para composição; N04 para semântica. Usar diálogo existente. Largura 520px, max-width calc(100vw - 32px), máximo 70vh (rolagem interna); posição central horizontal, topo a 16vh quando couber. Fundo Sage 2 sólido, borda Sage 7 1px, raio 12px. Backdrop preto com opacidade 0,45; sem blur. Campo de busca 48px, padding 16px, ícone search 18px, placeholder 'Buscar um comando'; divisor Sage 6. Lista padding 8px; cada opção altura mínima 40px, padding 12px, gap 12px; ícone Lucide 16px sem fundo; texto 14/22px; seleção Sage 4 com texto Sage 12 e raio 6px. Atalhos à direita apenas quando realmente implementados. Rodapé 36px, divisor Sage 6, rótulos '↑ ↓ Navegar', 'Enter Executar', 'Esc Fechar' em 12/18px. Sem resultados: 'Nenhum comando encontrado.' Não inventar histórico de busca, favoritos ou comandos novos.

Manter as nove ações auditadas: Abrir Painel, Abrir Estação, Abrir Configurações, Ligar/desligar som, Aplicar tema Cultivo, Alternar modo Foco, Alternar modo Apresentação, Entrar no modo Ambiente, Reproduzir/pausar música. Reaproveitar handlers existentes; atualizar rótulos de alternância segundo estado. Busca sem diferenciar acento/caixa se compatível com o código; teclado ↑↓, Enter, Esc e foco restaurado. Ctrl+K não cria diálogo sobre outro diálogo; na central de configurações, corrigir a dica ambígua: usar Ctrl+K para focar a busca da própria central se implementado, senão retirar essa dica (não retirar a busca). Nenhuma ação de controle da bomba.

## Movimento e validação

Hover 110ms, seleção 150ms, entrada/saída 240ms com curvas do documento 01; movimento reduzido elimina animações não essenciais. Troca de página não deve esperar animação para entregar estado. Manter telemetria e áudio ativos. Não definir SFX novos aqui; documento sonoro futuro. Testar navegação por mouse/teclado, foco e Escape, ausência de busca, nove ações, tema claro/escuro/Cultivo/alto contraste, 1440×900, 1366×768, 900×820 e 390×844. Testar origem em demonstração, conexão perdida, pausa, apresentação e miniplayer. Comparar prints com inventário original e N01–N04. Não importar biblioteca React/Radix, não alterar lógica do player. Qualquer lacuna visual não coberta deve ser relatada, não improvisada.
