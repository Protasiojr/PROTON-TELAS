# Memória da aplicação — Próton Telas

Última atualização: 2026-12-08

Este arquivo registra o estado conhecido da aplicação e o histórico que pode ser confirmado pelos arquivos e commits do repositório. Os commits com descrições genéricas são mantidos como tal; não se presume o conteúdo exato dessas alterações.

## Resumo do produto

Aplicação web estática para exibir vídeos em várias telas simultâneas. A interface está em `index.html`, a lógica principal em `js/app.js`, os estilos em `css/`, e cada plataforma tem módulo próprio em `js/`. O projeto não tem `package.json` nem etapa de build identificada.

### Funcionalidades atuais observadas

- Grades de 1, 2, 4, 6 ou 9 telas.
- Aplicação e atualização de um link por tela, com identificação visual da plataforma.
- Controles para mostrar/ocultar vídeo, travar a interface e alternar barras da página.
- Salvar configurações em JSON, carregá-las de arquivo e persistir configurações no armazenamento local do navegador.
- Suporte implementado a YouTube, Vimeo, Twitch, Kick e arquivos/vídeos diretos `.mp4`, `.webm` e `.ogg`.
- Plyr é usado em algumas integrações; YouTube, Twitch e Kick têm caminhos de iframe nativo. O HTML também carrega Video.js, mas o uso efetivo deve ser confirmado antes de alterações futuras.
- Legendas controladas pelos próprios players; não há botão CC externo na aplicação.
- Bootstrap e Bootstrap Icons são carregados por CDN.
- Há `Dockerfile` baseado em Nginx para servir os arquivos estáticos na porta 80.

## Estado conhecido da Twitch

Atualização feita em 2026-12-08, ainda sem commit no momento desta anotação:

- `js/twitch.js` deriva o `parent` do hostname da página; não inventa `localhost` em `file://` e não gera embed sem hostname válido.
- Os embeds usam os endpoints oficiais de player e clips da Twitch. VODs recebem o prefixo `v` no ID.
- Reprodução automática foi desativada para evitar depender do autoplay do navegador.
- `js/app.js` exige uma origem identificável para gerar o embed, mas não bloqueia o player por causa do tamanho da célula.
- `css/twitch.css` mantém cada player em no mínimo 400 × 300 px; quando a grade não comporta esse tamanho, permite rolagem para não comprimir ou cortar o iframe.
- `README.md` agora documenta o uso em `localhost` para desenvolvimento, HTTPS em produção, o parâmetro `parent` e o mínimo de 400 × 300 px. Abrir `index.html` diretamente por `file://` não é compatível com o embed.
- A documentação consultada foi [Embedding Twitch](https://dev.twitch.tv/docs/embed/) e [Video & Clips](https://dev.twitch.tv/docs/embed/video-and-clips). A Twitch exige o domínio no `parent`, HTTPS para domínios publicados e dimensão mínima do player.

## Estado conhecido da KICK

- A integração usa o player oficial `https://player.kick.com/<canal>` em iframe; não há controle do vídeo pelo Plyr.
- A KICK documenta `autoplay`, `muted` e tela cheia no embed. O projeto envia `autoplay=true` e `muted=false`.
- A documentação não especifica uma API externa nem um breakpoint para os controles de volume. Uma implementação multistream da comunidade observa que o player usa controles compactos abaixo de cerca de 769 px; isso é uma observação prática, não um requisito oficial: [referência](https://github.com/designdelulu/multistream).
- `css/kick.css` mantém o viewport interno do iframe em 769 × 433 px e o escala para caber na célula. `Kick.fitNativePlayer` recalcula a escala com `ResizeObserver`, preservando a grade de até nove telas e o layout desktop do player, que inclui o alto-falante. Em células pequenas, os controles ficam menores; tela cheia os amplia.
- O botão de som/mudo do Próton Telas alterna o parâmetro documentado `muted` e recarrega o iframe oficial. Ele não fornece volume gradual; se os controles nativos estiverem visíveis, use-os para ajustar o nível.
- Referências: [guia oficial do embed KICK](https://help.kick.com/pt-BR/articles/8010826-como-fazer-embed-da-sua-livestream-da-kick), [termos de desenvolvedor](https://dev.kick.com/terms-of-service).

## Barra unificada de volume

Atualização feita em 2026-12-08:

- A barra de volume por tela usa APIs oficiais do YouTube IFrame Player e Twitch Embed SDK para canais/VODs; Vimeo e vídeos diretos usam a propriedade de volume do Plyr.
- Os controles originais permanecem ativos. A KICK e clips da Twitch não exibem a barra do app porque não há API pública de volume compatível documentada; seus controles nativos continuam disponíveis.
- O volume é salvo por tela na configuração JSON. O campo é opcional ao carregar, portanto arquivos anteriores assumem 100%.
- Se as APIs externas não carregarem, os embeds oficiais continuam como fallback e a barra do app não aparece para aquela tela.
- O botão CC externo da aplicação e a opção `captions` dos controles do Plyr foram removidos. Os controles próprios de YouTube, Twitch e KICK permanecem ativos; o campo antigo `captionsDisabled` é ignorado ao carregar configurações salvas anteriormente.
- A KICK tem um botão externo de som/mudo que atualiza `muted` no embed oficial; a plataforma não documenta volume gradual via API. O estado `kickMuted` é salvo por tela e opcional ao carregar arquivos anteriores.
- Referências: [YouTube IFrame API](https://developers.google.com/youtube/iframe_api_reference), [Twitch Embed API](https://dev.twitch.tv/docs/embed/video-and-clips), [Vimeo Player SDK](https://developer.vimeo.com/player/sdk/reference), [embed KICK](https://help.kick.com/pt-BR/articles/8010826-como-fazer-embed-da-sua-livestream-da-kick).

## Grades responsivas

Atualização feita em 2026-12-08:

- As grades 1, 2, 4, 6 e 9 usam trilhas CSS que podem encolher, preservam a proporção dos players e cabem no viewport sem rolagem para YouTube, Vimeo, KICK e arquivos diretos.
- Em celular, as grades de 4 e 6 mantêm duas colunas; a grade de 9 mantém três colunas com controles compactos.
- Cards estreitos usam consultas de container para colocar o link e as ações em linhas separadas e reduzir os controles abaixo de 165 px, prevenindo sobreposição entre botões, slider e campo.
- Quando existe Twitch na grade, todos os cards passam a ter a mesma largura mínima de 416 px, altura mínima de 350 px e área de vídeo uniforme de 400 × 300 px. Twitch continua sujeita ao mínimo oficial visível; se a viewport não comporta todos os cards, a grade precisa rolar ou usar menos telas.
- Twitch continua sujeita ao mínimo oficial visível de 400 × 300 px. Não comprimir/recortar o embed para simular encaixe.
- Para 9 telas com Twitch, a barra superior é compactada, o footer é ocultado e as ações dos cards reduzem para 22 px; a grade reserva 330 px por linha e 400 × 300 px por vídeo. Na tela principal observada de 2560 × 1080 px, a grade cabe quando o navegador está maximizado; resoluções menores podem exigir menos telas para cumprir o mínimo da Twitch.
- A alteração de layout está em `css/styles.css`; `README.md` descreve a exceção da Twitch.
## Como executar

O README recomenda servir a pasta localmente, por exemplo:

```bash
npx http-server . -p 5500
```

ou:

```bash
python -m http.server 5500
```

Depois, abrir `http://localhost:5500`. Para hospedar fora do desenvolvimento local, usar HTTPS. O `Dockerfile` copia o projeto para `/usr/share/nginx/html` e inicia Nginx na porta 80; a configuração de TLS dependerá do ambiente de hospedagem.

## Estrutura relevante

- `index.html` — estrutura da página, CDN e ordem de carregamento dos módulos.
- `js/app.js` — criação das telas, controles, renderização, persistência e importação/exportação de configurações.
- `js/youtube.js`, `js/vimeo.js`, `js/twitch.js`, `js/kick.js` — identificação de links e construção dos respectivos embeds.
- `css/styles.css` e `css/<plataforma>.css` — layout e estilos.
- `assets/` — ícones e recursos gráficos.
- `politicas-twitch.txt` — cópia local de referência sobre embeds da Twitch; confirmar sempre a documentação oficial atual antes de novas mudanças de política.
- `Dockerfile`, `.dockerignore` — execução em container Nginx. O contexto da imagem exclui `.git`, arquivos de build, README e documentação interna (`AGENTS.md`, `MEMORY.md`, `politicas-twitch.txt`) para não servi-los publicamente.
- `README.md` — instruções resumidas de uso.

## Histórico confirmado pelos commits

Os commits abaixo estão no histórico Git disponível. Os títulos são mantidos literalmente quando não dão detalhe suficiente para descrever a implementação.

### 2026-01-27 — criação e integrações

- `de5a0d6` — início do projeto, “Proton Telas”.
- `a597e9c` — “API Youtube”.
- `8ba3692` — verificação de permissão do autor para reprodução em aplicações de terceiros.
- `67cd323` — base em arquivo TXT de “Max Telas”.
- `b07f130`, `214304c` — correções de erros no console.
- `abe1309`, `ffd5d12`, `8b5c6e2` — correções/ajustes com descrições genéricas.
- `e06911e` — intervalo de 5 segundos para API do YouTube.
- `89cfa76` — retirada da API do YouTube.
- `83343fb` — correções relacionadas à origem/segurança.
- `cd8f45e` — inclusão de Plyr.io.
- `bc4395d`, `abc02d0` — correções de CSS e outros ajustes.
- `0fddf72` — suporte a YouTube e Vimeo.
- `b038576` — regras relacionadas ao YouTube.
- `418a4cd` — suporte inicial a Twitch e Kick.
- `aae5f3a` — detecção de clips da Twitch.
- `23936ab`, `6e1f8fe`, `f91cace`, `e443dbf`, `75bf740` — alterações de ícones e imagens das plataformas; os títulos não detalham todos os ajustes.
- `c5ee5c5` — separação das regras em arquivos JavaScript por plataforma.
- `8348a83` — inclusão de assets.
- `9f6056c`, `c14c1fb`, `0c343a9`, `bf8fc44`, `2de8fca`, `d15a2bd` — ajustes de ícone e tamanhos (32, 20, 24, 26 e 28 px, conforme os títulos).
- `4c4edfd` — adição de parâmetros do embed da Twitch e documentação de requisitos de iframe.
- `f3fe1c8` — instrução para executar com servidor Python na porta 5500.
- `a7ba5cd` — remoção do botão de login Google.
- `2b595a1` — adição do README.
- `8699d49`, `2af018d` — ajustes e mudanças de organização de pastas/arquivos.
- `77ab6f4` — ajuste de posição de ícones e botão.
- `7af3a3a` — remoção da barra de títulos.
- `11067bb` — botão de tela cheia.
- `58b4582` — ícone da aba alinhado ao navbar.

### 2026-01-28 — container

- `d2f9012` — criação dos arquivos Docker.

### 2026-11-17 — telas e YouTube

- `d406794` — inclusão da opção de uma tela e atualização da versão.
- `3df7ecd` — troca para o player próprio do YouTube para permitir o uso dos controles.

### 2026-12-08 — correção Twitch desta sessão

- Atualização local de `js/twitch.js`, `js/app.js` e `README.md` conforme descrito em “Estado conhecido da Twitch”.
- A alteração passou por `git diff --check`; não foram executados testes automatizados nesta sessão.

### 2026-12-08 — grade Twitch responsiva

- O bloqueio baseado no tamanho do container foi removido. A grade expande as células Twitch e permite rolagem, mantendo o iframe oficial em no mínimo 400 × 300 px.
- Atualizados `css/twitch.css`, `README.md` e esta memória. A exigência de tamanho da Twitch permanece respeitada.

### 2026-12-08 — volume nativo KICK

- Um botão de mute externo chegou a ser implementado usando o parâmetro oficial `muted`, mas foi removido: ele recarregava o iframe e não dava controle gradual de volume.
- O player KICK usa uma interface compacta em células estreitas; o iframe agora recebe viewport de 769 × 433 px e é escalado visualmente para caber na célula, mantendo a grade de até nove players e o controle de volume nativo segundo observação prática da comunidade (sem breakpoint oficial publicado).
- O estado transitório `kickMuted` não é mais salvo; configurações antigas podem conter o campo e seguem carregando, mas ele é ignorado.
- `Kick.fitNativePlayer` e `css/kick.css` usam um viewport 769 × 433 px com escala responsiva medida por `ResizeObserver`; o layout do grid de até nove telas é preservado e a tela cheia pode expandir o iframe. `README.md` descreve o controle reduzido em células pequenas; `index.html` atualiza as chaves de cache.

### 2026-12-08 — atalho de som KICK

- Foi adicionado um controle externo de som/mudo para canais KICK. Ele usa o parâmetro documentado `muted` no player oficial e recarrega o iframe ao alternar; não é um slider de volume gradual.
- O estado `kickMuted` é opcional nos JSONs e salvo por tela. O controle fica fora do iframe e não cobre nem substitui o player oficial.
- O container `proton_telas` foi reconstruído para `localhost:5500`; a versão anterior foi preservada como `proton_telas_before_kick_audio_control`.

### 2026-12-08 — build Docker

- A imagem `proton-telas:latest` foi construída para `linux/amd64` com Docker Desktop.
- `AGENTS.md`, `MEMORY.md` e `politicas-twitch.txt` foram adicionados a `.dockerignore` para não serem copiados para o diretório público do Nginx.
- A imagem `proton-telas:latest` foi reconstruída após o ajuste de escala do player KICK e o container `proton_telas` foi atualizado em `localhost:5500`. O container imediatamente anterior foi preservado como `proton_telas_before_kick_scale`.
- Build seguinte adicionou a barra unificada de volume para YouTube, Twitch (canais/VODs), Vimeo e vídeos diretos; o container foi atualizado novamente e a versão anterior preservada como `proton_telas_before_unified_volume`.
- O botão CC da aplicação e sua lógica de alternância foram removidos em favor dos controles nativos de cada player; posteriormente, o controle de legendas do Plyr também saiu da interface da aplicação. A imagem foi reconstruída e o container atualizado; versões anteriores preservadas como `proton_telas_before_remove_cc`, `proton_telas_before_remove_plyr_cc` e `proton_telas_before_remove_plyr_cc_v2`.
- As grades responsivas foram publicadas na imagem `proton-telas:latest`; o container anterior foi preservado como `proton_telas_before_responsive_grids` e o novo `proton_telas` responde em `localhost:5500`.
- Controles e campos dos cards estreitos foram refluídos para impedir sobreposição; a imagem foi reconstruída e o container anterior preservado como `proton_telas_before_card_controls_fit`.
- Quando há Twitch, todos os cards passaram a compartilhar a mesma área de vídeo 400 × 300 px e dimensões mínimas; a exceção de rolagem permanece somente quando a viewport não comporta as dimensões oficiais. Build servido em `localhost:5500`, container anterior preservado como `proton_telas_before_twitch_uniform_cards`.
- Para a configuração de nove Twitch de `proton_telas_config_1796764862790.json`, a barra superior/footer e controles dos cards foram compactados para caber em 2560 × 1080 px mantendo os embeds 400 × 300 px. O container atualizado serve em `localhost:5500`; versão anterior preservada como `proton_telas_before_twitch_9_fit`.
- Os containers de vídeo Twitch agora acompanham o espaço flexível do card e preservam a proporção 16:9, com mínimo de 400 × 300 px; o mosaico de nove reserva ao menos 533 × 300 px para cada área de embed. Isso remove a altura fixa de 300 px que deixava espaço vazio em cards maiores. Cache atualizado para `20261208-twitch-responsive-iframe`.
- Build solicitado em 2026-12-08: imagem Docker `proton-telas:latest` reconstruída e container `proton_telas` atualizado em `localhost:5500`; container anterior preservado como `proton_telas_before_final_build`.

## Cuidados para futuras alterações

- Não tentar contornar os requisitos de embed das plataformas. Conferir a documentação oficial vigente, especialmente `parent`, HTTPS, autoplay e dimensões mínimas.
- Preservar a separação dos módulos de plataforma e o caminho de fallback nativo.
- Ao mexer em persistência/configurações, manter compatibilidade com os JSONs salvos anteriormente; verificar campos opcionais ao carregar.
- Verificar as versões visíveis no rodapé e nos comentários do código antes de atualizá-las: atualmente o rodapé informa versão 11.2 (2026), enquanto o comentário inicial de `js/app.js` informa 11.0.
- Este documento reflete o estado observado em 2026-12-08; atualizar quando novos recursos ou commits forem feitos.
