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

- Twitch exige o parâmetro `parent` com o domínio atual e um player visível de pelo menos 400 × 300 px. Abra a aplicação por `localhost` em desenvolvimento ou por HTTPS em produção. A abertura direta de `index.html` (`file://`) não permite Twitch. Se a grade não tiver espaço, ela expande e permite rolagem para manter o tamanho mínimo do player.
- Na KICK, o botão de alto-falante dos controles da tela alterna entre som e mudo usando o parâmetro oficial `muted`; essa ação recarrega o player. Para ajustar o nível de volume, use o controle nativo dentro do player.
- Os ícones e favicon estão em `assets/`.

Arquivos principais

- `index.html`, `css/styles.css`, `js/app.js`, `js/youtube.js`, `js/vimeo.js`, `js/twitch.js`, `js/kick.js`.

---
Desenvolvido por João Protásio da Luz Júnior
