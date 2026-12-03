# Acoustic Experience

O [manifesto](audio-assets.json) identifica cada gravação e informa o SHA-256 dos bytes adquiridos e do resultado. Para Freesound, a fonte de edição foi a versão MP3 em alta qualidade publicada no player aberto do próprio site. Para os arquivos extensos, o manifesto informa quantos bytes iniciais desse arquivo foram adquiridos. O original de estúdio exige login. O aplicativo carrega apenas os recortes locais. [Créditos e termos](THIRD_PARTY_NOTICES.md)

## Direção

- **Dia.** Base estéreo da Mata Atlântica, com detalhes espaçados de aves e folhagem.
- **Entardecer.** Vento em árvores mais contido, com folhagem localizada e detalhe ocasional de fauna de Mineiros.
- **Noite.** Base gravada em Resende, com ganho inferior e detalhes mais espaçados.
- **Gestos.** O fecho gravado dá definição à seleção. Tecido e madeira marcam movimento e pouso na montagem. Os toques de ativação e desativação continuam vindo do mesmo botão de madeira.
- **Reposição.** Usa água real em recipiente como indicação da reposição comandada. A telemetria informa o comando do relé. O áudio segue essa leitura e cessa em pausa, proteção ou perda de dados. Fica silencioso para motor e relé, para os quais não foi selecionada uma gravação representativa.

As bases partem de recortes contínuos de 106, 111 e 148 segundos, com sobreposição na junção e controle de ganho nos picos locais. A mudança de horário faz a transição em oito segundos. O mesmo leito acompanha as áreas. Eventos de proximidade usam gravações curtas e intervalos irregulares. A música conserva seu elemento, relógio e preferências. A convolução usa uma resposta gravada e recortada, com o caminho filtrado e seco disponível em caso de falha. 

## Triagem da edição

- **Dia.** A amostra de Melia Roger foi escolhida pela origem na Mata Atlântica e pela dinâmica mais espaçada do recorte. *Sunny Forest Ambience 1*, de deadrobotmusic, foi a alternativa diurna medida. [Trecho escolhido](https://freesound.org/people/MeliaRoger/sounds/586171/) · [Alternativa](https://freesound.org/people/deadrobotmusic/sounds/609952/)
- **Entardecer.** Vento e fauna ficam em pistas separadas. A gravação de samwd entrou como detalhe de poucos segundos. *Spring Evening Park Ambience*, de Colonnades, foi medida como alternativa de base única. [Vento](https://freesound.org/people/Hear_it_use_it/sounds/849627/) · [Fauna](https://freesound.org/people/samwd/sounds/414411/) · [Alternativa](https://freesound.org/people/Colonnades/sounds/805344/)
- **Noite.** O trecho de Melia Roger em Resende teve perda de cerca de 2,5 dB na soma mono na amostra analisada. *Night Crickets Ambience*, de Ashe Kirk, perdeu cerca de 8 dB no mesmo teste e tem origem australiana. A gravação de Félix Blume em Minas Gerais serviu como alternativa noturna de densidade maior. [Resende](https://freesound.org/people/MeliaRoger/sounds/586172/) · [Ashe Kirk](https://freesound.org/people/OwlStorm/sounds/320145/) · [Félix Blume](https://freesound.org/people/felix.blume/sounds/777702/)
- **Foley.** Madeira e metal/vidro foram avaliados por picos, cauda e duração de cada recorte. O pacote Kenney foi referência de licença e o acervo da Sonniss foi referência de busca. As condições de redistribuição da Sonniss ficam fora da política desta biblioteca compartilhável. [Kenney](https://kenney.nl/assets/interface-sounds) · [Licença Sonniss](https://sonniss.com/gdc-bundle-license/)

A perspectiva usa as reflexões medidas a 5 m em uma sala como aproximação. O recorte exclui a chegada direta do impulso, reproduzida pelo caminho filtrado e posicionado da caixa. A estufa física ainda precisa ser medida.

O refinamento da montagem usa os materiais da bancada, com contatos de metal e madeira em ações concluídas e tecido nas mudanças de perspectiva. A curadoria segue a descrição da interação tátil em [The Room](https://www.fireproofgames.com/games/the-room) e o ritmo de descoberta da [demonstração de Hogwarts Legacy](https://blog.playstation.com/?p=362688). Os materiais públicos serviram como referência documental. A comparação auditiva direta com os jogos permanece pendente.

## Referências consultadas

| Fonte consultada | Decisão aplicada |
| --- | --- |
| Google Design, seção sobre associações entre som, tato e interface | Materiais aparentados por gesto, sem som durante ajustes contínuos. [Sound & Touch](https://design.google/library/ux-sound-haptic-material-design) |
| SoundWorks, entrevista com a equipe de áudio de The Last of Us Part II | Limitar os detalhes de materiais à ação que justifica ouvi-los. [Entrevista](https://soundworkscollection.com/posts/the-sound-of-the-last-of-us-part-2) |
| BOOM, exemplos de The Interface e catálogo Modern UI | Separar as famílias por ataque, gesto e cauda. As amostras comerciais servem como referência e ficam fora da distribuição. [The Interface](https://www.boomlibrary.com/sound-effects/the-interface/) · [Modern UI](https://www.boomlibrary.com/sound-effects/modern-ui/) |
| EA, lista de faixas por contexto de Need for Speed Payback | Usar a ideia de perspectiva apresentada no briefing. A página confirma os contextos musicais e fica como referência documental. [EA](https://www.ea.com/games/unravel/news/nfs-payback-music-soundtrack) |
| MDN, espacialização e convolução | Usar filtros, rampa e ambiência estéreo no mesmo contexto de áudio. [Espacialização](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Web_audio_spatialization_basics) · [Convolução](https://developer.mozilla.org/en-US/docs/Web/API/ConvolverNode) |

As referências acima foram pesquisadas por documentação, créditos e materiais de demonstração disponíveis. A escuta subjetiva em fones e caixas requer revisão humana. O trecho específico de garagem de Payback, a página de Chris Grant e o áudio do trailer de The Room ficaram sem confirmação auditiva. A edição preserva o tratamento da música da abertura. A antiga camada sintética de abertura foi retirada junto com os outros sintetizadores.
