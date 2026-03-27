/* ================================================================
   AURA MUSIC PLAYER — script.js
   Features: Playlist, shuffle, repeat, keyboard shortcuts,
             progress seek, volume, local storage, toast
================================================================ */

'use strict';

/* ──────────────────────────────────────────────────────────────
   1. SONG LIBRARY
   Add your own songs here. Replace src/image with real paths.
   Royalty-free demo audio from SoundHelix.com
────────────────────────────────────────────────────────────── */
const songs = [
  {
    title  : 'Electric Dreams',
    artist : 'Neon Pulse',
    album  : 'Synthwave Vol. 1',
    src    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    image  : 'https://picsum.photos/seed/song1/400/400',
  },
  {
    title  : 'Midnight Drive',
    artist : 'Luna Echo',
    album  : 'City Lights',
    src    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    image  : 'https://picsum.photos/seed/song2/400/400',
  },
  {
    title  : 'Ocean Breeze',
    artist : 'Coastal Vibes',
    album  : 'Summer Waves',
    src    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    image  : 'https://picsum.photos/seed/song3/400/400',
  },
  {
    title  : 'Shadow Walk',
    artist : 'Dark Matter',
    album  : 'Noir Sessions',
    src    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    image  : 'https://picsum.photos/seed/song4/400/400',
  },
  {
    title  : 'Solar Flare',
    artist : 'Horizon Band',
    album  : 'Cosmic Jazz',
    src    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3',
    image  : 'https://picsum.photos/seed/song5/400/400',
  },
  {
    title  : 'Rainy Days',
    artist : 'Mellow Mind',
    album  : 'Lo-Fi Chill',
    src    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
    image  : 'https://picsum.photos/seed/song6/400/400',
  },
  {
    title  : 'Frequency',
    artist : 'Wavelength',
    album  : 'Signal & Noise',
    src    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3',
    image  : 'https://picsum.photos/seed/song7/400/400',
  },
  {
    title  : 'Golden Hour',
    artist : 'Amber Skies',
    album  : 'Dusk to Dawn',
    src    : 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
    image  : 'https://picsum.photos/seed/song8/400/400',
  },
];

/* ──────────────────────────────────────────────────────────────
   2. STATE
────────────────────────────────────────────────────────────── */
let currentIndex = 0;     // which song is playing
let isPlaying    = false;
let isShuffle    = false;
let repeatMode   = 0;     // 0 = off | 1 = repeat all | 2 = repeat one
let isMuted      = false;
let isDragging   = false; // progress bar dragging flag
let shuffleOrder = [];    // indices when shuffle is on

/* ──────────────────────────────────────────────────────────────
   3. DOM REFERENCES
────────────────────────────────────────────────────────────── */
const audio         = document.getElementById('audio-player');
const albumArt      = document.getElementById('album-art');
const songTitle     = document.getElementById('song-title');
const songArtist    = document.getElementById('song-artist');
const songAlbum     = document.getElementById('song-album');
const playBtn       = document.getElementById('play-btn');
const prevBtn       = document.getElementById('prev-btn');
const nextBtn       = document.getElementById('next-btn');
const shuffleBtn    = document.getElementById('shuffle-btn');
const repeatBtn     = document.getElementById('repeat-btn');
const progressTrack = document.getElementById('progress-track');
const progressFill  = document.getElementById('progress-fill');
const progressThumb = document.getElementById('progress-thumb');
const currentTimeEl = document.getElementById('current-time');
const totalTimeEl   = document.getElementById('total-time');
const volSlider     = document.getElementById('vol-slider');
const volFill       = document.getElementById('vol-fill');
const muteBtn       = document.getElementById('mute-btn');
const volIconSvg    = document.getElementById('vol-icon-svg');
const playlistEl    = document.getElementById('playlist-list');
const queueEl       = document.getElementById('queue-list');
const likeBtn       = document.getElementById('like-btn');
const miniTitle     = document.getElementById('mini-title');
const miniEq        = document.getElementById('mini-eq');
const vinylRing     = document.getElementById('vinyl-ring');
const toastEl       = document.getElementById('toast');
const hamburger     = document.getElementById('hamburger');
const sidebar       = document.getElementById('sidebar');
const localAudioUpload = document.getElementById('local-audio-upload');

/* ──────────────────────────────────────────────────────────────
   4. INIT — load last played from localStorage, build UI
────────────────────────────────────────────────────────────── */
function init() {
  buildPlaylist();
  buildQueue();

  // Restore last played song & volume
  const saved = loadState();
  currentIndex = saved.index ?? 0;
  audio.volume = saved.volume ?? 0.8;
  volSlider.value = Math.round(audio.volume * 100);
  volFill.style.width = volSlider.value + '%';

  loadSong(currentIndex, false); // load but don't auto-play
  updateRepeatIcon();
}

/* ──────────────────────────────────────────────────────────────
   5. BUILD SIDEBAR PLAYLIST
────────────────────────────────────────────────────────────── */
function buildPlaylist() {
  playlistEl.innerHTML = '';
  songs.forEach((song, i) => {
    const li = document.createElement('li');
    li.className = 'playlist-item';
    li.dataset.index = i;
    li.style.animationDelay = `${i * 0.04}s`;
    li.innerHTML = `
      <img class="pl-thumb" src="${song.image}" alt="${song.title}" loading="lazy" />
      <div class="pl-info">
        <div class="pl-name">${song.title}</div>
        <div class="pl-artist">${song.artist}</div>
      </div>
      <div class="pl-bars">
        <span></span><span></span><span></span>
      </div>`;
    li.addEventListener('click', () => playSongAt(i));
    playlistEl.appendChild(li);
  });
}

/* ──────────────────────────────────────────────────────────────
   6. BUILD QUEUE (bottom of main)
────────────────────────────────────────────────────────────── */
function buildQueue() {
  queueEl.innerHTML = '';
  songs.forEach((song, i) => {
    const div = document.createElement('div');
    div.className = 'queue-item';
    div.dataset.index = i;
    div.style.animationDelay = `${i * 0.05}s`;
    div.innerHTML = `
      <span class="queue-num">${i + 1}</span>
      <img class="queue-thumb" src="${song.image}" alt="${song.title}" loading="lazy" />
      <div class="queue-info">
        <div class="queue-name">${song.title}</div>
        <div class="queue-artist">${song.artist}</div>
      </div>
      <span class="queue-dur" id="qdur-${i}">—</span>`;
    div.addEventListener('click', () => playSongAt(i));
    queueEl.appendChild(div);

    // Load metadata to display duration
    const tmpAudio = new Audio(song.src);
    tmpAudio.preload = 'metadata';
    tmpAudio.addEventListener('loadedmetadata', () => {
      const el = document.getElementById(`qdur-${i}`);
      if (el) el.textContent = formatTime(tmpAudio.duration);
    });
  });
}

/* ──────────────────────────────────────────────────────────────
   7. LOAD A SONG (sets UI metadata; doesn't auto-play)
────────────────────────────────────────────────────────────── */
function loadSong(index, andPlay = true) {
  const song = songs[index];
  if (!song) return;

  currentIndex = index;

  // Update main player UI
  albumArt.src      = song.image;
  songTitle.textContent  = song.title;
  songArtist.textContent = song.artist;
  songAlbum.textContent  = song.album;

  // Update audio source
  audio.src = song.src;
  audio.load();

  // Reset progress
  progressFill.style.width  = '0%';
  progressThumb.style.left  = '0%';
  currentTimeEl.textContent = '0:00';
  totalTimeEl.textContent   = '0:00';

  // Sidebar mini title
  miniTitle.textContent = `${song.title} — ${song.artist}`;

  // Highlight active in sidebar
  document.querySelectorAll('.playlist-item').forEach((el, i) => {
    el.classList.toggle('active', i === index);
  });
  // Highlight active in queue
  document.querySelectorAll('.queue-item').forEach((el, i) => {
    el.classList.toggle('active', i === index);
  });

  // Scroll active item into view in sidebar
  const activeItem = playlistEl.querySelector('.active');
  if (activeItem) activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // Persist state
  saveState();

  // Like button — restore liked state
  const liked = getLiked();
  likeBtn.classList.toggle('liked', liked.includes(index));

  if (andPlay) play();
}

/* ──────────────────────────────────────────────────────────────
   8. PLAY / PAUSE
────────────────────────────────────────────────────────────── */
function play() {
  audio.play().then(() => {
    isPlaying = true;
    updatePlayIcon();
    vinylRing.classList.add('spinning');
    miniEq.classList.remove('paused');
  }).catch(err => {
    console.warn('Playback error:', err);
  });
}

function pause() {
  audio.pause();
  isPlaying = false;
  updatePlayIcon();
  vinylRing.classList.remove('spinning');
  miniEq.classList.add('paused');
}

function togglePlay() {
  isPlaying ? pause() : play();
}

function updatePlayIcon() {
  const iconPlay  = playBtn.querySelector('.icon-play');
  const iconPause = playBtn.querySelector('.icon-pause');
  iconPlay.style.display  = isPlaying ? 'none'  : 'block';
  iconPause.style.display = isPlaying ? 'block' : 'none';
}

/* ──────────────────────────────────────────────────────────────
   9. SONG NAVIGATION
────────────────────────────────────────────────────────────── */
function playSongAt(index) {
  loadSong(index, true);
  // On mobile, close sidebar after picking a song
  sidebar.classList.remove('open');
}

function playNext() {
  let nextIdx;
  if (isShuffle) {
    nextIdx = getShuffleNext();
  } else {
    nextIdx = (currentIndex + 1) % songs.length;
  }
  loadSong(nextIdx, isPlaying);
}

function playPrev() {
  // If more than 3 seconds in, restart current; otherwise go back
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  const prevIdx = (currentIndex - 1 + songs.length) % songs.length;
  loadSong(prevIdx, isPlaying);
}

/* ──────────────────────────────────────────────────────────────
   10. SHUFFLE
────────────────────────────────────────────────────────────── */
function generateShuffleOrder() {
  shuffleOrder = songs.map((_, i) => i).filter(i => i !== currentIndex);
  // Fisher-Yates shuffle
  for (let i = shuffleOrder.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffleOrder[i], shuffleOrder[j]] = [shuffleOrder[j], shuffleOrder[i]];
  }
  shuffleOrder.push(currentIndex); // current goes last so we don't re-play immediately
}

function getShuffleNext() {
  if (!shuffleOrder.length) generateShuffleOrder();
  return shuffleOrder.shift() ?? 0;
}

function toggleShuffle() {
  isShuffle = !isShuffle;
  shuffleBtn.classList.toggle('active', isShuffle);
  if (isShuffle) generateShuffleOrder();
  showToast(isShuffle ? '🔀 Shuffle On' : 'Shuffle Off');
}

/* ──────────────────────────────────────────────────────────────
   11. REPEAT  (0=off, 1=repeat all, 2=repeat one)
────────────────────────────────────────────────────────────── */
const repeatIcons = [
  /* off */ `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>`,
  /* all */ `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/></svg>`,
  /* one */ `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/><text x="10" y="14" font-size="8" fill="currentColor" stroke="none">1</text></svg>`,
];
const repeatLabels = ['Repeat Off', '🔁 Repeat All', '🔂 Repeat One'];

function toggleRepeat() {
  repeatMode = (repeatMode + 1) % 3;
  updateRepeatIcon();
  showToast(repeatLabels[repeatMode]);
}

function updateRepeatIcon() {
  repeatBtn.innerHTML = repeatIcons[repeatMode];
  repeatBtn.classList.toggle('active',        repeatMode === 1);
  repeatBtn.classList.toggle('active-repeat', repeatMode === 2);
}

/* ──────────────────────────────────────────────────────────────
   12. AUDIO EVENTS
────────────────────────────────────────────────────────────── */
// Update progress bar as song plays
audio.addEventListener('timeupdate', () => {
  if (isDragging || !audio.duration) return;
  const pct = (audio.currentTime / audio.duration) * 100;
  progressFill.style.width = pct + '%';
  progressThumb.style.left = pct + '%';
  currentTimeEl.textContent = formatTime(audio.currentTime);
});

// Set total duration when metadata loads
audio.addEventListener('loadedmetadata', () => {
  totalTimeEl.textContent = formatTime(audio.duration);
});

// Auto-next when song ends
audio.addEventListener('ended', () => {
  if (repeatMode === 2) {
    // Repeat one
    audio.currentTime = 0;
    play();
  } else if (repeatMode === 1 || currentIndex < songs.length - 1 || isShuffle) {
    playNext();
  } else {
    // End of playlist, no repeat
    isPlaying = false;
    updatePlayIcon();
    vinylRing.classList.remove('spinning');
    miniEq.classList.add('paused');
  }
});

/* ──────────────────────────────────────────────────────────────
   13. PROGRESS BAR — click & drag to seek
────────────────────────────────────────────────────────────── */
function seekTo(e) {
  const rect = progressTrack.getBoundingClientRect();
  const x    = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
  const pct  = x / rect.width;
  audio.currentTime = pct * audio.duration;
  progressFill.style.width = (pct * 100) + '%';
  progressThumb.style.left = (pct * 100) + '%';
  currentTimeEl.textContent = formatTime(audio.currentTime);
}

progressTrack.addEventListener('mousedown', e => {
  isDragging = true;
  seekTo(e);
});
document.addEventListener('mousemove', e => { if (isDragging) seekTo(e); });
document.addEventListener('mouseup',   () => { isDragging = false; });

// Touch support for progress bar
progressTrack.addEventListener('touchstart', e => {
  isDragging = true;
  seekTo(e.touches[0]);
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (isDragging) seekTo(e.touches[0]);
}, { passive: true });
document.addEventListener('touchend', () => { isDragging = false; });

/* ──────────────────────────────────────────────────────────────
   14. VOLUME CONTROL
────────────────────────────────────────────────────────────── */
volSlider.addEventListener('input', () => {
  const val = volSlider.value / 100;
  audio.volume = val;
  audio.muted  = val === 0;
  isMuted      = val === 0;
  volFill.style.width = volSlider.value + '%';
  updateVolIcon(val);
  saveState();
});

muteBtn.addEventListener('click', () => {
  isMuted      = !isMuted;
  audio.muted  = isMuted;
  if (isMuted) {
    volFill.style.width = '0%';
    updateVolIcon(0);
  } else {
    volFill.style.width = volSlider.value + '%';
    updateVolIcon(volSlider.value / 100);
  }
});

// Update volume icon SVG based on level
function updateVolIcon(val) {
  let paths = '';
  if (val === 0) {
    paths = `<path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15" stroke="currentColor" stroke-width="2"/><line x1="17" y1="9" x2="23" y2="15" stroke="currentColor" stroke-width="2"/>`;
  } else if (val < 0.5) {
    paths = `<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07"/>`;
  } else {
    paths = `<path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 010 7.07M19.07 4.93a10 10 0 010 14.14"/>`;
  }
  volIconSvg.innerHTML = paths;
}

/* ──────────────────────────────────────────────────────────────
   15. LIKE BUTTON
────────────────────────────────────────────────────────────── */
likeBtn.addEventListener('click', () => {
  const liked = getLiked();
  const idx   = liked.indexOf(currentIndex);
  if (idx === -1) {
    liked.push(currentIndex);
    likeBtn.classList.add('liked');
    showToast('❤️ Added to Liked Songs');
  } else {
    liked.splice(idx, 1);
    likeBtn.classList.remove('liked');
    showToast('Removed from Liked Songs');
  }
  localStorage.setItem('aura_liked', JSON.stringify(liked));
});

function getLiked() {
  try { return JSON.parse(localStorage.getItem('aura_liked') || '[]'); }
  catch { return []; }
}

/* ──────────────────────────────────────────────────────────────
   16. BUTTON EVENT LISTENERS
────────────────────────────────────────────────────────────── */
playBtn  .addEventListener('click', togglePlay);
nextBtn  .addEventListener('click', playNext);
prevBtn  .addEventListener('click', playPrev);
shuffleBtn.addEventListener('click', toggleShuffle);
repeatBtn .addEventListener('click', toggleRepeat);

/* ──────────────────────────────────────────────────────────────
   17. KEYBOARD SHORTCUTS
────────────────────────────────────────────────────────────── */
document.addEventListener('keydown', e => {
  // Ignore if typing in an input
  if (e.target.matches('input, textarea')) return;

  switch (e.code) {
    case 'Space':
      e.preventDefault();
      togglePlay();
      break;
    case 'ArrowRight':
      e.preventDefault();
      playNext();
      break;
    case 'ArrowLeft':
      e.preventDefault();
      playPrev();
      break;
    case 'KeyS':
      toggleShuffle();
      break;
    case 'KeyR':
      toggleRepeat();
      break;
    case 'KeyM':
      muteBtn.click();
      break;
    case 'ArrowUp':
      e.preventDefault();
      volSlider.value = Math.min(100, +volSlider.value + 5);
      volSlider.dispatchEvent(new Event('input'));
      break;
    case 'ArrowDown':
      e.preventDefault();
      volSlider.value = Math.max(0, +volSlider.value - 5);
      volSlider.dispatchEvent(new Event('input'));
      break;
  }
});

/* ──────────────────────────────────────────────────────────────
   18. MOBILE SIDEBAR TOGGLE
────────────────────────────────────────────────────────────── */
hamburger.addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

/* ──────────────────────────────────────────────────────────────
   19. LOCAL STORAGE (persist index + volume)
────────────────────────────────────────────────────────────── */
function saveState() {
  localStorage.setItem('aura_state', JSON.stringify({
    index  : currentIndex,
    volume : audio.volume,
  }));
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem('aura_state') || '{}');
  } catch { return {}; }
}

/* ──────────────────────────────────────────────────────────────
   20. TOAST NOTIFICATION
────────────────────────────────────────────────────────────── */
let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

/* ──────────────────────────────────────────────────────────────
   21. UTILITY: format seconds → M:SS
────────────────────────────────────────────────────────────── */
function formatTime(secs) {
  if (!secs || isNaN(secs)) return '0:00';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

/* ──────────────────────────────────────────────────────────────
   22. KEYBOARD SHORTCUT HINTS (shown once on load)
────────────────────────────────────────────────────────────── */
window.addEventListener('load', () => {
  setTimeout(() => showToast('⌨️  Space=Play  ←→=Skip  S=Shuffle  R=Repeat'), 1200);
});

/* ──────────────────────────────────────────────────────────────
   23. LOCAL AUDIO UPLOAD
────────────────────────────────────────────────────────────── */
localAudioUpload.addEventListener('change', (e) => {
  const files = e.target.files;
  if (!files || files.length === 0) return;

  Array.from(files).forEach(file => {
    const src = URL.createObjectURL(file);
    let title = file.name.replace(/\.[^/.]+$/, ""); // Default to filename
    let artist = 'Unknown Artist';
    let album = 'Local Audio';
    // Cool gradient default image
    let image = `https://picsum.photos/seed/${Math.random().toString(36).substring(7)}/400/400`;
    
    // Try to parse ID3 tags
    if (window.jsmediatags) {
      window.jsmediatags.read(file, {
        onSuccess: function(tag) {
          const tags = tag.tags;
          if (tags.title) title = tags.title;
          if (tags.artist) artist = tags.artist;
          if (tags.album) album = tags.album;
          if (tags.picture) {
            const { data, format } = tags.picture;
            const blob = new Blob([new Uint8Array(data)], { type: format });
            image = URL.createObjectURL(blob);
          }
          addLocalSongAndRefresh(title, artist, album, src, image);
        },
        onError: function(error) {
          console.warn("Error reading ID3 tags:", error);
          addLocalSongAndRefresh(title, artist, album, src, image);
        }
      });
    } else {
      addLocalSongAndRefresh(title, artist, album, src, image);
    }
  });

  // Clear input to allow re-uploading the same file if needed
  e.target.value = '';
});

function addLocalSongAndRefresh(title, artist, album, src, image) {
  songs.push({ title, artist, album, src, image });
  buildPlaylist();
  buildQueue();
  showToast(`🎵 Added: ${title}`);
}

/* ──────────────────────────────────────────────────────────────
   23. START THE APP
────────────────────────────────────────────────────────────── */
init();