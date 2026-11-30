# Horta Inteligente — Direção estética v1.0

**Status:** proposta para revisão, não autorização de implementação. Base atual: versão 1.0.2, commit `eb26508`; inventário visual de 98 páginas. O objetivo é uma ferramenta de monitoramento local com minimalismo orgânico: superfícies neutras, informação clara, presença natural e feedback sensorial discreto. Não redesenhar livremente a partir de adjetivos.

## Referências de autoridade e imagens

Cada referência tem uma responsabilidade específica. Não copiar logos, textos, conteúdo, nem identidade comercial. As imagens são material de estudo, não assets a incorporar ao app.

| ID | Fonte | Elemento a reproduzir como princípio |
|---|---|---|
| R01 | [Linear — refresh 2026](https://linear.app/now/behind-the-latest-design-refresh) | Comparações de sidebar, tabs e divisórias; menos contraste na navegação do que no conteúdo; evitar caixas e ícones redundantes. |
| R02 | [Linear — redesign 2024](https://linear.app/now/how-we-redesigned-the-linear-ui) | Alinhamento das linhas, separação da navegação, modos claro e escuro. |
| R03 | [Radix Colors — escalas](https://www.radix-ui.com/colors/docs/palette-composition/scales), [uso de cada etapa](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) | Sage para neutros, Grass para acento de marca; cores semânticas independentes. |
| R04 | [Geist Typography](https://vercel.com/geist/typography), [Geist Font](https://vercel.com/font), [Web Interface Guidelines](https://vercel.com/design/guidelines) | Hierarquia tipográfica discreta, números tabulares e consistência. |
| R05 | [Radix Themes — Card](https://www.radix-ui.com/themes/docs/components/card), [Tabs](https://www.radix-ui.com/themes/docs/components/tabs), [catálogo](https://www.radix-ui.com/themes/docs/components) | Componentes reais, estados interativos e contornos. Referência visual; não instalar React/Radix Themes. |
| R06 | [Lucide — princípios](https://lucide.dev/contribute/icons/design-principles), [ícones](https://lucide.dev/icons/) | SVGs lineares consistentes, sem badges decorativos. |
| R07 | [Raycast — Mac v2](https://manual.raycast.com/new-in-v2) | Paleta Ctrl+K: campo de busca, lista, seleção e teclas. |
| R08 | [Plausible — dashboard](https://plausible.io/docs/guided-tour) | Métricas juntas, hierarquia de informações e histórico com contexto. Não copiar métricas de tráfego. |
| R09 | [Carbon — motion](https://v10.carbondesignsystem.com/guidelines/motion/overview/) | Curvas e durações de interações; movimento funcional em vez de decoração. |
| R10 | [Apple — Designing Sound, WWDC17](https://developer.apple.com/videos/play/wwdc2017/803/), [WWDC23 sound design](https://developer.apple.com/videos/play/wwdc2023/10271/), [Google — Sound & Touch](https://design.google/library/ux-sound-haptic-material-design) | Escutar referências de feedback curto, distinção entre eventos e mixagem. Não extrair sons proprietários. |
| R11 | [Apple — feedback](https://developer.apple.com/design/human-interface-guidelines/feedback), [playing audio](https://developer.apple.com/design/human-interface-guidelines/playing-audio) | Feedback proporcional ao evento; preservar mudo e alternativa visual. |

### Prints reais para consulta

- Linear 2024, temas: https://webassets.linear.app/images/ornj730p/production/4440f7f7cd02950e5e71be841b9cdbf20ec7a9c5-2352x1656.png?auto=format&dpr=2&q=95
- Linear 2024, alinhamento da sidebar: https://webassets.linear.app/images/ornj730p/production/88c9e424655d613e5ccd5e260b7cc1a692d3c068-2352x2808.png?auto=format&dpr=2&q=95
- Raycast v2, Root Search: https://manual.raycast.com/_next/image?q=75&url=https%3A%2F%2Ffz1sd71lwhbqy6sh.public.blob.vercel-storage.com%2Fimages%2Fapp%2Fnew-in-v2%2Fmac-newinv2-hero.jpg&w=3840
- Linear 2026: abrir R01, seção “What changed in the interface”; salvar as comparações de sidebar, tabs e bordas.
- Plausible: abrir R08, seção “Top Graph”; a página mostra a captura oficial e oferece demo ao vivo.
- Radix: abrir R03 e R05; as páginas exibem amostras e componentes interativos.

Os três primeiros links são imagens identificadas na pesquisa; não foram baixadas para este arquivo, pois o ambiente não conseguiu acessar os CDNs. Se um link direto falhar, usar a respectiva página oficial. Não substituir por imagens conceituais geradas.

## 1. Cor: escolha proposta a partir de Radix (R03)

Usar a escala Sage como neutra para Cultivo e a escala Grass como acento. Tema Escuro pode usar Gray e o mesmo acento; tema Claro usa Sage claro; Sistema resolve claro/escuro pelo SO. Preservar cores personalizadas como acentos de interação, sem alterar semântica dos alertas. Obter os valores exatos da distribuição oficial de Radix Colors e registrar a versão utilizada. Não aproximar valores da escala ou carregar CSS pela internet em runtime. CSS local; licença e origem documentadas. Sem dependências novas sem aprovação.

| Alias | Token da escala (clara ou escura correspondente) |
|---|---|
| fundo | sage-1 |
| superfície | sage-2 |
| hover neutro | sage-3 |
| selecionado neutro | sage-4 |
| divisória discreta | sage-6 |
| contorno funcional de controle | sage-7 / sage-8 conforme contraste |
| texto secundário | sage-11 |
| texto principal | sage-12 |
| acento sólido | grass-9 |
| hover do acento sólido | grass-10 |
| texto de acento | grass-11 |
| fundo de acento discreto | grass-3 |
| normal | grass-11 |
| reposição | blue-11 |
| atenção / rearme | amber-11 |
| proteção | red-11 |
| desconectado / desconhecido | sage-11 + rótulo explícito |

Validar contraste real: WCAG AA (4,5:1 texto comum, 3:1 texto grande; contornos informativos de controles 3:1 quando aplicável). Usar primeiro as escalas de texto; não presumir que texto branco sobre grass-9 funciona. Não colorir toda a superfície para refletir cada pacote. Origem simulada permanece claramente visível inclusive na apresentação.

## 2. Tipografia e escala (R04)

Manter Inter já preferida no código (fallback Segoe UI, system-ui, sans-serif). Se empacotar fonte local posteriormente, verificar licença e peso; não depender de rede. Geist é referência de hierarquia, não obrigatoriedade de trocar família. Sem monospace decorativa; usar `font-variant-numeric: tabular-nums` em relógios e contagens. Mono somente em serial bruta/diagnóstico.

Proposta de escala da Horta (não valores copiados de Geist): rótulo secundário 12/18 px; texto auxiliar 13/20; corpo 14/22; título de seção 18/26; título de página 28/36; dado de destaque 40/48. Pesos 400, 500, 600; peso 700 apenas excepcional. Caixa de frase. Ajustes maiores em apresentação e acessibilidade. Testar em 1440×900 e 1366×768 e preservar layout compacto.

## 3. Superfícies e controles (R01, R05, R06, R07)

- Espaçamentos propostos: 4, 8, 12, 16, 24, 32, 48 px. Margem principal 32 px desktop, 16 px compacto. Validar no monitor real.
- Cards: fundo sólido sage-2; contorno discreto de 1 px quando necessário, raio 8 px; padding 20–24 px; nenhuma sombra, glow, gradiente ou filtro em cards de rotina. Evitar cards dentro de cards; separar por espaço ou divisor.
- Botões: raio 6 px; altura 36 px desktop (maior onde necessário para toque), texto 14/20; primário sólido com contraste testado; secundário neutro; terciário transparente. Estados hover, pressionado, desativado e foco visível.
- Diálogos: superfície sólida, raio 12 px, uma borda; fundo escurecido sem blur pesado. Sombra só para distinguir camada sobreposta, se necessária. Preservar Esc, foco e retorno de foco.
- Abas: referência R01/R05, texto e uma indicação compacta de seleção; sem cápsula brilhante envolvendo cada item.
- Ícones: Lucide SVG 24×24 viewBox, traço 2 conforme originais; exibição 16–20 px nas ações. Não gerar ícones novos por IA se existir equivalente. Preservar marca atual até decisão específica. Usar texto visível ou nome acessível.
- Ctrl+K: campo de busca no topo, linhas alinhadas, ícone à esquerda quando útil, ação à direita, teclas explícitas, seleção neutra. Não copiar o conteúdo do Raycast.
- Configurações: preservar as oito categorias e busca; simplificar cabeçalhos e texto, agrupar opções por função. Não remover funcionalidades secundárias sem justificativa e aprovação.

## 4. Movimento (R09)

Usar a curva produtiva padrão Carbon `cubic-bezier(0.2, 0, 0.38, 0.9)`, entrada `cubic-bezier(0, 0, 0.38, 0.9)`, saída `cubic-bezier(0.2, 0, 1, 0.9)`. Durações propostas a partir dos tokens Carbon: 110 ms hover/fade, 150 ms seleção/toggle, 240 ms diálogo/transição curta, 400 ms apenas em momentos importantes. Nenhuma animação obrigatória a cada pacote; não atrasar atualização de estado por animação. Sem bounce, scanlines, pulsação de repouso ou partículas decorativas. Respeitar redução de movimento, minimizar e tela oculta. Coreografia de abertura será definida separadamente.

## 5. Identidade sonora (R10, R11)

Manter Web Audio e mixagem existente até audição real. Não substituir sons por geração arbitrária. Primeiro construir catálogo local A/B dos efeitos atuais e propostas; aprovação por ouvido antes de trocar. Referências Apple/Google são de comportamento e qualidade, não autorização para copiar áudios. Sons novos devem ter origem/licença comprovada ou ser síntese original aprovada. Em repouso, sem som periódico. Feedback de ação opcional e curto; reposição iniciada/finalizada e proteção com assinaturas distinguíveis; reconexão discreta, sem repetição automática a cada pacote. Sem bipes de contagem a cada segundo. Preservar volumes por categoria, mudo, acessibilidade, música local, ducking e retomada. Falhas têm texto visível independentemente de áudio. Não aprovar timbre ou volume final sem escutar no equipamento.

## 6. Relação com a interface 1.0.2

PDF de referência: páginas 4–9 abertura; 10–21 dashboard; 22–36 diálogos; 37–51 configurações; 52–65 temas/modos; 66–85 Estação; 86–92 comunicação; 93–98 responsividade. Não alterar layout específico de cada tela antes de aprovar suas referências adicionais. No dashboard, R08 só orienta hierarquia de métricas; o desenho do aquário e a composição ainda serão especificados. Remover umidade/Grow Light somente na migração V5. Não criar porcentagem de água, fluxo confirmado ou tempo previsto até encher. Contagem V5 é limite de segurança ou rearme, conforme fase.

## 7. Método de implementação e aceitação

1. Usar este arquivo e as imagens/referências como fonte de decisões, não inspiração vaga. Se uma referência não puder ser consultada, declarar a lacuna e não improvisar o componente.
2. Criar apenas uma página de amostras local, sem alterar telas existentes, após autorização: tokens, tipografia, card, botões, abas, input, switch, estados, diálogo, paleta, alertas. Exibir claro/escuro/cultivo e estados acessíveis. Usar HTML/CSS/JS atual.
3. Registrar cada escolha na matriz elemento | referência Rxx | regras | arquivos | captura antes/depois | divergências.
4. Apresentar capturas em 1440×900 e 1366×768 e uma compacta; dados fictícios explicitamente identificados. Aguardar aprovação antes de aplicar ao restante.
5. Implementar por etapa após aprovação; manter player, histórico futuro, acessibilidade, configurações, navegação e modo de apresentação. Não reescrever arquitetura, não modificar firmware e não commitar sem autorização específica.
6. Conferir contrastes, teclado, focos, estados de erro/ausência, textos e redução de movimento. O modo de demonstração não deve se passar por telemetria física.

**Limites desta versão:** identidade proposta, não testada na tela física; não é layout final, nem especificação completa de todas as telas. Os timbres e transições existentes não foram ouvidos/assistidos, apenas documentados por código e capturas estáticas. Não se autoriza implementação automática neste momento.
