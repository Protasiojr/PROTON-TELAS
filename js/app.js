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
    volumeControllers: {},
    renderTokens: {},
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
            volume: 1
        };
        AppState.screens.push(screenData);
        container.appendChild(createScreenCard(screenData));
        // Atualizar ícone da plataforma (inicialmente vazio)
        updatePlatformIcon(screenData.id, screenData.link);
    }
}

// Função para destruir todos os players
function destroyAllPlayers() {
    Object.keys(AppState.volumeControllers).forEach(clearVolumeController);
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
                    <label class="unified-volume" id="volumeControl-${screenData.id}" hidden>
                        <i class="bi bi-volume-up-fill" aria-hidden="true"></i>
                        <input class="volume-slider" type="range" min="0" max="100" step="1" value="100" data-screen-id="${screenData.id}" aria-label="Volume da Tela ${screenData.id}" title="Volume da Tela ${screenData.id}">
                    </label>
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
    document.getElementById('screensContainer').addEventListener('input', handleVolumeInput);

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
    } else if (action === 'refresh') {
        refreshVideo(screenId);
    } else if (action === 'apply') {
        applyVideo(screenId);
    }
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

function clearVolumeController(screenId) {
    const controller = AppState.volumeControllers[screenId];
    if (controller?.destroy) {
        try { controller.destroy(); } catch (error) { console.warn('Erro ao fechar controle de volume:', error); }
    }
    delete AppState.volumeControllers[screenId];
    const control = document.getElementById(`volumeControl-${screenId}`);
    if (control) control.hidden = true;
}

function registerVolumeController(screenId, controller, renderToken) {
    if (AppState.renderTokens[screenId] !== renderToken || !document.getElementById(`videoContainer-${screenId}`)) {
        controller.destroy?.();
        return;
    }
    AppState.volumeControllers[screenId] = controller;
    const screen = AppState.screens.find(item => item.id === screenId);
    const slider = document.querySelector(`.volume-slider[data-screen-id="${screenId}"]`);
    const control = document.getElementById(`volumeControl-${screenId}`);
    if (!screen || !slider || !control) return;

    const volume = Number.isFinite(screen.volume) ? screen.volume : 1;
    try { controller.setVolume(volume, false); } catch (error) { console.warn('Não foi possível definir o volume inicial:', error); }
    slider.value = String(Math.round(volume * 100));
    slider.title = `Volume da Tela ${screenId}: ${slider.value}%`;
    control.hidden = false;
}

function handleVolumeInput(e) {
    if (!e.target.matches('.volume-slider')) return;
    const screenId = Number(e.target.dataset.screenId);
    const screen = AppState.screens.find(item => item.id === screenId);
    const controller = AppState.volumeControllers[screenId];
    if (!screen || !controller) return;

    const volume = Number(e.target.value) / 100;
    screen.volume = volume;
    e.target.title = `Volume da Tela ${screenId}: ${e.target.value}%`;
    try {
        controller.setVolume(volume, true);
    } catch (error) {
        console.error('Não foi possível ajustar o volume:', error);
        showNotification('Este player não permitiu alterar o volume.', 'error');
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
    const renderToken = (AppState.renderTokens[screenId] || 0) + 1;
    AppState.renderTokens[screenId] = renderToken;
    clearVolumeController(screenId);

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

    // Identificar tipo de vídeo e extrair ID usando os módulos
    const youtubeId = YouTube.extractVideoId(link);
    const vimeoId = Vimeo.extractVideoId(link);
    const twitchData = Twitch.extractData(link);
    const kickId = Kick.extractChannelId(link);

    if (youtubeId) {
        container.innerHTML = YouTube.getPlayerHostHtml(screenId);
        createYouTubePlayer(screenId, youtubeId, renderToken);
    } else if (vimeoId) {
        if (typeof Plyr !== 'undefined') {
            container.innerHTML = Vimeo.getPlyrContainerHtml(vimeoId, screenId);
            initializePlyr(screenId, `#player-${screenId}`, renderToken);
        } else {
            container.innerHTML = Vimeo.getNativeIframeHtml(vimeoId, screenId);
        }
    } else if (twitchData) {
        renderTwitchEmbed(container, twitchData, screenId, renderToken);
    } else if (kickId) {
        container.innerHTML = Kick.getNativeIframeHtml(kickId, screenId);
        Kick.fitNativePlayer(container);
    } else {
        // Vídeo local ou direto
        if (link.match(/\.(mp4|webm|ogg)$/i) || link.startsWith('blob:')) {
            container.innerHTML = `
                <video id="player-${screenId}" playsinline controls>
                    <source src="${link}" type="video/mp4" />
                </video>
            `;
            if (typeof Plyr !== 'undefined') {
                initializePlyr(screenId, `#player-${screenId}`, renderToken);
            } else {
                registerNativeMediaVolume(screenId, renderToken);
            }
        } else {
            console.warn('Tipo de vídeo não reconhecido, tentando iframe genérico');
            renderNativeVideo(container, link, screenId);
        }
    }

    updateCaptionButton(screenId);
}

function renderTwitchEmbed(container, twitchData, screenId, renderToken) {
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

    if (twitchData.type === 'clip') {
        container.innerHTML = Twitch.getNativeIframeHtml(twitchData, screenId);
        return;
    }
    container.innerHTML = Twitch.getPlayerHostHtml(screenId);
    createTwitchPlayer(screenId, twitchData, renderToken);
}

async function createYouTubePlayer(screenId, videoId, renderToken) {
    try {
        const player = await YouTube.createPlayer(screenId, videoId);
        registerVolumeController(screenId, {
            getVolume: () => player.getVolume() / 100,
            setVolume: (volume, userAction) => {
                player.setVolume(Math.round(volume * 100));
                if (userAction) volume > 0 ? player.unMute() : player.mute();
            },
            destroy: () => player.destroy()
        }, renderToken);
    } catch (error) {
        if (AppState.renderTokens[screenId] !== renderToken) return;
        console.warn('API do YouTube indisponível; mantendo embed nativo:', error);
        const container = document.getElementById(`videoContainer-${screenId}`);
        if (container) container.innerHTML = YouTube.getNativeIframeHtml(videoId, screenId);
    }
}

async function createTwitchPlayer(screenId, twitchData, renderToken) {
    try {
        const player = await Twitch.createPlayer(screenId, twitchData);
        registerVolumeController(screenId, {
            getVolume: () => player.getVolume(),
            setVolume: volume => player.setVolume(volume)
        }, renderToken);
    } catch (error) {
        if (AppState.renderTokens[screenId] !== renderToken) return;
        console.warn('API da Twitch indisponível; mantendo embed nativo:', error);
        const container = document.getElementById(`videoContainer-${screenId}`);
        if (container) container.innerHTML = Twitch.getNativeIframeHtml(twitchData, screenId);
    }
}

function registerNativeMediaVolume(screenId, renderToken = AppState.renderTokens[screenId]) {
    const media = document.querySelector(`#videoContainer-${screenId} video`);
    if (!media) return;
    registerVolumeController(screenId, {
        getVolume: () => media.volume,
        setVolume: volume => {
            media.volume = volume;
            media.muted = volume === 0;
        }
    }, renderToken);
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
        container.innerHTML = Twitch.getNativeIframeHtml(twitchData, screenId);
    } else if (kickId) {
        container.innerHTML = Kick.getNativeIframeHtml(kickId, screenId);
        Kick.fitNativePlayer(container);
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

function initializePlyr(screenId, selector, renderToken = AppState.renderTokens[screenId]) {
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
            registerVolumeController(screenId, {
                getVolume: () => player.volume,
                setVolume: volume => { player.volume = volume; }
            }, renderToken);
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
            volume: Number.isFinite(screen.volume) ? screen.volume : 1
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
            screen.volume = Number.isFinite(screenConfig.volume)
                ? Math.max(0, Math.min(1, screenConfig.volume))
                : 1;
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
