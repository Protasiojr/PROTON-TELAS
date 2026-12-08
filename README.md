# Próton Telas

Aplicação simples para reproduzir vídeos em múltiplas telas.

Uso básico

- Abra `index.html` via servidor local (recomendado):

```bash
# Node
npx http-server . -p 5500

# Python 3
python -m http.server 5500
```

- Acesse `http://localhost:5500` no navegador. O endereço `localhost` é aceito para desenvolvimento local.

Como usar

- Cole o link do vídeo no campo "Cole o link do vídeo aqui..." em um card.
- Clique em `Aplicar` para carregar o vídeo.
- Use `Atualizar` para recarregar o player.
- O botão de olho mostra/oculta o vídeo.

Plataformas suportadas

- YouTube, Vimeo, Twitch, Kick e vídeos diretos (.mp4, .webm, .ogg).

Notas

- As grades 1, 2, 4, 6 e 9 se ajustam à área disponível sem rolagem para YouTube, Vimeo, KICK e vídeos diretos. Twitch exige um player visível de pelo menos 400 × 300 px; em telas menores com vários embeds, pode ser necessário rolar ou reduzir a quantidade de players para cumprir esse requisito. Use `localhost` em desenvolvimento ou HTTPS em produção; `file://` não atende ao parâmetro `parent` da Twitch.
- A KICK mantém o player oficial. O botão de alto-falante do app alterna entre som e mudo pelo parâmetro oficial `muted`; essa ação recarrega o player. Ajuste gradual só é possível pelo controle nativo da KICK quando estiver visível, inclusive em tela cheia.
- A barra única de volume do Próton Telas controla YouTube, canais e VODs da Twitch, Vimeo e vídeos diretos. Os controles próprios dos players continuam disponíveis. KICK e clips da Twitch usam o volume nativo porque não oferecem uma API pública de volume compatível; os volumes ajustados na aplicação são salvos por tela e aceitos em configurações JSON antigas.
- Nos embeds de plataforma, use os controles próprios para legendas; o Próton Telas não adiciona botão CC na barra da aplicação.
- Os ícones e favicon estão em `assets/`.

Arquivos principais

- `index.html`, `css/styles.css`, `js/app.js`, `js/youtube.js`, `js/vimeo.js`, `js/twitch.js`, `js/kick.js`.

---
Desenvolvido por João Protásio da Luz Júnior
