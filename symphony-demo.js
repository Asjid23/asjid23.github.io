const tracks = [
  { id: 'night-transit', title: 'Night Transit', style: 'Downtempo' },
  { id: 'paper-skies', title: 'Paper Skies', style: 'Lo-fi instrumental' },
  { id: 'soft-circuit', title: 'Soft Circuit', style: 'Electronic' },
];
const audio = document.querySelector('#audio');
const seek = document.querySelector('#seek');
const play = document.querySelector('#play');
const shuffle = document.querySelector('#shuffle');
const repeat = document.querySelector('#repeat');
const libraryButtons = [...document.querySelectorAll('[data-library]')];
const likeCurrent = document.querySelector('#like-current');
const playlistDialog = document.querySelector('#playlist-dialog');
const library = document.querySelector('#tracks');
const feedback = document.querySelector('#playback-status');
const storageKey = 'asjid-symphony-favorites';
const playlistsKey = 'asjid-symphony-playlists';
let active = 0;
let selectedLibrary = 'mix';
let pendingTrack = '';
const favorites = new Set(readSaved(storageKey, []));
const playlists = readSaved(playlistsKey, {});

function readSaved(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch { /* Favorites remain usable for this visit. */ }
  return fallback;
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { feedback.textContent = 'Your changes are available for this visit only.'; }
}

function favoriteTrack(id) {
  if (!favorites.delete(id)) favorites.add(id);
  save(storageKey, [...favorites]);
  updateLibrary();
}

function formatTime(seconds) {
  const whole = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

function updateTime() {
  const ready = Number.isFinite(audio.duration) && audio.duration > 0;
  seek.disabled = !ready;
  seek.max = ready ? audio.duration : 0;
  seek.value = ready ? audio.currentTime : 0;
  seek.setAttribute('aria-valuetext', formatTime(audio.currentTime));
  document.querySelector('#elapsed').textContent = formatTime(audio.currentTime);
  document.querySelector('#duration').textContent = formatTime(audio.duration);
}

function playAudio() {
  feedback.textContent = '';
  audio.play().catch(error => {
    if (error.name !== 'AbortError') feedback.textContent = 'This track could not play. Try selecting it again.';
  });
}

function updateLibrary() {
  const membership = selectedLibrary === 'liked' ? favorites
    : selectedLibrary === 'mix' ? null : new Set(playlists[selectedLibrary] || []);
  const liked = favorites.has(tracks[active].id);
  likeCurrent.setAttribute('aria-pressed', String(liked));
  likeCurrent.textContent = liked ? '♥' : '♡';
  // Keep the focused control when a track or favorite action redraws the list.
  const focused = document.activeElement?.dataset.libraryControl;
  library.replaceChildren();
  for (const [index, track] of tracks.entries()) {
    if (membership && !membership.has(track.id)) continue;
    const row = document.createElement('li');
    row.className = 'track';
    const choose = document.createElement('button');
    choose.type = 'button';
    choose.dataset.trackButton = '';
    choose.dataset.libraryControl = 'play-' + track.id;
    choose.setAttribute('aria-current', String(index === active));
    choose.textContent = track.title;
    choose.addEventListener('click', () => selectTrack(index, true));
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'add-to-playlist';
    add.dataset.libraryControl = 'add-' + track.id;
    add.setAttribute('aria-label', 'Add ' + track.title + ' to playlist');
    add.textContent = '+';
    add.addEventListener('click', () => {
      pendingTrack = track.id;
      playlistDialog.returnValue = '';
      playlistDialog.showModal();
    });
    const favorite = document.createElement('button');
    favorite.type = 'button';
    favorite.className = 'favorite-toggle';
    favorite.dataset.libraryControl = 'favorite-' + track.id;
    favorite.setAttribute('aria-label', 'Favorite ' + track.title);
    favorite.setAttribute('aria-pressed', String(favorites.has(track.id)));
    favorite.textContent = favorites.has(track.id) ? '♥' : '♡';
    favorite.addEventListener('click', () => favoriteTrack(track.id));
    row.append(choose, add, favorite);
    library.append(row);
  }
  if (!library.children.length) {
    const empty = document.createElement('li');
    empty.className = 'empty-library';
    empty.textContent = selectedLibrary === 'liked'
      ? 'No liked songs yet. Use a heart in Mix Tape to add one.'
      : 'This playlist is empty. Use + next to a song in Mix Tape to add it.';
    library.append(empty);
  }
  if (focused) {
    const replacement = [...library.querySelectorAll('button')].find(button => button.dataset.libraryControl === focused);
    (replacement || libraryButtons.find(button => button.dataset.library === selectedLibrary)).focus();
  }
}

function selectTrack(index, start) {
  if (index !== active || audio.error) {
    active = index;
    const track = tracks[index];
    audio.src = 'assets/symphony/' + track.id + '.wav';
    document.querySelector('#track-title').textContent = track.title;
    document.querySelector('#track-style').textContent = track.style;
    updateTime();
    updateLibrary();
  }
  if (start) playAudio();
}

function nextTrack() {
  if (shuffle.getAttribute('aria-pressed') === 'true') {
    const others = tracks.map((_, index) => index).filter(index => index !== active);
    return others[Math.floor(Math.random() * others.length)];
  }
  return (active + 1) % tracks.length;
}

audio.volume = .75;
play.addEventListener('click', () => audio.paused ? playAudio() : audio.pause());
document.querySelector('#previous').addEventListener('click', () => {
  if (audio.currentTime > 3) audio.currentTime = 0;
  else selectTrack((active - 1 + tracks.length) % tracks.length, !audio.paused);
});
document.querySelector('#next').addEventListener('click', () => selectTrack(nextTrack(), !audio.paused));
seek.addEventListener('input', () => { audio.currentTime = Number(seek.value); });
document.querySelector('#volume').addEventListener('input', event => { audio.volume = Number(event.target.value); });

function toggle(button) {
  const enabled = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(enabled));
  return enabled;
}

shuffle.addEventListener('click', () => toggle(shuffle));
repeat.addEventListener('click', () => { audio.loop = toggle(repeat); });
for (const button of libraryButtons) button.addEventListener('click', () => {
  selectedLibrary = button.dataset.library;
  for (const option of libraryButtons) option.setAttribute('aria-pressed', String(option === button));
  updateLibrary();
});
likeCurrent.addEventListener('click', () => favoriteTrack(tracks[active].id));
playlistDialog.addEventListener('close', () => {
  const list = playlistDialog.returnValue;
  if (!['1', '2', '3'].includes(list) || !pendingTrack) return;
  playlists[list] = [...new Set([...(playlists[list] || []), pendingTrack])];
  feedback.textContent = 'Added to Playlist ' + list + '.';
  save(playlistsKey, playlists);
  updateLibrary();
});
for (const name of ['loadedmetadata', 'durationchange', 'timeupdate']) audio.addEventListener(name, updateTime);
function updatePlayButton(playing) {
  play.dataset.playing = String(playing);
  play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
}
audio.addEventListener('play', () => updatePlayButton(true));
audio.addEventListener('pause', () => updatePlayButton(false));
audio.addEventListener('ended', () => {
  updatePlayButton(false);
  if (active < tracks.length - 1 || shuffle.getAttribute('aria-pressed') === 'true') selectTrack(nextTrack(), true);
});
audio.addEventListener('error', () => { feedback.textContent = 'Could not load this audio file.'; });
updateTime();
updateLibrary();
