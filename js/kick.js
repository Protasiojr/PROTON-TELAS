// ==========================================
// KICK - Módulo de plataforma
// ==========================================

const Kick = {
    name: 'Kick',
    icon: '<img src="../assets/kick.svg" alt="Kick" title="Kick" class="platform-icon">',
    iconUrl: '../assets/kick.svg',

    // Verifica se a URL é do Kick
    isValidUrl: function(link) {
        return link.match(/(?:kick\.com\/)/i);
    },

    // Extrai o ID do canal
    extractChannelId: function(link) {
        const match = link.match(/kick\.com\/([a-zA-Z0-9_]+)/);
        return match ? match[1] : null;
    },

    // Gera o URL do iframe para player nativo
    getNativeIframeUrl: function(channelId, muted = false) {
        const params = new URLSearchParams({ autoplay: 'true', muted: String(muted) });
        return `https://player.kick.com/${encodeURIComponent(channelId)}?${params}`;
    },

    // Gera o HTML do iframe para player nativo
    getNativeIframeHtml: function(channelId, screenId, muted = false) {
        const iframeUrl = this.getNativeIframeUrl(channelId, muted);
        return `
            <iframe
                src="${iframeUrl}"
                width="100%"
                height="100%"
                title="Player da KICK"
                allowfullscreen
                scrolling="no"
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture">
            </iframe>
        `;
    },

    // Kick não tem suporte oficial no Plyr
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
    module.exports = Kick;
}
