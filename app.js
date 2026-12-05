// Autoplay Steuerung
let isVideoAutoplay = true;

function toggleVideoAutoplay() {
    isVideoAutoplay = !isVideoAutoplay;
    const btn = document.getElementById('toggleVideoAutoplayBtn');
    if (btn) btn.innerText = `🔄 Video Autoplay: ${isVideoAutoplay ? 'AN' : 'AUS'}`;
}

// Impressum Modal ohne Video-Stopp
function openImpressumModal() {
    const modal = document.getElementById('impressumModal');
    if (modal) modal.style.display = 'block';
}

function closeImpressumModal() {
    const modal = document.getElementById('impressumModal');
    if (modal) modal.style.display = 'none';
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

// --- VIDEO PLAYLIST SPEICHER-FUNKTION (LOCAL STORAGE) ---
function savePlaylist() {
    const input = document.getElementById('trackinput');
    if (!input) return;
    const playlistName = input.value.trim();
    if (!playlistName) return;

    let savedPlaylists = JSON.parse(localStorage.getItem('myVideoPlaylists')) || [];

    const newPlaylist = {
        name: playlistName,
        videos: loadedVideos.map(v => v.name)
    };

    savedPlaylists.push(newPlaylist);
    localStorage.setItem('myVideoPlaylists', JSON.stringify(savedPlaylists));

    input.value = '';
    loadPlaylistManager();

    alert(
        `Video-Playlist "${playlistName}" erfolgreich gespeichert!\n\n` +
        "1. Klicke einfach auf den Namen deiner Playlist im 'Video Playlist Manager', um die Playlist zu aktivieren.\n" +
        "2. Über das Papierkorb-Symbol ganz rechts kannst du die Playlist jederzeit wieder löschen.\n" +
        "3. Sollten Video-Dateien fehlen, wähle sie vorher über 'Dateien auswählen' aus."
    );
}

function deletePlaylist(index) {
    let savedPlaylists = JSON.parse(localStorage.getItem('myVideoPlaylists')) || [];
    const name = typeof savedPlaylists[index] === 'string' ? savedPlaylists[index] : savedPlaylists[index].name;

    if (confirm(`Möchtest du die Video-Playlist "${name}" wirklich löschen?`)) {
        savedPlaylists.splice(index, 1);
        localStorage.setItem('myVideoPlaylists', JSON.stringify(savedPlaylists));
        loadPlaylistManager();
    }
}

function loadPlaylistManager() {
    const listContainer = document.getElementById('playlistContainer');
    if (!listContainer) return;
    listContainer.innerHTML = '';
    let savedPlaylists = JSON.parse(localStorage.getItem('myVideoPlaylists')) || [];

    savedPlaylists.forEach((item, index) => {
        let li = document.createElement('li');
        li.style.display = 'flex';
        li.style.justifyContent = 'space-between';
        li.style.alignItems = 'center';
        li.style.marginBottom = '5px';

        const name = typeof item === 'string' ? item : item.name;

        let nameSpan = document.createElement('span');
        nameSpan.innerText = `🎬 ${name}`;
        nameSpan.style.cursor = 'pointer';
        nameSpan.style.color = '#00ffcc';

        nameSpan.addEventListener('click', () => {
            if (loadedVideos.length > 0) {
                playVideoTrack(0);
                alert(`Video-Playlist "${name}" geladen und wird gestartet!`);
            } else {
                alert(`Bitte lade zuerst deine Video-Dateien über "Dateien auswählen" hoch, um die Playlist "${name}" abzuspielen.`);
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

// --- VIDEOS AUS DEM INTERNEN SPEICHER LADEN (MIT PLAYLIST UI & AUTOPLAY) ---
const videoPicker = document.getElementById('videoFilePicker');
const videoElement = document.getElementById('myVideo');
const videoPlaylistUI = document.getElementById('videoPlaylistUI');
let loadedVideos = [];
let currentVideoIndex = 0;

if (videoPicker) {
    videoPicker.addEventListener('change', (event) => {
        const files = Array.from(event.target.files || []);
        if (files.length === 0) return;

        const hadExistingVideos = loadedVideos.length > 0;
        const firstNewIndex = loadedVideos.length;

        for (let i = 0; i < files.length; i++) {
            loadedVideos.push(files[i]);
        }

        renderVideoPlaylist();

        if (!hadExistingVideos) {
            playVideoTrack(0);
        } else if (isVideoAutoplay) {
            playVideoTrack(firstNewIndex);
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

        if (index === currentVideoIndex && videoElement && videoElement.src) {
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

// ==========================================
// --- TICKER-ANZEIGE (VIDEO-TITEL & ZEIT) ---
// ==========================================
const videoTickerText = document.getElementById('videoTickerText');
let lastVideoTickerPayload = '';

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

function refreshVideoTicker() {
    if (!videoElement || !videoTickerText) return;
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
    const payload = `🎬 [${state}] TITEL: ${title} // ZEIT: ${cur}${dur}`;

    if (lastVideoTickerPayload !== payload) {
        lastVideoTickerPayload = payload;
        videoTickerText.textContent = payload;
    }
}

if (videoElement) {
    ['loadstart', 'canplay', 'playing', 'play', 'pause', 'timeupdate', 'loadedmetadata', 'ended'].forEach(ev => {
        videoElement.addEventListener(ev, refreshVideoTicker);
    });
}