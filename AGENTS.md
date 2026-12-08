# Instruções para agentes — Próton Telas

## Contexto do projeto

- Aplicação web estática, sem `package.json` ou processo de build conhecido.
- `index.html` carrega bibliotecas por CDN, os módulos das plataformas e, por último, `js/app.js`.
- A aplicação organiza players em grades de 1, 2, 4, 6 ou 9 telas e mantém configurações no navegador ou em arquivos JSON.
- Consulte `MEMORY.md` para o estado atual e o histórico confirmado. Consulte `README.md` para executar a aplicação.

## Organização do código

- Mantenha a lógica geral de telas, controles e configurações em `js/app.js`.
- Mantenha detecção de URL e construção dos embeds nos módulos separados: `js/youtube.js`, `js/vimeo.js`, `js/twitch.js` e `js/kick.js`.
- Mantenha estilos compartilhados em `css/styles.css` e estilos específicos nos arquivos CSS da plataforma.
- Preserve o fallback de players nativos quando Plyr não estiver disponível.
- Preserve a compatibilidade com configurações JSON salvas: ao adicionar propriedades, trate-as como opcionais na leitura de arquivos antigos.
- Ao alterar dependências ou incluir uma nova plataforma, atualize também `index.html`, `README.md` e os estilos necessários.

## Regras para embeds

- Use os endpoints e parâmetros oficiais de cada plataforma. Não tente contornar restrições de incorporação, autoplay, origem ou disponibilidade do conteúdo.
- Antes de modificar uma integração, confira a documentação oficial atual, pois requisitos externos podem mudar.
- Para Twitch, passe o hostname real da aplicação em `parent`; não invente um domínio para mascarar uma origem inválida.
- O embed Twitch não funciona abrindo `index.html` diretamente com `file://`. Use `http://localhost` para desenvolvimento local e HTTPS em produção.
- Mantenha o player Twitch visível com pelo menos 400 × 300 px. Se o espaço não atender ao mínimo, explique ao usuário como aumentar a área ou reduzir a quantidade de telas.
- Evite depender de autoplay. Prefira controles do player e interação explícita do usuário.
- Não substitua um embed oficial por captura, proxy ou extração direta do fluxo de mídia.

## Interface, acessibilidade e conteúdo

- Preserve o idioma português do Brasil e os nomes de controles já usados pela interface.
- Para novos botões e estados, inclua rótulos acessíveis apropriados (`title`, `aria-label` e estado ARIA quando aplicável).
- Não altere comportamento ou plataforma sem atualizar as instruções correspondentes em `README.md`.
- Antes de atualizar a versão do produto, confira o rodapé de `index.html` e o cabeçalho de `js/app.js`; esses valores podem divergir.

## Execução e documentação

- Desenvolvimento local: `npx http-server . -p 5500` ou `python -m http.server 5500`; então abra `http://localhost:5500`.
- O `Dockerfile` serve os arquivos com Nginx na porta 80. HTTPS deve ser provido pelo ambiente de hospedagem.
- O arquivo `politicas-twitch.txt` é uma cópia de referência. Para decisões de política, valide sempre na documentação oficial indicada em `MEMORY.md`.
- Mantenha `MEMORY.md` atualizado quando mudanças relevantes alterarem arquitetura, integrações, requisitos externos ou comportamento da aplicação. Registre somente histórico confirmado; identifique claramente suposições ou itens não verificados.
