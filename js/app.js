// ==========================================
// PRÓTON TELAS - Aplicação de Reprodutor de Vídeos
// Versão: 11.0
// Desenvolvido por: João Protásio da Luz Júnior
// ==========================================

// Estado da Aplicação
const AppState = {
    screenCount: 4,
    screens: [],
    isLocked: false,
    defaultScreens: 4,
    plyrInstances: {}, // Armazena instâncias do Plyr
    isPlaying: {},
    isLocalProtocol: window.location.protocol === 'file:',
    barsHidden: false
};

// ==========================================
// INICIALIZAÇÃO
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    generateScreens(AppState.defaultScreens);
    setupEventListeners();
    loadFromLocalStorage();

    // Aplicar preferência de ocultar barras (navbar/footer) se salva
    try {
        const saved = localStorage.getItem('protonTelas_hideBars');
        if (saved === '1') {
            AppState.barsHidden = true;
            document.body.classList.add('hide-bars');
        }
    } catch (e) {
        // ignore
    }
}

// Função para recarregar todos os vídeos
function reloadAllYouTubeVideos() {
    // Com Plyr, a gestão é automática, mas podemos forçar refresh se necessário
    AppState.screens.forEach(screen => {
        if (screen.link) {
            const container = document.getElementById(`videoContainer-${screen.id}`);
            const hasPlayer = container.querySelector('.plyr');
            if (!hasPlayer) {
                renderVideo(screen.id, screen.link);
            }
        }
    });
}

// ==========================================
// GERAÇÃO DE TELAS
// ==========================================
function generateScreens(count) {
    AppState.screenCount = count;
    AppState.screens = [];

    // Destruir todos os players existentes
    destroyAllPlayers();

    const container = document.getElementById('screensContainer');
    container.innerHTML = '';

    // Atualizar classe do grid
    container.className = 'screens-grid';
    container.classList.add(`screens-${count}`);

    // Atualizar dropdown ativo
    updateDropdownActive(count);

    // Gerar cards de tela
    for (let i = 0; i < count; i++) {
        const screenData = {
            id: i + 1,
            link: '',
            activeLink: '',
            visible: true,
            captionsDisabled: false,
            kickMuted: false
        };
        AppState.screens.push(screenData);
        container.appendChild(createScreenCard(screenData));
        // Atualizar ícone da plataforma (inicialmente vazio)
        updatePlatformIcon(screenData.id, screenData.link);
    }
}

// Função para destruir todos os players
function destroyAllPlayers() {
    for (const screenId in AppState.plyrInstances) {
        try {
            if (AppState.plyrInstances[screenId]) {
                AppState.plyrInstances[screenId].destroy();
            }
        } catch (e) {
            console.error(`Erro ao destruir player ${screenId}:`, e);
        }
    }
    AppState.plyrInstances = {};
}

// Função auxiliar para detectar plataforma e retornar ícone
function getPlatformIcon(link) {
    if (!link) return '';
    if (YouTube.isValidUrl(link)) {
        return YouTube.icon;
    }
    if (Vimeo.isValidUrl(link)) {
        return Vimeo.icon;
    }
    if (Twitch.isValidUrl(link)) {
        return Twitch.icon;
    }
    if (Kick.isValidUrl(link)) {
        return Kick.icon;
    }
    return '';
}

// Função para atualizar o ícone da plataforma no DOM
function updatePlatformIcon(screenId, link) {
    const placeholderId = `platformIcon-${screenId}`;

    // Tentar localizar o placeholder existente
    let placeholder = document.getElementById(placeholderId);

    // Se não existir, criar e inserir logo após o input de link
    if (!placeholder) {
        const input = document.getElementById(`linkInput-${screenId}`);
        placeholder = document.createElement('span');
        placeholder.className = 'platform-icon';
        placeholder.id = placeholderId;

        if (input && input.parentNode) {
            input.parentNode.insertBefore(placeholder, input.nextSibling);
        } else {
            // fallback: inserir no header (compatibilidade)
            const headerControls = document.querySelector(`.screen-card[data-screen-id="${screenId}"] .video-controls`);
            if (headerControls) headerControls.insertBefore(placeholder, headerControls.firstChild || null);
        }
    }

    // Limpar conteúdo atual
    placeholder.innerHTML = '';
    updateKickVolumeButton(screenId, link);

    if (!link) return;

    // Definir ícone conforme a plataforma detectada
    if (YouTube.isValidUrl(link)) {
        placeholder.innerHTML = `<img src="../assets/youtube.svg" alt="YouTube" title="YouTube" class="platform-icon">`;
        placeholder.setAttribute('title', 'YouTube');
    } else if (Vimeo.isValidUrl(link)) {
        placeholder.innerHTML = `<img src="../assets/vimeo.svg" alt="Vimeo" title="Vimeo" class="platform-icon">`;
        placeholder.setAttribute('title', 'Vimeo');
    } else if (Twitch.isValidUrl(link)) {
        placeholder.innerHTML = `<img src="../assets/twitch.svg" alt="Twitch" title="Twitch" class="platform-icon">`;
        placeholder.setAttribute('title', 'Twitch');
    } else if (Kick.isValidUrl(link)) {
        placeholder.innerHTML = `<img src="../assets/kick.svg" alt="Kick" title="Kick" class="platform-icon">`;
        placeholder.setAttribute('title', 'Kick');
    }
}

function updateKickVolumeButton(screenId, link) {
    const screen = AppState.screens.find(item => item.id === screenId);
    const button = document.querySelector(`.btn-kick-volume[data-screen-id="${screenId}"]`);
    if (!screen || !button) return;

    const isKickLink = Boolean(link && Kick.isValidUrl(link));
    const activeKickLink = Boolean(screen.activeLink && Kick.isValidUrl(screen.activeLink) && screen.activeLink === link.trim());
    const muted = screen.kickMuted === true;

    button.hidden = !isKickLink;
    button.disabled = !activeKickLink;
    button.title = !activeKickLink
        ? 'Aplique primeiro este link da KICK'
        : muted
            ? 'Ativar som da KICK (recarrega o player)'
            : 'Silenciar KICK (recarrega o player)';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(muted));
    button.querySelector('i').className = muted ? 'bi bi-volume-mute-fill' : 'bi bi-volume-up-fill';
    button.classList.toggle('active', muted);
}

function createScreenCard(screenData) {
    const card = document.createElement('div');
    card.className = 'screen-card';
    card.dataset.screenId = screenData.id;

    card.innerHTML = `
        <div class="screen-body no-header">
            <div class="video-container" id="videoContainer-${screenData.id}">
                <div class="video-placeholder">
                    <i class="bi bi-play-circle"></i>
                    <span>Aguardando link...</span>
                </div>
            </div>
            <div class="link-input-group">
                <div class="control-buttons">
                    <button class="btn-control" data-action="refresh" data-screen-id="${screenData.id}" title="Atualizar Vídeo">
                        <i class="bi bi-arrow-clockwise"></i>
                    </button>
                    <button class="btn-control" data-action="apply" data-screen-id="${screenData.id}" title="Aplicar Vídeo">
                        <i class="bi bi-play-fill"></i>
                    </button>
                    <button class="btn-control btn-caption-toggle" data-action="captions" data-screen-id="${screenData.id}" title="Aplique um vídeo compatível para controlar legendas" aria-label="Aplique um vídeo compatível para controlar legendas" aria-pressed="false" disabled>
                        <i class="bi bi-badge-cc"></i>
                    </button>
                    <button class="btn-control btn-kick-volume" data-action="kick-volume" data-screen-id="${screenData.id}" title="Controle de som da KICK" aria-label="Controle de som da KICK" aria-pressed="false" hidden>
                        <i class="bi bi-volume-up-fill"></i>
                    </button>
                </div>
                <input type="text" 
                       class="link-input" 
                       id="linkInput-${screenData.id}" 
                       placeholder="Cole o link do vídeo aqui..."
                       data-screen-id="${screenData.id}">
                <span class="platform-icon" id="platformIcon-${screenData.id}"></span>
                <button class="btn-eye" data-screen-id="${screenData.id}" title="Mostrar/Ocultar Vídeo">
                    <i class="bi bi-eye${screenData.visible ? '' : '-slash'}"></i>
                </button>
            </div>
        </div>
    `;

    return card;
}

function updateDropdownActive(count) {
    const dropdownItems = document.querySelectorAll('.dropdown-item[data-screens]');
    dropdownItems.forEach(item => {
        if (parseInt(item.dataset.screens) === count) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// ==========================================
// EVENT LISTENERS
// ==========================================
function setupEventListeners() {
    // Dropdown de quantidade de telas
    const dropdownItems = document.querySelectorAll('.dropdown-item[data-screens]');
    dropdownItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const screens = parseInt(item.dataset.screens);
            generateScreens(screens);
        });
    });

    // Botão Upload
    document.getElementById('btnUpload').addEventListener('click', () => {
        document.getElementById('uploadJson').click();
    });

    // Input de arquivo JSON
    document.getElementById('uploadJson').addEventListener('change', handleFileUpload);

    // Botão Lock/Unlock
    document.getElementById('btnLock').addEventListener('click', toggleLock);

    // Botão Save
    document.getElementById('btnSave').addEventListener('click', saveConfigurations);

    // Botão Toggle Navbar/Footer
    const btnToggle = document.getElementById('btnToggleBars');
    if (btnToggle) btnToggle.addEventListener('click', toggleUiBars);

    // Event delegation para botões de tela
    document.getElementById('screensContainer').addEventListener('click', handleScreenButtonClick);

    // Event delegation para inputs de link
    document.getElementById('screensContainer').addEventListener('input', handleLinkInput);

    // Tecla ESC: quando barras estiverem ocultas, restaurar (retornar)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Esc') {
            if (AppState.barsHidden) {
                toggleUiBars();
            }
        }
    });
}

function handleScreenButtonClick(e) {
    const button = e.target.closest('button');
    if (!button) return;

    const screenId = parseInt(button.dataset.screenId);
    const action = button.dataset.action;

    if (button.classList.contains('btn-eye')) {
        toggleVideoVisibility(screenId);
    } else if (action === 'captions') {
        toggleScreenCaptions(screenId);
    } else if (action === 'kick-volume') {
        toggleKickMute(screenId);
    } else if (action === 'refresh') {
        refreshVideo(screenId);
    } else if (action === 'apply') {
        applyVideo(screenId);
    }
}

function toggleKickMute(screenId) {
    const screen = AppState.screens.find(item => item.id === screenId);
    if (!screen || !Kick.isValidUrl(screen.activeLink || '')) return;

    const channelId = Kick.extractChannelId(screen.activeLink);
    const container = document.getElementById(`videoContainer-${screenId}`);
    const iframe = container?.querySelector('iframe[src*="player.kick.com"]');
    if (!channelId || !iframe) return;

    // O embed oficial não oferece controle de volume por API; a KICK documenta
    // o parâmetro `muted`, então a alternância atualiza/recarrega o iframe.
    screen.kickMuted = !screen.kickMuted;
    iframe.src = Kick.getNativeIframeUrl(channelId, screen.kickMuted);
    updateKickVolumeButton(screenId, screen.activeLink);
}

function toggleScreenCaptions(screenId) {
    const screen = AppState.screens.find(item => item.id === screenId);
    if (!screen) return;

    if (YouTube.isValidUrl(screen.activeLink || '')) {
        showNotification('O YouTube não permite controlar legendas por este botão. Use o controle CC do próprio player.', 'warning');
        return;
    }

    const player = AppState.plyrInstances[screenId];
    if (!player || typeof player.toggleCaptions !== 'function') {
        showNotification('Este player externo não permite controlar legendas pelo Próton Telas.', 'warning');
        return;
    }

    const disableCaptions = !screen.captionsDisabled;
    if (disableCaptions) {
        try {
            player.toggleCaptions(false);
        } catch (error) {
            console.error('Não foi possível desativar as legendas deste player:', error);
            showNotification('Não foi possível desativar as legendas deste player.', 'error');
            return;
        }
    }
    screen.captionsDisabled = disableCaptions;

    const card = document.querySelector(`.screen-card[data-screen-id="${screenId}"]`);
    card?.classList.toggle('captions-disabled', screen.captionsDisabled);
    updateCaptionButton(screenId);
}

function updateCaptionButton(screenId) {
    const screen = AppState.screens.find(item => item.id === screenId);
    const button = document.querySelector(`.btn-caption-toggle[data-screen-id="${screenId}"]`);
    if (!screen || !button) return;

    const isYouTube = YouTube.isValidUrl(screen.activeLink || '');
    const hasPlyrCaptionControl = Boolean(AppState.plyrInstances[screenId]?.toggleCaptions);
    if (isYouTube && screen.captionsDisabled) {
        screen.captionsDisabled = false;
        document.querySelector(`.screen-card[data-screen-id="${screenId}"]`)?.classList.remove('captions-disabled');
    }
    const canControlCaptions = !isYouTube && hasPlyrCaptionControl;
    button.hidden = isYouTube;
    button.disabled = !hasPlyrCaptionControl;
    button.title = isYouTube
        ? 'No YouTube, use o controle CC do próprio player'
        : canControlCaptions
            ? (screen.captionsDisabled ? 'Permitir legendas deste player' : 'Desativar legendas deste player')
            : 'Este player não oferece controle de legendas pelo Próton Telas';
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(screen.captionsDisabled));
    button.classList.toggle('active', screen.captionsDisabled);
}

function handleLinkInput(e) {
    if (e.target.classList.contains('link-input')) {
        const screenId = parseInt(e.target.dataset.screenId);
        const screen = AppState.screens.find(s => s.id === screenId);
        if (screen) {
            screen.link = e.target.value;
            updatePlatformIcon(screenId, screen.link);
        }
    }
}

// ==========================================
// CONTROLES DE VÍDEO
// ==========================================
function applyVideo(screenId) {
    const screen = AppState.screens.find(s => s.id === screenId);
    if (!screen) return;

    const link = document.getElementById(`linkInput-${screenId}`).value.trim();
    if (!link) {
        showNotification('Por favor, insira um link válido.', 'warning');
        return;
    }

    screen.link = link;
    renderVideo(screenId, link);
    updatePlatformIcon(screenId, link);
    showNotification(`Vídeo aplicado na Tela ${screenId}`, 'success');
}

function refreshVideo(screenId) {
    const screen = AppState.screens.find(s => s.id === screenId);
    if (!screen || !screen.link) {
        showNotification('Não há vídeo para atualizar nesta tela.', 'warning');
        return;
    }

    renderVideo(screenId, screen.link);
    showNotification(`Vídeo atualizado na Tela ${screenId}`, 'success');
}

function renderVideo(screenId, link) {
    const container = document.getElementById(`videoContainer-${screenId}`);
    const screen = AppState.screens.find(item => item.id === screenId);
    if (screen) screen.activeLink = link;

    // Destruir instância anterior se existir
    if (AppState.plyrInstances[screenId]) {
        try {
            AppState.plyrInstances[screenId].destroy();
            delete AppState.plyrInstances[screenId];
        } catch (e) {
            console.error('Erro ao destruir player anterior:', e);
        }
    }

    container.innerHTML = '';

    // Fallback: Se Plyr não estiver definido, usar método nativo
    if (typeof Plyr === 'undefined') {
        console.warn('Plyr não carregado. Usando fallback nativo.');
        renderNativeVideo(container, link, screenId);
        updateCaptionButton(screenId);
        return;
    }

    // Identificar tipo de vídeo e extrair ID usando os módulos
    const youtubeId = YouTube.extractVideoId(link);
    const vimeoId = Vimeo.extractVideoId(link);
    const twitchData = Twitch.extractData(link);
    const kickId = Kick.extractChannelId(link);

    if (youtubeId) {
        container.innerHTML = YouTube.getNativeIframeHtml(youtubeId, screenId);
    } else if (vimeoId) {
        container.innerHTML = Vimeo.getPlyrContainerHtml(vimeoId, screenId);
        initializePlyr(screenId, `#player-${screenId}`);
    } else if (twitchData) {
        renderTwitchEmbed(container, twitchData, screenId);
    } else if (kickId) {
        const screen = AppState.screens.find(item => item.id === screenId);
        container.innerHTML = Kick.getNativeIframeHtml(kickId, screenId, screen?.kickMuted === true);
    } else {
        // Vídeo local ou direto
        if (link.match(/\.(mp4|webm|ogg)$/i) || link.startsWith('blob:')) {
            container.innerHTML = `
                <video id="player-${screenId}" playsinline controls>
                    <source src="${link}" type="video/mp4" />
                </video>
            `;
            initializePlyr(screenId, `#player-${screenId}`);
        } else {
            console.warn('Tipo de vídeo não reconhecido, tentando iframe genérico');
            renderNativeVideo(container, link, screenId);
        }
    }

    updateCaptionButton(screenId);
}

function renderTwitchEmbed(container, twitchData, screenId) {
    const parentHost = Twitch.getParentHost();
    if (!parentHost) {
        container.innerHTML = `
            <div class="video-placeholder">
                <i class="bi bi-exclamation-triangle"></i>
                <span>Para exibir Twitch, abra esta aplicação por HTTPS ou por um servidor local em localhost. A Twitch exige um domínio válido no parâmetro "parent"; abrir o arquivo diretamente não funciona.</span>
            </div>
        `;
        return;
    }

    container.innerHTML = Twitch.getNativeIframeHtml(twitchData, screenId);
}

// Fallback para player nativo (sem Plyr ou em caso de erro)
function renderNativeVideo(container, link, screenId) {
    const youtubeId = YouTube.extractVideoId(link);
    const vimeoId = Vimeo.extractVideoId(link);
    const twitchData = Twitch.extractData(link);
    const kickId = Kick.extractChannelId(link);

    if (youtubeId) {
        container.innerHTML = YouTube.getNativeIframeHtml(youtubeId, screenId);
    } else if (vimeoId) {
        container.innerHTML = Vimeo.getNativeIframeHtml(vimeoId, screenId);
    } else if (twitchData) {
        renderTwitchEmbed(container, twitchData, screenId);
    } else if (kickId) {
        const screen = AppState.screens.find(item => item.id === screenId);
        container.innerHTML = Kick.getNativeIframeHtml(kickId, screenId, screen?.kickMuted === true);
    } else {
        container.innerHTML = `
            <iframe
                src="${link}"
                allowfullscreen
                sandbox="allow-scripts allow-same-origin allow-presentation">
            </iframe>
        `;
    }
}

function initializePlyr(screenId, selector) {
    try {
        const player = new Plyr(selector, {
            controls: ['play-large', 'play', 'progress', 'current-time', 'mute', 'volume', 'captions', 'settings', 'pip', 'airplay', 'fullscreen'],
            autoplay: true,
            captions: { active: false },
            youtube: { noCookie: true, rel: 0, showinfo: 0, iv_load_policy: 3, modestbranding: 1 }
        });

        AppState.plyrInstances[screenId] = player;

        player.on('ready', () => {
            console.log(`Plyr pronto na tela ${screenId}`);
            const screen = AppState.screens.find(item => item.id === screenId);
            if (screen?.captionsDisabled && typeof player.toggleCaptions === 'function') {
                player.toggleCaptions(false);
            }
            // Tentar autoplay se permitido pelo navegador
            const playResult = player.play();
            if (playResult && typeof playResult.catch === 'function') {
                playResult.catch(e => console.warn('Autoplay bloqueado pelo navegador:', e));
            }
        });

    } catch (e) {
        console.error('Erro ao inicializar Plyr:', e);
    }
}

function showPlaceholder(container, message) {
    container.innerHTML = `
        <div class="video-placeholder">
            <i class="bi bi-exclamation-triangle"></i>
            <span>${message}</span>
        </div>
    `;
}

function toggleVideoVisibility(screenId) {
    const screen = AppState.screens.find(s => s.id === screenId);
    if (!screen) return;

    screen.visible = !screen.visible;
    const container = document.getElementById(`videoContainer-${screenId}`);
    const button = document.querySelector(`.btn-eye[data-screen-id="${screenId}"]`);
    const icon = button.querySelector('i');
    const player = AppState.plyrInstances[screenId];

    if (screen.visible) {
        container.classList.remove('video-hidden');
        icon.className = 'bi bi-eye';
        button.classList.remove('hidden');
        if (player) player.play();
    } else {
        container.classList.add('video-hidden');
        icon.className = 'bi bi-eye-slash';
        button.classList.add('hidden');
        if (player) player.pause();
    }
}

// ==========================================
// BLOQUEIO/DESBLOQUEIO
// ==========================================
function toggleLock() {
    AppState.isLocked = !AppState.isLocked;
    const body = document.body;
    const btnLock = document.getElementById('btnLock');
    const icon = btnLock.querySelector('i');

    if (AppState.isLocked) {
        body.classList.add('locked');
        icon.className = 'bi bi-unlock-fill';
        showNotification('Aplicação bloqueada', 'info');
    } else {
        body.classList.remove('locked');
        icon.className = 'bi bi-lock-fill';
        showNotification('Aplicação desbloqueada', 'info');
    }
}

// Alterna visibilidade da Navbar e do Footer para dar mais espaço aos cards
function toggleUiBars() {
    AppState.barsHidden = !AppState.barsHidden;
    document.body.classList.toggle('hide-bars', AppState.barsHidden);

    try {
        localStorage.setItem('protonTelas_hideBars', AppState.barsHidden ? '1' : '0');
    } catch (e) {
        // ignore
    }

    showNotification(AppState.barsHidden ? 'Navbar e footer ocultos' : 'Navbar e footer visíveis', 'info');
}

// Tornar a função acessível globalmente via console caso o usuário queira chamar
window.toggleUiBars = toggleUiBars;

// ==========================================
// SALVAR E CARREGAR CONFIGURAÇÕES
// ==========================================
function saveConfigurations() {
    const config = {
        screenCount: AppState.screenCount,
        screens: AppState.screens.map(screen => ({
            id: screen.id,
            link: document.getElementById(`linkInput-${screen.id}`).value.trim(),
            visible: screen.visible,
            captionsDisabled: screen.captionsDisabled,
            kickMuted: screen.kickMuted === true
        })),
        version: '11.0',
        savedAt: new Date().toISOString()
    };

    // Salvar em arquivo JSON
    downloadJson(config);

    // Salvar no localStorage
    saveToLocalStorage(config);

    showNotification('Configurações salvas com sucesso!', 'success');
}

function downloadJson(config) {
    const dataStr = JSON.stringify(config, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `proton_telas_config_${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const config = JSON.parse(event.target.result);
            loadConfigurations(config);
            showNotification('Configurações carregadas com sucesso!', 'success');
        } catch (error) {
            showNotification('Erro ao ler arquivo JSON. Verifique o formato.', 'error');
        }
    };
    reader.readAsText(file);

    // Limpar input
    e.target.value = '';
}

function loadConfigurations(config) {
    if (!config.screens || !Array.isArray(config.screens)) {
        showNotification('Formato de configuração inválido.', 'error');
        return;
    }

    // Gerar telas com a quantidade salva
    generateScreens(config.screenCount || AppState.defaultScreens);

    // Aplicar configurações de cada tela
    config.screens.forEach(screenConfig => {
        const screen = AppState.screens.find(s => s.id === screenConfig.id);
        if (screen) {
            screen.link = screenConfig.link || '';
            screen.visible = screenConfig.visible !== undefined ? screenConfig.visible : true;
            screen.captionsDisabled = screenConfig.captionsDisabled === true;
            screen.kickMuted = screenConfig.kickMuted === true;
            const screenCard = document.querySelector(`.screen-card[data-screen-id="${screen.id}"]`);
            screenCard?.classList.toggle('captions-disabled', screen.captionsDisabled);
            updateCaptionButton(screen.id);

            // Atualizar input
            const input = document.getElementById(`linkInput-${screen.id}`);
            if (input) {
                input.value = screen.link;
            }

            // Atualizar visibilidade
            const button = document.querySelector(`.btn-eye[data-screen-id="${screen.id}"]`);
            const icon = button.querySelector('i');
            const container = document.getElementById(`videoContainer-${screen.id}`);

            if (screen.visible) {
                container.classList.remove('video-hidden');
                icon.className = 'bi bi-eye';
                button.classList.remove('hidden');
            } else {
                container.classList.add('video-hidden');
                icon.className = 'bi bi-eye-slash';
                button.classList.add('hidden');
            }

            // Renderizar vídeo se houver link
            if (screen.link) {
                renderVideo(screen.id, screen.link);
                updatePlatformIcon(screen.id, screen.link);
            }
        }
    });
}

// ==========================================
// LOCAL STORAGE
// ==========================================
function saveToLocalStorage(config) {
    try {
        localStorage.setItem('protonTelasConfig', JSON.stringify(config));
    } catch (error) {
        console.error('Erro ao salvar no localStorage:', error);
    }
}

function loadFromLocalStorage() {
    try {
        const saved = localStorage.getItem('protonTelasConfig');
        if (saved) {
            const config = JSON.parse(saved);
            loadConfigurations(config);
        }
    } catch (error) {
        console.error('Erro ao carregar do localStorage:', error);
    }
}

// ==========================================
// NOTIFICAÇÕES
// ==========================================
function showNotification(message, type = 'info') {
    // Criar elemento de notificação
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="bi bi-${getNotificationIcon(type)}"></i>
        <span>${message}</span>
    `;

    // Adicionar estilos
    Object.assign(notification.style, {
        position: 'fixed',
        top: '80px',
        right: '20px',
        padding: '12px 20px',
        borderRadius: '8px',
        backgroundColor: getNotificationColor(type),
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        zIndex: '9999',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
        animation: 'slideIn 0.3s ease-out'
    });

    document.body.appendChild(notification);

    // Remover após 3 segundos
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle-fill',
        error: 'exclamation-circle-fill',
        warning: 'exclamation-triangle-fill',
        info: 'info-circle-fill'
    };
    return icons[type] || icons.info;
}

function getNotificationColor(type) {
    const colors = {
        success: '#10B981',
        error: '#EF4444',
        warning: '#F59E0B',
        info: '#0EA5E9'
    };
    return colors[type] || colors.info;
}

// Adicionar animações CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
