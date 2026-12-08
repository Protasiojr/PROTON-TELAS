// ==========================================
// TWITCH - Módulo de plataforma
// ==========================================

const Twitch = {
    name: 'Twitch',
    icon: '<img src="../assets/twitch.svg" alt="Twitch" title="Twitch" class="platform-icon">',
    iconUrl: '../assets/twitch.svg',
    playerApiPromise: null,

    // Verifica se a URL é do Twitch
    isValidUrl: function(link) {
        return link.match(/(?:twitch\.tv\/|clips\.twitch\.tv\/)/i);
    },

    // Extrai dados do Twitch (canal, vídeo ou clip)
    extractData: function(link) {
        // Check for clip (clips.twitch.tv/Slug or twitch.tv/username/clip/Slug)
        const clipMatch = link.match(/(?:clips\.twitch\.tv\/|twitch\.tv\/[^/]+\/clip\/)([a-zA-Z0-9_-]+)/);
        if (clipMatch) return { type: 'clip', id: clipMatch[1] };

        // Check for video (VOD) - add 'v' prefix as required by Twitch API
        const videoMatch = link.match(/twitch\.tv\/videos\/(\d+)/i);
        if (videoMatch) return { type: 'video', id: 'v' + videoMatch[1] };

        // Check for channel (live stream)
        const channelMatch = link.match(/twitch\.tv\/([a-zA-Z0-9_]+)(?:\/|$)/i);
        if (channelMatch && !/\/videos\//i.test(link) && !/\/clip\//i.test(link)) {
            return { type: 'channel', id: channelMatch[1] };
        }

        return null;
    },

    // Twitch precisa identificar o domínio que hospeda o embed.
    // `file://` não tem um domínio válido; não inventamos `localhost`, pois
    // isso não corresponde à origem real da página.
    getParentHost: function() {
        if (typeof window === 'undefined' || !window.location) return '';
        const { protocol, hostname } = window.location;
        if (!hostname || protocol === 'file:') return '';
        return hostname.toLowerCase();
    },

    // Gera o URL oficial do iframe para player nativo
    getNativeIframeUrl: function(data) {
        const parentHost = this.getParentHost();
        if (!parentHost || !data || !data.id) return null;

        const params = new URLSearchParams({ parent: parentHost, autoplay: 'false' });
        if (data.type === 'channel') {
            params.set('channel', data.id);
            return `https://player.twitch.tv/?${params}`;
        }
        if (data.type === 'video') {
            params.set('video', data.id);
            return `https://player.twitch.tv/?${params}`;
        }
        if (data.type === 'clip') {
            params.set('clip', data.id);
            return `https://clips.twitch.tv/embed?${params}`;
        }
        return null;
    },

    // Gera o HTML do iframe para player nativo
    getNativeIframeHtml: function(data, screenId) {
        const iframeUrl = this.getNativeIframeUrl(data);
        if (!iframeUrl) return '';
        // A documentação da Twitch exige um player visível de pelo menos
        // 400x300 pixels. Os estilos do app mantêm esse tamanho mínimo.
        return `
            <iframe
                src="${iframeUrl}"
                width="100%"
                height="100%"
                title="Player de vídeo da Twitch"
                style="min-width:400px;min-height:300px;width:100%;height:100%;border:0;"
                allowfullscreen
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture">
            </iframe>
        `;
    },

    loadPlayerApi: function() {
        if (window.Twitch?.Player) return Promise.resolve(window.Twitch);
        if (this.playerApiPromise) return this.playerApiPromise;

        this.playerApiPromise = new Promise(resolve => {
            const script = document.createElement('script');
            script.src = 'https://player.twitch.tv/js/embed/v1.js';
            script.async = true;
            script.onload = () => resolve(window.Twitch?.Player ? window.Twitch : null);
            script.onerror = () => resolve(null);
            document.head.appendChild(script);
        });
        return this.playerApiPromise;
    },

    getPlayerHostHtml: function(screenId) {
        return `<div id="twitch-player-${screenId}" class="twitch-player-host"></div>`;
    },

    createPlayer: async function(screenId, data) {
        const api = await this.loadPlayerApi();
        const parentHost = this.getParentHost();
        const target = document.getElementById(`twitch-player-${screenId}`);
        if (!api?.Player || !parentHost || !target || data?.type === 'clip') {
            throw new Error('Player controlável da Twitch indisponível');
        }

        return new Promise((resolve, reject) => {
            const options = {
                width: '100%',
                height: '100%',
                autoplay: false,
                controls: true,
                parent: [parentHost]
            };
            if (data.type === 'channel') options.channel = data.id;
            if (data.type === 'video') options.video = data.id;

            try {
                const player = new api.Player(target.id, options);
                const timeout = setTimeout(() => reject(new Error('Tempo limite ao iniciar o player Twitch')), 12000);
                const readyEvent = api.Player.READY || 'ready';
                player.addEventListener(readyEvent, () => {
                    clearTimeout(timeout);
                    resolve(player);
                });
                const errorEvent = api.Player.ERROR;
                if (errorEvent) player.addEventListener(errorEvent, () => {
                    clearTimeout(timeout);
                    reject(new Error('Erro ao carregar o player Twitch'));
                });
            } catch (error) {
                reject(error);
            }
        });
    },

    // Twitch não tem suporte estável no Plyr com parent param
    supportsPlyr: function() {
        return false;
    },

    // Retorna o objeto de configuração para Plyr (vazio pois não é suportado)
    getPlyrConfig: function() {
        return {};
    }
};

// Exportar para uso no app.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Twitch;
}
