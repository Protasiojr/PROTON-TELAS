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
- Controle de legendas disponível quando o player e a plataforma permitem; o YouTube usa o controle CC do próprio player.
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
- A documentação oficial permite `autoplay` e `muted` como parâmetros do iframe. O player recebe `autoplay=true` e `muted=false`; os controles de volume pertencem à interface nativa da KICK.
- O guia oficial não publica uma API externa para volume; o volume em níveis é ajustado nos controles nativos dentro do player. A aplicação inclui um botão adjacente para alternar mute usando o parâmetro oficial `muted`; alternar recarrega o iframe.
- `css/kick.css` define um tamanho mínimo para o iframe e expande a grade com rolagem quando necessário, para evitar cortar o player e seus controles.
- Referências oficiais: [guia de embed KICK](https://help.kick.com/pt-BR/articles/8010826-como-fazer-embed-da-sua-livestream-da-kick) e [termos para desenvolvedores](https://dev.kick.com/terms-of-service), que exigem o player oficial e proíbem cobrir, modificar ou interferir em seus recursos e anúncios.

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

### 2026-12-08 — controles de volume KICK

- O iframe KICK agora define explicitamente `muted=false`, declara dimensões e tem título acessível.
- Ajustado `css/kick.css` para permitir rolagem da grade quando o espaço de uma célula puder cortar o player oficial de 320 × 240 px.
- O botão adjacente da aplicação alterna mute pelo parâmetro oficial `muted`; não há controle de volume sobreposto ao iframe. O volume em níveis continua nos controles nativos do player.

### 2026-12-08 — botão de som KICK

- Adicionado botão acessível para alternar som/mudo em cada tela KICK. Usa o parâmetro oficial `muted` e recarrega o iframe, já que o embed não documenta API externa de volume.
- O estado `kickMuted` é salvo/carregado junto às configurações; arquivos JSON antigos permanecem válidos e assumem som ativado.
- `README.md` documenta o comportamento e a limitação de volume em níveis.

### 2026-12-08 — build Docker

- A imagem `proton-telas:latest` foi construída para `linux/amd64` com Docker Desktop.
- `AGENTS.md`, `MEMORY.md` e `politicas-twitch.txt` foram adicionados a `.dockerignore` para não serem copiados para o diretório público do Nginx.

## Cuidados para futuras alterações

- Não tentar contornar os requisitos de embed das plataformas. Conferir a documentação oficial vigente, especialmente `parent`, HTTPS, autoplay e dimensões mínimas.
- Preservar a separação dos módulos de plataforma e o caminho de fallback nativo.
- Ao mexer em persistência/configurações, manter compatibilidade com os JSONs salvos anteriormente; verificar campos opcionais ao carregar.
- Verificar as versões visíveis no rodapé e nos comentários do código antes de atualizá-las: atualmente o rodapé informa versão 11.2 (2026), enquanto o comentário inicial de `js/app.js` informa 11.0.
- Este documento reflete o estado observado em 2026-12-08; atualizar quando novos recursos ou commits forem feitos.
