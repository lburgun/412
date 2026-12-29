// Mobile navigation drawer
const burger = document.getElementById('nav-burger');
const navLinks = document.getElementById('nav-links');

const setMenuOpen = (open) => {
  if (!burger || !navLinks) return;
  burger.setAttribute('aria-expanded', String(open));
  LANGUES_412.nomme(burger, open ? 'menuOff' : 'menuOn');
  navLinks.classList.toggle('is-open', open);
};

if (burger && navLinks) {
  burger.addEventListener('click', () => {
    const isOpen = burger.getAttribute('aria-expanded') === 'true';
    setMenuOpen(!isOpen);
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenuOpen(false);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.navbar')) setMenuOpen(false);
  });
}

// Ambient sound controller (assets/sons/Chant gregorien v3.wav)
const audio = document.getElementById('ambient-audio');
const audioControl = document.getElementById('audio-control');
const navSoundToggle = document.getElementById('nav-sound-toggle');
const volumeSlider = document.getElementById('nav-volume');

if (audio && volumeSlider) {
  audio.volume = Number(volumeSlider.value) / 100;

  // La barre de son est un pouls : il bat avec le chant, et devient plat à zéro.
  const pouls = document.getElementById('pouls');
  const trait = pouls.getContext('2d');
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cloche = (x, c, l) => Math.exp(-(((x - c) / l) ** 2));
  const battement = (x) => 0.14 * cloche(x, 0.2, 0.05) - 0.2 * cloche(x, 0.36, 0.022) + cloche(x, 0.41, 0.026)
    - 0.42 * cloche(x, 0.47, 0.026) + 0.24 * cloche(x, 0.7, 0.07);
  let avance = 0, dernier = 0, tourne = false;
  const dessinePouls = () => {
    const d = Math.min(devicePixelRatio || 1, 3);
    const l = pouls.clientWidth, h = pouls.clientHeight;
    if (!l) return;
    if (pouls.width !== Math.round(l * d)) { pouls.width = Math.round(l * d); pouls.height = Math.round(h * d); }
    const v = audio.volume, joue = !audio.paused;
    const force = v === 0 ? 0 : (0.3 + 0.7 * v) * h * 0.52;
    // Le curseur natif a une marge de la moitié de sa largeur
    const limite = 3 + (l - 6) * v;
    trait.setTransform(d, 0, 0, d, 0, 0);
    trait.clearRect(0, 0, l, h);
    trait.lineJoin = 'round';
    for (const [a, b, couleur, epais] of [[limite, l, '#453d38', 1.2], [0, limite, joue ? '#d8cfc1' : '#8f877d', 1.6]]) {
      trait.save();
      trait.beginPath();
      trait.rect(a, 0, b - a, h);
      trait.clip();
      trait.beginPath();
      for (let x = 0; x <= l; x += 0.5) {
        const p = (x + avance) / 34;
        trait.lineTo(x, h * 0.6 - battement(p - Math.floor(p)) * force);
      }
      trait.strokeStyle = couleur;
      trait.lineWidth = epais;
      trait.stroke();
      trait.restore();
    }
  };
  const anime = (ms) => {
    if (audio.paused || calme) { tourne = false; return; }
    requestAnimationFrame(anime);
    if (ms - dernier < 32) return;
    avance += Math.min(100, ms - dernier) * 0.03;
    dernier = ms;
    dessinePouls();
  };
  const lancePouls = () => { if (!tourne) { tourne = true; requestAnimationFrame(anime); } };
  addEventListener('resize', () => dessinePouls());

  const syncAudioUI = () => {
    const isPlaying = !audio.paused;
    const volPercent = Math.round(audio.volume * 100);
    const isMuted = volPercent === 0;

    volumeSlider.value = String(volPercent);
    dessinePouls();

    if (audioControl) {
      audioControl.classList.toggle('is-playing', isPlaying);
      audioControl.classList.toggle('is-muted', isMuted);
    }

    if (navSoundToggle) {
      navSoundToggle.setAttribute('aria-pressed', String(isPlaying));
      LANGUES_412.nomme(navSoundToggle, isPlaying ? 'sonOff' : 'sonOn');
    }
  };

  const toggleAudio = () => {
    if (audio.paused) {
      if (audio.volume === 0) {
        audio.volume = 0.5;
      }
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  };

  navSoundToggle?.addEventListener('click', toggleAudio);

  volumeSlider.addEventListener('input', (e) => {
    audio.volume = Number(e.target.value) / 100;
    syncAudioUI();
  });


  audio.addEventListener('play', syncAudioUI);
  audio.addEventListener('play', lancePouls);
  audio.addEventListener('pause', syncAudioUI);
  audio.addEventListener('volumechange', syncAudioUI);

  syncAudioUI();
}
