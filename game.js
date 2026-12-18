/* ==========================================================================
   SANTA'S TOY FACTORY — Complete Game Logic (game.js)
   5 Interactive English-Learning Minigames for 6-Year-Old Children
   ========================================================================== */

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. GAME DATA (EXCLUSIVELY THE 13 UPLOADED PNG IMAGES)
     ------------------------------------------------------------------------ */
  const TOYS = [
    { id: 'tree',     word: 'CHRISTMAS TREE', article: 'a Christmas tree', img: 'tree.png',     audioKey: 'christmas-tree' },
    { id: 'star',     word: 'STAR',           article: 'a star',           img: 'star.png' },
    { id: 'bell',     word: 'BELL',           article: 'a bell',           img: 'bell.png' },
    { id: 'gift',     word: 'GIFT',           article: 'a gift',           img: 'gift.png' },
    { id: 'snowman',  word: 'SNOWMAN',        article: 'a snowman',        img: 'snowman.png' },
    { id: 'reindeer', word: 'REINDEER',       article: 'a reindeer',       img: 'reindeer.png' },
    { id: 'sock',     word: 'SOCK',           article: 'a sock',           img: 'sock.png' },
    { id: 'candy',    word: 'CANDY CANE',     article: 'a candy cane',     img: 'candy.png',    audioKey: 'candy-cane' },
    { id: 'hat',      word: 'HAT',            article: 'a hat',            img: 'hat.png' },
    { id: 'sleigh',   word: 'SLEIGH',         article: 'a sleigh',         img: 'sleigh.png' }
  ];

  const PRAISES = ['Super!', 'Great!', 'Well done!', 'Fantastic!'];

  // Exact 57-second choreography synced to vocal onset in "Move with Santa.mp3"
  const ACTION_SONG_PHASES = [
    { id: 'intro',  start: 0.0,  end: 11.4, text: "MERRY CHRISTMAS! LET'S GO!", animClass: 'anim-intro' },
    { id: 'clap',   start: 11.4, end: 20.6, text: 'CLAP YOUR HANDS!',           animClass: 'anim-clap' },
    { id: 'wave',   start: 20.6, end: 30.0, text: 'WAVE YOUR ARMS!',            animClass: 'anim-wave' },
    { id: 'jump',   start: 30.0, end: 37.8, text: 'JUMP UP HIGH!',              animClass: 'anim-jump' },
    { id: 'spin',   start: 37.8, end: 47.2, text: 'TURN AROUND!',               animClass: 'anim-spin' },
    { id: 'finale', start: 47.2, end: 57.5, text: 'GREAT JOB! MERRY CHRISTMAS!', animClass: 'anim-finale' }
  ];

  /* ------------------------------------------------------------------------
     2. DOM REFERENCES & GLOBAL STATE
     ------------------------------------------------------------------------ */
  const appEl = document.getElementById('app');
  const stageCenter = document.getElementById('stage-center');
  const hudCenter = document.getElementById('hud-center');
  const btnHome = document.getElementById('btn-home');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const fullscreenIcon = document.getElementById('fullscreen-icon');
  const btnMute = document.getElementById('btn-mute');
  const muteIcon = document.getElementById('mute-icon');

  const santaImg = document.getElementById('santa-img');
  const elfImg = document.getElementById('elf-img');
  const santaBubble = document.getElementById('santa-bubble');
  const elfBubble = document.getElementById('elf-bubble');

  const discoOverlay = document.getElementById('disco-overlay');
  const freezeOverlay = document.getElementById('freeze-overlay');
  const flyLayer = document.getElementById('fly-layer');

  const victoryModal = document.getElementById('victory-modal');
  const victoryTitle = document.getElementById('victory-title');
  const victorySubtitle = document.getElementById('victory-subtitle');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const btnVictoryHome = document.getElementById('btn-victory-home');

  const state = {
    mode: 'menu',          // 'menu' | 'learn' | 'find' | 'memory' | 'shadows' | 'freeze'
    muted: false,
    sessionId: 0,          // incremented on every mode switch to cancel stale async flows
    pinnedSantaText: null, // keeps Santa's prompt visible in Find the Toy
    cleanupFn: null,
    onVictoryReplay: null,
    lastMemoryOrder: '',   // guarantees every Memory game has a visibly new layout
    activeSongAudio: null, // reference to Move with Santa.mp3 HTMLAudioElement
    homeWelcomePlayed: false
  };

  /* ------------------------------------------------------------------------
     3. UTILITY HELPERS
     ------------------------------------------------------------------------ */
  // Pure Fisher-Yates unbiased shuffle
  function fisherYatesShuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function shuffle(arr) {
    return fisherYatesShuffle(arr);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem < 10 ? '0' : ''}${rem}`;
  }

  function spokenToyWord(toy) {
    // Always lowercase, toy name without article (e.g. "hat", "christmas tree", "candy cane")
    return toy.word.toLowerCase();
  }

  function toyMp3Key(toy) {
    // Uses dedicated audioKey when full toy name differs from legacy id/filename
    return toy.audioKey || toy.id;
  }

  function randomPraise() {
    return PRAISES[Math.floor(Math.random() * PRAISES.length)];
  }

  function triggerAnimClass(el, className, durationMs = 850) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth; // reflow to restart CSS keyframe
    el.classList.add(className);
    clearTimeout(el._animTimer);
    el._animTimer = setTimeout(() => {
      el.classList.remove(className);
    }, durationMs);
  }

  /* ------------------------------------------------------------------------
     4. SNOWFALL CANVAS (SOFT FALLING SNOWFLAKES, POINTER-EVENTS: NONE)
     ------------------------------------------------------------------------ */
  function initSnowCanvas() {
    const canvas = document.getElementById('snow-canvas');
    const ctx = canvas.getContext('2d');
    let flakes = [];
    let w = 0;
    let h = 0;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(72, Math.max(32, Math.floor(w / 24)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.8 + Math.random() * 3.6,
        vy: 0.42 + Math.random() * 0.95,
        vx: (Math.random() - 0.5) * 0.45,
        wobble: Math.random() * Math.PI * 2,
        wobbleSpeed: 0.012 + Math.random() * 0.02,
        alpha: 0.35 + Math.random() * 0.5
      }));
    }

    resize();
    window.addEventListener('resize', resize);

    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.wobble += f.wobbleSpeed;
        f.x += f.vx + Math.sin(f.wobble) * 0.35;
        f.y += f.vy;
        if (f.y > h + 8) {
          f.y = -8;
          f.x = Math.random() * w;
        }
        if (f.x < -10) f.x = w + 10;
        if (f.x > w + 10) f.x = -10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     5. GOLDEN CONFETTI PARTICLE SYSTEM
     ------------------------------------------------------------------------ */
  const confetti = {
    canvas: null,
    ctx: null,
    particles: [],
    running: false
  };

  function initConfettiCanvas() {
    confetti.canvas = document.getElementById('confetti-canvas');
    confetti.ctx = confetti.canvas.getContext('2d');
    const resize = () => {
      confetti.canvas.width = window.innerWidth;
      confetti.canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
  }

  function burstGoldenConfetti(count = 75, customOrigin = null) {
    const w = confetti.canvas.width;
    const h = confetti.canvas.height;
    const colors = ['#ffd700', '#ffea70', '#ffbe0b', '#fff5b8', '#ff9f1c', '#ffffff', '#ff595e'];

    for (let i = 0; i < count; i++) {
      let originX;
      let originY;
      if (customOrigin) {
        originX = customOrigin.x + (Math.random() - 0.5) * 40;
        originY = customOrigin.y + (Math.random() - 0.5) * 24;
      } else {
        const fromRight = i % 2 === 0;
        originX = (fromRight ? w * 0.78 : w * 0.5) + (Math.random() - 0.5) * 140;
        originY = (fromRight ? h * 0.56 : h * 0.34) + (Math.random() - 0.5) * 60;
      }
      const angle = customOrigin
        ? (Math.random() * Math.PI * 1.1) - Math.PI * 1.05
        : (Math.random() * Math.PI * 1.35) - Math.PI * 1.18;
      const speed = customOrigin ? (4 + Math.random() * 8.5) : (5 + Math.random() * 11);
      confetti.particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.5,
        size: 6 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        gravity: 0.22 + Math.random() * 0.08,
        life: 1.0,
        decay: 0.011 + Math.random() * 0.009,
        shape: Math.random() > 0.35 ? 'rect' : 'circle'
      });
    }

    if (!confetti.running) {
      confetti.running = true;
      requestAnimationFrame(tickConfetti);
    }
  }

  function tickConfetti() {
    const ctx = confetti.ctx;
    ctx.clearRect(0, 0, confetti.canvas.width, confetti.canvas.height);

    for (let i = confetti.particles.length - 1; i >= 0; i--) {
      const p = confetti.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > confetti.canvas.height + 30) {
        confetti.particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (confetti.particles.length > 0) {
      requestAnimationFrame(tickConfetti);
    } else {
      confetti.running = false;
    }
  }

  /* ------------------------------------------------------------------------
     6. SPEECH BUBBLE + CHARACTER MOVEMENT SYNCHRONIZATION
     ------------------------------------------------------------------------ */
  function clearInlineToyBubbles() {
    document.querySelectorAll('.toy-inline-bubble').forEach(el => el.remove());
    document.querySelectorAll('.toy-speaking').forEach(el => {
      el.classList.remove('speaking', 'toy-speaking');
    });
  }

  function clearAllSpeechVisuals(preservePinned = true) {
    santaImg.classList.remove('speaking');
    elfImg.classList.remove('speaking');

    if (preservePinned && state.pinnedSantaText && state.mode === 'find') {
      santaBubble.textContent = state.pinnedSantaText.toUpperCase();
      santaBubble.classList.remove('hidden');
    } else {
      santaBubble.classList.add('hidden');
    }
    elfBubble.classList.add('hidden');

    // Jingle Freeze dancers
    ['jf-santa', 'jf-elf', 'jf-snowman'].forEach(id => {
      const img = document.getElementById(id);
      if (img) img.classList.remove('speaking');
      const bub = document.getElementById(id + '-bubble');
      if (bub) bub.classList.add('hidden');
    });

    clearInlineToyBubbles();
  }

  function showInlineToySpeech(toyId, text, bubbleClass) {
    // Prefer an active/flipped tile if present, otherwise first matching toy element
    const targetImg =
      document.querySelector(`.learn-tile.active img[data-toy-img="${toyId}"]`) ||
      document.querySelector(`.mem-card.flipped img[data-toy-img="${toyId}"]`) ||
      document.querySelector(`img[data-toy-img="${toyId}"]`);

    if (!targetImg) return;
    targetImg.classList.add('speaking', 'toy-speaking');

    const tile = targetImg.closest('.learn-tile, .mem-front');
    if (tile && tile.classList.contains('learn-tile')) {
      const bubble = document.createElement('div');
      bubble.className = `toy-inline-bubble ${bubbleClass}`;
      bubble.textContent = text.toUpperCase();
      tile.appendChild(bubble);
    }
  }

  // Hook into VoiceEngine utterance lifecycle (with smart Home music ducking!)
  window.VoiceEngine.onSpeechStart = (character, displayText) => {
    window.SoundEngine.setHomeMusicDucking(true);
    clearAllSpeechVisuals(false);
    const upper = (displayText || '').toUpperCase();

    if (state.mode === 'freeze') {
      const map = { santa: 'jf-santa', elf: 'jf-elf', snowman: 'jf-snowman' };
      const id = map[character];
      if (id) {
        const img = document.getElementById(id);
        const bub = document.getElementById(id + '-bubble');
        if (img && !img.classList.contains('frozen')) {
          img.classList.add('speaking');
        }
        if (bub) {
          bub.textContent = upper;
          bub.classList.remove('hidden');
        }
      }
      return;
    }

    if (character === 'santa') {
      santaImg.classList.add('speaking');
      santaBubble.textContent = upper;
      santaBubble.classList.remove('hidden');
    } else if (character === 'elf') {
      elfImg.classList.add('speaking');
      elfBubble.textContent = upper;
      elfBubble.classList.remove('hidden');
    } else if (character === 'snowman') {
      showInlineToySpeech('snowman', upper, 'bubble-snowman');
    } else if (character === 'reindeer') {
      showInlineToySpeech('reindeer', upper, 'bubble-reindeer');
    }
  };

  window.VoiceEngine.onSpeechEnd = () => {
    window.SoundEngine.setHomeMusicDucking(false);
    clearAllSpeechVisuals(true);
  };

  /* ------------------------------------------------------------------------
     7. CELEBRATION HELPER (ELF JUMP + GOLDEN CONFETTI + RANDOM PRAISE)
     ------------------------------------------------------------------------ */
  function celebrateElf() {
    window.SoundEngine.playCorrect();
    burstGoldenConfetti(72);
    const targetElf = state.mode === 'freeze' ? document.getElementById('jf-elf') : elfImg;
    triggerAnimClass(targetElf, 'celebrate', 1500);
  }

  /* ------------------------------------------------------------------------
     8. SANTA ELEVENLABS WELCOME & EASTER EGGS (SANTA & ELF)
     ------------------------------------------------------------------------ */
  const SANTA_WELCOME_TEXT =
    'HO! HO! HO! MERRY CHRISTMAS, LITTLE FRIENDS! WELCOME TO MY TOY FACTORY! ARE YOU READY TO PLAY AND LEARN WITH ME?';

  function speakSantaWelcome({ autoplayProbe = false } = {}) {
    return window.speakAs('santa', "ho! ho! ho! merry christmas, little friends! welcome to my toy factory! are you ready to play and learn with me?", {
      bubbleText: SANTA_WELCOME_TEXT,
      mp3: 'santa-welcome.mp3',
      autoplayProbe
    });
  }

  santaImg.addEventListener('click', () => {
    window.SoundEngine.ensureContext();
    window.SoundEngine.playPop();
    triggerAnimClass(santaImg, 'easter-jump', 800);
    state.homeWelcomePlayed = true;
    speakSantaWelcome({ autoplayProbe: false });
  });

  elfImg.addEventListener('click', () => {
    window.SoundEngine.ensureContext();
    window.SoundEngine.playPop();
    triggerAnimClass(elfImg, 'easter-spin', 850);
    window.speakAs('elf', 'yay! tap the toys!', {
      bubbleText: 'YAY! TAP THE TOYS!'
    });
  });

  /* ------------------------------------------------------------------------
     9. GLOBAL NAVIGATION, MUTE & VICTORY MODAL
     ------------------------------------------------------------------------ */
  function stopCurrentMode() {
    state.sessionId++;
    state.pinnedSantaText = null;
    if (typeof state.cleanupFn === 'function') {
      state.cleanupFn();
      state.cleanupFn = null;
    }
    if (state.activeSongAudio) {
      try {
        state.activeSongAudio.pause();
        state.activeSongAudio.currentTime = 0;
      } catch (_) {}
      state.activeSongAudio = null;
    }
    window.SoundEngine.stopHomeMusic();
    window.SoundEngine.stopDanceMusic(true);
    window.VoiceEngine.cancel();
    clearAllSpeechVisuals(false);
    discoOverlay.classList.add('hidden');
    discoOverlay.classList.remove('paused');
    freezeOverlay.classList.add('hidden');
    victoryModal.classList.add('hidden');
    flyLayer.innerHTML = '';
    appEl.classList.remove('mode-freeze');
  }

  function showVictoryModal(title, subtitle, onReplay) {
    victoryTitle.textContent = title.toUpperCase();
    victorySubtitle.textContent = subtitle.toUpperCase();
    state.onVictoryReplay = onReplay;
    victoryModal.classList.remove('hidden');
    window.SoundEngine.playVictoryFanfare();
    burstGoldenConfetti(140);
    setTimeout(() => burstGoldenConfetti(90), 520);
    triggerAnimClass(santaImg, 'celebrate', 1600);
    triggerAnimClass(elfImg, 'celebrate', 1600);
  }

  btnPlayAgain.addEventListener('click', () => {
    window.SoundEngine.playPop();
    victoryModal.classList.add('hidden');
    if (typeof state.onVictoryReplay === 'function') {
      state.onVictoryReplay();
    }
  });

  btnVictoryHome.addEventListener('click', () => {
    window.SoundEngine.playPop();
    openMainMenu();
  });

  btnHome.addEventListener('click', () => {
    window.SoundEngine.ensureContext();
    window.SoundEngine.playPop();
    openMainMenu();
  });

  btnMute.addEventListener('click', () => {
    state.muted = !state.muted;
    window.SoundEngine.setMuted(state.muted);
    window.VoiceEngine.setMuted(state.muted);
    if (state.activeSongAudio) {
      state.activeSongAudio.muted = state.muted;
    }
    muteIcon.textContent = state.muted ? '🔇' : '🔊';
  });

  // Fullscreen toggle (standard + Safari/WebKit + legacy prefixes, touch & LIM friendly)
  function isFullscreenActive() {
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  }

  function isFullscreenSupported() {
    const root = document.documentElement;
    return !!(
      root &&
      (root.requestFullscreen ||
        root.webkitRequestFullscreen ||
        root.mozRequestFullScreen ||
        root.msRequestFullscreen)
    );
  }

  function syncFullscreenUI() {
    if (!btnFullscreen) return;
    const active = isFullscreenActive();
    btnFullscreen.classList.toggle('is-fullscreen', active);
    btnFullscreen.setAttribute('aria-pressed', active ? 'true' : 'false');
    btnFullscreen.setAttribute('aria-label', active ? 'Exit Fullscreen' : 'Enter Fullscreen');
    btnFullscreen.title = active ? 'Esci da schermo intero' : 'Schermo intero';
    if (fullscreenIcon) {
      fullscreenIcon.textContent = '⛶';
    }
    // Keep snow & confetti canvases synced to the new viewport on LIM / tablets
    setTimeout(() => window.dispatchEvent(new Event('resize')), 120);
  }

  function toggleFullscreen() {
    const root = document.documentElement;
    try {
      if (!isFullscreenActive()) {
        const req =
          root.requestFullscreen ||
          root.webkitRequestFullscreen ||
          root.mozRequestFullScreen ||
          root.msRequestFullscreen;
        if (req) {
          const result = req.call(root);
          if (result && typeof result.catch === 'function') {
            result.catch(() => {});
          }
        }
      } else {
        const exit =
          document.exitFullscreen ||
          document.webkitExitFullscreen ||
          document.mozCancelFullScreen ||
          document.msExitFullscreen;
        if (exit) {
          const result = exit.call(document);
          if (result && typeof result.catch === 'function') {
            result.catch(() => {});
          }
        }
      }
    } catch (_) {}
  }

  if (btnFullscreen) {
    if (!isFullscreenSupported()) {
      btnFullscreen.classList.add('hidden');
    } else {
      btnFullscreen.addEventListener('click', () => {
        window.SoundEngine.ensureContext();
        window.SoundEngine.playPop();
        toggleFullscreen();
      });
      ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(evt => {
        document.addEventListener(evt, syncFullscreenUI);
      });
      syncFullscreenUI();
    }
  }

  /* ------------------------------------------------------------------------
     10. MAIN MENU ("SANTA'S TOY FACTORY" — 18 FESTIVE 3D GIFT BOXES!)
     - 13 decorative gifts across 3 perspective rows (6 ALREADY OPEN with real
       Christmas toys peeking out! Elastic bounce + chime on click)
     - 5 glowing "Magic Gifts" in the foreground (2-step: 1st click unwraps lid
       + pops out luminous parchment scroll; 2nd click on scroll launches game!)
     ------------------------------------------------------------------------ */
  function createGiftBoxMarkup(colorClass, isMagic, peekToyImg = null) {
    return `
      <div class="gift-3d ${colorClass}">
        <div class="gift-floor-shadow" aria-hidden="true"></div>
        <div class="gift-lid" aria-hidden="true">
          <div class="gift-bow">
            <span class="bow-loop left"></span>
            <span class="bow-loop right"></span>
            <span class="bow-knot"></span>
          </div>
          <div class="gift-lid-ribbon"></div>
        </div>
        ${peekToyImg ? `<img src="${peekToyImg}" alt="" class="peek-toy" draggable="false">` : ''}
        <div class="gift-box-base" aria-hidden="true">
          <div class="gift-ribbon-v"></div>
          <div class="gift-ribbon-h"></div>
          ${isMagic ? '<div class="gift-magic-badge">★</div>' : ''}
        </div>
      </div>
    `;
  }

  function createTitleSignMarkup() {
    return `
      <div class="game-title-wrap">
        <!-- Airy Disney / 3D Cartoon Curved Typographic Logo (No heavy box, zero clipping!) -->
        <svg class="disney-logo-svg" viewBox="0 0 820 265" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="SANTA'S TOY FACTORY">
          <defs>
            <!-- Curved baseline arcs -->
            <path id="arc-santas" d="M 185,126 Q 410,66 635,126" />
            <path id="arc-factory" d="M 55,222 Q 410,162 765,222" />

            <!-- Cream-white luminous gradient for SANTA'S -->
            <linearGradient id="logo-cream" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="52%" stop-color="#fff8dc"/>
              <stop offset="100%" stop-color="#ffe082"/>
            </linearGradient>

            <!-- Rich warm 3D gold gradient for TOY FACTORY -->
            <linearGradient id="logo-gold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#fffef2"/>
              <stop offset="28%" stop-color="#fff099"/>
              <stop offset="62%" stop-color="#ffc928"/>
              <stop offset="100%" stop-color="#e88200"/>
            </linearGradient>

            <!-- 3D Plush Santa Hat & Holly Bow Gradients -->
            <radialGradient id="logo-hat-red" cx="35%" cy="30%" r="72%">
              <stop offset="0%" stop-color="#ff6b6b"/>
              <stop offset="58%" stop-color="#d91e1e"/>
              <stop offset="100%" stop-color="#7f1010"/>
            </radialGradient>
            <radialGradient id="logo-fur" cx="40%" cy="30%" r="72%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="72%" stop-color="#f1f5f9"/>
              <stop offset="100%" stop-color="#cbd5e1"/>
            </radialGradient>
            <linearGradient id="logo-holly" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#4ade80"/>
              <stop offset="58%" stop-color="#15803d"/>
              <stop offset="100%" stop-color="#0b4620"/>
            </linearGradient>
            <radialGradient id="logo-bell" cx="35%" cy="28%" r="70%">
              <stop offset="0%" stop-color="#fff9c4"/>
              <stop offset="55%" stop-color="#fbbf24"/>
              <stop offset="100%" stop-color="#a16207"/>
            </radialGradient>
          </defs>

          <!-- Centered Festive Bow + Holly + Golden Jingle Bells Floating Above the Logo Arch -->
          <g transform="translate(345, 2) scale(0.95)" aria-hidden="true">
            <!-- Holly Leaves -->
            <path d="M58,42 C32,30 14,38 8,54 C24,52 34,60 48,54 C54,50 58,46 58,42 Z" fill="url(#logo-holly)" stroke="#083619" stroke-width="2"/>
            <path d="M72,42 C98,30 116,38 122,54 C106,52 96,60 82,54 C76,50 72,46 72,42 Z" fill="url(#logo-holly)" stroke="#083619" stroke-width="2"/>
            <!-- Golden Jingle Bells -->
            <circle cx="56" cy="59" r="10.5" fill="url(#logo-bell)" stroke="#854d0e" stroke-width="1.6"/>
            <circle cx="53" cy="56" r="3" fill="rgba(255,255,255,0.65)"/>
            <circle cx="74" cy="59" r="10.5" fill="url(#logo-bell)" stroke="#854d0e" stroke-width="1.6"/>
            <circle cx="71" cy="56" r="3" fill="rgba(255,255,255,0.65)"/>
            <!-- 3D Red Satin Bow -->
            <path d="M62,38 C38,10 18,18 24,38 C30,52 48,50 62,42 Z" fill="url(#logo-hat-red)" stroke="#fca5a5" stroke-width="1.6"/>
            <path d="M68,38 C92,10 112,18 106,38 C100,52 82,50 68,42 Z" fill="url(#logo-hat-red)" stroke="#fca5a5" stroke-width="1.6"/>
            <circle cx="65" cy="40" r="9.5" fill="url(#logo-hat-red)" stroke="#fecaca" stroke-width="1.6"/>
            <!-- Glossy Red Berries -->
            <circle cx="60" cy="47" r="4.5" fill="#ff3b3b" stroke="#7f1d1d" stroke-width="1"/>
            <circle cx="70" cy="47" r="4.5" fill="#ff3b3b" stroke="#7f1d1d" stroke-width="1"/>
          </g>

          <!-- LINE 1: SANTA'S (Curved cream-white with deep crimson border + golden reflection) -->
          <text font-family="'Fredoka','Nunito','Trebuchet MS',sans-serif" font-size="66" font-weight="700" letter-spacing="5" text-anchor="middle"
                fill="#5e0d08" stroke="#5e0d08" stroke-width="14" stroke-linejoin="round" transform="translate(0, 6)">
            <textPath href="#arc-santas" startOffset="50%">SANTA'S</textPath>
          </text>
          <text font-family="'Fredoka','Nunito','Trebuchet MS',sans-serif" font-size="66" font-weight="700" letter-spacing="5" text-anchor="middle"
                fill="url(#logo-cream)" stroke="#8f1310" stroke-width="7" stroke-linejoin="round" paint-order="stroke fill">
            <textPath href="#arc-santas" startOffset="50%">SANTA'S</textPath>
          </text>

          <!-- Fluffy 3D Santa Hat Perched Jauntily on the First "S" of SANTA'S -->
          <g transform="translate(232, 34) rotate(-22)" aria-hidden="true">
            <path d="M12,42 C18,6 56,-2 78,18 C86,25 90,34 90,42 C78,36 66,34 54,34 C38,34 24,37 12,42 Z"
                  fill="url(#logo-hat-red)" stroke="#7f1010" stroke-width="2"/>
            <circle cx="91" cy="42" r="10.5" fill="url(#logo-fur)" stroke="#cbd5e1" stroke-width="1.2"/>
            <path d="M6,42 Q42,29 76,42 Q80,53 70,55 Q42,45 14,55 Q4,53 6,42 Z"
                  fill="url(#logo-fur)" stroke="#cbd5e1" stroke-width="1.2"/>
          </g>

          <!-- LINE 2: TOY FACTORY (Giant 3D Extruded Warm Gold Curved Lettering!) -->
          <text font-family="'Fredoka','Nunito','Trebuchet MS',sans-serif" font-size="94" font-weight="700" letter-spacing="4" text-anchor="middle"
                fill="#4a0c06" stroke="#4a0c06" stroke-width="18" stroke-linejoin="round" transform="translate(0, 10)">
            <textPath href="#arc-factory" startOffset="50%">TOY FACTORY</textPath>
          </text>
          <text font-family="'Fredoka','Nunito','Trebuchet MS',sans-serif" font-size="94" font-weight="700" letter-spacing="4" text-anchor="middle"
                fill="#80180e" stroke="#80180e" stroke-width="14" stroke-linejoin="round" transform="translate(0, 5)">
            <textPath href="#arc-factory" startOffset="50%">TOY FACTORY</textPath>
          </text>
          <text font-family="'Fredoka','Nunito','Trebuchet MS',sans-serif" font-size="94" font-weight="700" letter-spacing="4" text-anchor="middle"
                fill="url(#logo-gold)" stroke="#6e130b" stroke-width="7.5" stroke-linejoin="round" paint-order="stroke fill">
            <textPath href="#arc-factory" startOffset="50%">TOY FACTORY</textPath>
          </text>

          <!-- Twinkling Golden Star Sparkles Framing the Airy Logo -->
          <polygon class="logo-sparkle" points="168,86 173,99 186,104 173,109 168,122 163,109 150,104 163,99" fill="#fff7b0"/>
          <polygon class="logo-sparkle sp-b" points="656,82 661,95 674,100 661,105 656,118 651,105 638,100 651,95" fill="#fff7b0"/>
          <polygon class="logo-sparkle sp-c" points="58,194 62,204 72,208 62,212 58,222 54,212 44,208 54,204" fill="#ffe082"/>
          <polygon class="logo-sparkle" points="766,192 770,202 780,206 770,210 766,220 762,210 752,206 762,202" fill="#ffe082"/>
        </svg>

        <div class="game-subtitle">UNWRAP A MAGIC GIFT TO PLAY!</div>
      </div>
    `;
  }

  function renderDecoGift(d, idx) {
    const openCls = d.peek ? 'deco-open' : '';
    const hideSmCls = d.hideSm ? 'deco-hide-sm' : '';
    const style = `--x:${d.x}%; --y:${d.y}%; --z:${d.z}; --tilt:${d.tilt || 0}deg;`;
    return `
      <button class="scattered-item deco-gift ${d.size} ${openCls} ${hideSmCls}" style="${style}" data-deco="${idx}" type="button" aria-label="${d.label}">
        ${createGiftBoxMarkup(d.color, false, d.peek || null)}
      </button>
    `;
  }

  function openMainMenu() {
    stopCurrentMode();
    state.mode = 'menu';
    btnHome.classList.add('hidden');
    hudCenter.innerHTML = '';

    // Organic, movie-style scattered decorative gifts grounded solidly ON THE WOODEN FLOOR:
    // 6 OPEN gifts with generous breathing room around peeking toys + 6 closed accents!
    const scatteredDecoGifts = [
      // 6 OPEN Decorative Boxes with Peeking Toys (grounded on wooden floor, clear lids & toys!)
      { x: 17, y: 44, z: 4,  color: 'gift-mint',    size: 'deco-size-md', label: 'Open gift with Christmas tree', peek: 'tree.png' },
      { x: 49, y: 46, z: 3,  color: 'gift-blue',    size: 'deco-size-md', label: 'Open gift with reindeer',       peek: 'reindeer.png' },
      { x: 81, y: 44, z: 4,  color: 'gift-red',     size: 'deco-size-md', label: 'Open gift with snowman',        peek: 'snowman.png' },
      { x: 7,  y: 19, z: 12, color: 'gift-blue',    size: 'deco-size-md', label: 'Open gift with bell',           peek: 'bell.png',   hideSm: true },
      { x: 92, y: 20, z: 12, color: 'gift-crimson', size: 'deco-size-md', label: 'Open gift with candy cane',     peek: 'candy.png',  hideSm: true },
      { x: 50, y: 1,  z: 18, color: 'gift-mint',    size: 'deco-size-sm', label: 'Open gift with sleigh',         peek: 'sleigh.png' },

      // 6 Closed Decorative Accent Boxes filling natural floor pockets (toward rug & workbench)
      { x: 33, y: 48, z: 2,  color: 'gift-gold',    size: 'deco-size-xs', tilt: -3, label: 'Back gold decorative gift',    hideSm: true },
      { x: 65, y: 48, z: 2,  color: 'gift-purple',  size: 'deco-size-xs', tilt:  4, label: 'Back purple decorative gift',  hideSm: true },
      { x: 4,  y: 37, z: 5,  color: 'gift-crimson', size: 'deco-size-xs', tilt: -5, label: 'Left rug crimson gift',        hideSm: true },
      { x: 94, y: 37, z: 5,  color: 'gift-green',   size: 'deco-size-xs', tilt:  5, label: 'Right workbench green gift',   hideSm: true },
      { x: 13, y: 2,  z: 15, color: 'gift-red',     size: 'deco-size-sm', tilt: -4, label: 'Front left red gift',          hideSm: true },
      { x: 87, y: 2,  z: 15, color: 'gift-gold',    size: 'deco-size-sm', tilt:  4, label: 'Front right gold gift',        hideSm: true }
    ];

    // 5 Big Glowing "Magic Gifts" scattered asymmetrically across the wooden floor!
    const scatteredMagicGifts = [
      {
        x: 24, y: 22, z: 10, edge: 'left', game: 'learn', color: 'gift-red', wiggle: 1,
        title: 'LISTEN & LEARN', sub: 'Esplora i giocattoli',
        elfSpeech: 'listen and learn!', elfBubble: 'LISTEN & LEARN!'
      },
      {
        x: 49, y: 19, z: 11, edge: 'center', game: 'find', color: 'gift-green', wiggle: 2,
        title: 'FIND THE TOY', sub: 'Caccia al giocattolo',
        elfSpeech: 'find the toy!', elfBubble: 'FIND THE TOY!'
      },
      {
        x: 74, y: 23, z: 10, edge: 'right', game: 'memory', color: 'gift-blue', wiggle: 3,
        title: 'MEMORY GAME', sub: 'Gioco delle coppie',
        elfSpeech: 'memory game!', elfBubble: 'MEMORY GAME!'
      },
      {
        x: 32, y: 2, z: 17, edge: 'left', game: 'shadows', color: 'gift-purple', wiggle: 4,
        title: 'MAGIC SHADOWS', sub: "Indovina l'ombra",
        elfSpeech: 'magic shadows!', elfBubble: 'MAGIC SHADOWS!'
      },
      {
        x: 68, y: 3, z: 17, edge: 'right', game: 'freeze', color: 'gift-gold', wiggle: 5,
        title: 'ACTION SONG: MOVE WITH SANTA!', sub: 'Balla e canta con Babbo Natale',
        elfSpeech: 'action song! move with santa!', elfBubble: 'MOVE WITH SANTA!'
      }
    ];

    const renderMagicSlot = (item) => `
      <div class="scattered-item magic-gift-slot" style="--x:${item.x}%; --y:${item.y}%; --z:${item.z};" data-game="${item.game}" data-wiggle="${item.wiggle}" data-edge="${item.edge}">
        <button class="gift-scroll" data-launch="${item.game}" type="button" aria-label="Play ${item.title}">
          <span class="gift-scroll-title">${item.title}</span>
          <span class="gift-scroll-sub">${item.sub}</span>
          <span class="gift-play-pill">PLAY ▶</span>
        </button>
        <button class="magic-gift-btn" data-unwrap="${item.game}" type="button" aria-label="Unwrap gift: ${item.title}">
          <div class="magic-aura" aria-hidden="true"></div>
          <div class="magic-sparkles" aria-hidden="true">
            <span class="m-spark sp1">✦</span>
            <span class="m-spark sp2">★</span>
            <span class="m-spark sp3">✦</span>
            <span class="m-spark sp4">★</span>
          </div>
          ${createGiftBoxMarkup(item.color, true)}
        </button>
      </div>
    `;

    stageCenter.innerHTML = `
      <div class="menu-shell">
        ${createTitleSignMarkup()}

        <div class="gifts-floor">
          ${scatteredDecoGifts.map((d, i) => renderDecoGift(d, i)).join('')}
          ${scatteredMagicGifts.map(renderMagicSlot).join('')}
        </div>
      </div>
    `;

    function launchGame(game) {
      window.SoundEngine.ensureContext();
      window.SoundEngine.playPop();
      window.VoiceEngine.cancel();
      if (game === 'learn') startListenAndLearn();
      else if (game === 'find') startFindTheToy();
      else if (game === 'memory') startMemoryGame();
      else if (game === 'shadows') startMagicShadows();
      else if (game === 'freeze') startJingleFreeze();
    }

    // Decorative gifts (closed & open-with-toys): elastic bounce + sweet Christmas bell!
    stageCenter.querySelectorAll('.deco-gift').forEach(btn => {
      btn.addEventListener('click', () => {
        window.SoundEngine.ensureContext();
        window.SoundEngine.playSleighJingle();
        triggerAnimClass(btn, 'deco-wobble', 640);
      });
    });

    // 5 Magic Gifts: 2-Step Unwrap (with Elf English voice announcement!) -> Play!
    const allMagicSlots = Array.from(stageCenter.querySelectorAll('.magic-gift-slot'));

    allMagicSlots.forEach(slot => {
      const unwrapBtn = slot.querySelector('.magic-gift-btn');
      const scrollBtn = slot.querySelector('.gift-scroll');
      const gameId = slot.dataset.game;
      const giftConfig = scatteredMagicGifts.find(g => g.game === gameId);

      // 1st Click on Magic Gift: pop open lid + sparkle burst + reveal scroll + Elf announces game title!
      unwrapBtn.addEventListener('click', () => {
        window.SoundEngine.ensureContext();
        state.homeWelcomePlayed = true;

        if (slot.classList.contains('unwrapped')) {
          window.SoundEngine.playPop();
          triggerAnimClass(scrollBtn, 'toy-pop', 450);
          if (giftConfig) {
            window.speakAs('elf', giftConfig.elfSpeech, { bubbleText: giftConfig.elfBubble });
          }
          return;
        }

        // Smoothly close any previously opened gift so focus stays super clear
        allMagicSlots.forEach(other => {
          if (other !== slot) other.classList.remove('unwrapped');
        });

        slot.classList.add('unwrapped');
        window.SoundEngine.playCorrect();

        const rect = unwrapBtn.getBoundingClientRect();
        burstGoldenConfetti(42, {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height * 0.25
        });

        if (giftConfig) {
          window.speakAs('elf', giftConfig.elfSpeech, { bubbleText: giftConfig.elfBubble });
        }
      });

      // 2nd Click on the emerged luminous scroll / title / PLAY ▶ button: launch the game!
      scrollBtn.addEventListener('click', () => {
        launchGame(gameId);
      });
    });

    // Clean Home screen with ZERO visual unlock overlays:
    // Attempt immediate autoplay of christmas-bg.mp3 at volume 0.28; if blocked
    // by browser autoplay policy, start instantaneously on the very first interaction
    // on window (pointerdown, touchstart, click, keydown, mousemove) without requiring
    // clicking Santa! Ducks smoothly to 0.04 whenever Santa or Elf speaks, then back to 0.28.
    const menuSession = state.sessionId;
    const unlockEvents = ['pointerdown', 'touchstart', 'click', 'keydown', 'mousemove'];

    const removeSilentUnlock = () => {
      unlockEvents.forEach(evt => {
        window.removeEventListener(evt, onSilentUnlock, true);
      });
    };

    function onSilentUnlock() {
      if (state.sessionId !== menuSession || state.mode !== 'menu') {
        removeSilentUnlock();
        return;
      }
      window.SoundEngine.unlockForMobile();
      window.VoiceEngine.unlockAudio();

      window.SoundEngine.startHomeMusic().then(started => {
        if (started) removeSilentUnlock();
      });
    }

    // Attempt immediate start right away
    window.SoundEngine.startHomeMusic().then(started => {
      if (state.sessionId !== menuSession || state.mode !== 'menu') return;
      if (!started) {
        unlockEvents.forEach(evt => {
          window.addEventListener(evt, onSilentUnlock, { capture: true, passive: true });
        });
      }
    });

    state.cleanupFn = () => {
      removeSilentUnlock();
      window.SoundEngine.stopHomeMusic();
    };
  }

  /* ------------------------------------------------------------------------
     11. GAME 1: LISTEN & LEARN (2x5 GRID)
     ------------------------------------------------------------------------ */
  function startListenAndLearn() {
    stopCurrentMode();
    state.mode = 'learn';
    btnHome.classList.remove('hidden');
    hudCenter.innerHTML = `<div class="hud-badge">LISTEN &amp; LEARN</div>`;

    stageCenter.innerHTML = `
      <div class="learn-shell">
        <div id="word-showcase" class="word-showcase">
          <span id="word-showcase-text" class="word-showcase-text word-showcase-hint">TAP A TOY!</span>
        </div>
        <div class="wood-panel learn-panel" id="learn-grid">
          ${TOYS.map(toy => `
            <button class="learn-tile" data-toy-id="${toy.id}" type="button" aria-label="${toy.word}">
              <img src="${toy.img}" alt="${toy.word}" data-toy-img="${toy.id}" draggable="false">
              <span class="learn-tile-name">${toy.word}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    const showcase = document.getElementById('word-showcase');
    const showcaseText = document.getElementById('word-showcase-text');
    const tiles = stageCenter.querySelectorAll('.learn-tile');

    tiles.forEach(tile => {
      tile.addEventListener('click', () => {
        window.SoundEngine.ensureContext();
        window.SoundEngine.playPop();

        const toy = TOYS.find(t => t.id === tile.dataset.toyId);
        if (!toy) return;

        tiles.forEach(t => t.classList.remove('active'));
        tile.classList.add('active');
        triggerAnimClass(tile, 'toy-pop', 560);

        showcaseText.textContent = toy.word;
        showcaseText.classList.remove('word-showcase-hint');
        triggerAnimClass(showcase, 'pop', 500);

        // Character-specific voices (single toy word only!)
        if (toy.id === 'reindeer') {
          window.speakAs('reindeer', 'reindeer', {
            bubbleText: 'REINDEER!'
          });
        } else if (toy.id === 'snowman') {
          window.speakAs('snowman', 'snowman', {
            bubbleText: 'SNOWMAN!'
          });
        } else {
          window.speakAs('santa', spokenToyWord(toy), {
            bubbleText: `${toy.word}!`
          });
        }
      });
    });

    window.speakAs('santa', 'tap a toy and listen!', {
      bubbleText: 'TAP A TOY AND LISTEN!',
      mp3: 'santa-tap-toy.mp3'
    });
  }

  /* ------------------------------------------------------------------------
     12. GAME 2: FIND THE TOY (8 STARS + 3 CARDS + GOLDEN CUP FINALE)
     ------------------------------------------------------------------------ */
  function startFindTheToy() {
    stopCurrentMode();
    state.mode = 'find';
    const mySession = state.sessionId;
    btnHome.classList.remove('hidden');

    const TOTAL_STARS = 8;
    let stars = 0;
    let locked = false;
    let targetToy = null;
    let bag = shuffle(TOYS);

    // 8-Star progress bar in Top HUD (using user's star.png!)
    hudCenter.innerHTML = `
      <div class="star-bar" id="star-bar" aria-label="Stars progress">
        ${Array.from({ length: TOTAL_STARS }, (_, i) => `
          <img src="star.png" alt="Star ${i + 1}" class="star-slot" data-star="${i}" draggable="false">
        `).join('')}
      </div>
    `;

    stageCenter.innerHTML = `
      <div class="find-shell">
        <div class="prompt-pill">
          <span id="find-prompt-text" class="prompt-text">FIND THE ...</span>
          <button id="btn-find-replay" class="megaphone-btn" type="button" aria-label="Listen again" title="Listen again">📢</button>
        </div>
        <div id="find-choices" class="choices-row"></div>
      </div>
    `;

    const promptTextEl = document.getElementById('find-prompt-text');
    const replayBtn = document.getElementById('btn-find-replay');
    const choicesEl = document.getElementById('find-choices');

    function askTarget() {
      if (!targetToy || state.sessionId !== mySession) return;
      state.pinnedSantaText = `FIND THE ${targetToy.word}!`;
      window.speakAs('santa', `find the ${spokenToyWord(targetToy)}!`, {
        bubbleText: `FIND THE ${targetToy.word}!`,
        mp3: `santa-find-${toyMp3Key(targetToy)}.mp3`
      });
    }

    replayBtn.addEventListener('click', () => {
      window.SoundEngine.ensureContext();
      window.SoundEngine.playPop();
      askTarget();
    });

    function nextRound() {
      if (state.sessionId !== mySession) return;
      locked = false;

      if (bag.length === 0) bag = shuffle(TOYS);
      targetToy = bag.pop();

      const distractors = shuffle(TOYS.filter(t => t.id !== targetToy.id)).slice(0, 2);
      const options = shuffle([targetToy, ...distractors]);

      promptTextEl.textContent = `FIND THE ${targetToy.word}!`;
      state.pinnedSantaText = `FIND THE ${targetToy.word}!`;

      choicesEl.innerHTML = options.map(toy => `
        <button class="choice-card" data-toy-id="${toy.id}" type="button" aria-label="${toy.word}">
          <img src="${toy.img}" alt="${toy.word}" draggable="false">
        </button>
      `).join('');

      choicesEl.querySelectorAll('.choice-card').forEach(card => {
        card.addEventListener('click', async () => {
          if (locked || state.sessionId !== mySession) return;
          window.SoundEngine.ensureContext();

          const pickedId = card.dataset.toyId;
          if (pickedId === targetToy.id) {
            locked = true;
            card.classList.add('correct');
            triggerAnimClass(card, 'toy-pop', 550);

            // Light up next star
            const starEl = document.querySelector(`.star-slot[data-star="${stars}"]`);
            if (starEl) starEl.classList.add('earned');
            stars++;

            celebrateElf();
            const praise = randomPraise();
            state.pinnedSantaText = null;

            const completed = await window.VoiceEngine.speakSequence([
              { who: 'elf', text: praise, bubbleText: praise.toUpperCase(), pauseAfter: 140 },
              {
                who: 'santa',
                text: `it is ${targetToy.article}!`,
                bubbleText: `IT IS ${targetToy.article.toUpperCase()}!`,
                mp3: `santa-is-${toyMp3Key(targetToy)}.mp3`,
                pauseAfter: 350
              }
            ]);

            if (!completed || state.sessionId !== mySession) return;

            if (stars >= TOTAL_STARS) {
              showVictoryModal(
                '8 STARS! YOU WIN!',
                'HO! HO! HO! GOLDEN CUP!',
                () => startFindTheToy()
              );
              window.VoiceEngine.speakSequence([
                { who: 'elf', text: 'fantastic! eight stars!', bubbleText: 'FANTASTIC! 8 STARS!', pauseAfter: 120 },
                {
                  who: 'santa',
                  text: 'ho! ho! ho! you won the golden cup!',
                  bubbleText: 'HO! HO! HO! YOU WON THE GOLDEN CUP!',
                  mp3: 'santa-win-cup.mp3'
                }
              ]);
            } else {
              nextRound();
            }
          } else {
            // Wrong choice: gentle shake + santa-try-again.mp3 followed by santa-find-${targetToy.id}.mp3
            window.SoundEngine.playWrong();
            triggerAnimClass(card, 'shake', 480);
            window.VoiceEngine.speakSequence([
              {
                who: 'santa',
                text: 'oh no, try again!',
                bubbleText: 'OH NO, TRY AGAIN!',
                mp3: 'santa-try-again.mp3',
                pauseAfter: 100
              },
              {
                who: 'santa',
                text: `find the ${spokenToyWord(targetToy)}!`,
                bubbleText: `FIND THE ${targetToy.word}!`,
                mp3: `santa-find-${toyMp3Key(targetToy)}.mp3`
              }
            ]);
          }
        });
      });

      askTarget();
    }

    nextRound();
  }

  /* ------------------------------------------------------------------------
     13. GAME 3: MEMORY GAME (3x4 = 12 CARDS, TRUE FISHER-YATES SHUFFLE)
     ------------------------------------------------------------------------ */
  function startMemoryGame() {
    stopCurrentMode();
    state.mode = 'memory';
    const mySession = state.sessionId;
    btnHome.classList.remove('hidden');

    // Always include Christmas tree & candy cane, plus 4 random toys from the remaining 8
    // Fisher-Yates shuffle the 12-card deck so every new game / Play Again has a fresh layout!
    const TOTAL_PAIRS = 6;
    const REQUIRED_MEMORY_IDS = ['tree', 'candy'];
    const requiredToys = TOYS.filter(t => REQUIRED_MEMORY_IDS.includes(t.id));
    const optionalToys = TOYS.filter(t => !REQUIRED_MEMORY_IDS.includes(t.id));
    let deck = [];
    for (let attempt = 0; attempt < 6; attempt++) {
      const extraToys = fisherYatesShuffle(optionalToys).slice(0, TOTAL_PAIRS - requiredToys.length);
      const picked = [...requiredToys, ...extraToys];
      deck = fisherYatesShuffle([...picked, ...picked]);
      const sig = deck.map(t => t.id).join(',');
      if (sig !== state.lastMemoryOrder) {
        state.lastMemoryOrder = sig;
        break;
      }
    }

    let flipped = [];
    let matchedPairs = 0;
    let boardLocked = false;
    let flipBackTimer = null;

    state.cleanupFn = () => {
      if (flipBackTimer) clearTimeout(flipBackTimer);
    };

    function updatePairsBadge() {
      hudCenter.innerHTML = `<div class="hud-badge">MEMORY: ${matchedPairs} / ${TOTAL_PAIRS}</div>`;
    }
    updatePairsBadge();

    stageCenter.innerHTML = `
      <div class="memory-shell">
        <div class="wood-panel memory-board" id="memory-board">
          ${deck.map((toy, idx) => `
            <button class="mem-card" data-idx="${idx}" data-toy-id="${toy.id}" type="button" aria-label="Memory card">
              <div class="mem-inner">
                <div class="mem-face mem-back"></div>
                <div class="mem-face mem-front">
                  <img src="${toy.img}" alt="${toy.word}" data-toy-img="${toy.id}" draggable="false">
                  <span class="mem-front-word">${toy.word}</span>
                </div>
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    `;

    function speakCardName(toy) {
      if (toy.id === 'snowman') {
        return window.speakAs('snowman', 'snowman.', { bubbleText: 'SNOWMAN!' });
      }
      if (toy.id === 'reindeer') {
        return window.speakAs('reindeer', 'reindeer.', { bubbleText: 'REINDEER!' });
      }
      return window.speakAs('santa', spokenToyWord(toy), {
        bubbleText: `${toy.word}!`
      });
    }

    stageCenter.querySelectorAll('.mem-card').forEach(card => {
      card.addEventListener('click', () => {
        if (boardLocked || state.sessionId !== mySession) return;
        if (card.classList.contains('flipped') || card.classList.contains('matched')) return;

        window.SoundEngine.ensureContext();
        window.SoundEngine.playPop();

        const toy = TOYS.find(t => t.id === card.dataset.toyId);
        card.classList.add('flipped');
        flipped.push({ card, toy });

        if (flipped.length === 1) {
          speakCardName(toy);
          return;
        }

        if (flipped.length === 2) {
          boardLocked = true;
          const [first, second] = flipped;
          const isMatch = first.toy.id === second.toy.id;

          if (isMatch) {
            first.card.classList.add('matched');
            second.card.classList.add('matched');
            matchedPairs++;
            updatePairsBadge();
            flipped = [];

            // Speak the 2nd card name, then Elf celebrates!
            const praise = randomPraise();
            const cardVoice = second.toy.id === 'snowman'
              ? 'snowman'
              : second.toy.id === 'reindeer'
                ? 'reindeer'
                : 'santa';

            window.VoiceEngine.speakSequence([
              {
                who: cardVoice,
                text: spokenToyWord(second.toy),
                bubbleText: `${second.toy.word}!`,
                pauseAfter: 120
              },
              {
                who: 'elf',
                text: praise.toLowerCase(),
                bubbleText: praise.toUpperCase(),
                before: () => celebrateElf()
              }
            ]).then(() => {
              if (state.sessionId !== mySession) return;
              boardLocked = false;
              if (matchedPairs >= TOTAL_PAIRS) {
                showVictoryModal(
                  'ALL PAIRS FOUND!',
                  'MEMORY CHAMPION!',
                  () => startMemoryGame()
                );
                window.speakAs('santa', 'ho! ho! ho! well done! you found all the toys!', {
                  bubbleText: 'HO! HO! HO! YOU FOUND ALL THE TOYS!',
                  mp3: 'santa-win-memory.mp3'
                });
              }
            });
          } else {
            speakCardName(second.toy);
            flipBackTimer = setTimeout(() => {
              if (state.sessionId !== mySession) return;
              window.SoundEngine.playWrong();
              first.card.classList.remove('flipped');
              second.card.classList.remove('flipped');
              flipped = [];
              boardLocked = false;
            }, 1150);
          }
        }
      });
    });

    window.speakAs('elf', "let's find the matching toys!", {
      bubbleText: "LET'S FIND THE MATCHING TOYS!"
    });
  }

  /* ------------------------------------------------------------------------
     14. GAME 4: MAGIC SHADOWS (FINITE 10-SYMBOL SHUFFLED QUEUE + VICTORY!)
     ------------------------------------------------------------------------ */
  function startMagicShadows() {
    stopCurrentMode();
    state.mode = 'shadows';
    const mySession = state.sessionId;
    btnHome.classList.remove('hidden');

    // Each of the 10 Christmas toys appears ONCE in random shuffled order!
    const shadowQueue = fisherYatesShuffle(TOYS);
    const totalShadows = shadowQueue.length;
    let currentIndex = 0;
    let score = 0;
    let locked = false;
    let targetToy = null;
    let nextTimer = null;

    state.cleanupFn = () => {
      if (nextTimer) clearTimeout(nextTimer);
    };

    function updateHud() {
      hudCenter.innerHTML = `<div class="hud-badge">MAGIC SHADOWS ★ ${score} / ${totalShadows}</div>`;
    }
    updateHud();

    stageCenter.innerHTML = `
      <div class="shadow-shell">
        <div style="display:flex;align-items:center;gap:14px;">
          <div id="shadow-stage" class="shadow-stage">
            <img id="shadow-img" class="shadow-img" src="" alt="Magic Shadow" draggable="false">
          </div>
          <button id="btn-shadow-replay" class="megaphone-btn" type="button" aria-label="Listen again" title="What is it?">📢</button>
        </div>
        <div id="shadow-choices" class="shadow-choices"></div>
      </div>
    `;

    const shadowStage = document.getElementById('shadow-stage');
    const shadowImg = document.getElementById('shadow-img');
    const replayBtn = document.getElementById('btn-shadow-replay');
    const choicesEl = document.getElementById('shadow-choices');

    function askWhatIsIt() {
      if (state.sessionId !== mySession) return;
      window.speakAs('elf', 'what is it?', { bubbleText: 'WHAT IS IT?' });
    }

    replayBtn.addEventListener('click', () => {
      window.SoundEngine.ensureContext();
      window.SoundEngine.playPop();
      askWhatIsIt();
    });

    function flyToShadow(sourceImgEl, targetImgEl) {
      return new Promise(resolve => {
        const srcRect = sourceImgEl.getBoundingClientRect();
        const dstRect = targetImgEl.getBoundingClientRect();

        const clone = document.createElement('img');
        clone.src = sourceImgEl.src;
        clone.className = 'flying-toy';
        clone.style.left = `${srcRect.left}px`;
        clone.style.top = `${srcRect.top}px`;
        clone.style.width = `${srcRect.width}px`;
        clone.style.height = `${srcRect.height}px`;
        clone.style.transform = 'scale(1) rotate(0deg)';
        flyLayer.appendChild(clone);

        sourceImgEl.style.opacity = '0.15';

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            clone.style.left = `${dstRect.left}px`;
            clone.style.top = `${dstRect.top}px`;
            clone.style.width = `${dstRect.width}px`;
            clone.style.height = `${dstRect.height}px`;
            clone.style.transform = 'scale(1.06) rotate(360deg)';
          });
        });

        setTimeout(() => {
          clone.remove();
          resolve();
        }, 540);
      });
    }

    function nextRound() {
      if (state.sessionId !== mySession) return;

      // All 10 unique Christmas shadows guessed -> Grand Victory Screen!
      if (currentIndex >= totalShadows) {
        showVictoryModal(
          'ALL SHADOWS FOUND!',
          'MAGIC SHADOWS CHAMPION!',
          () => startMagicShadows()
        );
        window.VoiceEngine.speakSequence([
          { who: 'elf', text: 'fantastic! you found every shadow!', bubbleText: 'FANTASTIC! ALL 10 SHADOWS!', pauseAfter: 120 },
          {
            who: 'santa',
            text: 'ho! ho! ho! merry christmas champion!',
            bubbleText: 'HO! HO! HO! MERRY CHRISTMAS!',
            mp3: 'santa-win-shadows.mp3'
          }
        ]);
        return;
      }

      locked = false;
      targetToy = shadowQueue[currentIndex++];

      const oldBadge = shadowStage.querySelector('.shadow-reveal-word');
      if (oldBadge) oldBadge.remove();

      shadowImg.classList.remove('revealed');
      shadowImg.src = targetToy.img;

      const distractors = fisherYatesShuffle(TOYS.filter(t => t.id !== targetToy.id)).slice(0, 2);
      const options = fisherYatesShuffle([targetToy, ...distractors]);

      choicesEl.innerHTML = options.map(toy => `
        <button class="choice-card" data-toy-id="${toy.id}" type="button" aria-label="${toy.word}">
          <img src="${toy.img}" alt="${toy.word}" draggable="false">
        </button>
      `).join('');

      choicesEl.querySelectorAll('.choice-card').forEach(card => {
        card.addEventListener('click', async () => {
          if (locked || state.sessionId !== mySession) return;
          window.SoundEngine.ensureContext();

          if (card.dataset.toyId === targetToy.id) {
            locked = true;
            card.classList.add('correct');
            const pickedImg = card.querySelector('img');

            await flyToShadow(pickedImg, shadowImg);
            if (state.sessionId !== mySession) return;

            shadowImg.classList.add('revealed');
            const wordBadge = document.createElement('div');
            wordBadge.className = 'shadow-reveal-word';
            wordBadge.textContent = targetToy.word;
            shadowStage.appendChild(wordBadge);

            score++;
            updateHud();
            celebrateElf();
            const praise = randomPraise();

            const completed = await window.VoiceEngine.speakSequence([
              { who: 'elf', text: praise.toLowerCase(), bubbleText: praise.toUpperCase(), pauseAfter: 140 },
              {
                who: 'santa',
                text: `it is ${targetToy.article}!`,
                bubbleText: `IT IS ${targetToy.article.toUpperCase()}!`,
                mp3: `santa-is-${toyMp3Key(targetToy)}.mp3`,
                pauseAfter: 420
              }
            ]);

            if (!completed || state.sessionId !== mySession) return;
            nextTimer = setTimeout(() => nextRound(), 320);
          } else {
            window.SoundEngine.playWrong();
            triggerAnimClass(card, 'shake', 480);
            window.speakAs('elf', 'try again! what is it?', {
              bubbleText: 'TRY AGAIN! WHAT IS IT?'
            });
          }
        });
      });

      askWhatIsIt();
    }

    nextRound();
  }

  /* ------------------------------------------------------------------------
     15. GAME 5: ACTION SONG — "MOVE WITH SANTA!" (Move with Santa.mp3)
     100% synced second-by-second with Move with Santa.mp3 (70s, 115 BPM):
       0.0 - 11.2s : MERRY CHRISTMAS! LET'S GO! (Sway & bounce 115 BPM)
      11.2 - 23.5s : CLAP YOUR HANDS! (Energetic clap + sparkles/notes)
      23.5 - 36.0s : WAVE YOUR ARMS! (Wide -12deg..+12deg wave + light trails)
      36.0 - 49.0s : JUMP UP HIGH! (-75px elastic jump + synced shadow shrink)
      49.0 - 61.5s : TURN AROUND! (360deg spins + golden starlight orbit)
      61.5 - 70.0s : GREAT JOB! MERRY CHRISTMAS! (Finale hops + confetti + Victory!)
     ------------------------------------------------------------------------ */
  function startJingleFreeze() {
    stopCurrentMode();
    state.mode = 'freeze';
    const mySession = state.sessionId;
    appEl.classList.add('mode-freeze');
    btnHome.classList.remove('hidden');
    discoOverlay.classList.remove('hidden');
    discoOverlay.classList.add('paused');
    hudCenter.innerHTML = '';

    const dancerFxMarkup = `
      <div class="dancer-fx fx-clap" aria-hidden="true">
        <span class="clap-spark s1">✨</span>
        <span class="clap-spark s2">✨</span>
        <span class="clap-spark s3">🎵</span>
        <span class="clap-spark s4">⭐</span>
      </div>
      <div class="dancer-fx fx-wave" aria-hidden="true">
        <div class="wave-arc left"></div>
        <div class="wave-arc right"></div>
      </div>
      <div class="dancer-fx fx-spin" aria-hidden="true">
        <div class="spin-ring">
          <span class="spin-star st1">⭐</span>
          <span class="spin-star st2">✨</span>
          <span class="spin-star st3">⭐</span>
        </div>
      </div>
    `;

    stageCenter.innerHTML = `
      <div class="freeze-shell">
        <div class="freeze-action-banner">
          <div id="jf-action-word" class="freeze-action-word idle">MOVE WITH SANTA!</div>
          <div class="song-progress-row">
            <div class="freeze-timer-track">
              <div id="jf-timer-fill" class="freeze-timer-fill"></div>
            </div>
            <span id="jf-time-label" class="song-time-label">0:00 / 0:57</span>
          </div>
        </div>

        <div id="dancers-row" class="dancers-row paused">
          <div class="dancer-slot">
            <div class="dancer-stage anim-idle" data-dancer="santa">
              <div class="floor-shadow" aria-hidden="true"></div>
              ${dancerFxMarkup}
              <div class="dancer-rig-wrap" id="jf-santa">
                ${window.ActionCharacters.createSantaSVG()}
              </div>
            </div>
          </div>
          <div class="dancer-slot">
            <div class="dancer-stage anim-idle" data-dancer="elf">
              <div class="floor-shadow" aria-hidden="true"></div>
              ${dancerFxMarkup}
              <div class="dancer-rig-wrap" id="jf-elf">
                ${window.ActionCharacters.createElfSVG()}
              </div>
            </div>
          </div>
          <div class="dancer-slot">
            <div class="dancer-stage anim-idle" data-dancer="snowman">
              <div class="floor-shadow" aria-hidden="true"></div>
              ${dancerFxMarkup}
              <div class="dancer-rig-wrap" id="jf-snowman">
                ${window.ActionCharacters.createSnowmanSVG()}
              </div>
            </div>
          </div>
        </div>

        <div class="freeze-controls">
          <button id="btn-jf-toggle" class="start-pause-btn" type="button">▶ PLAY</button>
        </div>
      </div>
    `;

    const actionWordEl = document.getElementById('jf-action-word');
    const timerFillEl = document.getElementById('jf-timer-fill');
    const timeLabelEl = document.getElementById('jf-time-label');
    const dancersRow = document.getElementById('dancers-row');
    const dancerStages = Array.from(stageCenter.querySelectorAll('.dancer-stage'));
    const toggleBtn = document.getElementById('btn-jf-toggle');

    // Reuse pre-unlocked HTMLAudioElement so Move with Santa.mp3 plays reliably on iOS Safari & Android!
    const audio = window.SoundEngine.songAudioEl || new Audio();
    try { audio.pause(); } catch (_) {}
    audio.src = 'Move with Santa.mp3';
    audio.currentTime = 0;
    audio.preload = 'auto';
    audio.muted = state.muted;
    state.activeSongAudio = audio;

    let currentPhaseId = null;
    let rafId = null;
    let finaleConfettiTimer = null;

    function getPhaseForTime(t) {
      for (let i = ACTION_SONG_PHASES.length - 1; i >= 0; i--) {
        if (t >= ACTION_SONG_PHASES[i].start) {
          return ACTION_SONG_PHASES[i];
        }
      }
      return ACTION_SONG_PHASES[0];
    }

    function applyPhase(phase) {
      if (!phase || currentPhaseId === phase.id) return;
      currentPhaseId = phase.id;

      actionWordEl.textContent = phase.text;
      actionWordEl.classList.remove('idle');

      dancerStages.forEach(stage => {
        stage.classList.remove('anim-idle', 'anim-intro', 'anim-clap', 'anim-wave', 'anim-jump', 'anim-spin', 'anim-finale');
        stage.classList.add(phase.animClass);
      });

      // Celebratory golden confetti burst on phase changes & continuous finale shower!
      if (phase.id === 'finale') {
        burstGoldenConfetti(110);
        if (!finaleConfettiTimer) {
          finaleConfettiTimer = setInterval(() => {
            if (state.sessionId === mySession && !audio.paused && currentPhaseId === 'finale') {
              burstGoldenConfetti(55);
            }
          }, 1500);
        }
      } else {
        if (finaleConfettiTimer) {
          clearInterval(finaleConfettiTimer);
          finaleConfettiTimer = null;
        }
        burstGoldenConfetti(28);
      }
    }

    function syncToAudio() {
      if (state.sessionId !== mySession) return;
      const duration = (audio.duration && isFinite(audio.duration)) ? audio.duration : 57;
      const t = audio.currentTime || 0;
      const pct = Math.min(100, Math.max(0, (t / duration) * 100));

      timerFillEl.style.width = `${pct.toFixed(2)}%`;
      timeLabelEl.textContent = `${formatTime(t)} / ${formatTime(duration)}`;

      if (!audio.paused || t > 0) {
        applyPhase(getPhaseForTime(t));
      }

      if (!audio.paused && !audio.ended) {
        rafId = requestAnimationFrame(syncToAudio);
      }
    }

    function setPlayingUI(isPlaying) {
      if (isPlaying) {
        toggleBtn.textContent = '⏸ PAUSE';
        toggleBtn.classList.add('is-playing');
        discoOverlay.classList.remove('paused');
        dancersRow.classList.remove('paused');
      } else {
        toggleBtn.textContent = '▶ PLAY';
        toggleBtn.classList.remove('is-playing');
        discoOverlay.classList.add('paused');
        dancersRow.classList.add('paused');
      }
    }

    function startPlayback() {
      if (state.sessionId !== mySession) return;
      audio.muted = state.muted;
      if (audio.ended) {
        audio.currentTime = 0;
        currentPhaseId = null;
      }
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(() => {
          if (state.sessionId !== mySession) {
            audio.pause();
            return;
          }
          setPlayingUI(true);
          applyPhase(getPhaseForTime(audio.currentTime || 0));
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(syncToAudio);
        }).catch(() => {
          setPlayingUI(false);
        });
      } else {
        setPlayingUI(true);
        applyPhase(getPhaseForTime(audio.currentTime || 0));
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(syncToAudio);
      }
    }

    const onLoadedMetadata = () => {
      if (state.sessionId !== mySession) return;
      const dur = (audio.duration && isFinite(audio.duration)) ? audio.duration : 57;
      timeLabelEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(dur)}`;
    };

    const onTimeUpdate = () => {
      if (state.sessionId !== mySession) return;
      const dur = (audio.duration && isFinite(audio.duration)) ? audio.duration : 57;
      const pct = Math.min(100, Math.max(0, (audio.currentTime / dur) * 100));
      timerFillEl.style.width = `${pct.toFixed(2)}%`;
      timeLabelEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(dur)}`;
      if (!audio.paused || audio.currentTime > 0) {
        applyPhase(getPhaseForTime(audio.currentTime));
      }
    };

    const onEnded = () => {
      if (state.sessionId !== mySession) return;
      cancelAnimationFrame(rafId);
      if (finaleConfettiTimer) {
        clearInterval(finaleConfettiTimer);
        finaleConfettiTimer = null;
      }
      timerFillEl.style.width = '100%';
      setPlayingUI(false);
      showVictoryModal(
        'GREAT JOB!',
        'MERRY CHRISTMAS! YOU DANCED WITH SANTA!',
        () => startJingleFreeze()
      );
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);

    toggleBtn.addEventListener('click', () => {
      window.SoundEngine.ensureContext();
      if (audio.paused) {
        startPlayback();
      } else {
        audio.pause();
        cancelAnimationFrame(rafId);
        setPlayingUI(false);
      }
    });

    state.cleanupFn = () => {
      cancelAnimationFrame(rafId);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      if (finaleConfettiTimer) {
        clearInterval(finaleConfettiTimer);
        finaleConfettiTimer = null;
      }
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch (_) {}
      discoOverlay.classList.add('hidden');
      freezeOverlay.classList.add('hidden');
    };

    // Start playing immediately when entering from the menu tap (user gesture active!)
    startPlayback();
  }

  /* ------------------------------------------------------------------------
     16. BOOTSTRAP & GLOBAL MOBILE/LIM TOUCH HARDENING
     ------------------------------------------------------------------------ */
  // Prevent accidental long-press context menus on touchscreens (LIM / phones / tablets)
  appEl.addEventListener('contextmenu', e => e.preventDefault());

  // Global first-touch iOS Safari / Android audio unlock (runs once anywhere on the app)
  const unlockOnce = () => {
    ['touchstart', 'pointerdown', 'click', 'keydown'].forEach(ev => {
      document.removeEventListener(ev, unlockOnce, true);
    });
    window.SoundEngine.unlockForMobile();
    window.VoiceEngine.unlockAudio();
  };
  ['touchstart', 'pointerdown', 'click', 'keydown'].forEach(ev => {
    document.addEventListener(ev, unlockOnce, { once: true, capture: true });
  });

  initSnowCanvas();
  initConfettiCanvas();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => openMainMenu(), { once: true });
  } else {
    openMainMenu();
  }
})();
