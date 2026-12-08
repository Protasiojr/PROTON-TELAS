// ==========================================
// YOUTUBE - Módulo de plataforma
// ==========================================

const YouTube = {
    name: 'YouTube',
    icon: '<img src="../assets/youtube.svg" alt="YouTube" title="YouTube" class="platform-icon">',
    iconUrl: '../assets/youtube.svg',
    playerApiPromise: null,

    // Verifica se a URL é do YouTube
    isValidUrl: function(link) {
        return link.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)/i);
    },

    // Extrai o ID do vídeo
    extractVideoId: function(link) {
        const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/;
        const match = link.match(regex);
        return match ? match[1] : null;
    },

    // Gera o URL do iframe para Plyr
    getIframeUrl: function(videoId) {
        const origin = window.location.origin;
        return `https://www.youtube.com/embed/${videoId}?origin=${origin}&iv_load_policy=3&modestbranding=1&playsinline=1&showinfo=0&rel=0&enablejsapi=1`;
    },

    // Gera o URL do iframe para player nativo
    getNativeIframeUrl: function(videoId) {
        const origin = window.location.origin;
        return `https://www.youtube.com/embed/${videoId}?origin=${origin}&autoplay=1&mute=1&controls=1&rel=0&playsinline=1&enablejsapi=1`;
    },

    // Gera o HTML do iframe para Plyr
    getPlyrIframeHtml: function(videoId, screenId) {
        const iframeUrl = this.getIframeUrl(videoId);
        return `
            <div class="plyr__video-embed" id="player-${screenId}">
                <iframe
                    src="${iframeUrl}"
                    allowfullscreen
                    allowtransparency
                    allow="autoplay">
                </iframe>
            </div>
        `;
    },

    // Gera o HTML do iframe para player nativo
    getNativeIframeHtml: function(videoId, screenId) {
        const iframeUrl = this.getNativeIframeUrl(videoId);
        return `
            <iframe
                id="youtube-player-${screenId}"
                src="${iframeUrl}"
                frameborder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                referrerpolicy="strict-origin-when-cross-origin"
                allowfullscreen>
            </iframe>
        `;
    },

    getPlayerHostHtml: function(screenId) {
        return `<div id="youtube-player-${screenId}" class="youtube-player-host"></div>`;
    },

    loadPlayerApi: function() {
        if (window.YT?.Player) return Promise.resolve(window.YT);
        if (this.playerApiPromise) return this.playerApiPromise;

        this.playerApiPromise = new Promise(resolve => {
            const previousReady = window.onYouTubeIframeAPIReady;
            const finish = api => {
                window.onYouTubeIframeAPIReady = previousReady || null;
                resolve(api || null);
            };
            window.onYouTubeIframeAPIReady = () => {
                if (typeof previousReady === 'function') previousReady();
                finish(window.YT);
            };

            let script = document.querySelector('script[src*="youtube.com/iframe_api"]');
            if (!script) {
                script = document.createElement('script');
                script.src = 'https://www.youtube.com/iframe_api';
                script.async = true;
                document.head.appendChild(script);
            }
            script.addEventListener('error', () => finish(null), { once: true });
            setTimeout(() => {
                if (!window.YT?.Player) finish(null);
            }, 12000);
        });
        return this.playerApiPromise;
    },

    createPlayer: async function(screenId, videoId) {
        const api = await this.loadPlayerApi();
        const target = document.getElementById(`youtube-player-${screenId}`);
        if (!api?.Player || !target) throw new Error('API do YouTube indisponível');

        return new Promise((resolve, reject) => {
            let player;
            try {
                player = new api.Player(target, {
                    videoId,
                    playerVars: {
                        autoplay: 0,
                        controls: 1,
                        playsinline: 1,
                        rel: 0,
                        origin: window.location.origin
                    },
                    events: {
                        onReady: event => resolve(event.target),
                        onError: event => reject(new Error(`Erro do player YouTube: ${event.data}`))
                    }
                });
            } catch (error) {
                reject(error);
            }
        });
    },

    // Retorna o objeto de configuração para Plyr
    getPlyrConfig: function() {
        return {
            youtube: { noCookie: true, rel: 0, showinfo: 0, iv_load_policy: 3, modestbranding: 1 }
        };
    }
};

// Exportar para uso no app.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = YouTube;
}
