const walkthrough = document.getElementById('walkthrough-video');
const sound = document.getElementById('walkthrough-sound');
const playbackStatus = document.getElementById('walkthrough-status');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Browsers can block separate caption files when the draft is opened via file://.
if (location.protocol === 'file:') {
  const captions = document.getElementById('walkthrough-preview-captions').textContent.trimStart();
  walkthrough.querySelector('track').src = URL.createObjectURL(new Blob([captions], { type: 'text/vtt' }));
}

let inView = false;
let visibleEnough = false;
let autoPaused = false;
let manuallyPaused = false;
let playingAutomatically = false;

function updateSoundLabel() {
  sound.textContent = walkthrough.muted || walkthrough.volume === 0 ? 'Enable sound' : 'Mute sound';
}

walkthrough.muted = true;
sound.hidden = false;
updateSoundLabel();
sound.addEventListener('click', () => {
  if (walkthrough.muted || walkthrough.volume === 0) {
    if (walkthrough.volume === 0) walkthrough.volume = 1;
    walkthrough.muted = false;
  } else {
    walkthrough.muted = true;
  }
  updateSoundLabel();
});
walkthrough.addEventListener('volumechange', updateSoundLabel);

function pauseAutomatically() {
  if (walkthrough.paused) return;
  autoPaused = true;
  walkthrough.pause();
}

walkthrough.addEventListener('pause', () => {
  if (!autoPaused && !walkthrough.ended) manuallyPaused = true;
  autoPaused = false;
  playingAutomatically = false;
});

walkthrough.addEventListener('playing', () => {
  playbackStatus.hidden = true;
});

function playIfEligible() {
  if (reducedMotion.matches || manuallyPaused || !walkthrough.paused || walkthrough.ended) return;
  playingAutomatically = true;
  walkthrough.play().catch(error => {
    playingAutomatically = false;
    if (!inView || error.name !== 'NotAllowedError') return;
    playbackStatus.textContent = 'Select Play in the video controls to start the walkthrough.';
    playbackStatus.hidden = false;
  });
}

function pauseIfOutOfView() {
  if (!inView && document.fullscreenElement !== walkthrough && !walkthrough.webkitDisplayingFullscreen) {
    pauseAutomatically();
  }
}

if ('IntersectionObserver' in window) {
  const playThreshold = 0.15;
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio > 0;
    const justEntered = !visibleEnough && entry.intersectionRatio >= playThreshold;
    visibleEnough = entry.intersectionRatio >= playThreshold;
    pauseIfOutOfView();
    if (justEntered) playIfEligible();
  }, { threshold: [0, playThreshold] });
  visibility.observe(walkthrough);
  document.addEventListener('fullscreenchange', pauseIfOutOfView);
  walkthrough.addEventListener('webkitendfullscreen', pauseIfOutOfView);
}

reducedMotion.addEventListener?.('change', () => {
  if (reducedMotion.matches && playingAutomatically) pauseAutomatically();
  if (!reducedMotion.matches && visibleEnough) playIfEligible();
});
