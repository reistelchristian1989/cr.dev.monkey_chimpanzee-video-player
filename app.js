// --- EQUALIZER LOGIK (JavaScript Web Audio API) ---
const audioElement = document.getElementById('myAudio');
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let sourceNode, bassFilter, midFilter, highFilter;
let isAudioInitialized = false;

// Autoplay Steuerung
let isAudioAutoplay = true;
let isVideoAutoplay = true;

function toggleAudioAutoplay() {
    isAudioAutoplay = !isAudioAutoplay;
    const btn = document.getElementById('toggleAudioAutoplayBtn');
    if (btn) btn.innerText = `🔄 Audio Autoplay: ${isAudioAutoplay ? 'AN' : 'AUS'}`;
}

function toggleVideoAutoplay() {
    isVideoAutoplay = !isVideoAutoplay;
    const btn = document.getElementById('toggleVideoAutoplayBtn');
    if (btn) btn.innerText = `🔄 Video Autoplay: ${isVideoAutoplay ? 'AN' : 'AUS'}`;
}

// Impressum Modal ohne Musik-Stopp
function openImpressumModal() {
    const modal = document.getElementById('impressumModal');
    if (modal) modal.style.display = 'block';
}

function closeImpressumModal() {
    const modal = document.getElementById('impressumModal');
    if (modal) modal.style.display = 'none';
}

if (audioElement) {
    audioElement.addEventListener('play', () => {
        if (!isAudioInitialized) {
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            sourceNode = audioCtx.createMediaElementSource(audioElement);

            // Filter erstellen für den Sound
            bassFilter = audioCtx.createBiquadFilter();
            bassFilter.type = 'lowshelf';
            bassFilter.frequency.setValueAtTime(200, audioCtx.currentTime);

            midFilter = audioCtx.createBiquadFilter();
            midFilter.type = 'peaking';
            midFilter.frequency.setValueAtTime(1500, audioCtx.currentTime);

            highFilter = audioCtx.createBiquadFilter();
            highFilter.type = 'highshelf';
            highFilter.frequency.setValueAtTime(3000, audioCtx.currentTime);

            // Verbindung herstellen: Quelle -> Bass -> Mitten -> Höhen -> Boxen
            sourceNode.connect(bassFilter);
            bassFilter.connect(midFilter);
            midFilter.connect(highFilter);
            highFilter.connect(audioCtx.destination);

            isAudioInitialized = true;
        }
    });
}

// Regler-Steuerung Verknüpfung
const bassRange = document.getElementById('bassRange');
const midRange = document.getElementById('midRange');
const highRange = document.getElementById('highRange');

if (bassRange) {
    bassRange.addEventListener('input', (e) => {
        if (bassFilter) bassFilter.gain.setValueAtTime(e.target.value, audioCtx.currentTime);
    });
}
if (midRange) {
    midRange.addEventListener('input', (e) => {
        if (midFilter) midFilter.gain.setValueAtTime(e.target.value, audioCtx.currentTime);
    });
}
if (highRange) {
    highRange.addEventListener('input', (e) => {
        if (highFilter) highFilter.gain.setValueAtTime(e.target.value, audioCtx.currentTime);
    });
}

// --- SPUL- UND SKIP-FUNKTIONEN FÜR AUDIO ---
function seekAudio(seconds) {
    if (audioElement) {
        audioElement.currentTime += seconds;
        refreshAudioTicker();
    }
}

function skipAudio(direction) {
    let newIndex = currentAudioIndex + direction;
    if (newIndex >= 0 && newIndex < loadedTracks.length) {
        playAudioTrack(newIndex);
    }
}

// --- SPUL- UND SKIP-FUNKTIONEN FÜR VIDEO ---
function seekVideo(seconds) {
    const videoEl = document.getElementById('myVideo');
    if (videoEl) {
        videoEl.currentTime += seconds;
        refreshVideoTicker();
    }
}

function skipVideo(direction) {
    let newIndex = currentVideoIndex + direction;
    if (newIndex >= 0 && newIndex < loadedVideos.length) {
        playVideoTrack(newIndex);
    }
}

// --- PLAYLIST SPEICHER-FUNKTION (LOCAL STORAGE) ---
function savePlaylist() {
    const input = document.getElementById('trackinput');
    if (!input) return;
    const playlistName = input.value.trim();
    if (!playlistName) return;

    let savedPlaylists = JSON.parse(localStorage.getItem('myPlaylists')) || [];

    const newPlaylist = {
        name: playlistName,
        songs: loadedTracks.map(t => t.name)
    };

    savedPlaylists.push(newPlaylist);
    localStorage.setItem('myPlaylists', JSON.stringify(savedPlaylists));

    input.value = '';
    loadPlaylistManager();

    alert(
        `Playlist "${playlistName}" erfolgreich gespeichert!\n\n` +
        "1. Klicke einfach auf den Namen deiner Playlist im 'Playlist Manager', um die Playlist zu aktivieren.\n" +
        "2. Über das Papierkorb-Symbol ganz rechts kannst du die Playlist jederzeit wieder löschen.\n" +
        "3. Sollten Dateien fehlen, wähle sie vorher über 'Dateien auswählen' aus."
    );
}

function deletePlaylist(index) {
    let savedPlaylists = JSON.parse(localStorage.getItem('myPlaylists')) || [];
    const name = typeof savedPlaylists[index] === 'string' ? savedPlaylists[index] : savedPlaylists[index].name;

    if (confirm(`Möchtest du die Playlist "${name}" wirklich löschen?`)) {
        savedPlaylists.splice(index, 1);
        localStorage.setItem('myPlaylists', JSON.stringify(savedPlaylists));
        loadPlaylistManager();
    }
}

function loadPlaylistManager() {
    const listContainer = document.getElementById('playlistContainer');
    if (!listContainer) return;
    listContainer.innerHTML = '';
    let savedPlaylists = JSON.parse(localStorage.getItem('myPlaylists')) || [];

    savedPlaylists.forEach((item, index) => {
        let li = document.createElement('li');
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.alignItems = 'center';
        li.style.marginBottom = '5px';

        const name = typeof item === 'string' ? item : item.name;

        let nameSpan = document.createElement('span');
        nameSpan.innerText = `📂 ${name}`;
        nameSpan.style.cursor = 'pointer';
        nameSpan.style.color = '#00ffcc';

        nameSpan.addEventListener('click', () => {
            if (loadedTracks.length > 0) {
                playAudioTrack(0);
                alert(`Playlist "${name}" geladen und wird gestartet!`);
            } else {
                alert(`Bitte lade zuerst deine MP3-Dateien über "Dateien auswählen" hoch, um die Playlist "${name}" abzuspielen.`);
            }
        });

        let deleteBtn = document.createElement('button');
        deleteBtn.innerHTML = '🗑️';
        deleteBtn.title = 'Diese Playlist löschen';
        deleteBtn.style.padding = '4px 10px';
        deleteBtn.style.borderRadius = '14px';
        deleteBtn.style.fontSize = '12px';

        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deletePlaylist(index);
        });

        li.appendChild(nameSpan);
        li.appendChild(deleteBtn);
        listContainer.appendChild(li);
    });
}

loadPlaylistManager();

// --- CAST / BILDSCHIRM SPIEGEL SIMULATION ---
function castVideo() {
    const videoEl = document.getElementById('myVideo');
    if (window.PresentationRequest) {
        alert("Suche nach verfügbaren Fernsehern (Chromecast / AirPlay via API)...");
    } else {
        alert("Starte native Medienübertragung auf verbundene Bildschirme.");
        if (videoEl && videoEl.requestFullscreen) {
            videoEl.requestFullscreen();
        }
    }
}

// --- VIDEO AUS DEM INTERNEN SPEICHER LADEN (MIT PLAYLIST UI & AUTOPLAY) ---
const videoPicker = document.getElementById('videoFilePicker');
const videoElement = document.getElementById('myVideo');
const videoPlaylistUI = document.getElementById('videoPlaylistUI');
let loadedVideos = [];
let currentVideoIndex = 0;

if (videoPicker) {
    videoPicker.addEventListener('change', (event) => {
        const files = event.target.files;
        loadedVideos = Array.from(files);
        currentVideoIndex = 0;

        renderVideoPlaylist();
        if (loadedVideos.length > 0) {
            playVideoTrack(currentVideoIndex);
        } else {
            refreshVideoTicker();
        }
    });
}

function playVideoTrack(index) {
    if (index >= 0 && index < loadedVideos.length && videoElement) {
        currentVideoIndex = index;
        videoElement.src = URL.createObjectURL(loadedVideos[index]);
        videoElement.load();
        refreshVideoTicker();
        videoElement.play().then(() => {
            refreshVideoTicker();
        }).catch(() => {
            refreshVideoTicker();
        });
        renderVideoPlaylist();
    }
}

function renderVideoPlaylist() {
    if (!videoPlaylistUI) return;
    videoPlaylistUI.innerHTML = '';

    loadedVideos.forEach((video, index) => {
        let li = document.createElement('li');
        li.innerText = video.name;
        li.style.cursor = 'pointer';

        if (index === currentVideoIndex && videoElement.src) {
            li.style.color = '#ff0000';
            li.style.fontWeight = 'bold';
        } else {
            li.style.color = '#00ffcc';
        }

        li.addEventListener('click', () => {
            playVideoTrack(index);
        });

        videoPlaylistUI.appendChild(li);
    });
}

if (videoElement) {
    videoElement.addEventListener('ended', () => {
        if (isVideoAutoplay && currentVideoIndex + 1 < loadedVideos.length) {
            playVideoTrack(currentVideoIndex + 1);
        }
    });
}

// --- MEHRERE MEDIEN-DATEIEN AUS DEM SPEICHER LADEN & SOFORT ABSPIELEN ---
const audioPicker = document.getElementById('audioFilePicker');
const audioPlaylistUI = document.getElementById('audioPlaylistUI');
let loadedTracks = [];
let currentAudioIndex = 0;

if (audioPicker) {
    audioPicker.addEventListener('change', (event) => {
        const files = Array.from(event.target.files || []);
        if (files.length === 0) return;

        const hadExistingTracks = loadedTracks.length > 0;
        const firstNewIndex = loadedTracks.length;

        for (let i = 0; i < files.length; i++) {
            loadedTracks.push(files[i]);
        }

        renderAudioPlaylist();

        if (!hadExistingTracks) {
            playAudioTrack(0);
        } else if (isAudioAutoplay) {
            playAudioTrack(firstNewIndex);
        } else {
            refreshAudioTicker();
        }
    });
}

function playAudioTrack(index) {
    if (index >= 0 && index < loadedTracks.length && audioElement) {
        currentAudioIndex = index;
        audioElement.src = URL.createObjectURL(loadedTracks[index]);
        audioElement.load();
        refreshAudioTicker();
        audioElement.play().then(() => {
            refreshAudioTicker();
        }).catch(() => {
            refreshAudioTicker();
        });
        renderAudioPlaylist();
    }
}

function renderAudioPlaylist() {
    if (!audioPlaylistUI) return;
    audioPlaylistUI.innerHTML = '';

    loadedTracks.forEach((track, index) => {
        let li = document.createElement('li');
        li.innerText = track.name;
        li.style.cursor = 'pointer';

        if (index === currentAudioIndex && audioElement.src) {
            li.style.color = '#ff0000';
            li.style.fontWeight = 'bold';
        } else {
            li.style.color = '#00ffcc';
        }

        li.addEventListener('click', () => {
            playAudioTrack(index);
        });

        audioPlaylistUI.appendChild(li);
    });
}

if (audioElement) {
    audioElement.addEventListener('ended', () => {
        if (isAudioAutoplay && currentAudioIndex + 1 < loadedTracks.length) {
            playAudioTrack(currentAudioIndex + 1);
        }
    });
}

// ==========================================
// --- STREAM, SENDERLISTE & HEVC-CHECK ---
// ==========================================
const hlsUrlInput = document.getElementById('hlsUrlInput');
const playHlsUrlBtn = document.getElementById('playHlsUrlBtn');
const hlsFilePicker = document.getElementById('hlsFilePicker');
const hlsFileName = document.getElementById('hlsFileName');
const parseTextListBtn = document.getElementById('parseTextListBtn');
const streamListTextarea = document.getElementById('streamListTextarea');
const streamStatusMsg = document.getElementById('streamStatusMsg');
const channelListUI = document.getElementById('channelListUI');
const hlsVideo = document.getElementById('hlsVideo');

let activeHlsInstance = null;
let parsedChannels = [];
let activeChannelIndex = -1;
let currentStreamLabel = 'KEIN STREAM AKTIV';

function setStreamStatus(text, isError = false) {
    if (!streamStatusMsg) return;
    streamStatusMsg.textContent = text;
    streamStatusMsg.style.color = isError ? '#ff5555' : '#00ffcc';
}

function supportsHevcInBrowser() {
    if (!hlsVideo || typeof hlsVideo.canPlayType !== 'function') return false;
    const tests = [
        'video/mp4; codecs="hev1.1.6.L93.B0"',
        'video/mp4; codecs="hvc1.1.6.L93.B0"',
        'video/mp4; codecs="hevc"'
    ];
    return tests.some(mime => hlsVideo.canPlayType(mime) !== '');
}

function resetStreamPlayer() {
    if (activeHlsInstance) {
        activeHlsInstance.destroy();
        activeHlsInstance = null;
    }
    if (hlsVideo) {
        hlsVideo.pause();
        hlsVideo.removeAttribute('src');
        hlsVideo.load();
    }
    currentStreamLabel = 'KEIN STREAM AKTIV';
    refreshStreamTicker();
}

function playStreamUrl(url, title = '') {
    if (!hlsVideo || !url) return;
    resetStreamPlayer();
    currentStreamLabel = title || url;
    refreshStreamTicker();

    const lower = url.toLowerCase();
    const isHls = lower.includes('.m3u8') || lower.includes('m3u8');
    const mentionsHevc = lower.includes('hevc') || lower.includes('h265') || lower.includes('h.265') || title.toLowerCase().includes('hevc');

    if (mentionsHevc && !supportsHevcInBrowser()) {
        setStreamStatus('⚠️ Hinweis: HEVC/H.265 wird von diesem Browser-Codec eventuell nicht nativ dekodiert – versuche trotzdem zu starten...', true);
    } else {
        setStreamStatus(`▶️ Lade Stream: ${currentStreamLabel}`);
    }

    if (isHls && typeof Hls !== 'undefined' && Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true });
        activeHlsInstance = hls;
        hls.loadSource(url);
        hls.attachMedia(hlsVideo);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
            hlsVideo.play().catch(() => {});
            setStreamStatus(`📡 HLS-Stream aktiv: ${currentStreamLabel}`);
            refreshStreamTicker();
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
            if (data && data.fatal) {
                setStreamStatus(`❌ Stream-Fehler (${data.details || 'Netzwerk/CORS/Token'}): ${url}`, true);
                refreshStreamTicker();
            }
        });
    } else {
        hlsVideo.src = url;
        hlsVideo.load();
        hlsVideo.play().then(() => {
            setStreamStatus(`🎬 Stream aktiv: ${currentStreamLabel}`);
            refreshStreamTicker();
        }).catch(() => {
            setStreamStatus(`⚠️ Stream konnte nicht direkt abgespielt werden (Format/Codec oder Server/CORS prüfen): ${url}`, true);
            refreshStreamTicker();
        });
    }
}

function parseM3uContent(content) {
    const lines = content.split(/\r?\n/);
    const channels = [];
    let pendingName = '';

    for (let rawLine of lines) {
        const line = rawLine.trim();
        if (!line) continue;

        if (line.startsWith('#EXTINF:')) {
            const commaIdx = line.indexOf(',');
            pendingName = commaIdx !== -1 ? line.slice(commaIdx + 1).trim() : line.replace('#EXTINF:', '').trim();
        } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
            channels.push({
                name: pendingName || `Sender ${channels.length + 1}`,
                url: line
            });
            pendingName = '';
        }
    }
    return channels;
}

function renderChannelList() {
    if (!channelListUI) return;
    channelListUI.innerHTML = '';

    parsedChannels.forEach((ch, idx) => {
        const li = document.createElement('li');
        li.style.cursor = 'pointer';
        li.style.color = idx === activeChannelIndex ? '#ff4444' : '#00ffcc';
        li.style.fontWeight = idx === activeChannelIndex ? 'bold' : 'normal';
        li.innerHTML = `📺 <strong>${ch.name}</strong> <span style="opacity:0.75; font-size:12px;">(${ch.url})</span>`;

        li.addEventListener('click', () => {
            activeChannelIndex = idx;
            if (hlsUrlInput) hlsUrlInput.value = ch.url;
            renderChannelList();
            playStreamUrl(ch.url, ch.name);
        });

        channelListUI.appendChild(li);
    });
}

function loadChannelListFromText(text, sourceLabel = 'Liste') {
    parsedChannels = parseM3uContent(text);
    activeChannelIndex = -1;
    renderChannelList();

    if (parsedChannels.length > 0) {
        setStreamStatus(`✅ ${parsedChannels.length} Sender aus "${sourceLabel}" geladen. Klicke einen Sender an.`);
    } else {
        setStreamStatus(`⚠️ Keine gültigen http(s)-Senderlinks in "${sourceLabel}" gefunden.`, true);
    }
}

if (playHlsUrlBtn) {
    playHlsUrlBtn.addEventListener('click', () => {
        const url = hlsUrlInput ? hlsUrlInput.value.trim() : '';
        if (url) {
            activeChannelIndex = -1;
            renderChannelList();
            playStreamUrl(url);
        } else {
            setStreamStatus('Bitte gib zuerst eine Stream-URL ein.', true);
        }
    });
}

if (hlsFilePicker) {
    hlsFilePicker.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (!file) return;
        if (hlsFileName) hlsFileName.textContent = file.name;
        if (streamListTextarea) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const content = String(e.target.result || '');
                streamListTextarea.value = content;
                loadChannelListFromText(content, file.name);
            };
            reader.readAsText(file);
        }
    });
}

if (parseTextListBtn) {
    parseTextListBtn.addEventListener('click', () => {
        const text = streamListTextarea ? streamListTextarea.value : '';
        loadChannelListFromText(text, 'Textfeld');
    });
}

// ==========================================
// --- TICKER-ANZEIGE (TITEL, SENDER & ZEIT) ---
// ==========================================
const videoTickerText = document.getElementById('videoTickerText');
const streamTickerText = document.getElementById('streamTickerText');
const audioTickerText = document.getElementById('audioTickerText');

let lastTickerPayload = {
    video: '',
    stream: '',
    audio: ''
};

function formatTimecode(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    const total = Math.floor(sec);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const remSec = total % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(remSec).padStart(2, '0');
    if (hrs > 0) {
        return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
    }
    return `${mm}:${ss}`;
}

function updateTickerElement(el, key, payload) {
    if (!el || !payload || lastTickerPayload[key] === payload) return;
    lastTickerPayload[key] = payload;
    el.textContent = payload;
}

function refreshVideoTicker() {
    if (!videoElement) return;
    const track = loadedVideos[currentVideoIndex];
    const hasSource = Boolean(track || videoElement.getAttribute('src') || videoElement.currentSrc);
    const title = track
        ? track.name
        : (videoElement.currentSrc
            ? decodeURIComponent(videoElement.currentSrc.split('/').pop() || 'Video')
            : 'KEIN VIDEO GELADEN');
    const cur = formatTimecode(videoElement.currentTime);
    const dur = Number.isFinite(videoElement.duration) && videoElement.duration > 0 ? ` / ${formatTimecode(videoElement.duration)}` : '';
    const state = !hasSource ? 'BEREIT' : (videoElement.paused ? 'GELADEN / PAUSE' : 'LIVE');
    updateTickerElement(videoTickerText, 'video', `🎬 [${state}] TITEL: ${title} // ZEIT: ${cur}${dur}`);
}

function refreshStreamTicker() {
    if (!hlsVideo) return;
    const hasSource = Boolean(hlsVideo.getAttribute('src') || hlsVideo.currentSrc || activeHlsInstance);
    const cur = formatTimecode(hlsVideo.currentTime);
    const dur = Number.isFinite(hlsVideo.duration) && hlsVideo.duration > 0 ? ` / ${formatTimecode(hlsVideo.duration)}` : ' // LIVE';
    const state = !hasSource ? 'BEREIT' : (hlsVideo.paused ? 'PAUSE' : 'ON AIR');
    updateTickerElement(streamTickerText, 'stream', `📡 [${state}] SENDER/STREAM: ${currentStreamLabel} // ZEIT: ${cur}${dur}`);
}

function refreshAudioTicker() {
    if (!audioElement) return;
    const track = loadedTracks[currentAudioIndex];
    const hasSource = Boolean(track || audioElement.getAttribute('src') || audioElement.currentSrc);
    const title = track ? track.name : 'KEIN TRACK GELADEN';
    const cur = formatTimecode(audioElement.currentTime);
    const dur = Number.isFinite(audioElement.duration) && audioElement.duration > 0 ? ` / ${formatTimecode(audioElement.duration)}` : '';
    const state = !hasSource ? 'BEREIT' : (audioElement.paused ? 'GELADEN / PAUSE' : 'PLAY');
    updateTickerElement(audioTickerText, 'audio', `🎵 [${state}] TITEL: ${title} // ZEIT: ${cur}${dur}`);
}

if (videoElement) {
    ['loadstart', 'canplay', 'playing', 'play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach(ev => {
        videoElement.addEventListener(ev, refreshVideoTicker);
    });
}

if (hlsVideo) {
    ['loadstart', 'canplay', 'playing', 'play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach(ev => {
        hlsVideo.addEventListener(ev, refreshStreamTicker);
    });
}

if (audioElement) {
    ['loadstart', 'canplay', 'playing', 'play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach(ev => {
        audioElement.addEventListener(ev, refreshAudioTicker);
    });
}
