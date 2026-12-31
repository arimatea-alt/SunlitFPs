(() => {
  'use strict';

  if (typeof THREE === 'undefined') {
    alert('Three.js gagal dimuat. Pastikan koneksi internet aktif saat membuka game.');
    return;
  }

  // =========================================================
  // URL SWITCHES & DETERMINISTIC INSPECTION MODE
  //   ?on=1,2,3  -> only listed effects enabled
  //   ?on=       -> clean flat-shaded baseline (no textures, no shadows, no fog, no tone mapping)
  //   (plain)    -> all effects enabled
  //   ?cam=1..7  -> locked showcase camera (mapSeed=1337)
  //   &fire=1    -> freeze muzzle flash, tracers, visors, EXP orbs
  // =========================================================
  const urlParams = new URLSearchParams(window.location.search);
  const HAS_ON_PARAM = urlParams.has('on');
  const ON_SET = new Set();
  if (HAS_ON_PARAM) {
    const raw = (urlParams.get('on') || '').trim();
    if (raw.length > 0) {
      raw.split(',').forEach(part => {
        const n = parseInt(part.trim(), 10);
        if (!Number.isNaN(n) && n > 0) ON_SET.add(n);
      });
    }
  }
  const isBaseline = HAS_ON_PARAM && ON_SET.size === 0;
  const isFxOn = (n) => (HAS_ON_PARAM ? ON_SET.has(n) : true);

  const CAM_PARAM = urlParams.has('cam') ? parseInt(urlParams.get('cam'), 10) : null;
  const INSPECT_MODE = CAM_PARAM !== null && CAM_PARAM >= 1 && CAM_PARAM <= 7;
  const FIRE_FREEZE = urlParams.get('fire') === '1';

  // Expose state for quick automated inspection
  window.__GREENHOUSE_DEBUG__ = {
    isBaseline,
    onList: HAS_ON_PARAM ? Array.from(ON_SET).sort((a, b) => a - b) : 'all',
    cam: INSPECT_MODE ? CAM_PARAM : null,
    fire: FIRE_FREEZE,
    mapSeed: null
  };

  // =========================================================
  // DOM ELEMENTS
  // =========================================================
  const container = document.getElementById('game-container');
  const hud = document.getElementById('hud');
  const menuOverlay = document.getElementById('menu-overlay');
  const levelupOverlay = document.getElementById('levelup-overlay');
  const pauseOverlay = document.getElementById('pause-overlay');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const damageOverlay = document.getElementById('damage-overlay');
  const healOverlay = document.getElementById('heal-overlay');
  const bullettimeOverlay = document.getElementById('bullettime-overlay');
  const damageNumbersEl = document.getElementById('damage-numbers');

  const btnPlay = document.getElementById('btn-play');
  const btnPractice = document.getElementById('btn-practice');
  const btnArmory = document.getElementById('btn-armory');
  const btnArmoryClose = document.getElementById('btn-armory-close');
  const btnSettingsMenu = document.getElementById('btn-settings-menu');
  const btnSettingsPause = document.getElementById('btn-settings-pause');
  const btnSettingsClose = document.getElementById('btn-settings-close');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartPause = document.getElementById('btn-restart-pause');
  const btnMenuPause = document.getElementById('btn-menu-pause');
  const btnRetry = document.getElementById('btn-retry');
  const btnMenuGo = document.getElementById('btn-menu-go');

  const armoryOverlay = document.getElementById('armory-overlay');
  const armorySeedsEl = document.getElementById('armory-seeds');
  const armoryGridEl = document.getElementById('armory-grid');
  const settingsOverlay = document.getElementById('settings-overlay');
  const setSensInput = document.getElementById('set-sens');
  const setSensVal = document.getElementById('set-sens-val');
  const setVolInput = document.getElementById('set-vol');
  const setVolVal = document.getElementById('set-vol-val');
  const setGfxGroup = document.getElementById('set-gfx-group');
  const setLowPerfGroup = document.getElementById('set-lowperf-group');
  const setCrosshairGroup = document.getElementById('set-crosshair-group');

  const waveVal = document.getElementById('wave-val');
  const enemiesVal = document.getElementById('enemies-val');
  const levelVal = document.getElementById('level-val');
  const scoreVal = document.getElementById('score-val');
  const menuBest = document.getElementById('menu-best');
  const menuSeeds = document.getElementById('menu-seeds');
  const hpText = document.getElementById('hp-text');
  const hpBar = document.getElementById('hp-bar');
  const expLevelLabel = document.getElementById('exp-level-label');
  const expText = document.getElementById('exp-text');
  const expBar = document.getElementById('exp-bar');
  const activeUpgradesEl = document.getElementById('active-upgrades');

  const ammoCur = document.getElementById('ammo-cur');
  const ammoMax = document.getElementById('ammo-max');
  const reloadHint = document.getElementById('reload-hint');
  const tabRifle = document.getElementById('tab-rifle');
  const tabShotgun = document.getElementById('tab-shotgun');
  const tabRailgun = document.getElementById('tab-railgun');
  const tabGrenade = document.getElementById('tab-grenade');
  const crosshair = document.getElementById('crosshair');
  const hitmarker = document.getElementById('hitmarker');
  const centerBanner = document.getElementById('center-banner');
  const styleBanner = document.getElementById('style-banner');
  const timedBuffsEl = document.getElementById('timed-buffs');
  const momentumHudEl = document.getElementById('momentum-hud');
  const killFeed = document.getElementById('kill-feed');
  const audioBadge = document.getElementById('audio-badge');

  const bossBarWrap = document.getElementById('boss-bar-wrap');
  const bossHpText = document.getElementById('boss-hp-text');
  const bossHpFill = document.getElementById('boss-hp-fill');

  const skillDashEl = document.getElementById('skill-dash');
  const skillDashNameEl = document.getElementById('skill-dash-name');
  const skillDashCdEl = document.getElementById('skill-dash-cd');
  const skillBtEl = document.getElementById('skill-bt');
  const skillBtNameEl = document.getElementById('skill-bt-name');
  const skillBtCdEl = document.getElementById('skill-bt-cd');
  const skillParryEl = document.getElementById('skill-parry');
  const skillParryKeyEl = document.getElementById('skill-parry-key');
  const skillParryNameEl = document.getElementById('skill-parry-name');
  const skillParryCdEl = document.getElementById('skill-parry-cd');
  const styleRankWrap = document.getElementById('style-rank-wrap');
  const styleRankLetter = document.getElementById('style-rank-letter');
  const styleRankTitle = document.getElementById('style-rank-title');
  const styleRankMult = document.getElementById('style-rank-mult');
  const styleRankFill = document.getElementById('style-rank-fill');
  const mutatorBadge = document.getElementById('mutator-badge');
  const interactPrompt = document.getElementById('interact-prompt');
  const achievementToast = document.getElementById('achievement-toast');
  const classSelectorEl = document.getElementById('class-selector');
  const challengeSelectorEl = document.getElementById('challenge-selector');
  const achievementsOverlay = document.getElementById('achievements-overlay');
  const achievementsGrid = document.getElementById('achievements-grid');
  const btnAchievementsMenu = document.getElementById('btn-achievements-menu');
  const btnAchievementsClose = document.getElementById('btn-achievements-close');
  const supplyOverlay = document.getElementById('supply-overlay');
  const supplyScoreVal = document.getElementById('supply-score-val');
  const btnSupplyHeal = document.getElementById('btn-supply-heal');
  const btnSupplyOverclock = document.getElementById('btn-supply-overclock');
  const btnSupplyUpgrade = document.getElementById('btn-supply-upgrade');
  const btnSupplyClose = document.getElementById('btn-supply-close');

  const practiceHud = document.getElementById('practice-hud');
  const pracDpsEl = document.getElementById('prac-dps');
  const pracHitEl = document.getElementById('prac-hit');
  const pracTimeEl = document.getElementById('prac-time');
  const pracBestEl = document.getElementById('prac-best');

  const levelupBadge = document.getElementById('levelup-badge');
  const levelupTitle = document.getElementById('levelup-title');
  const upgradeCardsEl = document.getElementById('upgrade-cards');
  const pauseStatsEl = document.getElementById('pause-stats');

  const goWave = document.getElementById('go-wave');
  const goLevel = document.getElementById('go-level');
  const goKills = document.getElementById('go-kills');
  const goScore = document.getElementById('go-score');
  const goBest = document.getElementById('go-best');
  const goSeedsEl = document.getElementById('go-seeds');

  const radarCanvas = document.getElementById('radar');
  const radarCtx = radarCanvas.getContext('2d');
  const radarLabelEl = document.querySelector('.radar-label');
  const mapSelector = document.getElementById('map-selector');

  // =========================================================
  // PERSISTENT USER SETTINGS & META-PROGRESSION (SUN SEEDS)
  // =========================================================
  let userSettings = {
    sensitivity: 1.0,
    volume: 1.0,
    graphics: 'high',
    lowPerfMode: false,
    crosshairColor: '#4ade80'
  };
  try {
    const savedSet = JSON.parse(localStorage.getItem('greenhouse_fps_settings') || 'null');
    if (savedSet && typeof savedSet === 'object') {
      userSettings = Object.assign(userSettings, savedSet);
    }
  } catch (_) {}

  let metaState = {
    seeds: 0,
    railgunUnlocked: false,
    vitalityRank: 0,
    bootsRank: 0,
    lensRank: 0,
    bestParkourTime: null,
    achievements: {}
  };
  try {
    const savedMeta = JSON.parse(localStorage.getItem('greenhouse_fps_meta') || 'null');
    if (savedMeta && typeof savedMeta === 'object') {
      metaState = Object.assign(metaState, savedMeta);
    }
  } catch (_) {}
  if (menuSeeds) menuSeeds.textContent = metaState.seeds;

  function saveSettings() {
    try { localStorage.setItem('greenhouse_fps_settings', JSON.stringify(userSettings)); } catch (_) {}
  }

  function saveMetaState() {
    try { localStorage.setItem('greenhouse_fps_meta', JSON.stringify(metaState)); } catch (_) {}
    if (menuSeeds) menuSeeds.textContent = metaState.seeds;
    if (armorySeedsEl) armorySeedsEl.textContent = metaState.seeds;
  }

  function applyCrosshairColor() {
    if (!crosshair) return;
    const col = userSettings.crosshairColor || '#4ade80';
    crosshair.querySelectorAll('.ch-line, .ch-dot').forEach(el => {
      el.style.background = col;
    });
  }

  function applyGraphicsQuality() {
    if (typeof renderer === 'undefined') return;
    const isLowPerf = !!userSettings.lowPerfMode;
    const q = userSettings.graphics || 'high';
    if (isLowPerf) {
      if (typeof setPerfTier === 'function') setPerfTier(2);
    } else {
      const dpr = q === 'low' ? 1.0 : (q === 'medium' ? Math.min(window.devicePixelRatio || 1, 1.35) : Math.min(window.devicePixelRatio || 1, 2));
      if (typeof drsScale !== 'undefined') drsScale = 1.0;
      renderer.setPixelRatio(dpr);
      if (typeof setPerfTier === 'function') {
        setPerfTier(q === 'low' ? 2 : (q === 'medium' ? 1 : 0));
      }
      if (typeof CAST_SUN_SHADOW !== 'undefined') {
        renderer.shadowMap.enabled = q !== 'low' && CAST_SUN_SHADOW;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.setSize(window.innerWidth, window.innerHeight);
      if (typeof resizePostTargets === 'function') resizePostTargets();
    }
    if (typeof applyLowPerfAssets === 'function') applyLowPerfAssets(isLowPerf);
  }

  function syncSettingsUI() {
    if (setSensInput) setSensInput.value = String(userSettings.sensitivity);
    if (setSensVal) setSensVal.textContent = `${Number(userSettings.sensitivity).toFixed(2)}x`;
    if (setVolInput) setVolInput.value = String(Math.round(userSettings.volume * 100));
    if (setVolVal) setVolVal.textContent = `${Math.round(userSettings.volume * 100)}%`;
    if (setGfxGroup) {
      setGfxGroup.querySelectorAll('.seg-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.gfx === userSettings.graphics);
      });
    }
    if (setLowPerfGroup) {
      const lpVal = userSettings.lowPerfMode ? 'on' : 'off';
      setLowPerfGroup.querySelectorAll('.seg-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.lowperf === lpVal);
      });
    }
    if (setCrosshairGroup) {
      setCrosshairGroup.querySelectorAll('.swatch').forEach(b => {
        b.classList.toggle('active', b.dataset.color === userSettings.crosshairColor);
      });
    }
  }

  const ARMORY_ITEMS = [
    {
      id: 'railgun',
      icon: '⚡',
      name: 'Railgun [3]',
      desc: 'Senjata penembus musuh berenergi tinggi (95 DMG, 2.5x Headshot). Gratis dicoba di Practice Mode.',
      getRank: () => (metaState.railgunUnlocked ? 1 : 0),
      maxRank: 1,
      getCost: () => 60,
      buy: () => { metaState.railgunUnlocked = true; }
    },
    {
      id: 'vitality_seed',
      icon: '🌱',
      name: 'Vitality Seed',
      desc: 'Permanen +15 Max HP awal di setiap run Roguelike.',
      getRank: () => metaState.vitalityRank,
      maxRank: 5,
      getCost: r => 25 + r * 20,
      buy: () => { metaState.vitalityRank++; }
    },
    {
      id: 'kinetic_boots',
      icon: '👟',
      name: 'Kinetic Boots',
      desc: 'Permanen +6% kecepatan gerak & slide awal tiap rank.',
      getRank: () => metaState.bootsRank,
      maxRank: 5,
      getCost: r => 30 + r * 25,
      buy: () => { metaState.bootsRank++; }
    },
    {
      id: 'grenade_launcher',
      icon: '💣',
      name: 'Grenade Launcher [4]',
      desc: 'Peluncur granat plasma peledak area (118 DMG AoE radius 6.8m). Gratis dicoba di Practice Mode.',
      getRank: () => (metaState.glUnlocked ? 1 : 0),
      maxRank: 1,
      getCost: () => 80,
      buy: () => { metaState.glUnlocked = true; }
    },
    {
      id: 'skin_royal_gold',
      icon: '✨',
      name: 'Skin: Royal Gold',
      desc: 'Lapisan emas metalik mewah untuk seluruh senjata & Katana.',
      skinId: 'royal_gold',
      getRank: () => ((metaState.unlockedSkins || []).includes('royal_gold') ? 1 : 0),
      maxRank: 1,
      getCost: () => 150,
      buy: () => { metaState.unlockedSkins = [...new Set([...(metaState.unlockedSkins || []), 'royal_gold'])]; metaState.activeSkin = 'royal_gold'; }
    },
    {
      id: 'skin_crimson_oni',
      icon: '👹',
      name: 'Skin: Crimson Oni',
      desc: 'Warna merah obsidian menyala untuk seluruh senjata & Katana.',
      skinId: 'crimson_oni',
      getRank: () => ((metaState.unlockedSkins || []).includes('crimson_oni') ? 1 : 0),
      maxRank: 1,
      getCost: () => 200,
      buy: () => { metaState.unlockedSkins = [...new Set([...(metaState.unlockedSkins || []), 'crimson_oni'])]; metaState.activeSkin = 'crimson_oni'; }
    },
    {
      id: 'skin_emerald_neon',
      icon: '💚',
      name: 'Skin: Emerald Neon',
      desc: 'Kilau zamrud cyberpunk untuk seluruh senjata & Katana.',
      skinId: 'emerald_neon',
      getRank: () => ((metaState.unlockedSkins || []).includes('emerald_neon') ? 1 : 0),
      maxRank: 1,
      getCost: () => 250,
      buy: () => { metaState.unlockedSkins = [...new Set([...(metaState.unlockedSkins || []), 'emerald_neon'])]; metaState.activeSkin = 'emerald_neon'; }
    },
    {
      id: 'sharpshooter_lens',
      icon: '🎯',
      name: 'Sharpshooter Lens',
      desc: 'Permanen +25% Headshot Multiplier awal tiap rank.',
      getRank: () => metaState.lensRank,
      maxRank: 4,
      getCost: r => 35 + r * 30,
      buy: () => { metaState.lensRank++; }
    }
  ];

  function renderArmory() {
    if (armorySeedsEl) armorySeedsEl.textContent = metaState.seeds;
    if (!armoryGridEl) return;
    armoryGridEl.innerHTML = '';
    ARMORY_ITEMS.forEach(item => {
      const rank = item.getRank();
      const maxed = rank >= item.maxRank;
      const cost = item.getCost(rank);
      const isSkin = !!item.skinId;
      const isEquipped = isSkin && metaState.activeSkin === item.skinId;
      const canBuy = !maxed && metaState.seeds >= cost;
      const card = document.createElement('div');
      card.className = 'armory-item' + (maxed ? ' unlocked' : '');
      const btnLabel = isSkin && maxed
        ? (isEquipped ? 'EQUIPPED (KLIK RESET)' : 'EQUIP SKIN')
        : (maxed ? 'MAXED' : `BELI — 🌱 ${cost}`);
      const btnDisabled = (isSkin && maxed) ? '' : (canBuy ? '' : 'disabled');
      card.innerHTML = `
        <div class="armory-top">
          <span class="armory-icon">${item.icon}</span>
          <span class="armory-rank">${item.maxRank === 1 ? (maxed ? (isEquipped ? 'ACTIVE' : 'UNLOCKED') : 'LOCKED') : `RANK ${rank} / ${item.maxRank}`}</span>
        </div>
        <div class="armory-name">${item.name}</div>
        <div class="armory-desc">${item.desc}</div>
        <button class="armory-buy" ${btnDisabled}>${btnLabel}</button>
      `;
      const btn = card.querySelector('.armory-buy');
      if (btn) {
        btn.addEventListener('click', () => {
          if (isSkin && maxed) {
            metaState.activeSkin = isEquipped ? 'default' : item.skinId;
            if (typeof applyWeaponSkin === 'function') applyWeaponSkin(metaState.activeSkin);
            saveMetaState();
            SFX.pickup();
            renderArmory();
          } else if (canBuy) {
            metaState.seeds -= cost;
            item.buy();
            if (isSkin && typeof applyWeaponSkin === 'function') applyWeaponSkin(metaState.activeSkin);
            saveMetaState();
            SFX.pickup();
            renderArmory();
          }
        });
      }
      armoryGridEl.appendChild(card);
    });
  }

  // =========================================================
  // PROCEDURAL 2D NOISE (VALUE NOISE + fBm)
  // =========================================================
  function hash2D(ix, iy, seed = 1337) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function noise2D(x, y, seed = 1337) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smoothstep(x - ix);
    const fy = smoothstep(y - iy);

    const a = hash2D(ix, iy, seed);
    const b = hash2D(ix + 1, iy, seed);
    const c = hash2D(ix, iy + 1, seed);
    const d = hash2D(ix + 1, iy + 1, seed);

    return (a + (b - a) * fx) + ((c - a) + (a - b - c + d) * fx) * fy;
  }

  function fbm2D(x, y, octaves = 4, seed = 1337) {
    let value = 0;
    let amp = 0.5;
    let freq = 1.0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      value += amp * noise2D(x * freq, y * freq, seed + i * 97);
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return value / norm;
  }

  // Tileable noise helper for seamless textures
  function tileableFbm(u, v, period, octaves = 4, seed = 1337) {
    const x = u * period;
    const y = v * period;
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smoothstep(x - ix);
    const fy = smoothstep(y - iy);

    const mod = (n, m) => ((n % m) + m) % m;
    const sample = (gx, gy, p, s) => hash2D(mod(gx, p), mod(gy, p), s);

    let val = 0;
    let amp = 0.5;
    let norm = 0;
    let p = period;
    for (let o = 0; o < octaves; o++) {
      const cx = u * p;
      const cy = v * p;
      const cix = Math.floor(cx);
      const ciy = Math.floor(cy);
      const cfx = smoothstep(cx - cix);
      const cfy = smoothstep(cy - ciy);
      const a = sample(cix, ciy, p, seed + o * 73);
      const b = sample(cix + 1, ciy, p, seed + o * 73);
      const c = sample(cix, ciy + 1, p, seed + o * 73);
      const d = sample(cix + 1, ciy + 1, p, seed + o * 73);
      const n = (a + (b - a) * cfx) + ((c - a) + (a - b - c + d) * cfx) * cfy;
      val += n * amp;
      norm += amp;
      amp *= 0.5;
      p *= 2;
    }
    return val / norm;
  }

  // =========================================================
  // PROCEDURAL WEB AUDIO SFX
  // =========================================================
  let audioCtx = null;
  let sfxEnabled = true;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playNoiseBurst(duration, freqStart, freqEnd, gainPeak, filterType = 'bandpass') {
    const vol = userSettings ? userSettings.volume : 1.0;
    if (!sfxEnabled || !audioCtx || vol <= 0.001) return;
    const now = audioCtx.currentTime;
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(Math.max(0.001, gainPeak * vol), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(now);
    noise.stop(now + duration);
  }

  function playTone(type, freqStart, freqEnd, duration, gainPeak) {
    const vol = userSettings ? userSettings.volume : 1.0;
    if (!sfxEnabled || !audioCtx || vol <= 0.001) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(Math.max(0.001, gainPeak * vol), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  const SFX = {
    rifle(vol = 1.0) {
      playNoiseBurst(0.11, 1450, 260, 0.24 * vol, 'bandpass');
      playTone('sawtooth', 190, 55, 0.08, 0.12 * vol);
    },
    shotgun(vol = 1.0) {
      playNoiseBurst(0.24, 900, 120, 0.38 * vol, 'lowpass');
      playTone('triangle', 140, 38, 0.18, 0.2 * vol);
    },
    railgun(vol = 1.0) {
      playNoiseBurst(0.18, 2800, 420, 0.28 * vol, 'bandpass');
      playTone('sawtooth', 980, 120, 0.24, 0.22 * vol);
      playTone('sine', 1600, 320, 0.18, 0.12 * vol);
    },
    footstep(sprint = false) {
      playNoiseBurst(0.045, sprint ? 480 : 340, 95, sprint ? 0.085 : 0.055, 'lowpass');
    },
    land(impact = 0.6) {
      const k = Math.max(0.35, Math.min(1.0, impact));
      playNoiseBurst(0.14, 320, 65, 0.22 * k, 'lowpass');
      playTone('sine', 110, 40, 0.12, 0.16 * k);
    },
    bhopChime(streak = 1) {
      const notes = [523, 587, 659, 784, 880, 1046, 1175, 1318];
      const f = notes[Math.min(notes.length - 1, Math.max(0, streak - 1))];
      playTone('sine', f, f * 1.18, 0.12, 0.11);
    },
    dash() {
      playNoiseBurst(0.22, 1800, 320, 0.26, 'bandpass');
      playTone('triangle', 320, 680, 0.14, 0.14);
    },
    bulletTime() {
      playTone('sine', 520, 130, 0.42, 0.18);
      playNoiseBurst(0.3, 900, 140, 0.14, 'lowpass');
    },
    shockwave() {
      playNoiseBurst(0.35, 420, 55, 0.34, 'lowpass');
      playTone('sawtooth', 140, 32, 0.34, 0.24);
    },
    bossSpawn() {
      playTone('sawtooth', 110, 55, 0.55, 0.24);
      setTimeout(() => playTone('sawtooth', 92, 46, 0.6, 0.24), 260);
    },
    ringPass(idx = 0) {
      const f = 520 + idx * 95;
      playTone('triangle', f, f * 1.35, 0.15, 0.14);
    },
    empty() {
      playTone('square', 650, 420, 0.04, 0.07);
    },
    reload() {
      playTone('triangle', 320, 480, 0.08, 0.09);
      setTimeout(() => playTone('triangle', 520, 760, 0.08, 0.1), 200);
    },
    hit(crit) {
      if (crit) playTone('sine', 1200, 1850, 0.09, 0.15);
      else playTone('triangle', 740, 510, 0.05, 0.09);
    },
    hurt() {
      playTone('sawtooth', 150, 50, 0.18, 0.18);
    },
    slide() {
      playNoiseBurst(0.36, 950, 220, 0.22, 'bandpass');
      playTone('sine', 165, 62, 0.22, 0.09);
    },
    wallJump() {
      playNoiseBurst(0.14, 1400, 480, 0.16, 'bandpass');
      playTone('triangle', 260, 520, 0.12, 0.11);
    },
    buffOrb() {
      playTone('sine', 587, 880, 0.14, 0.15);
      setTimeout(() => playTone('triangle', 880, 1318, 0.22, 0.14), 85);
    },
    exp(pitchBoost = 0) {
      const base = 620 + Math.min(pitchBoost * 35, 350);
      playTone('sine', base, base * 1.35, 0.1, 0.1);
    },
    pickup() {
      playTone('sine', 520, 1040, 0.18, 0.14);
    },
    levelUp() {
      playTone('triangle', 523, 659, 0.14, 0.16);
      setTimeout(() => playTone('triangle', 659, 784, 0.14, 0.16), 110);
      setTimeout(() => playTone('triangle', 784, 1046, 0.28, 0.18), 220);
    },
    waveClear() {
      playTone('triangle', 440, 660, 0.16, 0.13);
      setTimeout(() => playTone('triangle', 660, 880, 0.22, 0.14), 140);
    },
    katanaSlash(storm = false) {
      playNoiseBurst(0.14, storm ? 3200 : 2400, 380, 0.24, 'bandpass');
      playTone('sawtooth', storm ? 640 : 480, 140, 0.11, 0.11);
    },
    windWave() {
      playNoiseBurst(0.18, 2900, 620, 0.18, 'highpass');
      playTone('sine', 960, 320, 0.15, 0.12);
    },
    parry() {
      playTone('triangle', 1480, 2650, 0.14, 0.24);
      playTone('sine', 2240, 1850, 0.22, 0.18);
      playNoiseBurst(0.09, 3600, 1200, 0.2, 'highpass');
    },
    barrelBoom() {
      playNoiseBurst(0.45, 520, 55, 0.42, 'lowpass');
      playTone('sawtooth', 120, 28, 0.42, 0.28);
    },
    jumpPad() {
      playTone('sine', 240, 980, 0.24, 0.18);
      playNoiseBurst(0.18, 1600, 420, 0.16, 'bandpass');
    },
    supplyDrop() {
      playTone('triangle', 392, 587, 0.16, 0.16);
      setTimeout(() => playTone('triangle', 587, 784, 0.22, 0.18), 130);
    },
    achievement() {
      playTone('sine', 659, 987, 0.14, 0.16);
      setTimeout(() => playTone('triangle', 987, 1318, 0.26, 0.18), 120);
    },
    beatPulse(step, rankIdx) {
      const kick = step % 4 === 0;
      const hat = step % 2 === 1 && rankIdx >= 2;
      const bass = (step % 4 === 2) && rankIdx >= 3;
      if (kick) playTone('sine', 105, 38, 0.09, 0.055 + rankIdx * 0.008);
      if (hat) playNoiseBurst(0.025, 5200, 2200, 0.028 + rankIdx * 0.004, 'highpass');
      if (bass) playTone('sawtooth', rankIdx >= 4 ? 146 : 110, 73, 0.08, 0.036);
    }
  };

  // =========================================================
  // PROCEDURAL NOISE PBR TEXTURES & ENVIRONMENT MAP
  // =========================================================
  function createSunlitEnvironmentTexture() {
    const w = 512;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const warmAfternoon = isFxOn(5);

    // Sky-to-horizon-to-garden gradient (warm late-afternoon gold when Effect 5 is active)
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (warmAfternoon) {
      grad.addColorStop(0.0, '#2c537e');
      grad.addColorStop(0.24, '#7d8fa6');
      grad.addColorStop(0.41, '#e8a25d');
      grad.addColorStop(0.495, '#ffdf96');
      grad.addColorStop(0.525, '#6e7c3e');
      grad.addColorStop(0.75, '#3b4e29');
      grad.addColorStop(1.0, '#1e2817');
    } else {
      grad.addColorStop(0.0, '#4da8e8');
      grad.addColorStop(0.32, '#99d9f9');
      grad.addColorStop(0.49, '#fff9db');
      grad.addColorStop(0.52, '#6ca15a');
      grad.addColorStop(0.75, '#3b6637');
      grad.addColorStop(1.0, '#243a24');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Procedural fBm soft clouds in upper hemisphere
    const img = ctx.getImageData(0, 0, w, h);
    const data = img.data;
    for (let y = 0; y < h * 0.5; y++) {
      for (let x = 0; x < w; x++) {
        const n = tileableFbm(x / w, y / (h * 0.5), 6, 4, 404);
        if (n > 0.54) {
          const cloud = Math.min(1, (n - 0.54) * 3.2) * (1 - y / (h * 0.52));
          const idx = (y * w + x) * 4;
          if (warmAfternoon) {
            data[idx] = Math.min(255, data[idx] + cloud * 135);
            data[idx + 1] = Math.min(255, data[idx + 1] + cloud * 98);
            data[idx + 2] = Math.min(255, data[idx + 2] + cloud * 58);
          } else {
            data[idx] = Math.min(255, data[idx] + cloud * 120);
            data[idx + 1] = Math.min(255, data[idx + 1] + cloud * 115);
            data[idx + 2] = Math.min(255, data[idx + 2] + cloud * 95);
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);

    // Procedural garden hedge & tree silhouettes along the horizon for grounded reflections
    ctx.fillStyle = warmAfternoon ? '#2d4724' : '#2d5a2c';
    for (let i = 0; i < 42; i++) {
      const cx = (i / 42) * w;
      const rad = 12 + tileableFbm(i / 42, 0.3, 4, 2, 77) * 20;
      const cy = h * 0.54 - rad * 0.35;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = warmAfternoon ? '#526b32' : '#477a3f';
    for (let i = 0; i < 28; i++) {
      const cx = ((i + 0.5) / 28) * w;
      const rad = 7 + tileableFbm(i / 28, 0.7, 4, 2, 131) * 14;
      const cy = h * 0.56 - rad * 0.25;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bright specular sun disc aligned to visible sun direction
    let sunX = w * 0.22;
    let sunY = h * 0.2;
    if (warmAfternoon) {
      // Match late-afternoon sun vector (112, 42, 76) in equirectangular projection
      const sLen = Math.hypot(112, 42, 76);
      const sx = 112 / sLen;
      const sy = 42 / sLen;
      const sz = 76 / sLen;
      const u = (0.5 + Math.atan2(sz, sx) / (Math.PI * 2) + 1) % 1;
      const v = 0.5 - Math.asin(sy) / Math.PI;
      sunX = u * w;
      sunY = v * h;
    }
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, warmAfternoon ? 74 : 52);
    if (warmAfternoon) {
      sunGrad.addColorStop(0, 'rgba(255, 252, 232, 1)');
      sunGrad.addColorStop(0.18, 'rgba(255, 224, 148, 0.96)');
      sunGrad.addColorStop(0.48, 'rgba(255, 178, 92, 0.45)');
      sunGrad.addColorStop(1, 'rgba(255, 150, 70, 0)');
    } else {
      sunGrad.addColorStop(0, 'rgba(255, 255, 248, 1)');
      sunGrad.addColorStop(0.22, 'rgba(255, 246, 196, 0.94)');
      sunGrad.addColorStop(0.55, 'rgba(255, 232, 160, 0.35)');
      sunGrad.addColorStop(1, 'rgba(255, 240, 170, 0)');
    }
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createNoiseMarbleFloorTextures() {
    const size = 256;
    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = size;
    albedoCanvas.height = size;
    const aCtx = albedoCanvas.getContext('2d');
    const aImg = aCtx.createImageData(size, size);

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');
    const rImg = rCtx.createImageData(size, size);

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');
    const bImg = bCtx.createImageData(size, size);

    const tileCount = 4;
    const tileSize = size / tileCount;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;

        // Marble vein procedural noise (domain-warped fBm)
        const warp = tileableFbm(u, v, 4, 3, 211);
        const veinNoise = tileableFbm(u + warp * 0.18, v + warp * 0.18, 6, 4, 509);
        const vein = Math.pow(Math.abs(Math.sin((u * 3 + v * 2 + veinNoise * 2.6) * Math.PI)), 0.35);

        const lx = x % tileSize;
        const ly = y % tileSize;
        const isGrout = lx < 2 || ly < 2;

        const idx = (y * size + x) * 4;

        if (isGrout) {
          // Subtle mossy grout line (matte, slightly recessed)
          const moss = tileableFbm(u, v, 8, 2, 919);
          aImg.data[idx] = 105 + moss * 25;
          aImg.data[idx + 1] = 122 + moss * 35;
          aImg.data[idx + 2] = 96 + moss * 20;
          aImg.data[idx + 3] = 255;

          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = 225;
          rImg.data[idx + 3] = 255;

          bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = 60;
          bImg.data[idx + 3] = 255;
        } else {
          // Polished warm travertine / sunlit marble tiles
          const tileIndex = Math.floor(x / tileSize) + Math.floor(y / tileSize);
          const toneShift = tileIndex % 2 === 0 ? 10 : -6;
          const baseR = 218 + toneShift - (1 - vein) * 34;
          const baseG = 214 + toneShift - (1 - vein) * 32;
          const baseB = 202 + toneShift - (1 - vein) * 30;

          aImg.data[idx] = Math.max(0, Math.min(255, baseR));
          aImg.data[idx + 1] = Math.max(0, Math.min(255, baseG));
          aImg.data[idx + 2] = Math.max(0, Math.min(255, baseB));
          aImg.data[idx + 3] = 255;

          // Very glossy polished surface (low roughness 22..58) with noise micro-variation
          const micro = tileableFbm(u, v, 12, 3, 777);
          const roughVal = Math.floor(20 + micro * 38);
          rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = roughVal;
          rImg.data[idx + 3] = 255;

          const bumpVal = Math.floor(175 + vein * 55);
          bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bumpVal;
          bImg.data[idx + 3] = 255;
        }
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    const setupTex = (canvas, isSRGB) => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(26, 26);
      t.anisotropy = 8;
      if (isSRGB) t.encoding = THREE.sRGBEncoding;
      return t;
    };

    return {
      map: setupTex(albedoCanvas, true),
      roughnessMap: setupTex(roughCanvas, false),
      bumpMap: setupTex(bumpCanvas, false)
    };
  }

  function createGlassRoughnessTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);

    // Very smooth glass with subtle condensation / moisture noise near edges
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const mist = tileableFbm(u, v, 6, 3, 612);
        const edgeCondensation = Math.max(0, 1 - v * 3.5) * 0.25;
        const val = Math.floor(Math.min(255, (0.03 + mist * 0.09 + edgeCondensation) * 255));
        const idx = (y * size + x) * 4;
        img.data[idx] = img.data[idx + 1] = img.data[idx + 2] = val;
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 2);
    return tex;
  }

  function createNoiseBrickTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#a8573d';
    ctx.fillRect(0, 0, size, size);

    const img = ctx.getImageData(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const n = tileableFbm(x / size, y / size, 8, 3, 303);
        const row = Math.floor(y / 32);
        const mortarY = y % 32 < 3;
        const offset = row % 2 === 0 ? 0 : 32;
        const mortarX = (x + offset) % 64 < 3;
        const idx = (y * size + x) * 4;
        if (mortarX || mortarY) {
          img.data[idx] = 212 + (n - 0.5) * 20;
          img.data[idx + 1] = 202 + (n - 0.5) * 20;
          img.data[idx + 2] = 184 + (n - 0.5) * 20;
        } else {
          img.data[idx] = Math.min(255, Math.max(0, 168 + (n - 0.5) * 52));
          img.data[idx + 1] = Math.min(255, Math.max(0, 88 + (n - 0.5) * 32));
          img.data[idx + 2] = Math.min(255, Math.max(0, 62 + (n - 0.5) * 24));
        }
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createNoiseWoodTexture() {
    const size = 128;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const grain = tileableFbm((x / size) * 0.5, (y / size) * 4.0, 4, 3, 818);
        const plank = y % 26 < 2 ? -30 : 0;
        const idx = (y * size + x) * 4;
        img.data[idx] = Math.max(0, Math.min(255, 138 + (grain - 0.5) * 44 + plank));
        img.data[idx + 1] = Math.max(0, Math.min(255, 92 + (grain - 0.5) * 34 + plank));
        img.data[idx + 2] = Math.max(0, Math.min(255, 58 + (grain - 0.5) * 22 + plank));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // =========================================================
  // THREE.JS SCENE, ENVIRONMENT MAP & SUNLIGHT
  // =========================================================
  const scene = new THREE.Scene();
  // Effect 10 replaces flat FogExp2 with volumetric atmospheric scattering
  scene.fog = (isBaseline || isFxOn(10))
    ? null
    : new THREE.FogExp2(isFxOn(5) ? 0xf2dec0 : 0xd9f1ea, isFxOn(5) ? 0.0046 : 0.0058);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 280);
  camera.rotation.order = 'YXZ';
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const CAST_SUN_SHADOW = isFxOn(5) || isFxOn(10);
  renderer.shadowMap.enabled = CAST_SUN_SHADOW;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = isBaseline ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  // Effect 12 calibrates exposure for deep botanical shadows, crisp silhouettes & rich golden sunlight
  renderer.toneMappingExposure = isBaseline ? 1.0 : (isFxOn(12) ? 0.94 : 1.02);
  renderer.outputEncoding = isBaseline ? THREE.LinearEncoding : THREE.sRGBEncoding;
  container.appendChild(renderer.domElement);

  // Detect CPU software WebGL renderer (SwiftShader / Microsoft Basic Render) so low-end office PCs immediately get notified & auto-optimized
  let isSoftwareWebGL = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    isSoftwareWebGL = /swiftshader|llvmpipe|software|microsoft basic render/i.test(gpuStr);
  } catch (_) {}
  const fpsBadgeEl = document.getElementById('fps-badge');
  function freezeStaticGroup(grp) {
    if (!grp) return;
    grp.updateMatrixWorld(true);
    grp.traverse(obj => {
      if (obj === grp || obj.isPoints || obj.isSkinnedMesh) return;
      if (obj.isMesh || obj.isInstancedMesh || obj.isLight) {
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
      }
    });
  }

  if (isBaseline) {
    scene.background = new THREE.Color(0x87ceeb);
    scene.environment = null;
  } else {
    // Procedural sunlit sky & garden environment background
    const envSourceTex = createSunlitEnvironmentTexture();
    scene.background = envSourceTex;
    if (isFxOn(3)) {
      // PMREM environment map for Effect 3 glossy reflections, clearcoat & metallic sheen
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();
      const envRT = pmremGenerator.fromEquirectangular(envSourceTex);
      scene.environment = envRT.texture;
      pmremGenerator.dispose();
    } else {
      scene.environment = null;
    }
  }

  // Sunlight & Warm Greenhouse Bounce Lighting (Effect 5: Late-Afternoon Sun + Dual Texel-Snapped Cascades)
  const SUN_POS_FX5 = new THREE.Vector3(112, 42, 76);
  const SUN_POS_DEFAULT = new THREE.Vector3(85, 112, 60);
  const activeSunPos = isFxOn(5) ? SUN_POS_FX5 : SUN_POS_DEFAULT;
  const activeSunDir = activeSunPos.clone().normalize();

  const hemiLight = new THREE.HemisphereLight(
    isBaseline ? 0xffffff : (isFxOn(5) ? 0xffe3b3 : 0xfffbeb),
    isBaseline ? 0x557755 : (isFxOn(5) ? 0x26351d : 0x4d7c3f),
    isBaseline ? 0.75 : (isFxOn(5) ? 0.24 : 0.75)
  );
  const POST_AO_LAYER = 1;
  hemiLight.layers.enable(POST_AO_LAYER);
  scene.add(hemiLight);

  // Wide cascade covering the full 112x112 greenhouse hall (crisp golden sunlight vs deep botanical shade)
  const sunLight = new THREE.DirectionalLight(
    isBaseline ? 0xffffff : (isFxOn(5) ? 0xffc368 : 0xfff4d6),
    isBaseline ? 0.85 : (isFxOn(5) ? 2.65 : 1.45)
  );
  sunLight.position.copy(activeSunDir).multiplyScalar(118);
  sunLight.castShadow = CAST_SUN_SHADOW;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 250;
  const wideShadowExtent = 78;
  sunLight.shadow.camera.left = -wideShadowExtent;
  sunLight.shadow.camera.right = wideShadowExtent;
  sunLight.shadow.camera.top = wideShadowExtent;
  sunLight.shadow.camera.bottom = -wideShadowExtent;
  sunLight.shadow.bias = -0.00055;
  sunLight.shadow.normalBias = 0.055;
  sunLight.shadow.radius = 3.1;
  sunLight.layers.enable(POST_AO_LAYER);
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Tight high-res near cascade around the player (crisp floor contact shadows + texel snapping)
  let sunLightNear = null;
  const nearShadowExtent = 22;
  const nearShadowRes = 2048;
  const _sunRight = new THREE.Vector3();
  const _sunUp = new THREE.Vector3();
  const _worldUp = new THREE.Vector3(0, 1, 0);
  _sunRight.crossVectors(_worldUp, activeSunDir).normalize();
  _sunUp.crossVectors(activeSunDir, _sunRight).normalize();

  if (isFxOn(5)) {
    sunLightNear = new THREE.DirectionalLight(0xffd280, 0.85);
    sunLightNear.castShadow = true;
    sunLightNear.shadow.mapSize.width = nearShadowRes;
    sunLightNear.shadow.mapSize.height = nearShadowRes;
    sunLightNear.shadow.camera.near = 5;
    sunLightNear.shadow.camera.far = 175;
    sunLightNear.shadow.camera.left = -nearShadowExtent;
    sunLightNear.shadow.camera.right = nearShadowExtent;
    sunLightNear.shadow.camera.top = nearShadowExtent;
    sunLightNear.shadow.camera.bottom = -nearShadowExtent;
    sunLightNear.shadow.bias = -0.00025;
    sunLightNear.shadow.normalBias = 0.02;
    sunLightNear.shadow.radius = 1.15;
    sunLightNear.layers.enable(POST_AO_LAYER);
    scene.add(sunLightNear);
    scene.add(sunLightNear.target);
  }

  const _snapFocus = new THREE.Vector3();
  const _snapTarget = new THREE.Vector3();
  function updateSunCascades() {
    if (!sunLightNear) return;
    // Center tight high-res shadow cascade slightly ahead of camera, snapped to exact light-space texels
    camera.getWorldDirection(_snapFocus);
    _snapFocus.y = 0;
    if (_snapFocus.lengthSq() > 0.001) _snapFocus.normalize();
    _snapFocus.multiplyScalar(8.0).add(camera.position);
    _snapFocus.y = 0;

    const texelSize = (nearShadowExtent * 2) / nearShadowRes;
    const rx = Math.round(_snapFocus.dot(_sunRight) / texelSize) * texelSize;
    const ry = Math.round(_snapFocus.dot(_sunUp) / texelSize) * texelSize;
    const rz = _snapFocus.dot(activeSunDir);

    _snapTarget
      .copy(_sunRight).multiplyScalar(rx)
      .addScaledVector(_sunUp, ry)
      .addScaledVector(activeSunDir, rz);

    sunLightNear.target.position.copy(_snapTarget);
    sunLightNear.target.updateMatrixWorld();
    sunLightNear.position.copy(_snapTarget).addScaledVector(activeSunDir, 92);
  }

  // Shared animated time uniform for fountain water ripples, caustics & volumetric pollen/mist
  let waterTime = INSPECT_MODE ? 2.4 : 0;
  const sharedWaterTimeUniform = { value: waterTime };
  const dummyShadowTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
  dummyShadowTex.needsUpdate = true;
  const dummyBlackTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat);
  dummyBlackTex.needsUpdate = true;

  // =========================================================
  // EFFECTS 4, 10, 11 & 12: FULL HDR PIPELINE (SSAO + VOLUMETRICS + BLOOM + ACES GRADE)
  // =========================================================
  const USE_SSAO = isFxOn(4);
  const USE_VOLUMETRIC = isFxOn(10);
  const USE_BLOOM = isFxOn(11) && renderer.capabilities.isWebGL2;
  const USE_HDR_ACES = isFxOn(12) && renderer.capabilities.isWebGL2;
  const USE_HDR_PIPELINE = (USE_BLOOM || USE_HDR_ACES) && renderer.capabilities.isWebGL2;
  const USE_POST_PASS = (USE_SSAO || USE_VOLUMETRIC || USE_HDR_PIPELINE) && renderer.capabilities.isWebGL2;
  let ssaoSceneRT = null;
  let hdrCompositeRT = null;
  let bloomRT_A = null;
  let bloomRT_B = null;
  let ssaoScene = null;
  let ssaoCam = null;
  let ssaoMat = null;
  let bloomExtractScene = null;
  let bloomExtractMat = null;
  let bloomBlurScene = null;
  let bloomBlurMat = null;
  let bloomCompositeScene = null;
  let bloomCompositeMat = null;
  let pollenPointsMat = null;

  function initSsaoPipeline() {
    if (!USE_POST_PASS) {
      camera.layers.enable(POST_AO_LAYER);
      return;
    }
    const pr = renderer.getPixelRatio();
    const w = Math.max(1, Math.floor(window.innerWidth * pr));
    const h = Math.max(1, Math.floor(window.innerHeight * pr));

    const depthTex = new THREE.DepthTexture(w, h);
    depthTex.type = THREE.UnsignedIntType;
    depthTex.format = THREE.DepthFormat;

    ssaoSceneRT = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: true,
      depthTexture: depthTex
    });

    ssaoScene = new THREE.Scene();
    ssaoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    ssaoMat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      // CRITICAL: WebGL2 requires depthTest=true + AlwaysDepth for gl_FragDepth to write into the depth buffer
      depthTest: true,
      depthFunc: THREE.AlwaysDepth,
      depthWrite: true,
      uniforms: {
        tColor: { value: ssaoSceneRT.texture },
        tDepth: { value: depthTex },
        uResolution: { value: new THREE.Vector2(w, h) },
        uCameraNear: { value: camera.near },
        uCameraFar: { value: camera.far },
        uExposure: { value: renderer.toneMappingExposure },
        // Keep linear HDR all the way to the single final tone-map pass when Effect 11 or 12 is active
        uUseToneMap: { value: (isBaseline || USE_HDR_PIPELINE) ? 0.0 : 1.0 },
        uUseSsao: { value: USE_SSAO ? 1.0 : 0.0 },
        uUseVolumetric: { value: USE_VOLUMETRIC ? 1.0 : 0.0 },
        uInvProjMatrix: { value: new THREE.Matrix4() },
        uCamWorldMatrix: { value: new THREE.Matrix4() },
        uCamPos: { value: new THREE.Vector3() },
        uSunDir: { value: activeSunDir.clone() },
        uSunShadowMatrix: { value: new THREE.Matrix4() },
        tSunShadow: { value: dummyShadowTex },
        uHasSunShadow: { value: 0.0 },
        uTime: sharedWaterTimeUniform
      },
      vertexShader: `
        out vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform sampler2D tColor;
        uniform sampler2D tDepth;
        uniform vec2 uResolution;
        uniform float uCameraNear;
        uniform float uCameraFar;
        uniform float uExposure;
        uniform float uUseToneMap;
        uniform float uUseSsao;
        uniform float uUseVolumetric;
        uniform mat4 uInvProjMatrix;
        uniform mat4 uCamWorldMatrix;
        uniform vec3 uCamPos;
        uniform vec3 uSunDir;
        uniform mat4 uSunShadowMatrix;
        uniform sampler2D tSunShadow;
        uniform float uHasSunShadow;
        uniform float uTime;
        in vec2 vUv;
        out vec4 fragColor;

        float linearizeDepth(float d) {
          float z = d * 2.0 - 1.0;
          return (2.0 * uCameraNear * uCameraFar) / (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear));
        }

        // Unpack Three.js r148 RGBA-packed shadow map depth
        float unpackRGBAToDepth(vec4 v) {
          const vec4 unpackFactors = vec4(1.0 / (256.0 * 256.0 * 256.0), 1.0 / (256.0 * 256.0), 1.0 / 256.0, 1.0) * (255.0 / 256.0);
          return dot(v, unpackFactors);
        }

        // Three.js ACESFilmicToneMapping approximation
        vec3 acesFilm(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        vec3 linearToSRGB(vec3 c) {
          vec3 lo = c * 12.92;
          vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
          return mix(lo, hi, step(vec3(0.0031308), c));
        }

        float ign(vec2 p) {
          return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
        }

        void main() {
          float rawDepth = texture(tDepth, vUv).r;
          vec4 baseCol = texture(tColor, vUv);
          gl_FragDepth = rawDepth;

          float ao = 1.0;
          // Effect 4: Screen-Space Ambient Occlusion (skip sky to avoid halos)
          if (uUseSsao > 0.5 && rawDepth < 0.9996) {
            float centerZ = linearizeDepth(rawDepth);
            // Distance-adaptive screen radius (tight near weapon/crates, fades far away)
            float pxRadius = clamp(24.0 / max(centerZ, 0.85), 3.0, 26.0);
            vec2 texel = 1.0 / uResolution;
            float angle0 = ign(gl_FragCoord.xy) * 6.2831853;

            float occ = 0.0;
            float validWeight = 0.0;
            const int TAPS = 8;
            // Tight depth-jump cutoff prevents dark grey silhouette halos against distant walls/sky
            float maxRange = clamp(centerZ * 0.16, 0.18, 1.35);
            float bias = clamp(centerZ * 0.006, 0.004, 0.045);

            for (int i = 0; i < TAPS; i++) {
              float fi = (float(i) + 0.5) / float(TAPS);
              float ang = angle0 + float(i) * 2.3999632; // golden angle
              float r = sqrt(fi) * pxRadius;
              vec2 sUv = clamp(vUv + vec2(cos(ang), sin(ang)) * r * texel, vec2(0.001), vec2(0.999));
              float sRaw = texture(tDepth, sUv).r;
              if (sRaw >= 0.9996) continue;
              float sampleZ = linearizeDepth(sRaw);
              float dz = centerZ - sampleZ; // positive means neighbor is closer (potential occluder)

              // Reject large depth discontinuities (silhouettes) cleanly
              float absDz = abs(dz);
              if (absDz < maxRange) {
                float rangeFalloff = 1.0 - smoothstep(maxRange * 0.45, maxRange, absDz);
                float contrib = smoothstep(bias, bias * 3.5 + 0.06, dz) * rangeFalloff;
                occ += contrib;
                validWeight += 1.0;
              }
            }

            float distFade = 1.0 - smoothstep(32.0, 75.0, centerZ);
            float rawOcc = (validWeight > 0.0) ? (occ / float(TAPS)) : 0.0;
            ao = 1.0 - clamp(rawOcc * 1.45 * distFade, 0.0, 0.62);
          }

          vec3 col = baseCol.rgb * ao;

          // Effect 10: Volumetric Atmospheric Scattering (shadow-mapped sunlit greenhouse mist)
          if (uUseVolumetric > 0.5) {
            vec2 ndc = vUv * 2.0 - 1.0;
            vec4 viewFar = uInvProjMatrix * vec4(ndc, 1.0, 1.0);
            vec3 viewDir = normalize(viewFar.xyz / viewFar.w);
            vec3 rd = normalize((uCamWorldMatrix * vec4(viewDir, 0.0)).xyz);
            vec3 ro = uCamPos;

            bool isSky = rawDepth >= 0.9996;
            float maxDist = 112.0;
            if (!isSky) {
              vec4 clipP = vec4(ndc, rawDepth * 2.0 - 1.0, 1.0);
              vec4 viewP = uInvProjMatrix * clipP;
              vec3 worldP = (uCamWorldMatrix * vec4(viewP.xyz / viewP.w, 1.0)).xyz;
              maxDist = min(length(worldP - ro), 112.0);
            }

            // Start march past first-person weapon & close enemies
            float tStart = 2.0;
            if (maxDist > tStart) {
              const int VOL_STEPS = 12;
              float span = maxDist - tStart;
              float stepLen = span / float(VOL_STEPS);
              float jitter = ign(gl_FragCoord.xy);

              // Henyey-Greenstein forward scattering lobe (clamped so sunward glow stays rich gold, never flat white)
              float cosTheta = dot(rd, uSunDir);
              float g = 0.66;
              float g2 = g * g;
              float hgDenom = max(1.0 + g2 - 2.0 * g * cosTheta, 0.08);
              float hg = (1.0 - g2) / (4.0 * 3.14159265 * pow(hgDenom, 1.5));
              float sunPhase = mix(0.28, 1.52, clamp(hg * 0.44, 0.0, 1.0));

              vec3 sunShaftCol = vec3(1.00, 0.70, 0.26);
              vec3 ambMistCol = vec3(0.24, 0.30, 0.22);
              vec3 scatter = vec3(0.0);
              float transmittance = 1.0;

              for (int i = 0; i < VOL_STEPS; i++) {
                float t = tStart + (float(i) + jitter) * stepLen;
                vec3 p = ro + rd * t;

                // Keep nearby enemies and first-person weapon crystal clear
                float nearClear = smoothstep(3.0, 13.0, t);

                // Denser mist near the marble floor and in far conservatory corners without milky haze
                float heightDens = 0.48 + 1.05 * exp(-max(p.y, 0.0) * 0.30);
                float cornerDens = 1.0 + 0.65 * smoothstep(26.0, 56.0, length(p.xz));
                float wisp = 0.86 + 0.14 * sin(p.x * 0.14 + uTime * 0.24) * cos(p.z * 0.13 - uTime * 0.19 + p.y * 0.22);
                float inHall = (1.0 - smoothstep(52.0, 62.0, max(abs(p.x), abs(p.z))))
                             * (1.0 - smoothstep(16.0, 24.5, p.y));
                float localDens = (0.0040 * heightDens * cornerDens * wisp * inHall + 0.0008 * (1.0 - inHall)) * nearClear;

                // Sample wide sun shadow map so trusses, mullions & tree canopies slice real light shafts
                float lit = 1.0;
                if (uHasSunShadow > 0.5) {
                  vec4 sc = uSunShadowMatrix * vec4(p, 1.0);
                  vec3 proj = sc.xyz / sc.w;
                  if (proj.x > 0.002 && proj.x < 0.998 && proj.y > 0.002 && proj.y < 0.998 && proj.z > 0.0 && proj.z < 1.0) {
                    float sDepth = unpackRGBAToDepth(texture(tSunShadow, proj.xy));
                    lit = (proj.z - 0.0022 <= sDepth) ? 1.0 : 0.0;
                  }
                }

                vec3 stepLight = sunShaftCol * (lit * sunPhase * 2.45) + ambMistCol * 0.055;
                float stepExt = localDens * stepLen;
                scatter += transmittance * stepLight * stepExt;
                transmittance *= exp(-stepExt * 0.65);
              }

              // Soft-knee rolloff prevents sunward scatter from clipping to flat white
              scatter = scatter / (vec3(1.0) + scatter * 0.95);
              if (isSky) {
                // Preserve warm golden sun disc & sky gradient without washing out
                float skyAtten = mix(1.0, transmittance, 0.30);
                col = col * skyAtten + scatter * 0.68;
              } else {
                col = col * transmittance + scatter;
              }
            }
          }

          if (uUseToneMap > 0.5) {
            col = acesFilm(col * uExposure);
            col = linearToSRGB(col);
          }
          fragColor = vec4(col, 1.0);
        }
      `
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ssaoMat);
    ssaoScene.add(quad);

    if (USE_HDR_PIPELINE) {
      hdrCompositeRT = new THREE.WebGLRenderTarget(w, h, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.HalfFloatType,
        depthBuffer: true
      });

      const fsVert = `
        out vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `;

      if (USE_BLOOM) {
        const bw = Math.max(1, w >> 2);
        const bh = Math.max(1, h >> 2);
        const bloomOpts = {
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          format: THREE.RGBAFormat,
          type: THREE.HalfFloatType,
          depthBuffer: false
        };
        bloomRT_A = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);
        bloomRT_B = new THREE.WebGLRenderTarget(bw, bh, bloomOpts);

        // Selective HDR bright-pass: strictly above sunlit marble (~1.4), bricks (~0.9) and sky (<=1.0)
        bloomExtractMat = new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tInput: { value: hdrCompositeRT.texture },
            uThreshold: { value: 1.68 },
            uKnee: { value: 0.35 }
          },
          vertexShader: fsVert,
          fragmentShader: `
            precision highp float;
            uniform sampler2D tInput;
            uniform float uThreshold;
            uniform float uKnee;
            in vec2 vUv;
            out vec4 fragColor;
            void main() {
              vec3 c = max(texture(tInput, vUv).rgb, vec3(0.0));
              float br = max(c.r, max(c.g, c.b));
              float soft = br - uThreshold + uKnee;
              soft = clamp(soft, 0.0, 2.0 * uKnee);
              soft = (soft * soft) / (4.0 * uKnee + 0.00001);
              float contrib = max(soft, br - uThreshold) / max(br, 0.00001);
              vec3 outCol = c * max(contrib, 0.0);
              // Cap extreme fireflies for smooth, clean optical halos
              float maxOut = max(outCol.r, max(outCol.g, outCol.b));
              if (maxOut > 6.5) outCol *= 6.5 / maxOut;
              fragColor = vec4(outCol, 1.0);
            }
          `
        });
        bloomExtractScene = new THREE.Scene();
        bloomExtractScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bloomExtractMat));

        // Separable 9-tap Gaussian blur
        bloomBlurMat = new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tInput: { value: null },
            uDirection: { value: new THREE.Vector2(1.0 / bw, 0.0) }
          },
          vertexShader: fsVert,
          fragmentShader: `
            precision highp float;
            uniform sampler2D tInput;
            uniform vec2 uDirection;
            in vec2 vUv;
            out vec4 fragColor;
            void main() {
              vec3 sum = texture(tInput, vUv).rgb * 0.227027;
              sum += texture(tInput, vUv + uDirection * 1.384615).rgb * 0.316216;
              sum += texture(tInput, vUv - uDirection * 1.384615).rgb * 0.316216;
              sum += texture(tInput, vUv + uDirection * 3.230769).rgb * 0.070270;
              sum += texture(tInput, vUv - uDirection * 3.230769).rgb * 0.070270;
              fragColor = vec4(sum, 1.0);
            }
          `
        });
        bloomBlurScene = new THREE.Scene();
        bloomBlurScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bloomBlurMat));
      }

      // Single final HDR composite -> Hue-Preserving ACES Filmic -> Botanical Colour Grade -> sRGB
      bloomCompositeMat = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          tHdrScene: { value: hdrCompositeRT.texture },
          tBloom: { value: USE_BLOOM ? bloomRT_A.texture : dummyBlackTex },
          uBloomStrength: { value: USE_BLOOM ? 0.72 : 0.0 },
          uExposure: { value: renderer.toneMappingExposure },
          uUseToneMap: { value: isBaseline ? 0.0 : 1.0 },
          uUseHueAcesGrade: { value: USE_HDR_ACES ? 1.0 : 0.0 },
          uTexelSize: { value: new THREE.Vector2(1.0 / w, 1.0 / h) },
          uSharpen: { value: 0.0 },
          uOfficeGrade: { value: 0.0 }
        },
        vertexShader: fsVert,
        fragmentShader: `
          precision highp float;
          uniform sampler2D tHdrScene;
          uniform sampler2D tBloom;
          uniform float uBloomStrength;
          uniform float uExposure;
          uniform float uUseToneMap;
          uniform float uUseHueAcesGrade;
          uniform vec2 uTexelSize;
          uniform float uSharpen;
          uniform float uOfficeGrade;
          in vec2 vUv;
          out vec4 fragColor;

          vec3 acesFilm(vec3 x) {
            const float a = 2.51;
            const float b = 0.03;
            const float c = 2.43;
            const float d = 0.59;
            const float e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
          }

          float acesFilmScalar(float x) {
            const float a = 2.51;
            const float b = 0.03;
            const float c = 2.43;
            const float d = 0.59;
            const float e = 0.14;
            return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
          }

          // Effect 12: Hue/chroma-preserving ACES Filmic tone mapper
          // Keeps muzzle fire orange->gold->white core, vivid red bolts/tracers, rich emerald EXP orbs & warm travertine
          vec3 acesHuePreserving(vec3 hdr) {
            hdr = max(hdr, vec3(0.0));
            vec3 perChan = acesFilm(hdr);
            float peak = max(hdr.r, max(hdr.g, hdr.b));
            float mappedPeak = acesFilmScalar(peak);
            vec3 chromaPreserved = hdr * (mappedPeak / max(peak, 0.0001));

            float whiteCoreT = smoothstep(2.8, 9.5, peak);
            float preserveAmt = mix(0.62, 0.18, whiteCoreT);
            float minC = min(hdr.r, min(hdr.g, hdr.b));
            float sat = (peak - minC) / max(peak, 0.0001);
            preserveAmt = clamp(preserveAmt + sat * 0.18 * (1.0 - whiteCoreT * 0.65), 0.0, 0.78);

            return clamp(mix(perChan, chromaPreserved, preserveAmt), 0.0, 1.0);
          }

          // Effect 12: Botanical split-tone colour grade (warm golden highlights, deep rich botanical shadows)
          vec3 applyBotanicalGrade(vec3 c) {
            float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
            float shadowMask = 1.0 - smoothstep(0.04, 0.42, luma);
            float highlightMask = smoothstep(0.42, 0.92, luma);

            // Subtle shadow toe lift keeps enemy silhouettes & dark weapon sights legible in deep shade
            c += vec3(0.003, 0.005, 0.006) * shadowMask;
            c *= mix(vec3(1.0), vec3(0.94, 0.985, 1.025), shadowMask * 0.72);
            c *= mix(vec3(1.0), vec3(1.05, 1.008, 0.925), highlightMask * 0.82);

            float postLuma = dot(c, vec3(0.2126, 0.7152, 0.0722));
            float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
            c = mix(vec3(postLuma), c, 1.0 + 0.12 * (1.0 - sat));
            c = mix(c, c * c * (3.0 - 2.0 * c), 0.14);
            return clamp(c, 0.0, 1.0);
          }

          // Warm Architectural Cinematic Grade (rich golden tungsten highlights, deep warm espresso shadows, filmic vignette)
          vec3 applyOfficeCinematicGrade(vec3 c, vec2 uv) {
            float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
            float shadowMask = 1.0 - smoothstep(0.05, 0.48, luma);
            float midMask = smoothstep(0.15, 0.52, luma) * (1.0 - smoothstep(0.55, 0.90, luma));
            float highlightMask = smoothstep(0.36, 0.90, luma);

            // Warm golden-amber highlights, cozy tungsten midtones & sculpted warm-espresso shadows
            c += vec3(0.007, 0.004, 0.0015) * shadowMask;
            c *= mix(vec3(1.0), vec3(0.98, 0.935, 0.895), shadowMask * 0.65);
            c *= mix(vec3(1.0), vec3(1.045, 1.005, 0.945), midMask * 0.72);
            c *= mix(vec3(1.0), vec3(1.115, 1.022, 0.865), highlightMask * 0.92);

            // Crisp cinematic contrast S-curve + warm micro-saturation
            float postLuma = dot(c, vec3(0.2126, 0.7152, 0.0722));
            float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
            c = mix(vec3(postLuma), c, 1.0 + 0.16 * (1.0 - sat));
            c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);

            // Subtle cinema lens vignette
            vec2 dv = uv - vec2(0.5);
            float vig = 1.0 - smoothstep(0.32, 0.88, dot(dv, dv) * 1.48) * 0.28;
            c *= vig;
            return clamp(c, 0.0, 1.0);
          }

          vec3 linearToSRGB(vec3 c) {
            vec3 lo = c * 12.92;
            vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
            return mix(lo, hi, step(vec3(0.0031308), c));
          }

          vec3 fastCompress(vec3 x) {
            x = max(x, vec3(0.0));
            return x / (vec3(1.0) + x);
          }

          void main() {
            vec3 h = max(texture(tHdrScene, vUv).rgb, vec3(0.0));
            // Ultra-fast single-pass CAS sharpening in compressed HDR space (~80% less GPU cost!)
            // ACES Filmic + Warm Cinematic Grade + Vignette execute ONLY ONCE per pixel
            if (uSharpen > 0.001) {
              vec3 c0 = fastCompress(h * uExposure);
              vec3 cn = fastCompress(texture(tHdrScene, vUv + vec2(0.0, uTexelSize.y)).rgb * uExposure);
              vec3 cs = fastCompress(texture(tHdrScene, vUv - vec2(0.0, uTexelSize.y)).rgb * uExposure);
              vec3 ce = fastCompress(texture(tHdrScene, vUv + vec2(uTexelSize.x, 0.0)).rgb * uExposure);
              vec3 cw = fastCompress(texture(tHdrScene, vUv - vec2(uTexelSize.x, 0.0)).rgb * uExposure);
              vec3 mn = min(c0, min(min(cn, cs), min(ce, cw)));
              vec3 mx = max(c0, max(max(cn, cs), max(ce, cw)));
              vec3 amp = clamp(min(mn, vec3(1.0) - mx) / max(mx, vec3(0.001)), 0.0, 1.0);
              amp = sqrt(amp);
              vec3 weight = -amp * (0.23 * uSharpen);
              vec3 sharpC = clamp((c0 + (cn + cs + ce + cw) * weight) / max(vec3(1.0) + 4.0 * weight, vec3(0.2)), mn, mx);
              vec3 ratio = (sharpC / max(vec3(1.0) - sharpC, vec3(0.001))) / max(h * uExposure, vec3(0.001));
              h *= clamp(ratio, vec3(0.62), vec3(1.48));
            }
            vec3 b = texture(tBloom, vUv).rgb;
            vec3 col = h + b * uBloomStrength;
            if (uUseToneMap > 0.5) {
              vec3 exposed = col * uExposure;
              if (uUseHueAcesGrade > 0.5) {
                col = acesHuePreserving(exposed);
                col = (uOfficeGrade > 0.5) ? applyOfficeCinematicGrade(col, vUv) : applyBotanicalGrade(col);
              } else {
                col = acesFilm(exposed);
                if (uOfficeGrade > 0.5) col = applyOfficeCinematicGrade(col, vUv);
              }
              col = linearToSRGB(col);
            }
            fragColor = vec4(col, 1.0);
          }
        `
      });
      bloomCompositeScene = new THREE.Scene();
      bloomCompositeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bloomCompositeMat));
    }
  }
  initSsaoPipeline();

  // =========================================================
  // EFFECT 7: PLANAR REFLECTION WATER (CENTRAL FOUNTAIN y = 1.38)
  // =========================================================
  const WATER_Y = 1.38;
  const USE_PLANAR_WATER = isFxOn(7);
  const waterImpacts = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0));
  let waterImpactIdx = 0;
  let fountainWaterMesh = null;
  let fountainWaterMat = null;
  let waterReflectRT = null;
  let waterReflectCam = null;
  const waterClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -WATER_Y);
  const _reflBias = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );
  const _reflMatrix = new THREE.Matrix4();
  const _reflLook = new THREE.Vector3();
  const _reflDir = new THREE.Vector3();

  if (USE_PLANAR_WATER) {
    waterReflectRT = new THREE.WebGLRenderTarget(512, 512, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: true
    });
    waterReflectCam = new THREE.PerspectiveCamera(camera.fov, camera.aspect, camera.near, camera.far);
    waterReflectCam.layers.enable(0);
    waterReflectCam.layers.enable(POST_AO_LAYER);
  }

  function addWaterImpact(wx, wz, strength = 1.0) {
    if (!USE_PLANAR_WATER) return;
    waterImpacts[waterImpactIdx].set(wx, wz, waterTime, strength);
    waterImpactIdx = (waterImpactIdx + 1) % waterImpacts.length;
  }

  let renderFrameIdx = 0;
  let drsScale = 1.0;
  let directScale = 0.82;
  let drsAvgDt = 1 / 60;
  let drsTimer = 0;
  let savedSceneEnv = null;
  // Adaptive Performance Tier: 0 = Full 12-Effect Ultra, 1 = Fast HDR Cinematic, 2 = Ultra-Fast Direct iGPU Mode (no 2048px 9-tap shadows / no PMREM cubemap / no CSS filter copy)
  let perfTier = 0;
  function setPerfTier(tier) {
    perfTier = Math.max(0, Math.min(2, tier));
    if (typeof sunLightNear !== 'undefined' && sunLightNear) {
      sunLightNear.visible = (perfTier === 0);
      sunLightNear.castShadow = (perfTier === 0);
    }
    if (typeof ssaoMat !== 'undefined' && ssaoMat && ssaoMat.uniforms) {
      ssaoMat.uniforms.uUseSsao.value = (perfTier === 0 && USE_SSAO) ? 1.0 : 0.0;
      ssaoMat.uniforms.uUseVolumetric.value = (perfTier === 0 && USE_VOLUMETRIC) ? 1.0 : 0.0;
    }
    if (renderer && renderer.domElement) {
      // NEVER apply CSS filter on full-screen WebGL canvas (causes severe Windows Chrome compositor copy & mouse lag!)
      renderer.domElement.style.filter = '';
    }
    if (perfTier >= 2) {
      // Cut heavy per-pixel 9-tap 2048px shadow sampling & PMREM IBL cubemap lookups on weak iGPUs
      if (scene.environment && !savedSceneEnv) savedSceneEnv = scene.environment;
      scene.environment = null;
      if (typeof sunLight !== 'undefined') sunLight.castShadow = false;
      renderer.shadowMap.enabled = false;
      renderer.toneMappingExposure = isBaseline ? 1.0 : 1.06;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0) * directScale);
      renderer.setSize(window.innerWidth, window.innerHeight);
    } else {
      if (savedSceneEnv && !scene.environment) scene.environment = savedSceneEnv;
      if (typeof sunLight !== 'undefined') sunLight.castShadow = CAST_SUN_SHADOW;
      renderer.shadowMap.enabled = CAST_SUN_SHADOW;
      renderer.shadowMap.needsUpdate = true;
      renderer.toneMappingExposure = isBaseline ? 1.0 : (isFxOn(12) ? 0.94 : 1.02);
    }
  }
  function resizePostTargets() {
    if (!USE_POST_PASS || !ssaoSceneRT || !ssaoMat) return;
    const pr = renderer.getPixelRatio() * drsScale;
    const w = Math.max(1, Math.floor(window.innerWidth * pr));
    const h = Math.max(1, Math.floor(window.innerHeight * pr));
    ssaoSceneRT.setSize(w, h);
    ssaoMat.uniforms.uResolution.value.set(w, h);
    if (USE_HDR_PIPELINE && hdrCompositeRT) {
      hdrCompositeRT.setSize(w, h);
      if (bloomCompositeMat && bloomCompositeMat.uniforms.uTexelSize) {
        bloomCompositeMat.uniforms.uTexelSize.value.set(1.0 / w, 1.0 / h);
      }
      if (USE_BLOOM && bloomRT_A && bloomRT_B) {
        const bw = Math.max(1, w >> 2);
        const bh = Math.max(1, h >> 2);
        bloomRT_A.setSize(bw, bh);
        bloomRT_B.setSize(bw, bh);
      }
    }
  }

  function renderWaterReflection() {
    if (typeof selectedMap !== 'undefined' && selectedMap !== 'greenhouse') return;
    if (!USE_PLANAR_WATER || !fountainWaterMesh || !fountainWaterMat || !waterReflectRT) return;
    if (camera.position.y <= WATER_Y + 0.05) return;
    if (renderFrameIdx % 2 !== 0) return;
    if (gameState === 'playing' && (camera.position.x * camera.position.x + camera.position.z * camera.position.z) > 1764) return;

    camera.updateMatrixWorld();
    waterReflectCam.fov = camera.fov;
    waterReflectCam.aspect = camera.aspect;
    waterReflectCam.near = camera.near;
    waterReflectCam.far = camera.far;
    waterReflectCam.updateProjectionMatrix();

    // Mirror camera position & look target across horizontal water plane y = WATER_Y
    waterReflectCam.position.set(camera.position.x, 2 * WATER_Y - camera.position.y, camera.position.z);
    camera.getWorldDirection(_reflDir);
    _reflLook.copy(camera.position).addScaledVector(_reflDir, 12);
    _reflLook.y = 2 * WATER_Y - _reflLook.y;
    waterReflectCam.up.set(0, 1, 0);
    waterReflectCam.lookAt(_reflLook);
    waterReflectCam.updateMatrixWorld();

    // Projective texture matrix mapping world-space water points -> exact reflection UV
    _reflMatrix.copy(_reflBias);
    _reflMatrix.multiply(waterReflectCam.projectionMatrix);
    _reflMatrix.multiply(waterReflectCam.matrixWorldInverse);

    fountainWaterMat.uniforms.uReflectMatrix.value.copy(_reflMatrix);
    fountainWaterMat.uniforms.uTime.value = waterTime;
    fountainWaterMat.uniforms.uExposure.value = renderer.toneMappingExposure;

    // Hide water surface & first-person weapon, clip everything below y = WATER_Y
    const prevWaterVis = fountainWaterMesh.visible;
    const prevWeaponVis = typeof playerWeaponPivot !== 'undefined' ? playerWeaponPivot.visible : false;
    fountainWaterMesh.visible = false;
    if (typeof playerWeaponPivot !== 'undefined') playerWeaponPivot.visible = false;

    const prevClipPlanes = renderer.clippingPlanes;
    renderer.clippingPlanes = [waterClipPlane];
    renderer.setRenderTarget(waterReflectRT);
    renderer.autoClear = true;
    renderer.render(scene, waterReflectCam);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = prevClipPlanes;

    fountainWaterMesh.visible = prevWaterVis;
    if (typeof playerWeaponPivot !== 'undefined') playerWeaponPivot.visible = prevWeaponVis;
  }

  function renderFrame() {
    renderFrameIdx++;
    sharedWaterTimeUniform.value = waterTime;
    // Only refresh sun shadow maps ONCE per frame (or every 2nd/3rd frame on low-FPS PCs) instead of 3x per frame
    const shadowInterval = perfTier >= 2 ? 3 : (drsAvgDt > 0.025 ? 2 : 1);
    const shouldUpdateShadow = renderer.shadowMap.enabled && (renderFrameIdx % shadowInterval === 0 || renderFrameIdx <= 2);
    if (shouldUpdateShadow && perfTier === 0) updateSunCascades();
    renderer.shadowMap.needsUpdate = false;
    if (perfTier < 2) renderWaterReflection();

    // Tier 2 (Ultra-Fast 1-Pass Direct Cinematic): Zero offscreen HalfFloat passes -> eliminates GPU queue mouse delay!
    if (!USE_POST_PASS || !ssaoSceneRT || perfTier >= 2) {
      renderer.setRenderTarget(null);
      renderer.shadowMap.needsUpdate = shouldUpdateShadow;
      camera.layers.enable(0);
      camera.layers.enable(POST_AO_LAYER);
      renderer.autoClear = true;
      renderer.render(scene, camera);
      renderer.shadowMap.needsUpdate = false;
      return;
    }

    // Tier 1 (Fast HDR Cinematic): Skips heavy per-pixel SSAO + Volumetric raymarch, renders straight into HDR + CAS + Warm Grade in 1 scene pass!
    if (perfTier === 1 && USE_HDR_PIPELINE && hdrCompositeRT) {
      renderer.shadowMap.needsUpdate = shouldUpdateShadow;
      camera.layers.enable(0);
      camera.layers.enable(POST_AO_LAYER);
      renderer.setRenderTarget(hdrCompositeRT);
      renderer.autoClear = true;
      renderer.render(scene, camera);
      renderer.shadowMap.needsUpdate = false;
    } else {
      // Tier 0 (Full Ultra): Pass 1 Opaque -> Pass 2 SSAO+Volumetric -> Pass 3 Transparent
      renderer.shadowMap.needsUpdate = shouldUpdateShadow;
      camera.layers.set(0);
      renderer.setRenderTarget(ssaoSceneRT);
      renderer.autoClear = true;
      renderer.render(scene, camera);
      renderer.shadowMap.needsUpdate = false;

      const hasShadow = !!(sunLight.shadow && sunLight.shadow.map && sunLight.shadow.map.texture);
      if (USE_VOLUMETRIC) {
        camera.updateMatrixWorld();
        ssaoMat.uniforms.uInvProjMatrix.value.copy(camera.projectionMatrixInverse);
        ssaoMat.uniforms.uCamWorldMatrix.value.copy(camera.matrixWorld);
        ssaoMat.uniforms.uCamPos.value.copy(camera.position);
        ssaoMat.uniforms.uSunShadowMatrix.value.copy(sunLight.shadow.matrix);
        ssaoMat.uniforms.tSunShadow.value = hasShadow ? sunLight.shadow.map.texture : dummyShadowTex;
        ssaoMat.uniforms.uHasSunShadow.value = hasShadow ? 1.0 : 0.0;
        if (pollenPointsMat) {
          pollenPointsMat.uniforms.uSunShadowMatrix.value.copy(sunLight.shadow.matrix);
          pollenPointsMat.uniforms.tSunShadow.value = hasShadow ? sunLight.shadow.map.texture : dummyShadowTex;
          pollenPointsMat.uniforms.uHasSunShadow.value = hasShadow ? 1.0 : 0.0;
        }
      }

      const compositeTarget = (USE_HDR_PIPELINE && hdrCompositeRT) ? hdrCompositeRT : null;
      renderer.setRenderTarget(compositeTarget);
      renderer.autoClear = true;
      ssaoMat.uniforms.uCameraNear.value = camera.near;
      ssaoMat.uniforms.uCameraFar.value = camera.far;
      ssaoMat.uniforms.uExposure.value = renderer.toneMappingExposure;
      renderer.render(ssaoScene, ssaoCam);

      const savedBg = scene.background;
      scene.background = null;
      renderer.autoClear = false;
      camera.layers.set(POST_AO_LAYER);
      renderer.render(scene, camera);
      renderer.autoClear = true;
      scene.background = savedBg;
      camera.layers.set(0);
    }

    // Pass 4: Selective HDR Bloom (extract -> dual-radius separable Gaussian blur)
    if (USE_BLOOM && hdrCompositeRT && bloomRT_A && bloomRT_B) {
      const bw = bloomRT_A.width;
      const bh = bloomRT_A.height;

      // 4a. Bright-pass extract above HDR threshold (1.68)
      renderer.setRenderTarget(bloomRT_A);
      renderer.render(bloomExtractScene, ssaoCam);

      // 4b. Tight glow blur pass
      bloomBlurMat.uniforms.tInput.value = bloomRT_A.texture;
      bloomBlurMat.uniforms.uDirection.value.set(1.25 / bw, 0.0);
      renderer.setRenderTarget(bloomRT_B);
      renderer.render(bloomBlurScene, ssaoCam);

      bloomBlurMat.uniforms.tInput.value = bloomRT_B.texture;
      bloomBlurMat.uniforms.uDirection.value.set(0.0, 1.25 / bh);
      renderer.setRenderTarget(bloomRT_A);
      renderer.render(bloomBlurScene, ssaoCam);

      // 4c. Wide optical halo blur pass
      bloomBlurMat.uniforms.tInput.value = bloomRT_A.texture;
      bloomBlurMat.uniforms.uDirection.value.set(2.65 / bw, 0.0);
      renderer.setRenderTarget(bloomRT_B);
      renderer.render(bloomBlurScene, ssaoCam);

      bloomBlurMat.uniforms.tInput.value = bloomRT_B.texture;
      bloomBlurMat.uniforms.uDirection.value.set(0.0, 2.65 / bh);
      renderer.setRenderTarget(bloomRT_A);
      renderer.render(bloomBlurScene, ssaoCam);
    }

    // Pass 5: Single Final HDR -> Hue-Preserving ACES Filmic -> Botanical Grade -> sRGB to screen
    if (USE_HDR_PIPELINE && hdrCompositeRT && bloomCompositeScene) {
      bloomCompositeMat.uniforms.uExposure.value = renderer.toneMappingExposure;
      renderer.setRenderTarget(null);
      renderer.render(bloomCompositeScene, ssaoCam);
    }
  }

  // Visible Sun in Sky (lowered to dramatic late-afternoon angle when Effect 5 is active)
  const sunGroup = new THREE.Group();
  sunGroup.position.copy(activeSunPos);
  const sunCoreMat = new THREE.MeshBasicMaterial({ color: isFxOn(5) ? 0xfff5d6 : 0xfffde7, fog: false });
  if (isFxOn(11)) {
    // Push sun core into HDR radiance above bloom threshold while sky dome stays <= 1.0
    sunCoreMat.color.setRGB(3.9, 2.85, 1.45);
  }
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(isFxOn(5) ? 9.2 : 7.5, 16, 16),
    sunCoreMat
  );
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(isFxOn(5) ? 18.5 : 13.5, 16, 16),
    new THREE.MeshBasicMaterial({
      color: isFxOn(5) ? 0xffb347 : 0xfde047,
      transparent: true,
      opacity: isFxOn(5) ? 0.34 : 0.25,
      fog: false
    })
  );
  sunGroup.add(sunCore);
  if (!isBaseline) sunGroup.add(sunHalo);
  scene.add(sunGroup);

  // =========================================================
  // EFFECT 1: MULTI-SCALE 3D PROCEDURAL NOISE SURFACES (?on=1)
  // Sampled from world/object position — zero UV stretching!
  // =========================================================
  const PROC_NOISE_GLSL = `
    varying vec3 vProcWPos;
    varying vec3 vProcLPos;
    varying vec3 vProcWNorm;

    float procHash(vec3 p) {
      p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    float procNoise(vec3 x) {
      vec3 i = floor(x);
      vec3 f = fract(x);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(
          mix(procHash(i + vec3(0.0,0.0,0.0)), procHash(i + vec3(1.0,0.0,0.0)), f.x),
          mix(procHash(i + vec3(0.0,1.0,0.0)), procHash(i + vec3(1.0,1.0,0.0)), f.x), f.y),
        mix(
          mix(procHash(i + vec3(0.0,0.0,1.0)), procHash(i + vec3(1.0,0.0,1.0)), f.x),
          mix(procHash(i + vec3(0.0,1.0,1.0)), procHash(i + vec3(1.0,1.0,1.0)), f.x), f.y),
        f.z
      );
    }

    float procFbm3(vec3 p) {
      float v = 0.0;
      v += 0.52 * procNoise(p);
      v += 0.30 * procNoise(p * 2.13 + vec3(3.1, 1.7, 2.3));
      v += 0.18 * procNoise(p * 4.61 + vec3(7.4, 5.2, 1.9));
      return v;
    }

    vec3 procPerturbNormal(vec3 surf_pos, vec3 surf_norm, float height, float bumpScale) {
      vec3 vSigmaX = dFdx(surf_pos);
      vec3 vSigmaY = dFdy(surf_pos);
      vec3 vN = normalize(surf_norm);
      vec3 R1 = cross(vSigmaY, vN);
      vec3 R2 = cross(vN, vSigmaX);
      float fDet = dot(vSigmaX, R1) * (float(gl_FrontFacing) * 2.0 - 1.0);
      if (abs(fDet) < 1e-8) return vN;
      float dHx = dFdx(height) * bumpScale;
      float dHy = dFdy(height) * bumpScale;
      vec3 vGrad = sign(fDet) * (dHx * R1 + dHy * R2);
      vec3 res = abs(fDet) * vN - vGrad;
      float lenSq = dot(res, res);
      if (lenSq < 1e-10) return vN;
      return res * inversesqrt(lenSq);
    }
  `;

  // Tunable global relief scale for Effect 2 (bold for flat lighting; softened automatically under low sun in step 5)
  const FX2_RELIEF_SCALE = isFxOn(5) ? 0.58 : 1.0;

  function applyProcSurface(mat, kind) {
    const fx1 = isFxOn(1);
    const fx2 = isFxOn(2);
    const fx3 = isFxOn(3);
    const fx4 = isFxOn(4);
    const fx6 = isFxOn(6);
    const fx8 = isFxOn(8);
    const fx9 = isFxOn(9);
    if ((!fx1 && !fx2 && !fx3 && !fx4 && !fx6 && !fx8 && !fx9) || !mat) return mat;

    // Ensure GLSL derivative functions (dFdx/dFdy) work on WebGL1 & WebGL2
    if (fx2) {
      mat.extensions = Object.assign({}, mat.extensions, { derivatives: true });
    }

    mat.customProgramCacheKey = () =>
      'proc_fx_' + (fx1 ? '1' : '0') + (fx2 ? '2' : '0') + (fx3 ? '3' : '0') + (fx4 ? '4' : '0') + (fx6 ? '6' : '0') + (fx8 ? '8' : '0') + (fx9 ? '9' : '0') + '_' + kind;

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uFx2Relief = { value: FX2_RELIEF_SCALE };
      shader.uniforms.uSunDirWorld = { value: activeSunDir };
      shader.uniforms.uWaterTime = sharedWaterTimeUniform;

      shader.vertexShader =
        'varying vec3 vProcWPos;\nvarying vec3 vProcLPos;\nvarying vec3 vProcWNorm;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vProcLPos = position;
           vec4 _pw = modelMatrix * vec4(transformed, 1.0);
           vProcWPos = _pw.xyz;
           vProcWNorm = normalize(mat3(modelMatrix) * objectNormal);`
        );

      shader.fragmentShader =
        'uniform float uFx2Relief;\nuniform vec3 uSunDirWorld;\nuniform float uWaterTime;\n' + PROC_NOISE_GLSL + shader.fragmentShader;

      let colorChunk = '';
      let roughChunk = '';
      let normalChunk = '';

      if (fx1) {
        if (kind === 'marble') {
          colorChunk = `
            vec3 _wp = vProcWPos;
            float _nMacro = procNoise(_wp * 0.22);
            float _nMid   = procNoise(_wp * 0.95 + vec3(4.1, 0.0, 2.7));
            float _nMicro = procNoise(_wp * 4.8  + vec3(1.3, 0.0, 8.2));
            float _warp   = _nMacro * 1.9 + _nMid * 0.65;
            float _vein   = pow(abs(sin((_wp.x * 0.48 + _wp.z * 0.34 + _warp) * 3.14159)), 0.38);

            // World-space travertine tiles (2.5m) with mossy grout
            vec2 _cell = fract(_wp.xz / 2.5);
            vec2 _tid  = floor(_wp.xz / 2.5);
            float _grout = 1.0 - smoothstep(0.015, 0.038, min(min(_cell.x, 1.0 - _cell.x), min(_cell.y, 1.0 - _cell.y)));
            float _tileShift = (procHash(vec3(_tid, 3.0)) - 0.5) * 0.09;

            vec3 _marbleA = vec3(0.84, 0.80, 0.72) + _tileShift;
            vec3 _marbleB = vec3(0.60, 0.54, 0.46);
            vec3 _stoneCol = mix(_marbleB, _marbleA, _vein);
            // Subtle foot-traffic wear patches
            _stoneCol *= (0.90 + 0.14 * _nMicro - 0.09 * smoothstep(0.55, 0.85, _nMacro));

            // Mossy grout lines
            vec3 _mossCol = mix(vec3(0.18, 0.27, 0.14), vec3(0.28, 0.36, 0.19), _nMicro);
            diffuseColor.rgb = mix(_stoneCol, _mossCol, _grout * 0.92);
            _procRoughOverride = mix(0.16 + 0.16 * _nMicro, 0.92, _grout);
          `;
          roughChunk = `roughnessFactor = clamp(_procRoughOverride, 0.06, 0.98);`;
        } else if (kind === 'brick') {
          colorChunk = `
            vec3 _nAbs = abs(vProcWNorm);
            vec2 _uvW = (_nAbs.x > _nAbs.z) ? vProcWPos.zy : vProcWPos.xy;
            float _rowH = 0.28;
            float _brickW = 0.62;
            float _row = floor(_uvW.y / _rowH);
            float _uOff = mod(_row, 2.0) * 0.5 * _brickW;
            vec2 _bCoord = vec2((_uvW.x + _uOff) / _brickW, _uvW.y / _rowH);
            vec2 _bId = floor(_bCoord);
            vec2 _bF = fract(_bCoord);

            float _mLine = 1.0 - smoothstep(0.04, 0.09, min(min(_bF.x, 1.0 - _bF.x), min(_bF.y, 1.0 - _bF.y)));
            float _nMacro = procNoise(vProcWPos * 0.55);
            float _nMid   = procNoise(vProcWPos * 2.6 + vec3(2.0, 5.0, 1.0));
            float _nMicro = procNoise(vProcWPos * 10.5);
            float _bVar = procHash(vec3(_bId, 11.0));

            vec3 _terra1 = vec3(0.66, 0.30, 0.20);
            vec3 _terra2 = vec3(0.49, 0.22, 0.15);
            vec3 _terra3 = vec3(0.72, 0.40, 0.24);
            vec3 _brickCol = mix(_terra2, mix(_terra1, _terra3, _nMid), _bVar);
            _brickCol *= (0.80 + 0.32 * _nMicro);
            // Weathered mortar
            vec3 _mortar = mix(vec3(0.58, 0.55, 0.48), vec3(0.42, 0.40, 0.34), _nMacro);
            vec3 _col = mix(_brickCol, _mortar, _mLine);

            // Damp moss near the floor
            float _mossMask = clamp((0.62 - vProcWPos.y) * 1.9 + (_nMacro - 0.42) * 0.8, 0.0, 1.0) * smoothstep(0.25, 0.8, _nMid);
            vec3 _mossCol = mix(vec3(0.14, 0.26, 0.10), vec3(0.26, 0.38, 0.15), _nMicro);
            diffuseColor.rgb = mix(_col, _mossCol, _mossMask * 0.78);
          `;
          roughChunk = `roughnessFactor = 0.88;`;
        } else if (kind === 'wood') {
          colorChunk = `
            vec3 _p = vProcLPos;
            float _nMacro = procNoise(_p * 1.3);
            float _nMid   = procNoise(_p * 4.8 + vec3(1.2, 3.4, 2.1));
            float _nMicro = procNoise(_p * 16.0);
            float _ring = sin((_p.y * 12.0 + _p.x * 2.5 + _nMacro * 3.8 + _nMid * 1.1) * 3.14159) * 0.5 + 0.5;
            float _plank = 1.0 - smoothstep(0.0, 0.06, abs(fract(_p.y * 2.8) - 0.5) * 2.0);
            vec3 _wLight = vec3(0.58, 0.39, 0.22);
            vec3 _wDark  = vec3(0.30, 0.18, 0.10);
            vec3 _col = mix(_wDark, _wLight, _ring * 0.72 + _nMicro * 0.28);
            _col *= (0.86 + 0.20 * _nMacro);
            _col *= mix(1.0, 0.55, _plank * 0.65);
            diffuseColor.rgb = _col;
          `;
        } else if (kind === 'bark') {
          colorChunk = `
            vec3 _p = vProcLPos;
            float _nMacro = procNoise(_p * 2.2);
            float _nMid   = procNoise(vec3(_p.x * 11.0, _p.y * 2.8, _p.z * 11.0));
            float _nMicro = procNoise(_p * 18.0);
            float _ridge  = smoothstep(0.3, 0.75, _nMid * 0.7 + _nMacro * 0.3);
            vec3 _bDark = vec3(0.18, 0.12, 0.07);
            vec3 _bLight = vec3(0.39, 0.27, 0.16);
            vec3 _col = mix(_bDark, _bLight, _ridge) * (0.82 + 0.32 * _nMicro);
            // Subtle pale moss/lichen flecks
            float _lichen = smoothstep(0.72, 0.90, _nMacro * 0.6 + _nMicro * 0.4);
            diffuseColor.rgb = mix(_col, vec3(0.34, 0.42, 0.28), _lichen * 0.45);
          `;
        } else if (kind === 'soil') {
          colorChunk = `
            vec3 _p = vProcWPos;
            float _n = procFbm3(_p * 1.4);
            float _nFine = procNoise(_p * 14.0);
            vec3 _sDark = vec3(0.14, 0.10, 0.06);
            vec3 _sMid  = vec3(0.28, 0.19, 0.12);
            vec3 _col = mix(_sDark, _sMid, _n) * (0.78 + 0.42 * _nFine);
            float _pebble = smoothstep(0.84, 0.94, _nFine);
            diffuseColor.rgb = mix(_col, vec3(0.46, 0.43, 0.36), _pebble * 0.5);
          `;
        } else if (kind === 'foliage') {
          colorChunk = `
            vec3 _p = vProcLPos + vProcWPos * 0.15;
            float _n = procFbm3(_p * 2.1);
            float _nFine = procNoise(_p * 9.5);
            vec3 _base = diffuseColor.rgb;
            vec3 _deep = _base * 0.56;
            vec3 _tip  = _base * 1.28 + vec3(0.06, 0.07, 0.01);
            diffuseColor.rgb = mix(_deep, _tip, clamp(_n * 0.72 + _nFine * 0.38, 0.0, 1.0));
          `;
        } else if (kind === 'stone') {
          colorChunk = `
            vec3 _p = vProcWPos;
            float _n = procFbm3(_p * 0.9);
            float _nFine = procNoise(_p * 9.0);
            vec3 _st1 = vec3(0.86, 0.84, 0.78);
            vec3 _st2 = vec3(0.62, 0.60, 0.55);
            vec3 _col = mix(_st2, _st1, _n) * (0.86 + 0.22 * _nFine);
            float _damp = clamp((0.55 - _p.y) * 1.6 + (_n - 0.5) * 0.7, 0.0, 1.0);
            diffuseColor.rgb = mix(_col, vec3(0.28, 0.36, 0.23), _damp * 0.55);
          `;
        } else if (kind === 'metalWeapon') {
          colorChunk = `
            vec3 _p = vProcLPos;
            float _brush = procNoise(vec3(_p.x * 40.0, _p.y * 40.0, _p.z * 3.5));
            float _wear  = procFbm3(_p * 10.5);
            float _micro = procNoise(_p * 32.0);
            vec3 _base = diffuseColor.rgb * (0.82 + 0.34 * _brush);
            // Chipped bare steel along outer corners/edges
            float _edge = smoothstep(0.032, 0.056, max(abs(_p.x), abs(_p.y) * 0.82));
            float _chip = _edge * smoothstep(0.42, 0.68, _wear * 0.65 + _micro * 0.35);
            diffuseColor.rgb = mix(_base, vec3(0.76, 0.80, 0.84), _chip * 0.82);
          `;
        } else if (kind === 'metalArmor') {
          colorChunk = `
            vec3 _p = vProcLPos;
            float _brush = procNoise(vec3(_p.x * 18.0, _p.y * 4.5, _p.z * 18.0));
            float _wear  = procFbm3(_p * 4.6);
            float _micro = procNoise(_p * 16.0);
            vec3 _base = diffuseColor.rgb * (0.78 + 0.36 * (_brush * 0.5 + _wear * 0.5));
            float _edge = smoothstep(0.18, 0.36, max(abs(_p.x), max(abs(_p.y - 1.22) * 0.72, abs(_p.z) * 1.45)));
            float _chip = _edge * smoothstep(0.48, 0.74, _wear * 0.6 + _micro * 0.4);
            diffuseColor.rgb = mix(_base, vec3(0.72, 0.75, 0.78), _chip * 0.72);
          `;
        }
      }

      if (fx2) {
        if (kind === 'brick') {
          normalChunk = `
            vec3 _nAbs = abs(vProcWNorm);
            vec2 _uvW = (_nAbs.x > _nAbs.z) ? vProcWPos.zy : vProcWPos.xy;
            float _rowH = 0.28;
            float _brickW = 0.62;
            float _row = floor(_uvW.y / _rowH);
            float _uOff = mod(_row, 2.0) * 0.5 * _brickW;
            vec2 _bCoord = vec2((_uvW.x + _uOff) / _brickW, _uvW.y / _rowH);
            vec2 _bF = fract(_bCoord);
            vec2 _bId = floor(_bCoord);
            float _edgeD = min(min(_bF.x, 1.0 - _bF.x), min(_bF.y, 1.0 - _bF.y));
            float _nChip = procNoise(vProcWPos * 9.5);
            float _nGrit = procNoise(vProcWPos * 22.0);
            float _bDepth = 0.85 + 0.3 * procHash(vec3(_bId, 17.0));
            // Carve deep mortar joints and chipped brick edges
            float _chipMask = smoothstep(0.62, 0.88, _nChip) * (1.0 - smoothstep(0.06, 0.22, _edgeD));
            float _bevel = smoothstep(0.035, 0.115, _edgeD);
            float _h = (_bevel * _bDepth - _chipMask * 0.45) + (_nGrit - 0.5) * 0.20 * _fx2MicroFade;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.062 * uFx2Relief * _fx2Fade);
          `;
        } else if (kind === 'stone') {
          normalChunk = `
            vec3 _wp = vProcWPos;
            float _rowS = 0.42;
            float _colS = 0.85;
            float _rId = floor(_wp.y / _rowS);
            float _ang = atan(_wp.z, _wp.x);
            float _seamY = 1.0 - smoothstep(0.025, 0.075, min(fract(_wp.y / _rowS), 1.0 - fract(_wp.y / _rowS)));
            float _rad = length(_wp.xz);
            float _uSeam = fract((_ang * max(_rad, 1.2) + mod(_rId, 2.0) * 0.425) / _colS);
            float _seamX = 1.0 - smoothstep(0.02, 0.06, min(_uSeam, 1.0 - _uSeam));
            float _seam = max(_seamY, _seamX);
            float _pit = procFbm3(_wp * 5.2);
            float _fine = procNoise(_wp * 16.0);
            float _h = (1.0 - _seam * 0.85) + (_pit - 0.5) * 0.34 + (_fine - 0.5) * 0.16 * _fx2MicroFade;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.056 * uFx2Relief * _fx2Fade);
          `;
        } else if (kind === 'wood') {
          normalChunk = `
            vec3 _p = vProcLPos;
            float _pf = fract(_p.y * 2.8);
            float _edgeD = min(_pf, 1.0 - _pf);
            float _groove = 1.0 - smoothstep(0.015, 0.065, _edgeD);
            float _nMacro = procNoise(_p * 1.3);
            float _nMid = procNoise(_p * 4.8 + vec3(1.2, 3.4, 2.1));
            float _ring = sin((_p.y * 12.0 + _p.x * 2.5 + _nMacro * 3.8 + _nMid * 1.1) * 3.14159) * 0.5 + 0.5;
            float _fiber = procNoise(vec3(_p.x * 28.0, _p.y * 8.0, _p.z * 28.0));
            float _h = (1.0 - _groove * 0.90) + (_ring - 0.5) * 0.24 + (_fiber - 0.5) * 0.14 * _fx2MicroFade;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.044 * uFx2Relief * _fx2Fade);
          `;
        } else if (kind === 'bark') {
          normalChunk = `
            vec3 _p = vProcLPos;
            float _nMacro = procNoise(_p * 2.2);
            float _nRidge = procNoise(vec3(_p.x * 11.0, _p.y * 2.8, _p.z * 11.0));
            float _crack = procNoise(vec3(_p.x * 22.0, _p.y * 5.2, _p.z * 22.0));
            float _h = smoothstep(0.22, 0.78, _nRidge * 0.72 + _nMacro * 0.28) + (_crack - 0.5) * 0.28 * _fx2MicroFade;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.072 * uFx2Relief * _fx2Fade);
          `;
        } else if (kind === 'marble') {
          normalChunk = `
            vec3 _wp = vProcWPos;
            vec2 _cell = fract(_wp.xz / 2.5);
            float _edgeD = min(min(_cell.x, 1.0 - _cell.x), min(_cell.y, 1.0 - _cell.y));
            // Recessed grout bevels
            float _bevel = smoothstep(0.014, 0.052, _edgeD);
            float _microA = procNoise(_wp * 3.8 + vec3(2.1, 0.0, 5.4));
            float _microB = procNoise(_wp * 13.5);
            float _h = _bevel * 0.85 + (_microA - 0.5) * 0.16 * _fx2MicroFade + (_microB - 0.5) * 0.09 * _fx2MicroFade;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.042 * uFx2Relief * _fx2Fade);
          `;
        } else if (kind === 'metalWeapon') {
          normalChunk = `
            vec3 _p = vProcLPos;
            float _brush = procNoise(vec3(_p.x * 48.0, _p.y * 48.0, _p.z * 3.8));
            float _wear  = procFbm3(_p * 10.5);
            float _micro = procNoise(_p * 32.0);
            float _edge = smoothstep(0.032, 0.056, max(abs(_p.x), abs(_p.y) * 0.82));
            float _chip = _edge * smoothstep(0.42, 0.68, _wear * 0.65 + _micro * 0.35);
            float _h = (_brush - 0.5) * 0.38 - _chip * 0.55;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.014 * uFx2Relief * _fx2MicroFade);
          `;
        } else if (kind === 'metalArmor') {
          normalChunk = `
            vec3 _p = vProcLPos;
            float _brush = procNoise(vec3(_p.x * 22.0, _p.y * 4.5, _p.z * 22.0));
            float _wear  = procFbm3(_p * 4.6);
            float _micro = procNoise(_p * 16.0);
            float _edge = smoothstep(0.18, 0.36, max(abs(_p.x), max(abs(_p.y - 1.22) * 0.72, abs(_p.z) * 1.45)));
            float _chip = _edge * smoothstep(0.48, 0.74, _wear * 0.6 + _micro * 0.4);
            float _h = (_brush - 0.5) * 0.32 - _chip * 0.5;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.016 * uFx2Relief * _fx2MicroFade);
          `;
        } else if (kind === 'soil') {
          normalChunk = `
            vec3 _wp = vProcWPos;
            float _clump = procFbm3(_wp * 2.8);
            float _grit = procNoise(_wp * 16.0);
            float _h = _clump * 0.75 + _grit * 0.25 * _fx2MicroFade;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.048 * uFx2Relief * _fx2Fade);
          `;
        } else if (kind === 'glass') {
          normalChunk = `
            vec3 _wp = vProcWPos;
            float _streak = procNoise(vec3(_wp.x * 3.8 + _wp.z * 3.8, _wp.y * 0.45, _wp.z * 2.1));
            float _drop = procNoise(_wp * 11.5);
            float _h = smoothstep(0.40, 0.78, _streak) * 0.65 + smoothstep(0.66, 0.88, _drop) * 0.35;
            normal = procPerturbNormal(-vViewPosition, normal, _h, 0.012 * uFx2Relief * _fx2MicroFade);
          `;
        }
      }

      let clearcoatChunk = '';
      if (fx3) {
        if (kind === 'marble') {
          roughChunk = `{
            vec3 _wpR = vProcWPos;
            vec2 _cellR = fract(_wpR.xz / 2.5);
            float _groutR = 1.0 - smoothstep(0.015, 0.038, min(min(_cellR.x, 1.0 - _cellR.x), min(_cellR.y, 1.0 - _cellR.y)));
            float _wearR = procNoise(_wpR * 3.8 + vec3(1.1, 0.0, 4.7));
            roughnessFactor = mix(0.09 + 0.14 * _wearR, 0.96, _groutR);
          }`;
          clearcoatChunk = `#ifdef USE_CLEARCOAT
            {
              vec3 _wpC = vProcWPos;
              vec2 _cellC = fract(_wpC.xz / 2.5);
              float _groutC = 1.0 - smoothstep(0.015, 0.038, min(min(_cellC.x, 1.0 - _cellC.x), min(_cellC.y, 1.0 - _cellC.y)));
              float _wearC = procNoise(_wpC * 3.8 + vec3(1.1, 0.0, 4.7));
              material.clearcoat = mix(1.0, 0.0, _groutC);
              material.clearcoatRoughness = mix(0.04 + 0.06 * _wearC, 0.92, _groutC);
            }
          #endif`;
        } else if (kind === 'glass') {
          roughChunk = `{
            vec3 _wpR = vProcWPos;
            // Misty condensation raises roughness near bottom glass wall edges (y ~= 2.0..5.4)
            float _lowBand = 1.0 - smoothstep(2.05, 5.4, _wpR.y);
            float _isWall = smoothstep(0.2, 0.8, 1.0 - abs(vProcWNorm.y));
            float _streakR = procNoise(vec3(_wpR.x * 3.2 + _wpR.z * 3.2, _wpR.y * 0.5, _wpR.z * 2.0));
            float _mist = _lowBand * _isWall * smoothstep(0.22, 0.72, _streakR + 0.32);
            float _dropMist = smoothstep(0.68, 0.92, procNoise(_wpR * 8.5)) * 0.16;
            roughnessFactor = clamp(0.03 + _mist * 0.72 + _dropMist, 0.02, 0.88);
          }`;
          clearcoatChunk = `#ifdef USE_CLEARCOAT
            {
              vec3 _wpC = vProcWPos;
              float _lowBand = 1.0 - smoothstep(2.05, 5.4, _wpC.y);
              float _isWall = smoothstep(0.2, 0.8, 1.0 - abs(vProcWNorm.y));
              float _streakC = procNoise(vec3(_wpC.x * 3.2 + _wpC.z * 3.2, _wpC.y * 0.5, _wpC.z * 2.0));
              float _mist = _lowBand * _isWall * smoothstep(0.22, 0.72, _streakC + 0.32);
              material.clearcoat = mix(1.0, 0.25, _mist);
              material.clearcoatRoughness = clamp(0.02 + _mist * 0.65, 0.01, 0.85);
            }
          #endif`;
        } else if (kind === 'metalWeapon') {
          roughChunk = `{
            vec3 _pR = vProcLPos;
            float _brushR = procNoise(vec3(_pR.x * 40.0, _pR.y * 40.0, _pR.z * 3.5));
            float _wearR  = procFbm3(_pR * 10.5);
            float _microR = procNoise(_pR * 32.0);
            float _edgeR = smoothstep(0.032, 0.056, max(abs(_pR.x), abs(_pR.y) * 0.82));
            float _chipR = _edgeR * smoothstep(0.42, 0.68, _wearR * 0.65 + _microR * 0.35);
            float _grimeR = smoothstep(0.58, 0.82, _wearR);
            roughnessFactor = clamp(mix(0.14 + 0.14 * _brushR, 0.78 + 0.12 * _microR, max(_chipR * 0.85, _grimeR * 0.72)), 0.08, 0.94);
          }`;
        } else if (kind === 'steelFrame') {
          roughChunk = `{
            vec3 _wpR = vProcWPos;
            float _grimeR = smoothstep(0.52, 0.82, procFbm3(_wpR * 1.4));
            float _microR = procNoise(_wpR * 9.0);
            roughnessFactor = clamp(mix(0.18 + 0.08 * _microR, 0.76, _grimeR * 0.82), 0.12, 0.90);
          }`;
        } else if (kind === 'metalArmor') {
          roughChunk = `{
            vec3 _pR = vProcLPos;
            float _brushR = procNoise(vec3(_pR.x * 18.0, _pR.y * 4.5, _pR.z * 18.0));
            float _wearR  = procFbm3(_pR * 4.6);
            float _microR = procNoise(_pR * 16.0);
            float _edgeR = smoothstep(0.18, 0.36, max(abs(_pR.x), max(abs(_pR.y - 1.22) * 0.72, abs(_pR.z) * 1.45)));
            float _chipR = _edgeR * smoothstep(0.48, 0.74, _wearR * 0.6 + _microR * 0.4);
            // Semi-gloss painted armor with rough chipped edges
            roughnessFactor = clamp(mix(0.30 + 0.14 * _brushR, 0.82, _chipR), 0.22, 0.92);
          }`;
        } else if (kind === 'brick' || kind === 'wood' || kind === 'bark' || kind === 'soil' || kind === 'foliage' || kind === 'stone') {
          roughChunk = `{
            float _mVar = procNoise(vProcWPos * 3.5);
            roughnessFactor = clamp(0.90 + 0.09 * _mVar, 0.88, 1.0);
          }`;
          if (kind === 'stone') {
            clearcoatChunk = `#ifdef USE_CLEARCOAT
              material.clearcoat = 0.0;
              material.clearcoatRoughness = 1.0;
            #endif`;
          }
        }
      }

      let aoChunk = '';
      if (fx4) {
        if (kind === 'brick') {
          aoChunk = `
            // Floor contact seam AO + recessed mortar crevices + planter top-lip & inner corner darkening
            float _floorAO = mix(0.42, 1.0, smoothstep(0.0, 0.50, vProcWPos.y));
            float _lipAO = mix(0.68, 1.0, smoothstep(0.0, 0.16, abs(vProcWPos.y - 1.25)));
            vec3 _nAbsA = abs(vProcWNorm);
            vec2 _uvA = (_nAbsA.x > _nAbsA.z) ? vProcWPos.zy : vProcWPos.xy;
            float _rowA = floor(_uvA.y / 0.28);
            vec2 _bFA = fract(vec2((_uvA.x + mod(_rowA, 2.0) * 0.31) / 0.62, _uvA.y / 0.28));
            float _mRecess = 1.0 - smoothstep(0.03, 0.095, min(min(_bFA.x, 1.0 - _bFA.x), min(_bFA.y, 1.0 - _bFA.y)));
            // Darken near perimeter conservatory corners (x/z near +-56) and vertical mullions (every 14m)
            float _mullD = min(abs(fract((vProcWPos.x + 56.0) / 14.0 + 0.5) - 0.5), abs(fract((vProcWPos.z + 56.0) / 14.0 + 0.5) - 0.5)) * 14.0;
            float _mullAO = mix(0.70, 1.0, smoothstep(0.0, 0.85, _mullD));
            float _wallCorner = mix(0.55, 1.0, smoothstep(0.0, 2.2, min(56.0 - abs(vProcWPos.x), 56.0 - abs(vProcWPos.z))));
            float _procAO = _floorAO * _lipAO * _mullAO * mix(1.0, _wallCorner, step(52.5, max(abs(vProcWPos.x), abs(vProcWPos.z)))) * mix(1.0, 0.66, _mRecess);
          `;
        } else if (kind === 'wood') {
          aoChunk = `
            // Floor contact seam + crate plank grooves + edge/corner AO
            float _floorAO = mix(0.40, 1.0, smoothstep(0.0, 0.45, vProcWPos.y));
            float _pfA = fract(vProcLPos.y * 2.8);
            float _grooveA = 1.0 - smoothstep(0.015, 0.065, min(_pfA, 1.0 - _pfA));
            float _procAO = _floorAO * mix(1.0, 0.58, _grooveA);
          `;
        } else if (kind === 'stone') {
          aoChunk = `
            // Central fountain floor seam + basin rim & masonry seam crevices
            float _floorAO = mix(0.38, 1.0, smoothstep(0.0, 0.55, vProcWPos.y));
            float _seamYA = 1.0 - smoothstep(0.02, 0.07, min(fract(vProcWPos.y / 0.42), 1.0 - fract(vProcWPos.y / 0.42)));
            float _rimAO = mix(0.62, 1.0, smoothstep(0.0, 0.25, abs(vProcWPos.y - 1.38)));
            float _procAO = _floorAO * _rimAO * mix(1.0, 0.68, _seamYA);
          `;
        } else if (kind === 'soil') {
          aoChunk = `
            // Inside planter corners and brick-to-soil perimeter crevice
            float _edgeC = smoothstep(0.0, 0.35, min(abs(vProcWPos.x - floor(vProcWPos.x + 0.5)), abs(vProcWPos.z - floor(vProcWPos.z + 0.5))));
            float _clumpA = procFbm3(vProcWPos * 2.4);
            float _procAO = mix(0.46, 1.0, clamp(_clumpA * 0.7 + _edgeC * 0.35, 0.0, 1.0));
          `;
        } else if (kind === 'steelFrame') {
          aoChunk = `
            // Steel pillar floor base + conservatory window mullion & glazing bar junctions
            float _floorAO = mix(0.36, 1.0, smoothstep(0.0, 0.55, vProcWPos.y));
            float _barD = min(min(abs(vProcWPos.y - 2.0), abs(vProcWPos.y - 5.8)), min(abs(vProcWPos.y - 9.8), abs(vProcWPos.y - 14.5)));
            float _mullD = min(abs(fract((vProcWPos.x + 56.0) / 14.0 + 0.5) - 0.5), abs(fract((vProcWPos.z + 56.0) / 14.0 + 0.5) - 0.5)) * 14.0;
            float _junc = (1.0 - smoothstep(0.0, 0.55, _barD)) * (1.0 - smoothstep(0.0, 0.65, _mullD));
            float _procAO = _floorAO * mix(1.0, 0.48, _junc);
          `;
        } else if (kind === 'bark') {
          aoChunk = `
            // Trunk base soil contact + vertical bark fissure crevices
            float _baseAO = mix(0.44, 1.0, smoothstep(0.0, 0.65, vProcLPos.y + 1.1));
            float _fissure = procNoise(vec3(vProcLPos.x * 11.0, vProcLPos.y * 2.8, vProcLPos.z * 11.0));
            float _procAO = _baseAO * mix(0.66, 1.0, smoothstep(0.2, 0.7, _fissure));
          `;
        } else if (kind === 'marble') {
          aoChunk = `
            // Recessed tile grout AO + perimeter wall base seam AO
            vec2 _cellA = fract(vProcWPos.xz / 2.5);
            float _groutA = 1.0 - smoothstep(0.015, 0.045, min(min(_cellA.x, 1.0 - _cellA.x), min(_cellA.y, 1.0 - _cellA.y)));
            float _wallD = min(56.0 - abs(vProcWPos.x), 56.0 - abs(vProcWPos.z));
            float _wallAO = mix(0.42, 1.0, smoothstep(0.4, 1.6, _wallD));
            float _procAO = _wallAO * mix(1.0, 0.58, _groutA);
          `;
        } else if (kind === 'metalWeapon') {
          aoChunk = `
            // Weapon recesses: magazine well (underside), barrel shroud seam, and top/side rail channels
            vec3 _pA = vProcLPos;
            float _magWell = (1.0 - smoothstep(0.0, 0.055, abs(_pA.y + 0.065))) * (1.0 - smoothstep(0.0, 0.08, abs(_pA.z + 0.01)));
            float _railGroove = (1.0 - smoothstep(0.0, 0.022, abs(_pA.y - 0.062))) * (1.0 - smoothstep(0.0, 0.032, abs(_pA.x)));
            float _shroudSeam = (1.0 - smoothstep(0.0, 0.045, abs(_pA.z + 0.27))) * (1.0 - smoothstep(0.0, 0.055, length(_pA.xy - vec2(0.0, 0.01))));
            float _recess = clamp(max(_magWell * 0.72, max(_railGroove * 0.62, _shroudSeam * 0.68)), 0.0, 0.78);
            float _procAO = 1.0 - _recess;
          `;
        } else if (kind === 'metalArmor') {
          aoChunk = `
            // Armor joint & collar crevices
            vec3 _pA = vProcLPos;
            float _seamA = (1.0 - smoothstep(0.0, 0.09, abs(_pA.y - 0.42))) + (1.0 - smoothstep(0.0, 0.09, abs(_pA.y + 0.42)));
            float _procAO = mix(1.0, 0.58, clamp(_seamA, 0.0, 1.0));
          `;
        }
      }

      let sssChunk = '';
      if (fx6 && (kind === 'foliage' || kind === 'flower')) {
        const isFlower = kind === 'flower';
        sssChunk = `
          {
            // Effect 6: Shadow-map-occluded Subsurface Scattering for leaves & petals
            float _sssShadow = 1.0;
            #if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 )
              if (receiveShadow) {
                vec4 _sssCoord = vDirectionalShadowCoord[0];
                // Offset ~2.8m sunward in wide-cascade depth so a tree's own front leaves don't self-extinguish,
                // while walls, pillars, or structures blocking the sun in the shadow map kill the glow.
                _sssCoord.z = max(0.0, _sssCoord.z - 0.012);
                _sssShadow = getShadow(
                  directionalShadowMap[0],
                  directionalLightShadows[0].shadowMapSize,
                  directionalLightShadows[0].shadowBias,
                  directionalLightShadows[0].shadowRadius,
                  _sssCoord
                );
              }
            #endif

            vec3 _vDir = normalize(vViewPosition);
            vec3 _sunV = normalize((viewMatrix * vec4(uSunDirWorld, 0.0)).xyz);
            // Grazing thin-edge rim + outer-canopy radial thinness + organic leaf-gap noise
            float _rim = pow(1.0 - clamp(abs(dot(normal, _vDir)), 0.0, 1.0), ${isFlower ? '1.35' : '1.65'});
            float _outerLeaf = smoothstep(${isFlower ? '0.08, 0.24' : '0.35, 1.25'}, length(vProcLPos));
            float _leafGap = procFbm3(vProcWPos * 2.35);
            float _thinness = clamp(_rim * 0.78 + _outerLeaf * 0.36, 0.0, 1.0) * (0.62 + 0.55 * _leafGap);

            // Backlit sun transmission (strongest when low sun is behind the foliage)
            vec3 _H = normalize(_sunV + normal * 0.44);
            float _backLit = pow(clamp(dot(_vDir, -_H), 0.0, 1.0), ${isFlower ? '2.0' : '2.4'});
            float _wrapTrans = clamp(dot(-normal, _sunV) * 0.5 + 0.5, 0.0, 1.0);
            float _trans = (_backLit * 1.45 + _wrapTrans * 0.32) * _thinness * _sssShadow;

            // Keep inner canopy & dense core darker so backlit outer edges pop
            reflectedLight.indirectDiffuse *= mix(${isFlower ? '0.82' : '0.62'}, 1.0, clamp(_outerLeaf * 0.6 + _rim * 0.4, 0.0, 1.0));

            vec3 _sssCol = ${
              isFlower
                ? 'mix(diffuseColor.rgb * 1.45, vec3(1.0, 0.92, 0.52), _rim * 0.52)'
                : 'mix(vec3(0.14, 0.64, 0.16), vec3(0.84, 0.94, 0.18), clamp(_rim * 0.72 + _leafGap * 0.28, 0.0, 1.0))'
            };
            reflectedLight.directDiffuse += _sssCol * _trans * ${isFlower ? '1.35' : '1.48'};
          }
        `;
      }

      let causticsChunk = '';
      if (fx8 && (kind === 'stone' || kind === 'bark')) {
        causticsChunk = `
          {
            // Effect 8: Dual-layer animated water caustics strictly clipped below waterline (y = 1.38) inside central basin
            float _inBasin = step(abs(vProcWPos.x), 4.12) * step(abs(vProcWPos.z), 4.12);
            float _belowWater = step(vProcWPos.y, 1.376) * smoothstep(1.376, 1.335, vProcWPos.y);
            float _cMask = _inBasin * _belowWater;
            if (_cMask > 0.001) {
              // Fade out in deeper corners of the 8.2x8.2 basin
              float _cornerFade = smoothstep(4.12, 2.95, abs(vProcWPos.x)) * smoothstep(4.12, 2.95, abs(vProcWPos.z));
              float _depthFade = 0.62 + 0.38 * smoothstep(0.75, 1.32, vProcWPos.y);

              // Fade out in shadow using the directional shadow map
              float _cShadow = 1.0;
              #if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 )
                if (receiveShadow) {
                  _cShadow = getShadow(
                    directionalShadowMap[0],
                    directionalLightShadows[0].shadowMapSize,
                    directionalLightShadows[0].shadowBias,
                    directionalLightShadows[0].shadowRadius,
                    vDirectionalShadowCoord[0]
                  );
                }
              #endif

              // Refract caustic coordinates along sun vector onto submerged basin floor & wet trunk base
              vec2 _proj = vProcWPos.xz + uSunDirWorld.xz * max(0.0, 1.38 - vProcWPos.y) * 0.65;
              float _t = uWaterTime;

              // Layer 1: slower drifting organic web
              vec2 _p1 = _proj * 1.45 + vec2(_t * 0.24, _t * 0.16);
              float _w1a = procNoise(vec3(_p1, _t * 0.22));
              float _w1b = procNoise(vec3(_p1 * 1.35 + vec2(_w1a * 1.4, -_w1a * 1.1), _t * 0.18 + 3.1));
              float _line1 = pow(1.0 - abs(_w1b * 2.0 - 1.0), 6.2);

              // Layer 2: faster counter-drifting finer web that joins & splits with Layer 1
              vec2 _p2 = mat2(0.80, -0.60, 0.60, 0.80) * (_proj * 2.05) + vec2(-_t * 0.34, _t * 0.27);
              float _w2a = procNoise(vec3(_p2, _t * 0.31 + 7.4));
              float _w2b = procNoise(vec3(_p2 * 1.28 + vec2(-_w2a * 1.2, _w2a * 1.3), _t * 0.29 + 11.2));
              float _line2 = pow(1.0 - abs(_w2b * 2.0 - 1.0), 6.8);

              // Thin bright filaments with luminous hot-spot junctions where layers merge
              float _web = clamp(_line1 * 0.68 + _line2 * 0.62 + (_line1 * _line2) * 2.4, 0.0, 1.8);
              float _upFacing = smoothstep(-0.15, 0.45, vProcWNorm.y) * 0.72 + 0.28;
              vec3 _causticCol = vec3(1.0, 0.96, 0.76) * _web * _cMask * _cornerFade * _depthFade * _cShadow * _upFacing;
              reflectedLight.directDiffuse += _causticCol * 1.55;
            }
          }
        `;
      }

      if (colorChunk) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          'float _procRoughOverride = roughness;\n#include <map_fragment>\n{\n' + colorChunk + '\n}'
        );
      }
      if (roughChunk) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n' + roughChunk
        );
      }
      if (clearcoatChunk) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\n' + clearcoatChunk
        );
      }
      if (aoChunk) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
          {
            ${aoChunk}
            reflectedLight.indirectDiffuse *= _procAO;
            reflectedLight.directDiffuse *= mix(1.0, _procAO, 0.52);
          }`
        );
      }
      let rimChunk = '';
      if (fx9 && (kind === 'metalArmor' || kind === 'metalWeapon' || kind === 'steelFrame' || kind === 'stone')) {
        const rimStrength =
          kind === 'metalArmor' ? '1.35'
          : kind === 'metalWeapon' ? '1.18'
          : kind === 'steelFrame' ? '0.92'
          : '0.88';
        const rimMaskExpr =
          kind === 'stone' ? 'smoothstep(0.62, 1.28, vProcWPos.y)' : '1.0';
        rimChunk = `
          {
            // Effect 9: Crisp warm golden Fresnel rim lighting (zero impact on camera-facing surfaces)
            vec3 _vDirR = normalize(vViewPosition);
            vec3 _sunVR = normalize((viewMatrix * vec4(uSunDirWorld, 0.0)).xyz);
            float _ndvR = clamp(dot(normal, _vDirR), 0.0, 1.0);
            // Sharp grazing-angle threshold keeps rim thin & leaves camera-facing planes untouched
            float _fresnelRim = smoothstep(0.16, 0.86, pow(1.0 - _ndvR, 4.2));
            if (_fresnelRim > 0.001) {
              // Strongest when object stands between player and sun, with subtle silhouette readability in shade
              float _backSun = clamp(dot(_vDirR, -_sunVR) * 0.5 + 0.5, 0.0, 1.0);
              float _sunWrap = clamp(dot(normal, _sunVR) * 0.55 + 0.45, 0.0, 1.0);
              float _sunBoost = mix(0.36, 1.32, pow(_backSun, 1.4)) * (0.45 + 0.55 * _sunWrap);
              float _upBias = clamp(vProcWNorm.y * 0.35 + 0.75, 0.45, 1.1);
              float _rMask = ${rimMaskExpr};
              vec3 _rimGold = vec3(1.0, 0.84, 0.46) * _fresnelRim * _sunBoost * _upBias * _rMask * ${rimStrength};
              reflectedLight.directSpecular += _rimGold;
            }
          }
        `;
      }

      if (sssChunk || causticsChunk || rimChunk) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_fragment_end>',
          '#include <lights_fragment_end>\n' + sssChunk + '\n' + causticsChunk + '\n' + rimChunk
        );
      }
      if (normalChunk) {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          {
            float _procDist = length(cameraPosition - vProcWPos);
            float _fx2Fade = 1.0 - smoothstep(10.0, 48.0, _procDist);
            float _fx2MicroFade = 1.0 - smoothstep(4.0, 22.0, _procDist);
            if (_fx2Fade > 0.002) {
              ${normalChunk}
            }
          }`
        );
      }
    };
    mat.needsUpdate = true;
    return mat;
  }

  // =========================================================
  // SHARED 3D WEAPON MODEL FACTORY (USED BY PLAYER & ENEMIES!)
  // =========================================================
  const gunDarkMat = isBaseline
    ? new THREE.MeshLambertMaterial({ color: 0x1e293b, flatShading: true })
    : applyProcSurface(new THREE.MeshStandardMaterial({
        color: 0x263244,
        roughness: isFxOn(3) ? 0.24 : 0.65,
        metalness: isFxOn(3) ? 0.85 : 0.15,
        envMapIntensity: isFxOn(3) ? 1.75 : 0.0
      }), 'metalWeapon');
  const gunMetalMat = isBaseline
    ? new THREE.MeshLambertMaterial({ color: 0x64748b, flatShading: true })
    : applyProcSurface(new THREE.MeshStandardMaterial({
        color: 0x6b7c93,
        roughness: isFxOn(3) ? 0.16 : 0.62,
        metalness: isFxOn(3) ? 0.94 : 0.15,
        envMapIntensity: isFxOn(3) ? 2.1 : 0.0
      }), 'metalWeapon');
  const gunAccentMat = isBaseline
    ? new THREE.MeshBasicMaterial({ color: 0x4ade80 })
    : new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: isFxOn(11) ? 2.5 : 0.55 });
  const enemyAccentMat = isBaseline
    ? new THREE.MeshBasicMaterial({ color: 0xfb7185 })
    : new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xf43f5e, emissiveIntensity: isFxOn(11) ? 2.7 : 0.65 });
  const shotgunPumpMat = isBaseline
    ? new THREE.MeshLambertMaterial({ color: 0xea580c, flatShading: true })
    : applyProcSurface(new THREE.MeshStandardMaterial({
        color: 0xea580c,
        roughness: isFxOn(3) ? 0.44 : 0.65,
        metalness: isFxOn(3) ? 0.30 : 0.1
      }), 'metalWeapon');

  // Effect 11: Softened HDR Emissive Flame-Burst Muzzle Flash Material (warm natural glow, non-blinding in shadows)
  let muzzleFlameSeq = 0;
  function createHdrMuzzleFlame(isEnemy = false) {
    const burstGroup = new THREE.Group();
    const seed = (++muzzleFlameSeq) * 1.731;
    const intensityScale = isEnemy ? 0.55 : 0.36;
    const flameMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: sharedWaterTimeUniform,
        uSeed: { value: seed },
        uIntensity: { value: intensityScale }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform float uTime;
        uniform float uSeed;
        uniform float uIntensity;
        varying vec2 vUv;

        float h21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
            mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          // vUv.y = 0 at barrel tip, 1 at forward flame tip; vUv.x = 0..1 across width
          vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
          float t = uTime * 28.0 + uSeed * 13.7;
          float n1 = vnoise(vec2(p.x * 3.8 + uSeed, p.y * 5.2 - t));
          float n2 = vnoise(vec2(p.x * 8.5 - t * 0.4, p.y * 10.5 - t * 1.4));
          float noise = n1 * 0.65 + n2 * 0.35;

          // Tapered soft flame jet profile
          float widthEnv = mix(0.60, 0.05, pow(clamp(p.y, 0.0, 1.0), 0.75));
          float tongue = abs(p.x) / max(widthEnv, 0.05);
          float lenFade = smoothstep(0.0, 0.16, p.y) * (1.0 - smoothstep(0.42, 0.96, p.y + (noise - 0.5) * 0.30));
          float shape = smoothstep(1.12, 0.14, tongue + (noise - 0.45) * 0.60) * lenFade;

          // Soft warm core near barrel mouth
          float coreDist = length(vec2(p.x * 1.85, (p.y - 0.20) * 2.2));
          float core = smoothstep(0.56, 0.06, coreDist + (noise - 0.5) * 0.16);

          float energy = max(shape * 0.85, core * 0.92);
          if (energy < 0.02) discard;

          // Balanced warm radiance: soft amber edges -> golden mid -> warm white core
          vec3 edgeCol = vec3(2.2, 0.55, 0.10);
          vec3 midCol = vec3(3.4, 1.65, 0.38);
          vec3 coreCol = vec3(4.6, 3.9, 2.9);
          vec3 col = mix(edgeCol, midCol, smoothstep(0.15, 0.68, shape));
          col = mix(col, coreCol, smoothstep(0.22, 0.90, core));

          gl_FragColor = vec4(col * energy * uIntensity, clamp(energy * 0.72, 0.0, 0.85));
        }
      `
    });

    const scale = isEnemy ? 1.02 : 0.72;
    const jetLen = 0.40 * scale;
    const jetW = 0.22 * scale;
    // 3 crossed longitudinal flame jets along -Z (forward from barrel)
    const jetGeo = new THREE.PlaneGeometry(jetW, jetLen);
    jetGeo.translate(0, jetLen * 0.44, 0);
    jetGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(jetGeo, flameMat);
      fin.rotation.z = (i * Math.PI) / 3;
      fin.layers.set(POST_AO_LAYER);
      burstGroup.add(fin);
    }

    // Soft front star-burst flare card perpendicular to barrel
    const starMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: sharedWaterTimeUniform,
        uSeed: { value: seed },
        uIntensity: { value: intensityScale * 0.85 }
      },
      vertexShader: flameMat.vertexShader,
      fragmentShader: `
        precision highp float;
        uniform float uTime;
        uniform float uSeed;
        uniform float uIntensity;
        varying vec2 vUv;
        void main() {
          vec2 c = (vUv - 0.5) * 2.0;
          float r = length(c);
          float a = atan(c.y, c.x);
          float spikes = 0.52 + 0.36 * pow(abs(cos(a * 3.0 + uSeed + uTime * 9.0)), 2.2);
          float star = smoothstep(spikes, 0.08, r);
          float core = smoothstep(0.32, 0.04, r);
          float e = max(star * 0.75, core * 0.88);
          if (e < 0.02) discard;
          vec3 col = mix(vec3(2.8, 1.15, 0.22), vec3(4.5, 3.9, 3.0), core);
          gl_FragColor = vec4(col * e * uIntensity, clamp(e * 0.65, 0.0, 0.8));
        }
      `
    });
    const starMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.26 * scale, 0.26 * scale), starMat);
    starMesh.position.set(0, 0, -0.04 * scale);
    starMesh.layers.set(POST_AO_LAYER);
    burstGroup.add(starMesh);

    return burstGroup;
  }

  // =========================================================
  // CUSTOM 3D WEAPON ASSET LOADER (assets/models/laserGun.glb + assets/textures/*.png)
  // =========================================================
  let customLaserGunTemplate = null;
  let customLaserGunMuzzleZ = -0.78;
  const pendingLaserGunHosts = [];
  const allLaserGunHosts = [];

  function attachLaserGunToHost(host) {
    if (!customLaserGunTemplate) return;
    if (!allLaserGunHosts.includes(host)) allLaserGunHosts.push(host);
    if (host.customNode) host.group.remove(host.customNode);
    const clone = customLaserGunTemplate.clone(true);
    clone.traverse(obj => {
      if (!obj.isMesh) return;
      obj.castShadow = host.isEnemy ? isFxOn(5) : false;
      obj.receiveShadow = host.isEnemy ? isFxOn(5) : false;
      // Tint enemy laser emitters vivid red-orange so player (blue) vs enemy (red) read clearly
      if (host.isEnemy && obj.material && obj.material.userData && obj.material.userData.isLaserEmissive) {
        const em = obj.material.clone();
        em.color.setHex(0xff3b22);
        em.emissive.setHex(0xff2410);
        em.emissiveIntensity = isFxOn(11) ? 3.4 : 1.4;
        obj.material = em;
      }
    });
    host.customNode = clone;
    host.group.add(clone);
    const useLight = !!(userSettings.lowPerfMode && host.isEnemy);
    clone.visible = !useLight;
    if (host.proceduralGroup) host.proceduralGroup.visible = useLight;
    host.muzzle.position.set(0, 0.02, customLaserGunMuzzleZ);
  }

  // Minimal self-contained GLB 2.0 parser (zero CDN needed, supports Blender GLB exports)
  function parseGlbArrayBuffer(buffer) {
    const view = new DataView(buffer);
    if (view.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) {
      throw new Error('Invalid GLB header');
    }
    let offset = 12;
    let json = null;
    let binStart = 0;
    while (offset + 8 <= view.byteLength) {
      const chunkLen = view.getUint32(offset, true);
      const chunkType = view.getUint32(offset + 4, true);
      offset += 8;
      if (chunkType === 0x4e4f534a) {
        const bytes = new Uint8Array(buffer, offset, chunkLen);
        json = JSON.parse(new TextDecoder('utf-8').decode(bytes));
      } else if (chunkType === 0x004e4942) {
        binStart = offset;
      }
      offset += chunkLen;
    }
    if (!json) throw new Error('Missing GLB JSON chunk');

    const compCountMap = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const getAccessor = idx => {
      const acc = json.accessors[idx];
      const bv = json.bufferViews[acc.bufferView];
      const byteOffset = binStart + (bv.byteOffset || 0) + (acc.byteOffset || 0);
      const itemSize = compCountMap[acc.type] || 1;
      const count = acc.count;
      const stride = bv.byteStride || 0;
      const Ctor = acc.componentType === 5126 ? Float32Array
        : acc.componentType === 5125 ? Uint32Array
        : acc.componentType === 5123 ? Uint16Array
        : acc.componentType === 5121 ? Uint8Array
        : Int16Array;
      const bpe = Ctor.BYTES_PER_ELEMENT;
      if (!stride || stride === itemSize * bpe) {
        const arr = new Ctor(buffer, byteOffset, count * itemSize);
        return { array: new Ctor(arr), itemSize };
      }
      const out = new Ctor(count * itemSize);
      const dv = new DataView(buffer);
      for (let i = 0; i < count; i++) {
        const base = byteOffset + i * stride;
        for (let k = 0; k < itemSize; k++) {
          const p = base + k * bpe;
          out[i * itemSize + k] = acc.componentType === 5126 ? dv.getFloat32(p, true)
            : acc.componentType === 5125 ? dv.getUint32(p, true)
            : acc.componentType === 5123 ? dv.getUint16(p, true)
            : dv.getUint8(p);
        }
      }
      return { array: out, itemSize };
    };

    const gltfMaterials = (json.materials || []).map(m => {
      const pbr = m.pbrMetallicRoughness || {};
      const c = pbr.baseColorFactor || [1, 1, 1, 1];
      const e = m.emissiveFactor;
      const extras = m.extras || {};
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(c[0], c[1], c[2]),
        roughness: pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.45,
        metalness: pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0.75
      });
      if (e && (e[0] > 0 || e[1] > 0 || e[2] > 0)) {
        mat.emissive = new THREE.Color(e[0], e[1], e[2]);
        mat.emissiveIntensity = isFxOn(11) ? 3.2 : 1.4;
      }
      mat.userData.useMetalTextures = !!extras.useMetalTextures;
      mat.userData.useRoughnessOnly = !!extras.useRoughnessOnly;
      mat.userData.isLaserEmissive = !!extras.isLaserEmissive;
      return mat;
    });

    const buildNode = nodeIdx => {
      const nd = json.nodes[nodeIdx];
      const obj = new THREE.Group();
      if (nd.matrix) {
        obj.applyMatrix4(new THREE.Matrix4().fromArray(nd.matrix));
      } else {
        if (nd.translation) obj.position.fromArray(nd.translation);
        if (nd.rotation) obj.quaternion.fromArray(nd.rotation);
        if (nd.scale) obj.scale.fromArray(nd.scale);
      }
      if (nd.mesh !== undefined && json.meshes && json.meshes[nd.mesh]) {
        const meshDef = json.meshes[nd.mesh];
        for (const prim of (meshDef.primitives || [])) {
          const geo = new THREE.BufferGeometry();
          const attrs = prim.attributes || {};
          if (attrs.POSITION !== undefined) {
            const a = getAccessor(attrs.POSITION);
            geo.setAttribute('position', new THREE.BufferAttribute(a.array, a.itemSize));
          }
          if (attrs.NORMAL !== undefined) {
            const a = getAccessor(attrs.NORMAL);
            geo.setAttribute('normal', new THREE.BufferAttribute(a.array, a.itemSize));
          }
          if (attrs.TEXCOORD_0 !== undefined) {
            const a = getAccessor(attrs.TEXCOORD_0);
            geo.setAttribute('uv', new THREE.BufferAttribute(a.array, a.itemSize));
          }
          if (prim.indices !== undefined) {
            const idxAcc = getAccessor(prim.indices);
            geo.setIndex(new THREE.BufferAttribute(idxAcc.array, 1));
          }
          if (!geo.attributes.normal) geo.computeVertexNormals();
          const mat = (prim.material !== undefined && gltfMaterials[prim.material])
            ? gltfMaterials[prim.material]
            : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.8 });
          obj.add(new THREE.Mesh(geo, mat));
        }
      }
      for (const childIdx of (nd.children || [])) {
        obj.add(buildNode(childIdx));
      }
      return obj;
    };

    const root = new THREE.Group();
    const sceneDef = (json.scenes && json.scenes[json.scene || 0]) || null;
    const rootNodes = (sceneDef && sceneDef.nodes) ? sceneDef.nodes : (json.nodes ? [0] : []);
    for (const ni of rootNodes) root.add(buildNode(ni));
    return root;
  }

  function loadCustomLaserGunAsset() {
    const texLoader = new THREE.TextureLoader();

    const loadOptionalTex = (url, isSRGB) => new Promise(resolve => {
      if (!url) { resolve(null); return; }
      texLoader.load(
        url,
        tex => {
          tex.flipY = false;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.encoding = isSRGB ? THREE.sRGBEncoding : THREE.LinearEncoding;
          tex.needsUpdate = true;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });

    const finalizeLaserGun = async (raw, texUrls) => {
      const [albedoMap, roughMap, metalMap] = await Promise.all([
        loadOptionalTex(texUrls.albedo, true),
        loadOptionalTex(texUrls.rough, false),
        loadOptionalTex(texUrls.metal, false)
      ]);

      // Normalize bounding box: orient longest axis along -Z (forward barrel) and scale to 1.05m
      const rawBox = new THREE.Box3().setFromObject(raw);
      const rawSize = new THREE.Vector3();
      rawBox.getSize(rawSize);

      const wrapper = new THREE.Group();
      const pivot = new THREE.Group();
      pivot.add(raw);

      if (rawSize.x > rawSize.z * 1.15) {
        pivot.rotation.y = Math.PI / 2;
      }
      pivot.updateMatrixWorld(true);

      const orientedBox = new THREE.Box3().setFromObject(pivot);
      const orientedSize = new THREE.Vector3();
      const orientedCenter = new THREE.Vector3();
      orientedBox.getSize(orientedSize);
      orientedBox.getCenter(orientedCenter);

      const maxDim = Math.max(orientedSize.x, orientedSize.y, orientedSize.z, 0.001);
      const normScale = 1.05 / maxDim;
      pivot.scale.setScalar(normScale);
      pivot.position.set(
        -orientedCenter.x * normScale,
        -orientedCenter.y * normScale - 0.01,
        -orientedCenter.z * normScale - 0.28
      );
      wrapper.add(pivot);
      wrapper.updateMatrixWorld(true);

      const finalBox = new THREE.Box3().setFromObject(wrapper);
      customLaserGunMuzzleZ = Math.min(-0.62, finalBox.min.z - 0.03);

      // Apply custom PBR textures selectively so brushed steel, crimson body, black fittings & blue laser emitters stay distinct
      wrapper.traverse(obj => {
        if (!obj.isMesh) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const upgraded = mats.map(m => {
          const next = (m && m.isMeshStandardMaterial)
            ? m.clone()
            : new THREE.MeshStandardMaterial({ color: (m && m.color) ? m.color.clone() : new THREE.Color(0xffffff) });
          next.userData = Object.assign({}, m && m.userData);
          if (next.userData.isLaserEmissive) {
            next.envMapIntensity = isFxOn(3) ? 1.2 : 0.0;
            next.emissiveIntensity = isFxOn(11) ? 3.2 : 1.4;
          } else if (next.userData.useMetalTextures) {
            if (albedoMap) {
              next.map = albedoMap;
              next.color.setHex(0xffffff);
            }
            if (roughMap) {
              next.roughnessMap = roughMap;
              next.roughness = 0.95;
            }
            if (metalMap) {
              next.metalnessMap = metalMap;
              next.metalness = 0.95;
            }
            next.envMapIntensity = isFxOn(3) ? 1.65 : 0.0;
          } else {
            // Preserve crimson / matte-black Blender body colors with subtle brushed roughness
            if (roughMap) {
              next.roughnessMap = roughMap;
              next.roughness = 0.85;
            }
            next.envMapIntensity = isFxOn(3) ? 1.25 : 0.0;
          }
          next.needsUpdate = true;
          return next;
        });
        obj.material = Array.isArray(obj.material) ? upgraded : upgraded[0];
      });

      customLaserGunTemplate = wrapper;
      for (const host of pendingLaserGunHosts) {
        attachLaserGunToHost(host);
      }
    };

    // 1. Prefer local file://-safe inline bundle (assets/models/laserGun.bundle.js)
    const bundle = window.__LASER_GUN_BUNDLE__;
    if (bundle && bundle.glbBase64) {
      try {
        const binStr = atob(bundle.glbBase64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
        const raw = parseGlbArrayBuffer(bytes.buffer);
        finalizeLaserGun(raw, {
          albedo: bundle.albedoUrl,
          rough: bundle.roughUrl,
          metal: bundle.metalUrl
        });
        return;
      } catch (err) {
        console.warn('Failed to parse laserGun bundle:', err);
      }
    }

    // 2. Fallback: HTTP/HTTPS fetch for server / GitHub Pages without bundle
    const httpTex = {
      albedo: 'assets/textures/metalTexture.png',
      rough: 'assets/textures/metalRoughness.png',
      metal: 'assets/textures/metalMetalic.png'
    };
    if (typeof THREE.GLTFLoader === 'function') {
      new THREE.GLTFLoader().load('assets/models/laserGun.glb', gltf => finalizeLaserGun(gltf.scene, httpTex), undefined, () => {});
    } else {
      fetch('assets/models/laserGun.glb')
        .then(r => (r.ok ? r.arrayBuffer() : null))
        .then(buf => { if (buf) return finalizeLaserGun(parseGlbArrayBuffer(buf), httpTex); })
        .catch(() => {});
    }
  }
  loadCustomLaserGunAsset();

  // =========================================================
  // CUSTOM 3D OAK TREE ASSET LOADER (assets/models/oakTree.bundle.js + oakTree.glb)
  // =========================================================
  let customOakTreeTemplate = null;
  const pendingOakTreeHosts = [];
  const allOakTreeHosts = [];

  function attachOakTreeToHost(host) {
    if (!customOakTreeTemplate) return;
    if (!allOakTreeHosts.includes(host)) allOakTreeHosts.push(host);
    if (host.customNode) host.group.remove(host.customNode);
    const clone = customOakTreeTemplate.clone(true);
    clone.scale.setScalar(host.scale);
    clone.rotation.y = host.rotY;
    host.customNode = clone;
    host.group.add(clone);
    const useLight = !!userSettings.lowPerfMode;
    clone.visible = !useLight;
    if (host.proceduralGroup) host.proceduralGroup.visible = useLight;
  }

  function applyLowPerfAssets(isLow) {
    allOakTreeHosts.forEach(host => {
      if (host.customNode) host.customNode.visible = !isLow;
      if (host.proceduralGroup) host.proceduralGroup.visible = isLow;
    });
    allLaserGunHosts.forEach(host => {
      if (!host.isEnemy) return;
      if (host.customNode) host.customNode.visible = !isLow;
      if (host.proceduralGroup) host.proceduralGroup.visible = isLow;
    });
    if (typeof rooftopRainGeo !== 'undefined' && rooftopRainGeo) {
      rooftopRainGeo.setDrawRange(0, isLow ? 350 : 1400);
    }
  }

  function loadCustomOakTreeAsset() {
    const texLoader = new THREE.TextureLoader();
    const loadTex = url => new Promise(resolve => {
      if (!url) return resolve(null);
      texLoader.load(
        url,
        tex => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.encoding = THREE.sRGBEncoding;
          tex.needsUpdate = true;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });

    const finalizeOakTree = async (raw, texUrls) => {
      const [leafTex1, leafTex2, barkTex] = await Promise.all([
        loadTex(texUrls.leaf1),
        loadTex(texUrls.leaf2),
        loadTex(texUrls.bark)
      ]);

      const rawBox = new THREE.Box3().setFromObject(raw);
      const rawSize = new THREE.Vector3();
      const rawCenter = new THREE.Vector3();
      rawBox.getSize(rawSize);
      rawBox.getCenter(rawCenter);

      // Normalize tree height to ~4.4m at scale=1.0 and ground base cleanly at Y=0
      const wrapper = new THREE.Group();
      const pivot = new THREE.Group();
      pivot.add(raw);
      const normScale = 4.4 / Math.max(rawSize.y, 0.01);
      pivot.scale.setScalar(normScale);
      pivot.position.set(
        -rawCenter.x * normScale,
        -rawBox.min.y * normScale - 0.06,
        -rawCenter.z * normScale
      );
      wrapper.add(pivot);

      const barkMat = new THREE.MeshStandardMaterial({
        map: barkTex || null,
        color: barkTex ? 0xffffff : 0x5c381b,
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: isFxOn(3) ? 0.14 : 0.0
      });
      const leafMat1 = new THREE.MeshStandardMaterial({
        map: leafTex1 || null,
        color: leafTex1 ? 0xf2fff0 : 0x2f6b3a,
        alphaTest: leafTex1 ? 0.42 : 0.0,
        side: THREE.DoubleSide,
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: isFxOn(3) ? 0.16 : 0.0
      });
      const leafMat2 = new THREE.MeshStandardMaterial({
        map: leafTex2 || leafTex1 || null,
        color: (leafTex2 || leafTex1) ? 0xf7fff0 : 0x3b7a42,
        alphaTest: (leafTex2 || leafTex1) ? 0.42 : 0.0,
        side: THREE.DoubleSide,
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: isFxOn(3) ? 0.16 : 0.0
      });

      wrapper.traverse(obj => {
        if (!obj.isMesh) return;
        const n = ((obj.name || '') + ' ' + ((obj.material && obj.material.name) || '')).toLowerCase();
        const isLeaf = n.includes('leaf');
        if (isLeaf && n.includes('2')) {
          obj.material = leafMat2;
        } else if (isLeaf) {
          obj.material = leafMat1;
        } else {
          obj.material = barkMat;
        }
        // Skip alphaTest DoubleSide leaf shadow rasterization (huge GPU win, trunk still casts clean shade)
        obj.castShadow = !isLeaf && CAST_SUN_SHADOW;
        obj.receiveShadow = isFxOn(5);
      });

      customOakTreeTemplate = wrapper;
      pendingOakTreeHosts.forEach(attachOakTreeToHost);
    };

    const bundle = typeof window !== 'undefined' ? window.__OAK_TREE_BUNDLE__ : null;
    if (bundle && bundle.glbBase64) {
      try {
        const binStr = atob(bundle.glbBase64);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
        const parsed = parseGlbArrayBuffer(bytes.buffer);
        const t = bundle.textures || {};
        finalizeOakTree(parsed, {
          leaf1: t['Leaf Texture Oak'] || null,
          leaf2: t['Leaf Texture Oak2'] || null,
          bark: t['bark_willow_02_diff_2k'] || null
        });
        return;
      } catch (err) {
        console.warn('Inline oakTree bundle parse failed:', err);
      }
    }

    if (typeof window !== 'undefined' && window.location && window.location.protocol !== 'file:') {
      const httpTex = {
        leaf1: 'assets/textures/oak_Leaf_Texture_Oak.png',
        leaf2: 'assets/textures/oak_Leaf_Texture_Oak2.png',
        bark: 'assets/textures/oak_bark_willow_02_diff_2k.jpg'
      };
      fetch('assets/models/oakTree.glb')
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))))
        .then(buf => finalizeOakTree(parseGlbArrayBuffer(buf), httpTex))
        .catch(() => {});
    }
  }
  loadCustomOakTreeAsset();

  function createWeaponModel(type, isEnemy = false) {
    const group = new THREE.Group();
    const accentMat = isEnemy ? enemyAccentMat : gunAccentMat;
    let proceduralGroup = null;

    if (type === 'rifle') {
      proceduralGroup = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.56), gunDarkMat);
      body.position.set(0, 0, -0.15);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 8), gunMetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.02, -0.55);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.09), gunMetalMat);
      mag.position.set(0, -0.14, -0.14);
      mag.rotation.x = 0.2;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.28), accentMat);
      rail.position.set(0, 0.075, -0.12);
      proceduralGroup.add(body, barrel, mag, rail);
      group.add(proceduralGroup);
    } else if (type === 'railgun') {
      // Sleek twin-rail electromagnetic energy rifle
      const railGlowMat = new THREE.MeshStandardMaterial({
        color: isEnemy ? 0xf43f5e : 0x38bdf8,
        emissive: isEnemy ? 0xe11d48 : 0x0ea5e9,
        emissiveIntensity: isFxOn(11) ? 2.4 : 1.1,
        roughness: 0.2,
        metalness: 0.3
      });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.52), gunDarkMat);
      chassis.position.set(0, 0, -0.14);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.62), gunMetalMat);
      railTop.position.set(0, 0.055, -0.54);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.62), gunMetalMat);
      railBot.position.set(0, -0.025, -0.54);
      const coreRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 8), railGlowMat);
      coreRod.rotation.x = Math.PI / 2;
      coreRod.position.set(0, 0.015, -0.52);
      const coil1 = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.095, 0.035), railGlowMat);
      coil1.position.set(0, 0.015, -0.44);
      const coil2 = coil1.clone();
      coil2.position.z = -0.62;
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.22, 8), gunDarkMat);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.105, -0.18);
      group.add(chassis, railTop, railBot, coreRod, coil1, coil2, scope);
    } else {
      // Shotgun
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.5), gunDarkMat);
      body.position.set(0, -0.01, -0.12);
      const barrel1 = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.46, 8), gunMetalMat);
      barrel1.rotation.x = Math.PI / 2;
      barrel1.position.set(-0.028, 0.03, -0.48);
      const barrel2 = barrel1.clone();
      barrel2.position.x = 0.028;
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.2), shotgunPumpMat);
      pump.position.set(0, -0.04, -0.42);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.2), accentMat);
      rail.position.set(0, 0.07, -0.12);
      group.add(body, barrel1, barrel2, pump, rail);
    }

    const muzzle = isFxOn(11)
      ? createHdrMuzzleFlame(isEnemy)
      : new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 6, 6),
          new THREE.MeshBasicMaterial({ color: type === 'railgun' ? 0x38bdf8 : 0xfef08a })
        );
    muzzle.position.set(0, 0.02, type === 'railgun' ? -0.88 : -0.78);
    muzzle.visible = false;
    group.add(muzzle);

    if (type === 'rifle') {
      const host = { group, muzzle, proceduralGroup, isEnemy, customNode: null };
      pendingLaserGunHosts.push(host);
      if (customLaserGunTemplate) attachLaserGunToHost(host);
    }

    return { group, muzzle };
  }

  // =========================================================
  // EFFECT 4: CONTACT SHADOW & FLOOR AO SKIRT HELPERS
  // =========================================================
  function createContactShadowTexture() {
    const s = 128;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0.0, 'rgba(6, 12, 8, 0.72)');
    g.addColorStop(0.45, 'rgba(6, 12, 8, 0.36)');
    g.addColorStop(0.78, 'rgba(6, 12, 8, 0.10)');
    g.addColorStop(1.0, 'rgba(6, 12, 8, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return new THREE.CanvasTexture(c);
  }

  function createBoxAoSkirtTexture() {
    const s = 128;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(s, s);
    const d = img.data;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const u = Math.abs((x + 0.5) / s - 0.5) * 2;
        const v = Math.abs((y + 0.5) / s - 0.5) * 2;
        const edge = Math.max(u, v);
        // Dark under/near box footprint, smoothly fading to transparent at outer skirt
        const alpha = edge < 0.72 ? 0.62 : Math.max(0, 1 - (edge - 0.72) / 0.28) * 0.62;
        const smooth = alpha * alpha / 0.62;
        const idx = (y * s + x) * 4;
        d[idx] = 8;
        d[idx + 1] = 14;
        d[idx + 2] = 10;
        d[idx + 3] = Math.round(Math.min(1, smooth) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    return new THREE.CanvasTexture(c);
  }

  const contactShadowTex = isFxOn(4) ? createContactShadowTexture() : null;
  const boxAoSkirtTex = isFxOn(4) ? createBoxAoSkirtTexture() : null;
  const boxAoSkirtMat = isFxOn(4)
    ? new THREE.MeshBasicMaterial({
        map: boxAoSkirtTex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1
      })
    : null;

  function createContactShadowMesh(radius, opacity = 0.75) {
    if (!isFxOn(4) || !contactShadowTex) return null;
    const mat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), mat);
    disc.rotation.x = -Math.PI / 2;
    return disc;
  }

  // =========================================================
  // PROCEDURAL NOISE GREENHOUSE ARENA (112 x 112)
  // =========================================================
  const ARENA_HALF = 56;
  const colliders = []; // { minX, maxX, minZ, maxZ, maxY }
  const worldMeshes = [];

  function addSolidBox(x, y, z, w, h, d, mat, registerCollider = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = !isBaseline;
    mesh.receiveShadow = !isBaseline;
    scene.add(mesh);
    worldMeshes.push(mesh);

    // Effect 4: Floor contact AO skirt where planters, crates, pillars & fountain meet the marble floor
    if (isFxOn(4) && boxAoSkirtMat && (y - h / 2) <= 0.15 && Math.min(w, d) >= 0.8) {
      const skirt = new THREE.Mesh(new THREE.PlaneGeometry(w + 1.25, d + 1.25), boxAoSkirtMat);
      skirt.rotation.x = -Math.PI / 2;
      skirt.position.set(x, 0.01, z);
      scene.add(skirt);
    }

    if (registerCollider) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        maxY: y + h / 2
      });
    }
    return mesh;
  }

  function addTreeOrPlant(x, baseY, z, scale = 1.0, flowerColor = null) {
    const group = new THREE.Group();
    group.position.set(x, baseY, z);

    const nShade = fbm2D(x * 0.12, z * 0.12, 3, 701);
    const proceduralGroup = new THREE.Group();
    const trunkMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0x6b4423, flatShading: true })
      : applyProcSurface(new THREE.MeshStandardMaterial({ color: 0x5c381b, roughness: isFxOn(3) ? 0.97 : 0.68, metalness: 0.0, envMapIntensity: isFxOn(3) ? 0.14 : 0.0 }), 'bark');
    const leafCol1 = new THREE.Color().setHSL(0.31 + (nShade - 0.5) * 0.06, 0.58, isBaseline ? (0.28 + nShade * 0.1) : (0.19 + nShade * 0.08));
    const leafCol2 = new THREE.Color().setHSL(0.28 + (nShade - 0.5) * 0.06, 0.64, isBaseline ? (0.38 + nShade * 0.1) : (0.26 + nShade * 0.09));
    const leafMat1 = isBaseline
      ? new THREE.MeshLambertMaterial({ color: leafCol1, flatShading: true })
      : applyProcSurface(new THREE.MeshStandardMaterial({ color: leafCol1, roughness: isFxOn(3) ? 0.92 : 0.65, metalness: 0.0, envMapIntensity: isFxOn(3) ? 0.16 : 0.0 }), 'foliage');
    const leafMat2 = isBaseline
      ? new THREE.MeshLambertMaterial({ color: leafCol2, flatShading: true })
      : applyProcSurface(new THREE.MeshStandardMaterial({ color: leafCol2, roughness: isFxOn(3) ? 0.92 : 0.65, metalness: 0.0, envMapIntensity: isFxOn(3) ? 0.16 : 0.0 }), 'foliage');

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, 2.2 * scale, 7), trunkMat);
    trunk.position.y = 1.1 * scale;
    trunk.castShadow = CAST_SUN_SHADOW;
    trunk.receiveShadow = isFxOn(5);
    proceduralGroup.add(trunk);

    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35 * scale, 0), leafMat1);
    crown1.position.set(0, 2.6 * scale, 0);
    crown1.rotation.set(nShade * 2, nShade * 4, 0);
    crown1.castShadow = CAST_SUN_SHADOW;
    crown1.receiveShadow = isFxOn(5) || isFxOn(6);
    proceduralGroup.add(crown1);

    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * scale, 0), leafMat2);
    crown2.position.set(0.55 * scale, 3.2 * scale, 0.35 * scale);
    crown2.castShadow = CAST_SUN_SHADOW;
    crown2.receiveShadow = isFxOn(5) || isFxOn(6);
    proceduralGroup.add(crown2);

    group.add(proceduralGroup);

    // Register host so custom 3D Oak Tree model replaces procedural fallback automatically
    const host = { group, proceduralGroup, scale, rotY: nShade * Math.PI * 2, customNode: null };
    pendingOakTreeHosts.push(host);
    if (customOakTreeTemplate) attachOakTreeToHost(host);

    scene.add(group);
  }

  // --- High-Detail Procedural PBR Textures for EVERY Greenhouse Part ---
  const ghMaxAniso = Math.min(16, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 8);
  const prepGhTex = (canvas, rx = 1, ry = 1, isColor = true) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = ghMaxAniso;
    if (isColor && !isBaseline) tex.encoding = THREE.sRGBEncoding;
    return tex;
  };

  // 1. Warm Terracotta Brick Masonry (Planters & Perimeter Base Walls)
  const ghBrickTex = (() => {
    const colC = document.createElement('canvas'); colC.width = colC.height = 512;
    const cc = colC.getContext('2d');
    const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
    const bc = bmpC.getContext('2d');
    cc.fillStyle = '#c8bfb0'; cc.fillRect(0, 0, 512, 512);
    bc.fillStyle = '#383838'; bc.fillRect(0, 0, 512, 512);
    const rows = 8, cols = 4, bh = 512 / rows, bw = 512 / cols;
    const tones = ['#9e5138', '#a9583e', '#8f4730', '#b16044', '#974c34'];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const bx = c * bw + off + 4, by = r * bh + 4;
        cc.fillStyle = tones[(r * 7 + c * 3 + 12) % tones.length];
        cc.fillRect(bx, by, bw - 8, bh - 8);
        bc.fillStyle = '#b8b8b8';
        bc.fillRect(bx, by, bw - 8, bh - 8);
        for (let s = 0; s < 36; s++) {
          const sx = bx + ((s * 31 + r * 17) % Math.max(1, bw - 10));
          const sy = by + ((s * 19 + c * 23) % Math.max(1, bh - 10));
          cc.fillStyle = (s % 2 === 0) ? 'rgba(255,232,204,0.10)' : 'rgba(30,14,8,0.16)';
          cc.fillRect(sx, sy, 3, 2);
          bc.fillStyle = (s % 2 === 0) ? '#cecece' : '#888888';
          bc.fillRect(sx, sy, 3, 2);
        }
      }
    }
    return { map: prepGhTex(colC, 2, 1, true), bump: prepGhTex(bmpC, 2, 1, false) };
  })();

  // 2. Warm Cedar Wood Crates (Planks + Cross Bracing + Grain)
  const ghWoodTex = (() => {
    const colC = document.createElement('canvas'); colC.width = colC.height = 512;
    const cc = colC.getContext('2d');
    const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
    const bc = bmpC.getContext('2d');
    cc.fillStyle = '#8b5e38'; cc.fillRect(0, 0, 512, 512);
    bc.fillStyle = '#808080'; bc.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 150; i++) {
      const y = (i * 3.5) % 512;
      cc.strokeStyle = (i % 3 === 0) ? 'rgba(218,170,118,0.22)' : 'rgba(54,32,14,0.34)';
      cc.lineWidth = 1.5 + (i % 2);
      cc.beginPath(); cc.moveTo(0, y); cc.bezierCurveTo(180, y + Math.sin(i * 0.3) * 6, 340, y - Math.cos(i * 0.25) * 5, 512, y); cc.stroke();
      bc.strokeStyle = (i % 3 === 0) ? '#9a9a9a' : '#606060';
      bc.beginPath(); bc.moveTo(0, y); bc.lineTo(512, y); bc.stroke();
    }
    // Horizontal plank gaps + crate border frame
    cc.strokeStyle = 'rgba(28,16,8,0.55)'; cc.lineWidth = 4;
    bc.strokeStyle = '#282828'; bc.lineWidth = 5;
    [128, 256, 384].forEach(py => {
      cc.beginPath(); cc.moveTo(0, py); cc.lineTo(512, py); cc.stroke();
      bc.beginPath(); bc.moveTo(0, py); bc.lineTo(512, py); bc.stroke();
    });
    cc.strokeStyle = '#684324'; cc.lineWidth = 28; cc.strokeRect(14, 14, 484, 484);
    bc.strokeStyle = '#c8c8c8'; bc.lineWidth = 28; bc.strokeRect(14, 14, 484, 484);
    return { map: prepGhTex(colC, 1, 1, true), bump: prepGhTex(bmpC, 1, 1, false) };
  })();

  // 3. Rich Organic Botanical Mulch Soil
  const ghSoilTex = (() => {
    const colC = document.createElement('canvas'); colC.width = colC.height = 256;
    const cc = colC.getContext('2d');
    const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
    const bc = bmpC.getContext('2d');
    cc.fillStyle = '#3b281a'; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = '#787878'; bc.fillRect(0, 0, 256, 256);
    const cols = ['#4e3623', '#2c1d12', '#624731', '#382517', '#74563d'];
    for (let i = 0; i < 1200; i++) {
      const x = (i * 67 + 13) % 256, y = (i * 113 + 29) % 256;
      const sz = 2 + (i % 5);
      cc.fillStyle = cols[i % cols.length]; cc.fillRect(x, y, sz, sz * 0.8);
      bc.fillStyle = (i % 2 === 0) ? '#aaaaaa' : '#4a4a4a'; bc.fillRect(x, y, sz, sz * 0.8);
    }
    return { map: prepGhTex(colC, 3, 2, true), bump: prepGhTex(bmpC, 3, 2, false) };
  })();

  // 4. Layered Botanical Foliage Bushes
  const ghFoliageTex = (() => {
    const colC = document.createElement('canvas'); colC.width = colC.height = 256;
    const cc = colC.getContext('2d');
    const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
    const bc = bmpC.getContext('2d');
    cc.fillStyle = '#1f4f32'; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = '#707070'; bc.fillRect(0, 0, 256, 256);
    const greens = ['#2b6b42', '#1a4229', '#387d4e', '#235937', '#4a8c57'];
    for (let i = 0; i < 95; i++) {
      const x = (i * 53 + 17) % 256, y = (i * 89 + 31) % 256;
      const ang = (i % 8) * 0.4;
      cc.fillStyle = greens[i % greens.length];
      cc.beginPath(); cc.ellipse(x, y, 22, 10, ang, 0, Math.PI * 2); cc.fill();
      bc.fillStyle = (i % 2 === 0) ? '#b0b0b0' : '#585858';
      bc.beginPath(); bc.ellipse(x, y, 22, 10, ang, 0, Math.PI * 2); bc.fill();
    }
    return { map: prepGhTex(colC, 2, 2, true), bump: prepGhTex(bmpC, 2, 2, false) };
  })();

  // 5. Lush Botanical Lawn Texture
  const ghLawnTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#47722c'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = (i * 73) % 256, y = (i * 131) % 256;
      ctx.fillStyle = (i % 3 === 0) ? '#5a8a38' : ((i % 3 === 1) ? '#3b6123' : '#6b9a43');
      ctx.fillRect(x, y, 2, 5);
    }
    return prepGhTex(c, 36, 36, true);
  })();

  // 6. Brushed Botanical Bronze-Iron Conservatory Steel Frame
  const ghSteelTex = (() => {
    const colC = document.createElement('canvas'); colC.width = colC.height = 256;
    const cc = colC.getContext('2d');
    const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
    const bc = bmpC.getContext('2d');
    cc.fillStyle = '#1f362c'; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = '#808080'; bc.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      cc.fillStyle = (y % 4 === 0) ? 'rgba(220,235,215,0.06)' : 'rgba(6,12,8,0.10)';
      cc.fillRect(0, y, 256, 1);
      bc.fillStyle = (y % 4 === 0) ? '#989898' : '#686868';
      bc.fillRect(0, y, 256, 1);
    }
    // Architectural rivets along edge
    for (let ry = 16; ry < 256; ry += 48) {
      cc.fillStyle = '#314d40'; cc.beginPath(); cc.arc(16, ry, 4, 0, Math.PI * 2); cc.fill();
      cc.beginPath(); cc.arc(240, ry, 4, 0, Math.PI * 2); cc.fill();
      bc.fillStyle = '#dadada'; bc.beginPath(); bc.arc(16, ry, 4, 0, Math.PI * 2); bc.fill();
      bc.beginPath(); bc.arc(240, ry, 4, 0, Math.PI * 2); bc.fill();
    }
    return { map: prepGhTex(colC, 1, 4, true), bump: prepGhTex(bmpC, 1, 4, false) };
  })();

  // 7. Carved Warm Travertine Stone Masonry (Central Fountain Basin)
  const ghStoneTex = (() => {
    const colC = document.createElement('canvas'); colC.width = colC.height = 512;
    const cc = colC.getContext('2d');
    const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
    const bc = bmpC.getContext('2d');
    cc.fillStyle = '#dcd2c0'; cc.fillRect(0, 0, 512, 512);
    bc.fillStyle = '#848484'; bc.fillRect(0, 0, 512, 512);
    for (let v = 0; v < 40; v++) {
      const y = (v * 13) % 512;
      cc.strokeStyle = (v % 2 === 0) ? 'rgba(155,136,112,0.18)' : 'rgba(255,248,236,0.22)';
      cc.lineWidth = 2 + (v % 3);
      cc.beginPath(); cc.moveTo(0, y); cc.bezierCurveTo(180, y + 10, 340, y - 8, 512, y + 4); cc.stroke();
    }
    for (let i = 0; i < 1200; i++) {
      const x = (i * 83) % 512, y = (i * 149) % 512;
      cc.fillStyle = (i % 2 === 0) ? 'rgba(255,250,240,0.09)' : 'rgba(85,72,58,0.10)';
      cc.fillRect(x, y, 3, 2);
      bc.fillStyle = (i % 2 === 0) ? '#9e9e9e' : '#646464';
      bc.fillRect(x, y, 3, 2);
    }
    // Ashlar carved stone seams
    cc.strokeStyle = 'rgba(92,80,66,0.42)'; cc.lineWidth = 3;
    bc.strokeStyle = '#323232'; bc.lineWidth = 4;
    for (let r = 0; r < 4; r++) {
      const y = r * 128;
      cc.beginPath(); cc.moveTo(0, y); cc.lineTo(512, y); cc.stroke();
      bc.beginPath(); bc.moveTo(0, y); bc.lineTo(512, y); bc.stroke();
      const ox = (r % 2) * 128;
      [ox, ox + 256].forEach(x => {
        cc.beginPath(); cc.moveTo(x % 512, y); cc.lineTo(x % 512, y + 128); cc.stroke();
        bc.beginPath(); bc.moveTo(x % 512, y); bc.lineTo(x % 512, y + 128); bc.stroke();
      });
    }
    return { map: prepGhTex(colC, 2, 1, true), bump: prepGhTex(bmpC, 2, 1, false) };
  })();

  // 8. Closed Coffered Timber & Acoustic Conservatory Ceiling
  const ghCeilingTex = (() => {
    const colC = document.createElement('canvas'); colC.width = colC.height = 512;
    const cc = colC.getContext('2d');
    const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
    const bc = bmpC.getContext('2d');
    cc.fillStyle = '#ddd2c1'; cc.fillRect(0, 0, 512, 512);
    bc.fillStyle = '#888888'; bc.fillRect(0, 0, 512, 512);
    for (let ty = 0; ty < 2; ty++) {
      for (let tx = 0; tx < 2; tx++) {
        const ox = tx * 256, oy = ty * 256;
        // Warm recessed acoustic timber-slat coffer
        cc.fillStyle = ((tx + ty) % 2 === 0) ? '#d6c8b4' : '#cfc0aa';
        cc.fillRect(ox + 12, oy + 12, 232, 232);
        for (let s = 18; s < 238; s += 14) {
          cc.fillStyle = 'rgba(104,76,48,0.22)'; cc.fillRect(ox + 14, oy + s, 228, 3);
          bc.fillStyle = '#565656'; bc.fillRect(ox + 14, oy + s, 228, 3);
        }
        // Dark bronze-wood coffer border
        cc.strokeStyle = '#473c32'; cc.lineWidth = 14; cc.strokeRect(ox + 7, oy + 7, 242, 242);
        bc.strokeStyle = '#d4d4d4'; bc.lineWidth = 14; bc.strokeRect(ox + 7, oy + 7, 242, 242);
      }
    }
    return { map: prepGhTex(colC, 16, 16, true), bump: prepGhTex(bmpC, 16, 16, false) };
  })();

  // 9. Warm Frosted Softbox Diffuser Texture
  const ghSoftboxTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 64, 12, 128, 64, 130);
    g.addColorStop(0.0, '#fff7e8');
    g.addColorStop(0.55, '#ffe6be');
    g.addColorStop(0.88, '#e8c48d');
    g.addColorStop(1.0, '#b58d58');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(130,96,58,0.12)';
    for (let x = 24; x < 256; x += 32) ctx.fillRect(x, 0, 2, 128);
    return prepGhTex(c, 1, 1, true);
  })();

  const sharedBrickMat = isBaseline
    ? new THREE.MeshLambertMaterial({ color: 0xa8573d, flatShading: true })
    : new THREE.MeshStandardMaterial({
        map: ghBrickTex.map,
        bumpMap: ghBrickTex.bump,
        bumpScale: 0.022,
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.0,
        envMapIntensity: isFxOn(3) ? 0.14 : 0.0
      });
  const sharedWoodMat = isBaseline
    ? new THREE.MeshLambertMaterial({ color: 0x8b5e3c, flatShading: true })
    : new THREE.MeshStandardMaterial({
        map: ghWoodTex.map,
        bumpMap: ghWoodTex.bump,
        bumpScale: 0.020,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.03,
        envMapIntensity: isFxOn(3) ? 0.16 : 0.0
      });

  function addPlanterBed(x, z, w, d, withTrees = true) {
    const soilMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0x4a3525, flatShading: true })
      : new THREE.MeshStandardMaterial({
          map: ghSoilTex.map,
          bumpMap: ghSoilTex.bump,
          bumpScale: 0.024,
          color: 0xffffff,
          roughness: 0.94,
          metalness: 0.0,
          envMapIntensity: isFxOn(3) ? 0.08 : 0.0
        });
    const bushMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0x2f855a, flatShading: true })
      : new THREE.MeshStandardMaterial({
          map: ghFoliageTex.map,
          bumpMap: ghFoliageTex.bump,
          bumpScale: 0.018,
          color: 0xffffff,
          roughness: 0.84,
          metalness: 0.0,
          envMapIntensity: isFxOn(3) ? 0.16 : 0.0
        });

    const bedH = 1.25;
    addSolidBox(x, bedH / 2, z, w, bedH, d, sharedBrickMat, true);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.35, 0.12, d - 0.35), soilMat);
    soil.position.set(x, bedH + 0.02, z);
    soil.receiveShadow = !isBaseline;
    scene.add(soil);

    const flowerPalette = [0xf472b6, 0xfacc15, 0xfb7185, 0xc084fc, 0xfb923c];
    const span = Math.max(w, d);
    const alongX = w >= d;
    const count = Math.max(2, Math.floor(span / 3.0));

    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count - 0.5;
      const px = alongX ? x + t * (w - 2.2) : x;
      const pz = alongX ? z : z + t * (d - 2.2);
      const n = fbm2D(px * 0.15, pz * 0.15, 3, 2026);

      if (withTrees && n > 0.46) {
        const flower = n > 0.58 ? flowerPalette[Math.floor(n * 20) % flowerPalette.length] : null;
        addTreeOrPlant(px, bedH, pz, 0.75 + n * 0.55, flower);
      } else {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75 + n * 0.35, 0), bushMat);
        bush.position.set(px, bedH + 0.65, pz);
        bush.castShadow = isFxOn(5);
        bush.receiveShadow = isFxOn(5) || isFxOn(6);
        scene.add(bush);
      }
    }
  }

  function buildGreenhouse() {
    // 1. Floor (flat-shaded baseline vs glossy procedural marble)
    let floorMat;
    if (isBaseline) {
      floorMat = new THREE.MeshLambertMaterial({ color: 0xd4cbb8, flatShading: true });
    } else if (isFxOn(1) || isFxOn(2) || isFxOn(3) || isFxOn(4)) {
      floorMat = applyProcSurface(new THREE.MeshPhysicalMaterial({
        color: 0xf4eee2,
        roughness: isFxOn(3) ? 0.16 : 0.65,
        metalness: isFxOn(3) ? 0.05 : 0.0,
        clearcoat: isFxOn(3) ? 0.90 : 0.0,
        clearcoatRoughness: isFxOn(3) ? 0.06 : 0.9,
        reflectivity: isFxOn(3) ? 0.95 : 0.2,
        // Keep PMREM reflection crisp without flooding shaded travertine with ambient sky light
        envMapIntensity: isFxOn(3) ? 0.42 : 0.0
      }), 'marble');
    } else {
      const floorTexSet = createNoiseMarbleFloorTextures();
      floorMat = new THREE.MeshPhysicalMaterial({
        map: floorTexSet.map,
        roughnessMap: floorTexSet.roughnessMap,
        bumpMap: floorTexSet.bumpMap,
        bumpScale: 0.025,
        roughness: 0.65,
        metalness: 0.0,
        clearcoat: 0.0,
        reflectivity: 0.2,
        envMapIntensity: 0.0
      });
    }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = !isBaseline;
    scene.add(floor);
    worldMeshes.push(floor);

    // Outer sunlit botanical lawn outside the glasshouse (textured lush grass)
    const lawn = new THREE.Mesh(
      new THREE.PlaneGeometry(340, 340),
      isBaseline
        ? new THREE.MeshLambertMaterial({ color: 0x558b2f, flatShading: true })
        : new THREE.MeshStandardMaterial({ map: ghLawnTex, roughness: 0.94, metalness: 0.02 })
    );
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.06;
    scene.add(lawn);

    // 2. Architectural Glass Walls & Roof + Brushed Bronze-Iron Steel Mullions
    const frameMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0x1d3a2f, flatShading: true })
      : applyProcSurface(new THREE.MeshStandardMaterial({
          map: ghSteelTex.map,
          bumpMap: ghSteelTex.bump,
          bumpScale: 0.03,
          color: 0xffffff,
          roughness: isFxOn(3) ? 0.28 : 0.56,
          metalness: isFxOn(3) ? 0.80 : 0.35,
          envMapIntensity: isFxOn(3) ? 1.45 : 0.0
        }), 'steelFrame');
    let realGlassMat;
    if (isBaseline) {
      realGlassMat = new THREE.MeshLambertMaterial({
        color: 0xdff6ff,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
        flatShading: true
      });
    } else {
      const glassRoughMap = isFxOn(3) ? null : createGlassRoughnessTexture();
      realGlassMat = applyProcSurface(new THREE.MeshPhysicalMaterial({
        color: 0xdff4fa,
        roughnessMap: glassRoughMap,
        roughness: isFxOn(3) ? 0.04 : 0.55,
        metalness: isFxOn(3) ? 0.08 : 0.0,
        transparent: true,
        opacity: isFxOn(3) ? 0.11 : 0.14,
        clearcoat: isFxOn(3) ? 1.0 : 0.0,
        clearcoatRoughness: isFxOn(3) ? 0.02 : 0.8,
        reflectivity: isFxOn(3) ? 1.0 : 0.2,
        envMapIntensity: isFxOn(3) ? 1.15 : 0.0,
        depthWrite: false,
        side: THREE.DoubleSide
      }), 'glass');
    }

    const wallH = 14.5;
    const baseH = 2.0;

    const sides = [
      { x: 0, z: -ARENA_HALF, w: ARENA_HALF * 2, d: 1.0 },
      { x: 0, z: ARENA_HALF, w: ARENA_HALF * 2, d: 1.0 },
      { x: -ARENA_HALF, z: 0, w: 1.0, d: ARENA_HALF * 2 },
      { x: ARENA_HALF, z: 0, w: 1.0, d: ARENA_HALF * 2 }
    ];

    sides.forEach(s => {
      addSolidBox(s.x, baseH / 2, s.z, s.w, baseH, s.d, sharedBrickMat, false);

      // Real glass pane
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(s.w === 1.0 ? 0.14 : s.w, wallH - baseH, s.d === 1.0 ? 0.14 : s.d),
        realGlassMat
      );
      glass.position.set(s.x, baseH + (wallH - baseH) / 2, s.z);
      glass.layers.set(POST_AO_LAYER);
      scene.add(glass);

      // Horizontal steel glazing bars for authentic conservatory glass look
      for (const barY of [5.8, 9.8, wallH]) {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(s.w === 1.0 ? 0.35 : s.w, 0.28, s.d === 1.0 ? 0.35 : s.d),
          frameMat
        );
        bar.position.set(s.x, barY, s.z);
        bar.castShadow = CAST_SUN_SHADOW;
        scene.add(bar);
      }
    });

    // Vertical Mullions & Overhead Trusses
    const step = 14;
    for (let v = -ARENA_HALF; v <= ARENA_HALF; v += step) {
      const m1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH, 0.52), frameMat);
      m1.position.set(v, wallH / 2, -ARENA_HALF);
      m1.castShadow = CAST_SUN_SHADOW;
      scene.add(m1);
      const m2 = m1.clone();
      m2.position.z = ARENA_HALF;
      m2.castShadow = CAST_SUN_SHADOW;
      scene.add(m2);

      const m3 = new THREE.Mesh(new THREE.BoxGeometry(0.52, wallH, 0.42), frameMat);
      m3.position.set(-ARENA_HALF, wallH / 2, v);
      m3.castShadow = CAST_SUN_SHADOW;
      scene.add(m3);
      const m4 = m3.clone();
      m4.position.x = ARENA_HALF;
      m4.castShadow = CAST_SUN_SHADOW;
      scene.add(m4);

      if (Math.abs(v) < ARENA_HALF) {
        const trussL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, ARENA_HALF * 1.08), frameMat);
        trussL.position.set(v, wallH + 4.2, -ARENA_HALF / 2);
        trussL.rotation.x = -0.15;
        trussL.castShadow = CAST_SUN_SHADOW;
        scene.add(trussL);

        const trussR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, ARENA_HALF * 1.08), frameMat);
        trussR.position.set(v, wallH + 4.2, ARENA_HALF / 2);
        trussR.rotation.x = 0.15;
        trussR.castShadow = CAST_SUN_SHADOW;
        scene.add(trussR);
      }
    }

    // Authentic Pitched Greenhouse Conservatory Glass Roof + Suspended Warm Soft Box Lights
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(ARENA_HALF * 2, 0.6, 0.6), frameMat);
    ridge.position.set(0, wallH + 8.3, 0);
    ridge.castShadow = CAST_SUN_SHADOW;
    scene.add(ridge);

    const roofGlassMat = applyProcSurface(realGlassMat.clone(), 'glass');
    roofGlassMat.opacity = isBaseline ? 0.16 : 0.12;

    const roofL = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 1.06), roofGlassMat);
    roofL.position.set(0, wallH + 4.2, -ARENA_HALF / 2);
    roofL.rotation.x = Math.PI / 2 - 0.15;
    roofL.layers.set(POST_AO_LAYER);
    scene.add(roofL);

    const roofR = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 1.06), roofGlassMat);
    roofR.position.set(0, wallH + 4.2, ARENA_HALF / 2);
    roofR.rotation.x = Math.PI / 2 + 0.15;
    roofR.layers.set(POST_AO_LAYER);
    scene.add(roofR);

    // Overhead Suspended Warm SOFT BOX LIGHTS hanging cleanly under the glass conservatory trusses
    const ghSoftboxDiffuserMat = new THREE.MeshStandardMaterial({
      map: ghSoftboxTex,
      emissive: 0xffe0b2,
      emissiveMap: ghSoftboxTex,
      emissiveIntensity: 0.86,
      roughness: 0.28,
      metalness: 0.02
    });
    const ghSbHousingGeo = new THREE.BoxGeometry(3.8, 0.22, 1.75);
    const ghSbDiffuserGeo = new THREE.BoxGeometry(3.52, 0.08, 1.46);
    const ghSbRodGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6);
    const ghSbHousingIM = new THREE.InstancedMesh(ghSbHousingGeo, frameMat, 9);
    const ghSbDiffuserIM = new THREE.InstancedMesh(ghSbDiffuserGeo, ghSoftboxDiffuserMat, 9);
    const ghSbRodIM = new THREE.InstancedMesh(ghSbRodGeo, frameMat, 18);
    const _ghDummy = new THREE.Object3D();
    let _ghSbIdx = 0, _ghRodIdx = 0;
    for (let lx = -28; lx <= 28; lx += 28) {
      for (let lz = -28; lz <= 28; lz += 28) {
        const roofYAtZ = wallH + 8.3 - Math.abs(lz) * 0.15;
        const sbY = wallH + 0.4;
        const rodLen = Math.max(0.6, roofYAtZ - sbY);
        _ghDummy.position.set(lx, sbY, lz); _ghDummy.scale.set(1, 1, 1); _ghDummy.updateMatrix();
        ghSbHousingIM.setMatrixAt(_ghSbIdx, _ghDummy.matrix);
        _ghDummy.position.set(lx, sbY - 0.10, lz); _ghDummy.updateMatrix();
        ghSbDiffuserIM.setMatrixAt(_ghSbIdx, _ghDummy.matrix);
        _ghSbIdx++;
        [-1.3, 1.3].forEach(rx => {
          _ghDummy.position.set(lx + rx, sbY + rodLen / 2, lz);
          _ghDummy.scale.set(1, rodLen, 1);
          _ghDummy.updateMatrix();
          ghSbRodIM.setMatrixAt(_ghRodIdx++, _ghDummy.matrix);
        });
      }
    }
    scene.add(ghSbHousingIM, ghSbDiffuserIM, ghSbRodIM);

    // 3 wide-throw warm studio softbox PointLights (identical warm glow, -57% per-pixel lighting ALU)
    const ghSoftboxLightCoords = [
      [0, 12.2, 0, 1.05],
      [-26, 12.0, -22, 0.78],
      [26, 12.0, 22, 0.78]
    ];
    ghSoftboxLightCoords.forEach(([px, py, pz, inten]) => {
      const sbLight = new THREE.PointLight(0xffd699, inten, 88, 1.35);
      sbLight.position.set(px, py, pz);
      sbLight.layers.enable(POST_AO_LAYER);
      scene.add(sbLight);
    });

    // Static sunbeam cylinders (disabled in flat baseline and replaced by Effect 10 volumetric scattering)
    if (!isBaseline && !isFxOn(10)) {
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xfff8c8,
        transparent: true,
        opacity: 0.055,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const beamCoords = [
        [-24, -18], [16, -22], [0, 0], [-18, 22], [26, 18]
      ];
      beamCoords.forEach(([bx, bz]) => {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 6.2, 25, 12, 1, true), beamMat);
        beam.position.set(bx, 10.5, bz);
        beam.rotation.z = -0.28;
        beam.rotation.x = -0.18;
        beam.layers.set(POST_AO_LAYER);
        scene.add(beam);
      });
    }

    // Effect 10: Soft drifting pollen & dust motes illuminated by sunlit shafts
    if (isFxOn(10)) {
      const moteCount = 420;
      const positions = new Float32Array(moteCount * 3);
      const seeds = new Float32Array(moteCount * 3);
      let mSeed = 918273;
      const mRand = () => {
        mSeed = (mSeed * 1664525 + 1013904223) >>> 0;
        return mSeed / 4294967296;
      };
      for (let i = 0; i < moteCount; i++) {
        // Slightly denser near floor & outer corners, spread across conservatory air
        const rx = (mRand() * 2 - 1) * (ARENA_HALF - 4);
        const rz = (mRand() * 2 - 1) * (ARENA_HALF - 4);
        const ry = 0.7 + Math.pow(mRand(), 1.35) * 13.8;
        positions[i * 3] = rx;
        positions[i * 3 + 1] = ry;
        positions[i * 3 + 2] = rz;
        seeds[i * 3] = mRand() * 6.2831853;       // phase
        seeds[i * 3 + 1] = 0.65 + mRand() * 0.95; // size scale
        seeds[i * 3 + 2] = 0.55 + mRand() * 0.45; // drift speed
      }
      const pollenGeo = new THREE.BufferGeometry();
      pollenGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pollenGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

      pollenPointsMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: sharedWaterTimeUniform,
          uSunShadowMatrix: { value: new THREE.Matrix4() },
          tSunShadow: { value: dummyShadowTex },
          uHasSunShadow: { value: 0.0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
        },
        vertexShader: `
          attribute vec3 aSeed;
          uniform float uTime;
          uniform mat4 uSunShadowMatrix;
          uniform sampler2D tSunShadow;
          uniform float uHasSunShadow;
          uniform float uPixelRatio;
          varying float vAlpha;
          varying float vSunLit;

          float unpackRGBAToDepth(vec4 v) {
            const vec4 unpackFactors = vec4(1.0 / (256.0 * 256.0 * 256.0), 1.0 / (256.0 * 256.0), 1.0 / 256.0, 1.0) * (255.0 / 256.0);
            return dot(v, unpackFactors);
          }

          void main() {
            float ph = aSeed.x;
            float sz = aSeed.y;
            float spd = aSeed.z;
            vec3 p = position;
            p.x += sin(uTime * 0.32 * spd + ph) * 0.72;
            p.y += cos(uTime * 0.24 * spd + ph * 1.37) * 0.42;
            p.z += cos(uTime * 0.29 * spd + ph * 0.83) * 0.72;

            float lit = 1.0;
            if (uHasSunShadow > 0.5) {
              vec4 sc = uSunShadowMatrix * vec4(p, 1.0);
              vec3 proj = sc.xyz / sc.w;
              if (proj.x > 0.002 && proj.x < 0.998 && proj.y > 0.002 && proj.y < 0.998 && proj.z > 0.0 && proj.z < 1.0) {
                float sDepth = unpackRGBAToDepth(texture2D(tSunShadow, proj.xy));
                lit = (proj.z - 0.0022 <= sDepth) ? 1.0 : 0.0;
              }
            }
            vSunLit = lit;

            vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
            float dist = max(-mvPos.z, 0.1);
            // Keep near camera, weapon & close enemies completely clear of floating motes
            float nearFade = smoothstep(3.2, 8.5, dist);
            float farFade = 1.0 - smoothstep(42.0, 82.0, dist);
            float twinkle = 0.75 + 0.25 * sin(uTime * 1.4 * spd + ph * 3.1);
            vAlpha = nearFade * farFade * twinkle * mix(0.14, 0.62, lit);

            gl_PointSize = clamp((44.0 * sz * uPixelRatio) / dist, 1.5, 9.0);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          varying float vAlpha;
          varying float vSunLit;
          void main() {
            vec2 d = gl_PointCoord - vec2(0.5);
            float r2 = dot(d, d);
            if (r2 > 0.25) discard;
            float soft = exp(-r2 * 18.0);
            vec3 col = mix(vec3(0.72, 0.78, 0.74), vec3(1.0, 0.86, 0.56), vSunLit);
            gl_FragColor = vec4(col, soft * vAlpha);
          }
        `
      });

      const pollenMesh = new THREE.Points(pollenGeo, pollenPointsMat);
      pollenMesh.frustumCulled = false;
      pollenMesh.layers.set(POST_AO_LAYER);
      scene.add(pollenMesh);
    }

    // 3. Central Botanical Fountain (Reflective Water + Textured Carved Travertine Stone + Great Tree)
    const stoneMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0xe7e2d7, flatShading: true })
      : new THREE.MeshStandardMaterial({
          map: ghStoneTex.map,
          bumpMap: ghStoneTex.bump,
          bumpScale: 0.018,
          color: 0xeae0d0,
          roughness: 0.78,
          metalness: 0.03,
          envMapIntensity: isFxOn(3) ? 0.25 : 0.0
        });
    const waterMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, flatShading: true })
      : new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          roughness: isFxOn(3) ? 0.02 : 0.62,
          metalness: isFxOn(3) ? 0.14 : 0.0,
          clearcoat: isFxOn(3) ? 1.0 : 0.0,
          clearcoatRoughness: isFxOn(3) ? 0.01 : 0.9,
          reflectivity: isFxOn(3) ? 1.0 : 0.2,
          envMapIntensity: isFxOn(3) ? 2.6 : 0.0,
          transparent: true,
          opacity: 0.85
        });

    if (USE_PLANAR_WATER || isFxOn(8)) {
      // Hollow carved stone basin so looking down steeply reveals the submerged stone floor & caustics underneath
      const rimThick = 0.65;
      const rimH = 1.52;
      const basinFloorH = 0.88;
      // Submerged basin floor (y = 0..0.88, 0.50m below water surface y = 1.38)
      addSolidBox(0, basinFloorH / 2, 0, 9.5, basinFloorH, 9.5, stoneMat, false);
      // 4 perimeter stone basin walls
      addSolidBox(0, rimH / 2, -4.75 + rimThick / 2, 9.5, rimH, rimThick, stoneMat, false);
      addSolidBox(0, rimH / 2, 4.75 - rimThick / 2, 9.5, rimH, rimThick, stoneMat, false);
      addSolidBox(-4.75 + rimThick / 2, rimH / 2, 0, rimThick, rimH, 8.2, stoneMat, false);
      addSolidBox(4.75 - rimThick / 2, rimH / 2, 0, rimThick, rimH, 8.2, stoneMat, false);
      // Submerged wet base of the central tree trunk (receives animated water caustics below y = 1.38)
      const wetTrunkMat = isBaseline
        ? new THREE.MeshLambertMaterial({ color: 0x4b2f17, flatShading: true })
        : applyProcSurface(new THREE.MeshStandardMaterial({
            color: 0x4b2f17,
            roughness: isFxOn(3) ? 0.35 : 0.68,
            metalness: 0.0,
            envMapIntensity: isFxOn(3) ? 0.45 : 0.0
          }), 'bark');
      const wetTrunkBase = new THREE.Mesh(new THREE.CylinderGeometry(0.616, 0.72, 0.56, 9), wetTrunkMat);
      wetTrunkBase.position.set(0, 1.15, 0);
      wetTrunkBase.receiveShadow = isFxOn(5) || isFxOn(8);
      scene.add(wetTrunkBase);
      // Keep identical outer 9.5 x 9.5 x 1.4 collision footprint
      colliders.push({ minX: -4.75, maxX: 4.75, minZ: -4.75, maxZ: 4.75, maxY: 1.4 });

      if (USE_PLANAR_WATER) {
        fountainWaterMat = new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: {
            tReflect: { value: waterReflectRT.texture },
            uReflectMatrix: { value: new THREE.Matrix4() },
            uTime: { value: waterTime },
            uSunDir: { value: activeSunDir },
            uExposure: { value: renderer.toneMappingExposure },
            uUseToneMap: { value: (isBaseline || USE_HDR_PIPELINE) ? 0.0 : 1.0 },
            uImpacts: { value: waterImpacts }
          },
          vertexShader: `
            uniform mat4 uReflectMatrix;
            varying vec3 vWPos;
            varying vec4 vReflCoord;
            void main() {
              vec4 wp = modelMatrix * vec4(position, 1.0);
              vWPos = wp.xyz;
              vReflCoord = uReflectMatrix * wp;
              gl_Position = projectionMatrix * viewMatrix * wp;
            }
          `,
          fragmentShader: `
            precision highp float;
            uniform sampler2D tReflect;
            uniform float uTime;
            uniform vec3 uSunDir;
            uniform float uExposure;
            uniform float uUseToneMap;
            uniform vec4 uImpacts[6];
            varying vec3 vWPos;
            varying vec4 vReflCoord;

            vec3 acesFilm(vec3 x) {
              const float a = 2.51;
              const float b = 0.03;
              const float c = 2.43;
              const float d = 0.59;
              const float e = 0.14;
              return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
            }

            vec3 linearToSRGB(vec3 c) {
              vec3 lo = c * 12.92;
              vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
              return mix(lo, hi, step(vec3(0.0031308), c));
            }

            float waterHeight(vec2 p, float t) {
              // Gentle overlapping animated surface ripples
              float h = 0.0;
              h += sin(p.x * 2.9 + p.y * 1.4 + t * 1.75) * 0.011;
              h += cos(p.y * 3.4 - p.x * 1.8 + t * 1.45) * 0.009;
              h += sin((p.x - p.y) * 5.2 + t * 2.3) * 0.005;
              h += cos((p.x + p.y) * 6.8 - t * 2.1) * 0.0035;

              // Subtle concentric rings radiating around the central tree trunk at (0, 0)
              float rTrunk = length(p);
              float trunkWave = sin(rTrunk * 15.0 - t * 2.6) * exp(-max(0.0, rTrunk - 0.55) * 0.72) * smoothstep(0.32, 0.72, rTrunk);
              h += trunkWave * 0.016;

              // Expanding circular ripples from bullet impacts on the water
              for (int i = 0; i < 6; i++) {
                vec4 imp = uImpacts[i];
                float age = t - imp.z;
                if (age > 0.0 && age < 3.6 && imp.w > 0.01) {
                  float d = length(p - imp.xy);
                  float front = age * 3.8;
                  float ring = sin((d - front) * 20.0) * exp(-abs(d - front) * 2.6) * exp(-age * 1.25);
                  h += ring * 0.028 * imp.w;
                }
              }
              return h;
            }

            void main() {
              vec2 p = vWPos.xz;
              float eps = 0.05;
              float hC = waterHeight(p, uTime);
              float hX = waterHeight(p + vec2(eps, 0.0), uTime);
              float hZ = waterHeight(p + vec2(0.0, eps), uTime);
              vec3 n = normalize(vec3(hC - hX, eps * 0.45, hC - hZ));

              vec3 viewDir = normalize(cameraPosition - vWPos);
              float NdotV = clamp(dot(n, viewDir), 0.0, 1.0);
              // Schlick Fresnel: steep downward view reveals submerged stone basin; grazing reflects conservatory
              float fresnel = clamp(0.05 + 0.95 * pow(1.0 - NdotV, 3.4), 0.06, 0.96);

              // Projective planar reflection UV distorted cleanly by ripple normal
              vec2 reflUv = vReflCoord.xy / max(vReflCoord.w, 0.0001);
              vec2 distort = n.xz * (0.045 + 0.03 * (1.0 - NdotV));
              reflUv = clamp(reflUv + distort, vec2(0.004), vec2(0.996));
              vec3 reflCol = texture2D(tReflect, reflUv).rgb;

              // Sun specular shimmer on ripples
              vec3 halfV = normalize(normalize(uSunDir) + viewDir);
              float spec = pow(clamp(dot(n, halfV), 0.0, 1.0), 140.0) * 1.85;
              vec3 sunGlint = vec3(1.0, 0.88, 0.65) * spec;

              // Subtle shallow emerald-teal water absorption tint
              vec3 shallowTint = vec3(0.06, 0.24, 0.28);
              vec3 col = mix(shallowTint, reflCol * 1.04, fresnel) + sunGlint;

              if (uUseToneMap > 0.5) {
                col = acesFilm(col * uExposure);
                col = linearToSRGB(col);
              }

              float alpha = clamp(mix(0.32, 0.95, fresnel) + spec * 0.35, 0.28, 0.98);
              gl_FragColor = vec4(col, alpha);
            }
          `
        });

        fountainWaterMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), fountainWaterMat);
        fountainWaterMesh.rotation.x = -Math.PI / 2;
        fountainWaterMesh.position.set(0, WATER_Y, 0);
        fountainWaterMesh.layers.set(POST_AO_LAYER);
        scene.add(fountainWaterMesh);
      } else {
        // Standalone Effect 8 without Effect 7: keep water translucent so submerged caustics show cleanly
        waterMat.opacity = 0.38;
        const water = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), waterMat);
        water.rotation.x = -Math.PI / 2;
        water.position.set(0, WATER_Y, 0);
        water.layers.set(POST_AO_LAYER);
        scene.add(water);
      }
    } else {
      addSolidBox(0, 0.7, 0, 9.5, 1.4, 9.5, stoneMat, true);
      const water = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.2, 8.2), waterMat);
      water.position.set(0, 1.38, 0);
      scene.add(water);
    }
    addTreeOrPlant(0, 1.4, 0, 2.2, 0xfef08a);

    // 4. Procedural Noise-Driven Greenhouse Layout (Planters, Crates & Pillars)
    // Fixed mapSeed=1337 in deterministic inspection mode (?cam=1..7)
    const mapSeed = INSPECT_MODE
      ? 1337
      : (urlParams.has('seed') ? (parseInt(urlParams.get('seed'), 10) || 1337) : Math.floor(Math.random() * 10000));
    window.__GREENHOUSE_DEBUG__.mapSeed = mapSeed;

    const corePlanters = [
      [-18, -14, 12, 3.2], [18, -14, 12, 3.2],
      [-18, 14, 12, 3.2], [18, 14, 12, 3.2],
      [-24, 0, 3.4, 13], [24, 0, 3.4, 13],
      [0, -24, 13, 3.4], [0, 24, 13, 3.4]
    ];
    corePlanters.forEach(([px, pz, pw, pd]) => addPlanterBed(px, pz, pw, pd, true));

    // Procedural Noise Grid in Outer Ring (28..48 units from center)
    for (let gx = -44; gx <= 44; gx += 11) {
      for (let gz = -44; gz <= 44; gz += 11) {
        const distCenter = Math.hypot(gx, gz);
        if (distCenter < 29 || distCenter > 51) continue;

        const n = fbm2D(gx * 0.08, gz * 0.08, 3, mapSeed);
        if (n > 0.62) {
          // Tall conservatory glass-framed pillar or planter
          if (n > 0.72) {
            addSolidBox(gx, 5.5, gz, 2.6, 11, 2.6, frameMat, true);
          } else {
            const horiz = hash2D(gx, gz, mapSeed) > 0.5;
            addPlanterBed(gx, gz, horiz ? 7.5 : 3.2, horiz ? 3.2 : 7.5, true);
          }
        } else if (n < 0.34) {
          // Jumpable wooden potting crates
          const h = 1.25 + (0.34 - n) * 1.4;
          addSolidBox(gx, h / 2, gz, 2.6, h, 2.6, sharedWoodMat, true);
        }
      }
    }

    // Inner jumpable potting crates
    const innerCrates = [
      { x: -10, z: -10, w: 2.6, h: 1.35, d: 2.6 },
      { x: 10, z: -10, w: 2.6, h: 1.35, d: 2.6 },
      { x: -10, z: 10, w: 2.6, h: 1.35, d: 2.6 },
      { x: 10, z: 10, w: 2.6, h: 1.35, d: 2.6 }
    ];
    innerCrates.forEach(c => addSolidBox(c.x, c.h / 2, c.z, c.w, c.h, c.d, sharedWoodMat, true));
  }

  const greenhouseMapGroup = new THREE.Group();
  const _ghSceneStart = scene.children.length;
  buildGreenhouse();
  const _ghAdded = scene.children.slice(_ghSceneStart);
  for (let i = 0; i < _ghAdded.length; i++) greenhouseMapGroup.add(_ghAdded[i]);
  scene.add(greenhouseMapGroup);
  freezeStaticGroup(greenhouseMapGroup);
  const greenhouseWorldMeshes = worldMeshes.slice();
  const greenhouseColliders = colliders.slice();

  // =========================================================
  // NEW MAP: MODERN CORPORATE OFFICE ARENA (112 x 112)
  // =========================================================
  const officeMapGroup = new THREE.Group();
  const officeWorldMeshes = [];
  const officeColliders = [];

  function createOfficeFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    // Clean corporate carpet-tile base
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);
    for (let ty = 0; ty < 4; ty++) {
      for (let tx = 0; tx < 4; tx++) {
        const alt = (tx + ty) % 2 === 0;
        ctx.fillStyle = alt ? '#364559' : '#2e3c4e';
        ctx.fillRect(tx * 128 + 2, ty * 128 + 2, 124, 124);
        // Subtle woven carpet grain
        ctx.fillStyle = alt ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
        for (let s = 4; s < 124; s += 6) {
          if (alt) ctx.fillRect(tx * 128 + s, ty * 128 + 2, 2, 124);
          else ctx.fillRect(tx * 128 + 2, ty * 128 + s, 124, 2);
        }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 14);
    tex.anisotropy = 8;
    if (!isBaseline) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  const officeAmbientLight = new THREE.AmbientLight(0xffdfb8, 0);
  officeAmbientLight.layers.enable(POST_AO_LAYER);
  scene.add(officeAmbientLight);

  function buildOfficeMap() {
    const maxAniso = Math.min(16, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 8);
    const prepOfficeTex = (canvas, rx = 1, ry = 1, isColor = true) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAniso;
      if (isColor && !isBaseline) tex.encoding = THREE.sRGBEncoding;
      return tex;
    };

    // --- Procedural PBR Textures for EVERY Office Part ---
    // 1. Warm Woven Corporate Carpet Tiles (Color + Bump)
    const makeCarpetPair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#3b3530'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 512, 512);
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const ox = tx * 256, oy = ty * 256;
          const alt = (tx + ty) % 2 === 0;
          cc.fillStyle = alt ? '#413b35' : '#38332e';
          cc.fillRect(ox + 2, oy + 2, 252, 252);
          // Fine directional weave threads
          for (let i = 0; i < 252; i += 4) {
            cc.fillStyle = alt ? 'rgba(255,244,230,0.045)' : 'rgba(20,16,12,0.06)';
            bc.fillStyle = (i % 8 === 0) ? '#9c9c9c' : '#686868';
            if (alt) {
              cc.fillRect(ox + 2, oy + 2 + i, 252, 1.5);
              bc.fillRect(ox + 2, oy + 2 + i, 252, 2);
            } else {
              cc.fillRect(ox + 2 + i, oy + 2, 1.5, 252);
              bc.fillRect(ox + 2 + i, oy + 2, 2, 252);
            }
          }
          // Subtle warm fleck fibers
          for (let f = 0; f < 320; f++) {
            const fx = ox + 4 + ((f * 73 + tx * 31) % 248);
            const fy = oy + 4 + ((f * 137 + ty * 59) % 248);
            cc.fillStyle = (f % 3 === 0) ? 'rgba(225,204,178,0.09)' : 'rgba(22,18,14,0.12)';
            cc.fillRect(fx, fy, 2, 2);
          }
          // Crisp tile seam
          cc.strokeStyle = 'rgba(18,14,10,0.45)'; cc.lineWidth = 3;
          cc.strokeRect(ox + 1.5, oy + 1.5, 253, 253);
          bc.strokeStyle = '#303030'; bc.lineWidth = 4;
          bc.strokeRect(ox + 1.5, oy + 1.5, 253, 253);
        }
      }
      return { map: prepOfficeTex(colC, 16, 16, true), bump: prepOfficeTex(bmpC, 16, 16, false) };
    };

    // 2. Warm Polished Terrazzo / Travertine Corridor Floor (Color + Bump)
    const makeTerrazzoPair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#ddd2c2'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#909090'; bc.fillRect(0, 0, 512, 512);
      // Warm travertine subtle veining
      for (let v = 0; v < 26; v++) {
        cc.strokeStyle = (v % 2 === 0) ? 'rgba(176,154,128,0.16)' : 'rgba(255,248,236,0.22)';
        cc.lineWidth = 2 + (v % 4);
        cc.beginPath();
        const y0 = (v * 23) % 512;
        cc.moveTo(0, y0);
        cc.bezierCurveTo(170, y0 + 18, 340, y0 - 16, 512, y0 + 8);
        cc.stroke();
      }
      // Terrazzo marble aggregate chips
      const chipCols = ['#b59c80', '#8c7660', '#efe5d6', '#695848', '#c9b398'];
      for (let k = 0; k < 520; k++) {
        const cx = (k * 97 + 19) % 504;
        const cy = (k * 163 + 41) % 504;
        const sz = 2 + (k % 6);
        cc.fillStyle = chipCols[k % chipCols.length];
        cc.fillRect(cx, cy, sz, sz * 0.75);
        bc.fillStyle = (k % 2 === 0) ? '#a6a6a6' : '#7a7a7a';
        bc.fillRect(cx, cy, sz, sz * 0.75);
      }
      // Large architectural tile grout lines
      cc.strokeStyle = 'rgba(92,78,64,0.38)'; cc.lineWidth = 3;
      bc.strokeStyle = '#383838'; bc.lineWidth = 4;
      [0, 256].forEach(p => {
        cc.strokeRect(p + 1, 1, 254, 254); cc.strokeRect(p + 1, 257, 254, 254);
        bc.strokeRect(p + 1, 1, 254, 254); bc.strokeRect(p + 1, 257, 254, 254);
      });
      return { map: prepOfficeTex(colC, 3, 18, true), bump: prepOfficeTex(bmpC, 3, 18, false) };
    };

    // 3. Closed Acoustic Suspended Ceiling Tiles (2x2 T-bar grid + micro-perforations)
    const makeCeilingPair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#e7dfd3'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#929292'; bc.fillRect(0, 0, 512, 512);
      for (let ty = 0; ty < 2; ty++) {
        for (let tx = 0; tx < 2; tx++) {
          const ox = tx * 256, oy = ty * 256;
          cc.fillStyle = ((tx + ty) % 2 === 0) ? '#ebe3d7' : '#e5ddd1';
          cc.fillRect(ox + 6, oy + 6, 244, 244);
          // Fine acoustic micro-perforations
          for (let p = 0; p < 420; p++) {
            const px = ox + 12 + ((p * 67 + tx * 29) % 232);
            const py = oy + 12 + ((p * 113 + ty * 47) % 232);
            cc.fillStyle = 'rgba(92,82,70,0.16)';
            cc.fillRect(px, py, 2, 2);
            bc.fillStyle = '#525252';
            bc.fillRect(px, py, 2, 2);
          }
          // Recessed T-bar aluminum grid
          cc.strokeStyle = '#9a9084'; cc.lineWidth = 10;
          cc.strokeRect(ox + 5, oy + 5, 246, 246);
          cc.strokeStyle = '#4a443e'; cc.lineWidth = 2;
          cc.strokeRect(ox + 10, oy + 10, 236, 236);
          bc.strokeStyle = '#d4d4d4'; bc.lineWidth = 10;
          bc.strokeRect(ox + 5, oy + 5, 246, 246);
        }
      }
      return { map: prepOfficeTex(colC, 18, 18, true), bump: prepOfficeTex(bmpC, 18, 18, false) };
    };

    // 4. Poured Warm Architectural Concrete Columns (Color + Bump)
    const makeConcretePair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#9a9288'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 512, 512);
      // Board-formed horizontal formwork bands
      for (let y = 0; y < 512; y += 64) {
        cc.fillStyle = (y % 128 === 0) ? 'rgba(255,248,238,0.06)' : 'rgba(30,24,18,0.06)';
        cc.fillRect(0, y, 512, 64);
        cc.fillStyle = 'rgba(42,36,30,0.28)'; cc.fillRect(0, y, 512, 2);
        bc.fillStyle = '#444444'; bc.fillRect(0, y, 512, 3);
      }
      // Fine aggregate speckle
      for (let i = 0; i < 1600; i++) {
        const x = (i * 89 + 13) % 512;
        const y = (i * 151 + 29) % 512;
        cc.fillStyle = (i % 2 === 0) ? 'rgba(255,250,242,0.08)' : 'rgba(34,28,22,0.10)';
        cc.fillRect(x, y, 2, 2);
        bc.fillStyle = (i % 2 === 0) ? '#9a9a9a' : '#646464';
        bc.fillRect(x, y, 2, 2);
      }
      // Architectural tie-rod holes
      [128, 384].forEach(hx => {
        [96, 224, 352, 480].forEach(hy => {
          cc.fillStyle = '#5c554e'; cc.beginPath(); cc.arc(hx, hy, 5, 0, Math.PI * 2); cc.fill();
          bc.fillStyle = '#202020'; bc.beginPath(); bc.arc(hx, hy, 5, 0, Math.PI * 2); bc.fill();
        });
      });
      return { map: prepOfficeTex(colC, 1, 3, true), bump: prepOfficeTex(bmpC, 1, 3, false) };
    };

    // 5. Warm Architectural Plaster Drywall Sill Walls (Color + Bump)
    const makeWallPair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#ded4c6'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#848484'; bc.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1400; i++) {
        const x = (i * 71) % 512, y = (i * 139) % 512;
        cc.fillStyle = (i % 2 === 0) ? 'rgba(255,250,240,0.07)' : 'rgba(90,78,64,0.06)';
        cc.fillRect(x, y, 3, 2);
        bc.fillStyle = (i % 2 === 0) ? '#929292' : '#747474';
        bc.fillRect(x, y, 3, 2);
      }
      // Vertical architectural wall panel seams & dark bronze baseboard
      cc.strokeStyle = 'rgba(110,98,84,0.28)'; cc.lineWidth = 2;
      [128, 256, 384].forEach(x => { cc.beginPath(); cc.moveTo(x, 0); cc.lineTo(x, 512); cc.stroke(); });
      cc.fillStyle = '#332d28'; cc.fillRect(0, 448, 512, 64);
      bc.fillStyle = '#b4b4b4'; bc.fillRect(0, 448, 512, 64);
      return { map: prepOfficeTex(colC, 10, 1, true), bump: prepOfficeTex(bmpC, 10, 1, false) };
    };

    // 6. Brushed Dark Bronze-Steel Mullions & Frames (Color + Bump)
    const makeMetalPair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 256;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#262320'; cc.fillRect(0, 0, 256, 256);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 2) {
        cc.fillStyle = (y % 4 === 0) ? 'rgba(255,240,220,0.06)' : 'rgba(0,0,0,0.08)';
        cc.fillRect(0, y, 256, 1);
        bc.fillStyle = (y % 4 === 0) ? '#969696' : '#6c6c6c';
        bc.fillRect(0, y, 256, 1);
      }
      return { map: prepOfficeTex(colC, 2, 2, true), bump: prepOfficeTex(bmpC, 2, 2, false) };
    };

    // 7. Woven Acoustic Cubicle Fabric (Color + Bump)
    const makeFabricPair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 256;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#6c655e'; cc.fillRect(0, 0, 256, 256);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 4) {
        for (let x = 0; x < 256; x += 4) {
          const chk = ((x + y) >> 2) % 2 === 0;
          cc.fillStyle = chk ? 'rgba(245,235,220,0.10)' : 'rgba(28,22,18,0.12)';
          cc.fillRect(x, y, 3, 3);
          bc.fillStyle = chk ? '#a2a2a2' : '#5e5e5e';
          bc.fillRect(x, y, 3, 3);
        }
      }
      // Sleek dark metal top & bottom acoustic trim
      cc.fillStyle = '#2d2926'; cc.fillRect(0, 0, 256, 14); cc.fillRect(0, 242, 256, 14);
      bc.fillStyle = '#c8c8c8'; bc.fillRect(0, 0, 256, 14); bc.fillRect(0, 242, 256, 14);
      return { map: prepOfficeTex(colC, 2, 1, true), bump: prepOfficeTex(bmpC, 2, 1, false) };
    };

    // 8. Rich Wood Grain Generator (Honey Oak Desks & Espresso Walnut Table)
    const makeWoodPair = (baseHex, grainHex, hiHex, rx = 2, ry = 1) => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = baseHex; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 140; i++) {
        const y = (i * 3.7) % 512;
        cc.strokeStyle = (i % 3 === 0) ? hiHex : grainHex;
        cc.lineWidth = 1.2 + (i % 3);
        cc.beginPath();
        cc.moveTo(0, y);
        cc.bezierCurveTo(170, y + Math.sin(i * 0.4) * 7, 340, y - Math.cos(i * 0.3) * 6, 512, y);
        cc.stroke();
        bc.strokeStyle = (i % 3 === 0) ? '#969696' : '#646464';
        bc.lineWidth = 1.5;
        bc.beginPath();
        bc.moveTo(0, y);
        bc.lineTo(512, y + Math.sin(i) * 3);
        bc.stroke();
      }
      // Subtle plank join lines
      cc.strokeStyle = 'rgba(20,12,6,0.28)'; cc.lineWidth = 2;
      [128, 256, 384].forEach(py => { cc.beginPath(); cc.moveTo(0, py); cc.lineTo(512, py); cc.stroke(); });
      return { map: prepOfficeTex(colC, rx, ry, true), bump: prepOfficeTex(bmpC, rx, ry, false) };
    };

    // 9. Detailed Dark-UI PC Monitor Screen Texture (Analytics + Code Dashboard)
    const makeMonitorTex = () => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, 512, 256);
      // Top app bar
      ctx.fillStyle = '#141e33'; ctx.fillRect(0, 0, 512, 26);
      ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(16, 13, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.arc(30, 13, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(44, 13, 4, 0, Math.PI * 2); ctx.fill();
      // Left sidebar
      ctx.fillStyle = '#101828'; ctx.fillRect(0, 26, 96, 230);
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = i === 1 ? '#f59e0b' : '#334155';
        ctx.fillRect(14, 42 + i * 24, 64, 9);
      }
      // Analytics chart card
      ctx.fillStyle = '#111c30'; ctx.fillRect(112, 40, 230, 110);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(124, 132); ctx.lineTo(164, 108); ctx.lineTo(205, 118); ctx.lineTo(255, 76); ctx.lineTo(300, 88); ctx.lineTo(330, 58); ctx.stroke();
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(124, 140); ctx.lineTo(180, 128); ctx.lineTo(240, 102); ctx.lineTo(330, 82); ctx.stroke();
      // Right code/metrics panel
      ctx.fillStyle = '#111c30'; ctx.fillRect(354, 40, 144, 198);
      for (let r = 0; r < 10; r++) {
        ctx.fillStyle = (r % 3 === 0) ? '#f59e0b' : ((r % 3 === 1) ? '#38bdf8' : '#64748b');
        ctx.fillRect(366, 54 + r * 17, 45 + ((r * 29) % 72), 7);
      }
      // Bottom KPI tiles
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = '#132036'; ctx.fillRect(112 + k * 79, 164, 71, 74);
        ctx.fillStyle = k === 0 ? '#10b981' : (k === 1 ? '#f59e0b' : '#38bdf8');
        ctx.fillRect(122 + k * 79, 178, 36, 10);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(122 + k * 79, 200, 48, 6);
        ctx.fillRect(122 + k * 79, 214, 34, 6);
      }
      return prepOfficeTex(c, 1, 1, true);
    };

    // 10. Brushed Metal Filing Cabinet Texture (Drawer Seams + Handles)
    const makeCabinetPair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 256;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#b9b2a8'; cc.fillRect(0, 0, 256, 256);
      bc.fillStyle = '#848484'; bc.fillRect(0, 0, 256, 256);
      for (let d = 0; d < 4; d++) {
        const y = d * 64;
        cc.fillStyle = (d % 2 === 0) ? '#c2bbb0' : '#b8b1a6';
        cc.fillRect(6, y + 5, 244, 54);
        cc.strokeStyle = '#57524c'; cc.lineWidth = 3; cc.strokeRect(6, y + 5, 244, 54);
        // Handle + label slot
        cc.fillStyle = '#332f2c'; cc.fillRect(92, y + 18, 72, 10);
        cc.fillStyle = '#e7e1d7'; cc.fillRect(108, y + 34, 40, 12);
        bc.strokeStyle = '#303030'; bc.lineWidth = 4; bc.strokeRect(6, y + 5, 244, 54);
        bc.fillStyle = '#d8d8d8'; bc.fillRect(92, y + 18, 72, 10);
      }
      return { map: prepOfficeTex(colC, 1, 1, true), bump: prepOfficeTex(bmpC, 1, 1, false) };
    };

    // 11. Perforated Server Rack Front (Color + Emissive LEDs)
    const makeServerPair = () => {
      const colC = document.createElement('canvas'); colC.width = 256; colC.height = 512;
      const cc = colC.getContext('2d');
      const emC = document.createElement('canvas'); emC.width = 256; emC.height = 512;
      const ec = emC.getContext('2d');
      cc.fillStyle = '#181a1f'; cc.fillRect(0, 0, 256, 512);
      ec.fillStyle = '#000000'; ec.fillRect(0, 0, 256, 512);
      for (let u = 0; u < 16; u++) {
        const y = 8 + u * 31;
        cc.fillStyle = '#23262e'; cc.fillRect(14, y, 228, 25);
        // Perforated vent slots
        cc.fillStyle = '#0e1014';
        for (let vx = 24; vx < 178; vx += 8) cc.fillRect(vx, y + 5, 4, 15);
        // Crisp status LEDs
        const ledCol = (u % 5 === 0) ? '#f59e0b' : '#10b981';
        cc.fillStyle = ledCol; cc.fillRect(194, y + 9, 8, 6);
        ec.fillStyle = ledCol; ec.fillRect(194, y + 9, 8, 6);
        if (u % 2 === 0) {
          cc.fillStyle = '#38bdf8'; cc.fillRect(210, y + 9, 6, 6);
          ec.fillStyle = '#38bdf8'; ec.fillRect(210, y + 9, 6, 6);
        }
      }
      return { map: prepOfficeTex(colC, 1, 1, true), emissive: prepOfficeTex(emC, 1, 1, true) };
    };

    // 12. Dark Espresso Stitched Executive Leather (Color + Bump)
    const makeLeatherPair = () => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 256;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#251e1a'; cc.fillRect(0, 0, 256, 256);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        const x = (i * 53) % 256, y = (i * 97) % 256;
        cc.fillStyle = (i % 2 === 0) ? 'rgba(255,230,200,0.045)' : 'rgba(0,0,0,0.14)';
        cc.fillRect(x, y, 3, 3);
        bc.fillStyle = (i % 2 === 0) ? '#989898' : '#646464';
        bc.fillRect(x, y, 3, 3);
      }
      // Subtle stitched seam
      cc.strokeStyle = 'rgba(180,145,112,0.35)'; cc.setLineDash([5, 4]); cc.lineWidth = 2;
      cc.strokeRect(12, 12, 232, 232);
      return { map: prepOfficeTex(colC, 1, 1, true), bump: prepOfficeTex(bmpC, 1, 1, false) };
    };

    // 13. Warm Fluted Ceramic Planter Pot & Ficus Foliage
    const makePotTex = () => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#e5dcd0'; ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 16) {
        ctx.fillStyle = 'rgba(120,104,88,0.18)'; ctx.fillRect(x, 0, 4, 256);
        ctx.fillStyle = 'rgba(255,250,244,0.22)'; ctx.fillRect(x + 4, 0, 4, 256);
      }
      return prepOfficeTex(c, 2, 1, true);
    };
    const makeLeafTex = () => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#255234'; ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = (i % 2 === 0) ? '#2f6b41' : '#1b3f27';
        ctx.beginPath();
        ctx.ellipse((i * 47) % 256, (i * 83) % 256, 22, 10, (i % 6) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return prepOfficeTex(c, 2, 2, true);
    };

    // 14. Architectural Softbox Frosted Diffuser Texture (Soft radial falloff, zero harsh edges)
    const makeSoftboxDiffuserTex = () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(128, 64, 12, 128, 64, 130);
      g.addColorStop(0.0, '#fff7e8');
      g.addColorStop(0.55, '#ffe6be');
      g.addColorStop(0.88, '#e8c48d');
      g.addColorStop(1.0, '#b58d58');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);
      // Subtle diffuser louver ribs
      ctx.fillStyle = 'rgba(130,96,58,0.12)';
      for (let x = 24; x < 256; x += 32) ctx.fillRect(x, 0, 2, 128);
      return prepOfficeTex(c, 1, 1, true);
    };

    const carpetTex = makeCarpetPair();
    const terrazzoTex = makeTerrazzoPair();
    const ceilingTex = makeCeilingPair();
    const concreteTex = makeConcretePair();
    const wallTex = makeWallPair();
    const metalTex = makeMetalPair();
    const fabricTex = makeFabricPair();
    const oakTex = makeWoodPair('#9d6f43', 'rgba(72,44,20,0.34)', 'rgba(218,176,126,0.22)', 2, 1);
    const walnutTex = makeWoodPair('#543520', 'rgba(26,14,6,0.44)', 'rgba(146,102,66,0.22)', 2, 1);
    const monitorTex = makeMonitorTex();
    const cabinetTex = makeCabinetPair();
    const serverTex = makeServerPair();
    const leatherTex = makeLeatherPair();
    const potTex = makePotTex();
    const leafTex = makeLeafTex();
    const softboxTex = makeSoftboxDiffuserTex();

    const addOffBox = (x, y, z, w, h, d, mat, registerCollider = true) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = !isBaseline;
      mesh.receiveShadow = !isBaseline;
      officeMapGroup.add(mesh);
      officeWorldMeshes.push(mesh);
      if (registerCollider) {
        officeColliders.push({
          minX: x - w / 2, maxX: x + w / 2,
          minZ: z - d / 2, maxZ: z + d / 2,
          maxY: y + h / 2
        });
      }
      return mesh;
    };

    const carpetMat = new THREE.MeshStandardMaterial({
      map: carpetTex.map,
      bumpMap: carpetTex.bump,
      bumpScale: 0.045,
      roughness: 0.88,
      metalness: 0.03,
      envMapIntensity: isFxOn(3) ? 0.18 : 0.0
    });
    const hallwayMat = new THREE.MeshStandardMaterial({
      map: terrazzoTex.map,
      bumpMap: terrazzoTex.bump,
      bumpScale: 0.018,
      roughness: 0.18,
      metalness: 0.10,
      envMapIntensity: isFxOn(3) ? 0.65 : 0.0
    });
    const concreteMat = new THREE.MeshStandardMaterial({
      map: concreteTex.map,
      bumpMap: concreteTex.bump,
      bumpScale: 0.05,
      roughness: 0.76,
      metalness: 0.06
    });
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bump,
      bumpScale: 0.03,
      roughness: 0.68,
      metalness: 0.03
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      map: metalTex.map,
      bumpMap: metalTex.bump,
      bumpScale: 0.02,
      roughness: 0.34,
      metalness: 0.78
    });
    const partitionMat = new THREE.MeshStandardMaterial({
      map: fabricTex.map,
      bumpMap: fabricTex.bump,
      bumpScale: 0.04,
      roughness: 0.90,
      metalness: 0.04
    });
    const woodDeskMat = new THREE.MeshStandardMaterial({
      map: oakTex.map,
      bumpMap: oakTex.bump,
      bumpScale: 0.028,
      roughness: 0.44,
      metalness: 0.06
    });
    const walnutMat = new THREE.MeshStandardMaterial({
      map: walnutTex.map,
      bumpMap: walnutTex.bump,
      bumpScale: 0.025,
      roughness: 0.32,
      metalness: 0.08
    });
    const chairMat = new THREE.MeshStandardMaterial({
      map: leatherTex.map,
      bumpMap: leatherTex.bump,
      bumpScale: 0.03,
      roughness: 0.56,
      metalness: 0.12
    });
    const cabinetMat = new THREE.MeshStandardMaterial({
      map: cabinetTex.map,
      bumpMap: cabinetTex.bump,
      bumpScale: 0.035,
      roughness: 0.40,
      metalness: 0.52
    });
    const serverMat = new THREE.MeshStandardMaterial({
      map: serverTex.map,
      emissive: 0xffffff,
      emissiveMap: serverTex.emissive,
      emissiveIntensity: 1.25,
      roughness: 0.38,
      metalness: 0.65
    });
    const screenMat = new THREE.MeshStandardMaterial({
      map: monitorTex,
      emissive: 0xffffff,
      emissiveMap: monitorTex,
      emissiveIntensity: 0.92,
      roughness: 0.18,
      metalness: 0.10
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8dfd0,
      roughness: 0.07,
      metalness: 0.06,
      transparent: true,
      opacity: 0.28,
      clearcoat: 0.92,
      side: THREE.DoubleSide
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      map: ceilingTex.map,
      bumpMap: ceilingTex.bump,
      bumpScale: 0.04,
      roughness: 0.86,
      metalness: 0.05
    });
    const softboxDiffuserMat = new THREE.MeshStandardMaterial({
      map: softboxTex,
      emissive: 0xffe0b2,
      emissiveMap: softboxTex,
      emissiveIntensity: 0.88,
      roughness: 0.28,
      metalness: 0.02
    });

    // 1. Carpet Floor & Warm Polished Terrazzo Cross-Hallway Corridors
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2), carpetMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = !isBaseline;
    officeMapGroup.add(floor);
    officeWorldMeshes.push(floor);

    const hallNS = new THREE.Mesh(new THREE.PlaneGeometry(10.5, ARENA_HALF * 2 - 2), hallwayMat);
    hallNS.rotation.x = -Math.PI / 2;
    hallNS.position.y = 0.015;
    hallNS.receiveShadow = !isBaseline;
    officeMapGroup.add(hallNS);

    const hallEW = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2 - 2, 10.5), hallwayMat);
    hallEW.rotation.x = -Math.PI / 2;
    hallEW.position.y = 0.016;
    hallEW.receiveShadow = !isBaseline;
    officeMapGroup.add(hallEW);

    // 2. Perimeter Floor-to-Ceiling Corporate Glass Windows + Textured Sill Walls & Mullions
    const wallH = 14.5;
    const span = ARENA_HALF * 2;
    const perimSpecs = [
      { x: 0, z: -ARENA_HALF, w: span, d: 0.9, horiz: true },
      { x: 0, z: ARENA_HALF, w: span, d: 0.9, horiz: true },
      { x: -ARENA_HALF, z: 0, w: 0.9, d: span, horiz: false },
      { x: ARENA_HALF, z: 0, w: 0.9, d: span, horiz: false }
    ];
    perimSpecs.forEach(s => {
      addOffBox(s.x, 0.95, s.z, s.w, 1.9, s.d, wallMat, true);
      addOffBox(s.x, wallH - 0.7, s.z, s.w, 1.4, s.d, darkMetalMat, false);
      const gPane = new THREE.Mesh(new THREE.BoxGeometry(s.horiz ? span : 0.14, wallH - 3.3, s.horiz ? 0.14 : span), glassMat);
      gPane.position.set(s.x, 1.9 + (wallH - 3.3) / 2, s.z);
      officeMapGroup.add(gPane);
      officeWorldMeshes.push(gPane);
      for (let m = -ARENA_HALF; m <= ARENA_HALF; m += 8) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH, 0.6), darkMetalMat);
        post.position.set(s.horiz ? m : s.x, wallH / 2, s.horiz ? s.z : m);
        post.castShadow = !isBaseline;
        post.receiveShadow = !isBaseline;
        officeMapGroup.add(post);
      }
    });

    // 2B. FULLY CLOSED Acoustic Ceiling Roof (112x112) + Architectural Steel Beams
    // castShadow = false so golden-hour sunlight still streams sharply through perimeter windows
    const closedRoof = new THREE.Mesh(new THREE.PlaneGeometry(span + 1.2, span + 1.2), ceilingMat);
    closedRoof.rotation.x = Math.PI / 2;
    closedRoof.position.set(0, wallH, 0);
    closedRoof.castShadow = false;
    closedRoof.receiveShadow = !isBaseline;
    officeMapGroup.add(closedRoof);
    officeWorldMeshes.push(closedRoof);

    // Structural dark-metal ceiling beams across the closed roof
    [-34, -11, 11, 34].forEach(bPos => {
      const beamX = new THREE.Mesh(new THREE.BoxGeometry(span, 0.42, 0.52), darkMetalMat);
      beamX.position.set(0, wallH - 0.21, bPos);
      beamX.receiveShadow = !isBaseline;
      officeMapGroup.add(beamX);

      const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, span), darkMetalMat);
      beamZ.position.set(bPos, wallH - 0.21, 0);
      beamZ.receiveShadow = !isBaseline;
      officeMapGroup.add(beamZ);
    });

    // 2C. Overhead Architectural SOFT BOX LIGHTS (5x5 InstancedMesh Grid = 3 draw calls instead of 100!)
    const sbHousingGeo = new THREE.BoxGeometry(4.0, 0.24, 1.85);
    const sbDiffuserGeo = new THREE.BoxGeometry(3.68, 0.08, 1.54);
    const sbRodGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 6);
    const sbHousingIM = new THREE.InstancedMesh(sbHousingGeo, darkMetalMat, 25);
    const sbDiffuserIM = new THREE.InstancedMesh(sbDiffuserGeo, softboxDiffuserMat, 25);
    const sbRodIM = new THREE.InstancedMesh(sbRodGeo, darkMetalMat, 50);
    const _offDummy = new THREE.Object3D();
    let _offSbIdx = 0, _offRodIdx = 0;
    for (let lx = -40; lx <= 40; lx += 20) {
      for (let lz = -40; lz <= 40; lz += 20) {
        const sbY = wallH - 0.52;
        _offDummy.position.set(lx, sbY, lz); _offDummy.updateMatrix();
        sbHousingIM.setMatrixAt(_offSbIdx, _offDummy.matrix);
        _offDummy.position.set(lx, sbY - 0.11, lz); _offDummy.updateMatrix();
        sbDiffuserIM.setMatrixAt(_offSbIdx, _offDummy.matrix);
        _offSbIdx++;
        [-1.35, 1.35].forEach(rx => {
          _offDummy.position.set(lx + rx, wallH - 0.26, lz); _offDummy.updateMatrix();
          sbRodIM.setMatrixAt(_offRodIdx++, _offDummy.matrix);
        });
      }
    }
    officeMapGroup.add(sbHousingIM, sbDiffuserIM, sbRodIM);

    // 3 Wide-Throw Warm Studio Softbox PointLights (identical warm office glow, -57% per-pixel lighting ALU)
    const softboxLightCoords = [
      [0, 11.4, 0, 1.08],
      [-26, 11.4, -22, 0.82],
      [26, 11.4, 22, 0.82]
    ];
    softboxLightCoords.forEach(([px, py, pz, inten]) => {
      const sbLight = new THREE.PointLight(0xffd699, inten, 88, 1.35);
      sbLight.position.set(px, py, pz);
      sbLight.layers.enable(POST_AO_LAYER);
      officeMapGroup.add(sbLight);
    });

    // 3. Central Glass-Walled Executive Conference Room (Open 4-way doorways for fast CQB & slides!)
    const confR = 7.4;
    const cornerGlassWalls = [
      [-4.6, -confR, 5.6, 3.6, 0.22], [4.6, -confR, 5.6, 3.6, 0.22],
      [-4.6, confR, 5.6, 3.6, 0.22], [4.6, confR, 5.6, 3.6, 0.22],
      [-confR, -4.6, 0.22, 3.6, 5.6], [-confR, 4.6, 0.22, 3.6, 5.6],
      [confR, -4.6, 0.22, 3.6, 5.6], [confR, 4.6, 0.22, 3.6, 5.6]
    ];
    cornerGlassWalls.forEach(([gx, gz, gw, gh, gd]) => {
      addOffBox(gx, gh / 2, gz, gw, gh, gd, glassMat, true);
      const trimTop = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.06, 0.16, gd + 0.06), darkMetalMat);
      trimTop.position.set(gx, gh, gz);
      trimTop.castShadow = !isBaseline;
      officeMapGroup.add(trimTop);
      const trimBot = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.06, 0.14, gd + 0.06), darkMetalMat);
      trimBot.position.set(gx, 0.07, gz);
      officeMapGroup.add(trimBot);
    });
    // Walnut Executive Conference Table
    addOffBox(0, 0.48, 0, 5.4, 0.96, 2.4, walnutMat, true);
    // Executive Leather Conference Chairs around table
    [-1.8, 0, 1.8].forEach(cx => {
      [-1.7, 1.7].forEach(cz => {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.62), chairMat);
        seat.position.set(cx, 0.35, cz);
        seat.receiveShadow = !isBaseline;
        officeMapGroup.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.65, 0.12), chairMat);
        back.position.set(cx, 0.85, cz + (cz > 0 ? 0.26 : -0.26));
        back.receiveShadow = !isBaseline;
        officeMapGroup.add(back);
      });
    });

    // 4. Tactical Cubicle Workstations in all 4 Quadrants (woven partitions + oak desks + detailed PC monitors!)
    const addWorkstation = (wx, wz, rotY = 0) => {
      const isRot = Math.abs(rotY) > 0.5;
      addOffBox(wx, 0.69, wz, isRot ? 0.18 : 4.2, 1.38, isRot ? 4.2 : 0.18, partitionMat, true);
      const dx = isRot ? wx + (rotY > 0 ? 0.85 : -0.85) : wx;
      const dz = isRot ? wz : wz + 0.85;
      addOffBox(dx, 0.42, dz, isRot ? 1.45 : 3.8, 0.84, isRot ? 3.8 : 1.45, woodDeskMat, true);

      [-0.7, 0.7].forEach(off => {
        const mx = isRot ? dx - (rotY > 0 ? 0.25 : -0.25) : dx + off;
        const mz = isRot ? dz + off : dz - 0.25;
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), darkMetalMat);
        stand.position.set(mx, 0.94, mz);
        officeMapGroup.add(stand);
        const mon = new THREE.Mesh(new THREE.BoxGeometry(isRot ? 0.08 : 0.78, 0.48, isRot ? 0.78 : 0.08), darkMetalMat);
        mon.position.set(mx, 1.18, mz);
        officeMapGroup.add(mon);
        const scr = new THREE.Mesh(new THREE.BoxGeometry(isRot ? 0.09 : 0.70, 0.40, isRot ? 0.70 : 0.09), screenMat);
        scr.position.set(mx, 1.18, mz);
        officeMapGroup.add(scr);
      });

      const chx = isRot ? dx + (rotY > 0 ? 1.05 : -1.05) : dx;
      const chz = isRot ? dz : dz + 1.05;
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.6), chairMat);
      chair.position.set(chx, 0.45, chz);
      chair.receiveShadow = !isBaseline;
      officeMapGroup.add(chair);
    };

    const cubicleClusters = [
      [-18, -18, 0], [-28, -18, 0], [-18, -32, 0], [-30, -32, 0],
      [18, -18, 0],  [28, -18, 0],  [18, -32, 0],  [30, -32, 0],
      [-18, 18, 0],  [-28, 18, 0],  [-18, 32, 0],  [-30, 32, 0],
      [18, 18, 0],   [28, 18, 0],   [18, 32, 0],   [30, 32, 0]
    ];
    cubicleClusters.forEach(([x, z, r]) => addWorkstation(x, z, r));

    // 5. Structural Board-Formed Concrete Columns along main corridors (hard cover + wall-run surfaces)
    const pillarCoords = [
      [-11, -11], [11, -11], [-11, 11], [11, 11],
      [-34, -11], [34, -11], [-34, 11], [34, 11],
      [-11, -34], [11, -34], [-11, 34], [11, 34]
    ];
    pillarCoords.forEach(([px, pz]) => {
      addOffBox(px, wallH / 2, pz, 1.55, wallH, 1.55, concreteMat, true);
    });

    // 6. Corner Perforated Server Racks (with textured bays & glowing status LEDs)
    const serverSpots = [
      [-44, -44], [-40, -44], [-44, -39],
      [44, -44],  [40, -44],  [44, -39],
      [-44, 44],  [-40, 44],  [44, 44], [40, 44]
    ];
    serverSpots.forEach(([sx, sz]) => {
      addOffBox(sx, 1.45, sz, 1.4, 2.9, 1.4, serverMat, true);
    });

    // 7. Textured Brushed Filing Cabinets & Fluted Ceramic Potted Office Plants along hallways
    const potMat = new THREE.MeshStandardMaterial({ map: potTex, roughness: 0.42, metalness: 0.05 });
    const leafMat = new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.68, metalness: 0.02 });
    const cabinetCoords = [
      [-23, -8], [23, -8], [-23, 8], [23, 8],
      [-8, -23], [8, -23], [-8, 23], [8, 23]
    ];
    cabinetCoords.forEach(([cx, cz], i) => {
      if (i % 2 === 0) {
        addOffBox(cx, 0.75, cz, 1.3, 1.5, 0.85, cabinetMat, true);
      } else {
        addOffBox(cx, 0.42, cz, 0.95, 0.84, 0.95, potMat, true);
        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), leafMat);
        foliage.position.set(cx, 1.55, cz);
        foliage.castShadow = !isBaseline;
        foliage.receiveShadow = !isBaseline;
        officeMapGroup.add(foliage);
      }
    });
  }

  buildOfficeMap();
  freezeStaticGroup(officeMapGroup);
  officeMapGroup.visible = false;
  scene.add(officeMapGroup);

  // =========================================================
  // MAP 3: NEON ROOFTOP (RAINY CYBERPUNK SKYSCRAPER HELIPAD)
  // =========================================================
  const rooftopMapGroup = new THREE.Group();
  const rooftopWorldMeshes = [];
  const rooftopColliders = [];
  let rooftopRainGeo = null;
  let rooftopRainPos = null;

  function buildRooftopMap() {
    const maxAniso = Math.min(16, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 8);
    const prepRoofTex = (canvas, rx = 1, ry = 1, isColor = true) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAniso;
      if (isColor && !isBaseline) tex.encoding = THREE.sRGBEncoding;
      return tex;
    };

    // 1. Wet Warm-Lit Architectural Asphalt Deck (Albedo + Bump + Roughness)
    const asphaltPair = (() => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      const rghC = document.createElement('canvas'); rghC.width = rghC.height = 512;
      const rc = rghC.getContext('2d');
      cc.fillStyle = '#201e22'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 512, 512);
      rc.fillStyle = '#525252'; rc.fillRect(0, 0, 512, 512);
      // Rain-slick glossy puddle patches (low roughness)
      for (let p = 0; p < 8; p++) {
        const px = (p * 139 + 64) % 512, py = (p * 197 + 42) % 512;
        const pr = 52 + (p % 3) * 30;
        const g = rc.createRadialGradient(px, py, 4, px, py, pr);
        g.addColorStop(0, '#141414'); g.addColorStop(0.6, '#2a2a2a'); g.addColorStop(1, 'rgba(82,82,82,0)');
        rc.fillStyle = g; rc.beginPath(); rc.arc(px, py, pr, 0, Math.PI * 2); rc.fill();
      }
      // Crisp asphalt stone aggregate
      for (let i = 0; i < 3600; i++) {
        const x = (i * 83 + 11) % 512, y = (i * 149 + 29) % 512;
        cc.fillStyle = (i % 3 === 0) ? 'rgba(214,196,174,0.09)' : 'rgba(8,7,10,0.22)';
        cc.fillRect(x, y, 2, 2);
        bc.fillStyle = (i % 2 === 0) ? '#a4a4a4' : '#585858';
        bc.fillRect(x, y, 2, 2);
      }
      // Concrete expansion slab joints with warm amber reflector studs
      cc.strokeStyle = 'rgba(12,10,14,0.65)'; cc.lineWidth = 4;
      cc.strokeRect(2, 2, 508, 508); cc.strokeRect(256, 2, 254, 254);
      bc.strokeStyle = '#282828'; bc.lineWidth = 5;
      bc.strokeRect(2, 2, 508, 508);
      cc.strokeStyle = 'rgba(255,196,120,0.14)'; cc.lineWidth = 2;
      cc.strokeRect(6, 6, 500, 500);
      return {
        map: prepRoofTex(colC, 16, 16, true),
        bump: prepRoofTex(bmpC, 16, 16, false),
        rough: prepRoofTex(rghC, 16, 16, false)
      };
    })();

    // 2. Textured Concrete Helipad H Emblem (Albedo + Bump)
    const helipadPair = (() => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#1b1a1f'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#848484'; bc.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2200; i++) {
        const x = (i * 73) % 512, y = (i * 131) % 512;
        cc.fillStyle = (i % 2 === 0) ? 'rgba(235,214,186,0.06)' : 'rgba(8,8,10,0.16)';
        cc.fillRect(x, y, 2, 2);
        bc.fillStyle = (i % 2 === 0) ? '#9a9a9a' : '#666666';
        bc.fillRect(x, y, 2, 2);
      }
      // Concrete slab radial seams
      cc.strokeStyle = 'rgba(10,10,12,0.5)'; cc.lineWidth = 3;
      bc.strokeStyle = '#383838'; bc.lineWidth = 4;
      [128, 256, 384].forEach(p => {
        cc.beginPath(); cc.moveTo(p, 0); cc.lineTo(p, 512); cc.stroke();
        cc.beginPath(); cc.moveTo(0, p); cc.lineTo(512, p); cc.stroke();
        bc.beginPath(); bc.moveTo(p, 0); bc.lineTo(p, 512); bc.stroke();
        bc.beginPath(); bc.moveTo(0, p); bc.lineTo(512, p); bc.stroke();
      });
      cc.strokeStyle = '#f59e0b'; cc.lineWidth = 22;
      cc.beginPath(); cc.arc(256, 256, 208, 0, Math.PI * 2); cc.stroke();
      cc.strokeStyle = '#fde68a'; cc.lineWidth = 6;
      cc.setLineDash([18, 14]);
      cc.beginPath(); cc.arc(256, 256, 236, 0, Math.PI * 2); cc.stroke();
      cc.setLineDash([]);
      cc.fillStyle = '#fbbf24';
      cc.fillRect(160, 128, 36, 256);
      cc.fillRect(316, 128, 36, 256);
      cc.fillRect(160, 236, 192, 38);
      bc.strokeStyle = '#c4c4c4'; bc.lineWidth = 22;
      bc.beginPath(); bc.arc(256, 256, 208, 0, Math.PI * 2); bc.stroke();
      return { map: prepRoofTex(colC, 1, 1, true), bump: prepRoofTex(bmpC, 1, 1, false) };
    })();

    // 3. Riveted Brushed Dark Bronze-Steel Parapets & Pylons (Albedo + Bump)
    const steelPair = (() => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#27242a'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 2) {
        cc.fillStyle = (y % 4 === 0) ? 'rgba(255,228,196,0.045)' : 'rgba(6,5,8,0.09)';
        cc.fillRect(0, y, 512, 1.5);
        bc.fillStyle = (y % 4 === 0) ? '#8e8e8e' : '#727272';
        bc.fillRect(0, y, 512, 1.5);
      }
      // Steel plate panel grid + corner rivets
      for (let py = 0; py < 2; py++) {
        for (let px = 0; px < 2; px++) {
          const ox = px * 256, oy = py * 256;
          cc.strokeStyle = 'rgba(10,8,12,0.75)'; cc.lineWidth = 4;
          cc.strokeRect(ox + 2, oy + 2, 252, 252);
          cc.strokeStyle = 'rgba(255,214,170,0.12)'; cc.lineWidth = 1.5;
          cc.strokeRect(ox + 6, oy + 6, 244, 244);
          bc.strokeStyle = '#303030'; bc.lineWidth = 5;
          bc.strokeRect(ox + 2, oy + 2, 252, 252);
          [[18, 18], [238, 18], [18, 238], [238, 238], [128, 18], [128, 238]].forEach(([rx, ry]) => {
            cc.fillStyle = '#433d45'; cc.beginPath(); cc.arc(ox + rx, oy + ry, 4, 0, Math.PI * 2); cc.fill();
            bc.fillStyle = '#d4d4d4'; bc.beginPath(); bc.arc(ox + rx, oy + ry, 4, 0, Math.PI * 2); bc.fill();
          });
        }
      }
      return { map: prepRoofTex(colC, 2, 2, true), bump: prepRoofTex(bmpC, 2, 2, false) };
    })();

    // 4. Industrial HVAC Louver Vents & Access Panels (Albedo + Bump)
    const hvacPair = (() => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 512;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 512;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#3c383a'; cc.fillRect(0, 0, 512, 512);
      bc.fillStyle = '#868686'; bc.fillRect(0, 0, 512, 512);
      // Brushed galvanized metal grain
      for (let i = 0; i < 1500; i++) {
        const x = (i * 97) % 512, y = (i * 157) % 512;
        cc.fillStyle = (i % 2 === 0) ? 'rgba(255,236,214,0.05)' : 'rgba(14,12,14,0.08)';
        cc.fillRect(x, y, 4, 2);
      }
      // Recessed metal louver vent slats
      cc.fillStyle = '#18161a'; cc.fillRect(36, 48, 440, 220);
      bc.fillStyle = '#242424'; bc.fillRect(36, 48, 440, 220);
      for (let y = 58; y < 260; y += 16) {
        cc.fillStyle = '#4e484a'; cc.fillRect(44, y, 424, 7);
        cc.fillStyle = '#121014'; cc.fillRect(44, y + 7, 424, 4);
        bc.fillStyle = '#c8c8c8'; bc.fillRect(44, y, 424, 7);
      }
      // Lower maintenance hatch + warm hazard stripe
      cc.strokeStyle = '#1c1a1e'; cc.lineWidth = 4;
      cc.strokeRect(36, 296, 440, 150);
      bc.strokeStyle = '#303030'; bc.lineWidth = 4;
      bc.strokeRect(36, 296, 440, 150);
      for (let sx = -40; sx < 540; sx += 32) {
        cc.fillStyle = '#d97706';
        cc.beginPath(); cc.moveTo(sx, 470); cc.lineTo(sx + 16, 470); cc.lineTo(sx + 32, 500); cc.lineTo(sx + 16, 500); cc.closePath(); cc.fill();
      }
      return { map: prepRoofTex(colC, 1, 1, true), bump: prepRoofTex(bmpC, 1, 1, false) };
    })();

    // 5. Tempered Safety Glass Railing Texture (Subtle mullions + rain streaks)
    const glassRailTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#5c4b42'; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(255,224,180,0.42)'; ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 252);
      for (let i = 0; i < 65; i++) {
        const rx = (i * 47 + 13) % 256, ry = (i * 89) % 220;
        ctx.fillStyle = 'rgba(255,235,205,0.22)';
        ctx.fillRect(rx, ry, 2, 18 + (i % 24));
      }
      return prepRoofTex(c, 8, 1, true);
    })();

    // 6. Lit Architectural Skyscraper Skyline Texture (Warm tungsten + amber office windows)
    const skylineTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 512;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#121018'; ctx.fillRect(0, 0, 512, 512);
      for (let row = 0; row < 32; row++) {
        for (let col = 0; col < 16; col++) {
          const h = ((row * 37 + col * 73) % 100);
          if (h < 42) {
            ctx.fillStyle = (h < 28) ? '#ffcf87' : (h < 36 ? '#f59e0b' : '#7dd3fc');
            ctx.fillRect(col * 32 + 6, row * 16 + 4, 20, 8);
          } else {
            ctx.fillStyle = '#1c1824';
            ctx.fillRect(col * 32 + 6, row * 16 + 4, 20, 8);
          }
        }
      }
      return prepRoofTex(c, 1, 2, true);
    })();

    // 7. Frosted Warm Studio Softbox Diffuser Texture
    const roofSoftboxTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 160);
      g.addColorStop(0, '#fff7e6');
      g.addColorStop(0.55, '#ffe0ad');
      g.addColorStop(1, '#d99a54');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(120,76,34,0.22)'; ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 236, 236);
      ctx.beginPath(); ctx.moveTo(128, 10); ctx.lineTo(128, 246); ctx.moveTo(10, 128); ctx.lineTo(246, 128); ctx.stroke();
      return prepRoofTex(c, 1, 1, true);
    })();

    // 8. Cinematic Graphic Billboard Texture Builder
    const makeBillboardMat = (title, accentHex, subHex) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 512, 256);
      g.addColorStop(0, '#1a141c'); g.addColorStop(1, '#2c1e24');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
      // Subtle scanlines
      ctx.fillStyle = 'rgba(255,220,180,0.06)';
      for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 512, 2);
      ctx.strokeStyle = accentHex; ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, 488, 232);
      ctx.fillStyle = subHex; ctx.fillRect(28, 30, 456, 12);
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(title, 256, 128);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('SUNLIT SKYLINE • SECTOR 09', 256, 198);
      const tex = prepRoofTex(c, 1, 1, true);
      return new THREE.MeshStandardMaterial({
        map: tex,
        emissive: new THREE.Color(accentHex),
        emissiveMap: tex,
        emissiveIntensity: 1.15,
        roughness: 0.25,
        metalness: 0.15
      });
    };

    const deckMat = new THREE.MeshStandardMaterial({
      map: asphaltPair.map,
      bumpMap: asphaltPair.bump,
      bumpScale: 0.045,
      roughnessMap: asphaltPair.rough,
      roughness: 0.24,
      metalness: 0.18,
      envMapIntensity: isFxOn(3) ? 0.82 : 0.0
    });
    const heliMat = new THREE.MeshStandardMaterial({
      map: helipadPair.map,
      bumpMap: helipadPair.bump,
      bumpScale: 0.035,
      roughness: 0.22,
      metalness: 0.16,
      envMapIntensity: isFxOn(3) ? 0.75 : 0.0
    });
    const steelMat = new THREE.MeshStandardMaterial({
      map: steelPair.map,
      bumpMap: steelPair.bump,
      bumpScale: 0.04,
      roughness: 0.38,
      metalness: 0.68
    });
    const hvacMat = new THREE.MeshStandardMaterial({
      map: hvacPair.map,
      bumpMap: hvacPair.bump,
      bumpScale: 0.05,
      roughness: 0.46,
      metalness: 0.56
    });
    const glassRailMat = new THREE.MeshStandardMaterial({
      map: glassRailTex,
      color: 0xffd8a8,
      roughness: 0.10,
      metalness: 0.16,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide
    });
    const roofSoftboxDiffuserMat = new THREE.MeshStandardMaterial({
      map: roofSoftboxTex,
      emissive: 0xffdca8,
      emissiveMap: roofSoftboxTex,
      emissiveIntensity: 0.95,
      roughness: 0.26,
      metalness: 0.04
    });
    const neonWarmMat = new THREE.MeshStandardMaterial({ color: 0xffcf7d, emissive: 0xf59e0b, emissiveIntensity: 1.65, roughness: 0.2 });
    const neonRoseMat = new THREE.MeshStandardMaterial({ color: 0xfb923c, emissive: 0xea580c, emissiveIntensity: 1.60, roughness: 0.2 });
    const neonCyanMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.45, roughness: 0.2 });

    const addRoofBox = (x, y, z, w, h, d, mat, registerCollider = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = !isBaseline;
      m.receiveShadow = !isBaseline;
      rooftopMapGroup.add(m);
      rooftopWorldMeshes.push(m);
      if (registerCollider) {
        rooftopColliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, maxY: y + h / 2 });
      }
      return m;
    };

    // 1. Wet Reflective Skyscraper Rooftop Floor & Helipad
    const span = ARENA_HALF * 2;
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(span, span), deckMat);
    deck.rotation.x = -Math.PI / 2;
    deck.receiveShadow = !isBaseline;
    rooftopMapGroup.add(deck);
    rooftopWorldMeshes.push(deck);

    const helipad = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), heliMat);
    helipad.rotation.x = -Math.PI / 2;
    helipad.position.y = 0.02;
    helipad.receiveShadow = !isBaseline;
    rooftopMapGroup.add(helipad);

    // 2. Perimeter Safety Parapet Walls + Textured Glass Railings + Warm Cinema Trim
    const perim = [
      { x: 0, z: -ARENA_HALF, w: span, d: 1.0, horiz: true },
      { x: 0, z: ARENA_HALF, w: span, d: 1.0, horiz: true },
      { x: -ARENA_HALF, z: 0, w: 1.0, d: span, horiz: false },
      { x: ARENA_HALF, z: 0, w: 1.0, d: span, horiz: false }
    ];
    perim.forEach((s, idx) => {
      addRoofBox(s.x, 0.75, s.z, s.w, 1.5, s.d, steelMat, true);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(s.horiz ? span : 0.16, 2.2, s.horiz ? 0.16 : span), glassRailMat);
      rail.position.set(s.x, 2.6, s.z);
      rooftopMapGroup.add(rail);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(s.horiz ? span : 0.24, 0.14, s.horiz ? 0.24 : span), idx % 2 === 0 ? neonWarmMat : neonRoseMat);
      strip.position.set(s.x, 3.72, s.z);
      rooftopMapGroup.add(strip);
    });

    // 3. Industrial HVAC Units, Ventilation Cover & Rooftop Skylight Towers (Tactical Cover + Grapple Anchors!)
    const hvacSpots = [
      [-20, -20, 6.2, 2.6, 3.6], [20, -20, 6.2, 2.6, 3.6],
      [-20, 20, 6.2, 2.6, 3.6],  [20, 20, 6.2, 2.6, 3.6],
      [-32, 0, 3.8, 3.2, 7.2],   [32, 0, 3.8, 3.2, 7.2],
      [0, -32, 7.2, 3.2, 3.8],   [0, 32, 7.2, 3.2, 3.8]
    ];
    hvacSpots.forEach(([x, z, w, h, d], i) => {
      addRoofBox(x, h / 2, z, w, h, d, hvacMat, true);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.14, d + 0.12), i % 2 === 0 ? neonWarmMat : neonCyanMat);
      trim.position.set(x, h + 0.06, z);
      rooftopMapGroup.add(trim);
    });

    // 4. Tall Textured Billboard Pylons in all 4 Corners (Epic Grapple Hook Targets!)
    const billboardSpots = [
      [-40, -40, makeBillboardMat('SOLARIS', '#fbbf24', '#f97316')],
      [40, -40,  makeBillboardMat('APEX STUDIO', '#38bdf8', '#fbbf24')],
      [-40, 40,  makeBillboardMat('GOLDEN HOUR', '#fb923c', '#fde68a')],
      [40, 40,   makeBillboardMat('NEO TOWER', '#f59e0b', '#38bdf8')]
    ];
    billboardSpots.forEach(([bx, bz, bMat]) => {
      addRoofBox(bx, 7.5, bz, 2.4, 15, 2.4, steelMat, true);
      const board = new THREE.Mesh(new THREE.BoxGeometry(9.5, 4.4, 0.6), bMat);
      board.position.set(bx, 13.0, bz);
      board.rotation.y = Math.atan2(-bx, -bz);
      rooftopMapGroup.add(board);
    });

    // 4B. Overhead Studio SOFT BOX LIGHTS on Steel Gantry Frames (InstancedMesh = 2 draw calls instead of 18!)
    const rSbHousingGeo = new THREE.BoxGeometry(4.2, 0.28, 2.0);
    const rSbDiffuserGeo = new THREE.BoxGeometry(3.84, 0.10, 1.68);
    const rSbTrussGeo = new THREE.BoxGeometry(60, 0.34, 0.34);
    [-26, 0, 26].forEach(tz => {
      const truss = new THREE.Mesh(rSbTrussGeo, steelMat);
      truss.position.set(0, 14.2, tz);
      rooftopMapGroup.add(truss);
    });
    const rSbHousingIM = new THREE.InstancedMesh(rSbHousingGeo, steelMat, 9);
    const rSbDiffuserIM = new THREE.InstancedMesh(rSbDiffuserGeo, roofSoftboxDiffuserMat, 9);
    const _rDummy = new THREE.Object3D();
    let _rSbIdx = 0;
    for (let lx = -26; lx <= 26; lx += 26) {
      for (let lz = -26; lz <= 26; lz += 26) {
        _rDummy.position.set(lx, 13.88, lz); _rDummy.scale.set(1, 1, 1); _rDummy.updateMatrix();
        rSbHousingIM.setMatrixAt(_rSbIdx, _rDummy.matrix);
        _rDummy.position.set(lx, 13.73, lz); _rDummy.updateMatrix();
        rSbDiffuserIM.setMatrixAt(_rSbIdx, _rDummy.matrix);
        _rSbIdx++;
      }
    }
    rooftopMapGroup.add(rSbHousingIM, rSbDiffuserIM);

    // 3 Wide-Throw Warm Studio Softbox + Cinema Rim PointLights (replaces 9 PointLights -> -66% fragment ALU!)
    const roofSoftboxCoords = [
      [0, 12.6, 0, 0xffd599, 1.25],
      [-28, 11.4, -20, 0xffb868, 0.92],
      [28, 11.4, 20, 0xffcf88, 0.88]
    ];
    roofSoftboxCoords.forEach(([lx, ly, lz, col, inten]) => {
      const sb = new THREE.PointLight(col, inten, 94, 1.35);
      sb.position.set(lx, ly, lz);
      sb.layers.enable(POST_AO_LAYER);
      rooftopMapGroup.add(sb);
    });

    // 5. Distant Lit Skyscraper Skyline Silhouettes (InstancedMesh = 3 draw calls instead of 48!)
    const towerMat = new THREE.MeshStandardMaterial({
      map: skylineTex,
      emissive: 0xffd296,
      emissiveMap: skylineTex,
      emissiveIntensity: 0.42,
      roughness: 0.65,
      metalness: 0.32
    });
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const towerIM = new THREE.InstancedMesh(unitBoxGeo, towerMat, 24);
    const crownWarmIM = new THREE.InstancedMesh(unitBoxGeo, neonWarmMat, 16);
    const crownCyanIM = new THREE.InstancedMesh(unitBoxGeo, neonCyanMat, 8);
    let _cwIdx = 0, _ccIdx = 0;
    for (let t = 0; t < 24; t++) {
      const ang = (t / 24) * Math.PI * 2;
      const dist = 92 + (t % 3) * 24;
      const tw = 14 + (t % 4) * 5;
      const th = 45 + (t % 5) * 18;
      const tx = Math.cos(ang) * dist;
      const tz = Math.sin(ang) * dist;
      _rDummy.position.set(tx, th / 2 - 22, tz); _rDummy.scale.set(tw, th, tw); _rDummy.updateMatrix();
      towerIM.setMatrixAt(t, _rDummy.matrix);
      _rDummy.position.set(tx, th - 23, tz); _rDummy.scale.set(tw + 0.4, 0.8, tw + 0.4); _rDummy.updateMatrix();
      if (t % 3 === 0) crownCyanIM.setMatrixAt(_ccIdx++, _rDummy.matrix);
      else crownWarmIM.setMatrixAt(_cwIdx++, _rDummy.matrix);
    }
    rooftopMapGroup.add(towerIM, crownWarmIM, crownCyanIM);

    // 7. Live 3D Warm-Lit Rain Particles
    const rainCount = 1400;
    rooftopRainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rooftopRainPos[i * 3] = (Math.random() * 2 - 1) * (ARENA_HALF + 4);
      rooftopRainPos[i * 3 + 1] = Math.random() * 26;
      rooftopRainPos[i * 3 + 2] = (Math.random() * 2 - 1) * (ARENA_HALF + 4);
    }
    rooftopRainGeo = new THREE.BufferGeometry();
    rooftopRainGeo.setAttribute('position', new THREE.BufferAttribute(rooftopRainPos, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0xffe4b8, size: 0.15, transparent: true, opacity: 0.58 });
    const rainPoints = new THREE.Points(rooftopRainGeo, rainMat);
    rainPoints.frustumCulled = false;
    rooftopMapGroup.add(rainPoints);
  }

  function updateRooftopRain(dt) {
    if (selectedMap !== 'rooftop' || !rooftopRainPos || !rooftopRainGeo) return;
    for (let i = 0; i < rooftopRainPos.length; i += 3) {
      rooftopRainPos[i + 1] -= 28 * dt;
      if (rooftopRainPos[i + 1] < 0) {
        rooftopRainPos[i + 1] = 24 + Math.random() * 4;
      }
    }
    rooftopRainGeo.attributes.position.needsUpdate = true;
  }

  buildRooftopMap();
  freezeStaticGroup(rooftopMapGroup);
  rooftopMapGroup.visible = false;
  scene.add(rooftopMapGroup);

  // =========================================================
  // PARKOUR OBSTACLES & FLOATING TIMED BUFF ORBS
  // =========================================================
  const parkourOrbs = [];
  const activeBuffs = {}; // key -> { key, label, color, remaining, duration }
  const BUFF_TYPES = {
    overdrive: { key: 'overdrive', label: '⚡ OVERDRIVE', desc: '+45% Fire Rate & +25% Speed', color: '#38bdf8', hex: 0x38bdf8, duration: 15 },
    power:     { key: 'power',     label: '🔥 POWER SURGE', desc: '+75% Weapon Damage', color: '#fbbf24', hex: 0xfbbf24, duration: 15 },
    aegis:     { key: 'aegis',     label: '🛡️ AEGIS SHIELD', desc: '+35 HP & 50% Damage Resist', color: '#34d399', hex: 0x34d399, duration: 15 },
    hypermag:  { key: 'hypermag',  label: '♾️ HYPER MAG', desc: 'Infinite Ammo & Low Recoil', color: '#c084fc', hex: 0xc084fc, duration: 12 }
  };

  function buildParkourCourses() {
    const pkMaxAniso = Math.min(16, (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 8);
    const prepPkTex = (canvas, rx = 1, ry = 1, isColor = true) => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = pkMaxAniso;
      if (isColor && !isBaseline) t.encoding = THREE.sRGBEncoding;
      return t;
    };
    const pkPlatPair = (() => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 256;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#c8baa2'; cc.fillRect(0, 0, 256, 256);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        const x = (i * 67) % 256, y = (i * 113) % 256;
        cc.fillStyle = (i % 2 === 0) ? 'rgba(255,248,236,0.09)' : 'rgba(62,50,38,0.10)';
        cc.fillRect(x, y, 2, 2);
        bc.fillStyle = (i % 2 === 0) ? '#9c9c9c' : '#646464';
        bc.fillRect(x, y, 2, 2);
      }
      cc.strokeStyle = 'rgba(72,60,48,0.38)'; cc.lineWidth = 4;
      cc.strokeRect(4, 4, 248, 248);
      bc.strokeStyle = '#363636'; bc.lineWidth = 4;
      bc.strokeRect(4, 4, 248, 248);
      for (let gx = 16; gx < 240; gx += 16) {
        cc.fillStyle = 'rgba(92,78,64,0.14)'; cc.fillRect(gx, 16, 4, 224);
        bc.fillStyle = '#a8a8a8'; bc.fillRect(gx, 16, 4, 224);
      }
      return { map: prepPkTex(colC, 2, 2, true), bump: prepPkTex(bmpC, 2, 2, false) };
    })();
    const pkWallPair = (() => {
      const colC = document.createElement('canvas'); colC.width = colC.height = 256;
      const cc = colC.getContext('2d');
      const bmpC = document.createElement('canvas'); bmpC.width = bmpC.height = 256;
      const bc = bmpC.getContext('2d');
      cc.fillStyle = '#263a31'; cc.fillRect(0, 0, 256, 256);
      bc.fillStyle = '#808080'; bc.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 16) {
        cc.fillStyle = (y % 32 === 0) ? 'rgba(255,235,205,0.06)' : 'rgba(8,14,12,0.18)';
        cc.fillRect(0, y, 256, 12);
        bc.fillStyle = '#a8a8a8'; bc.fillRect(0, y, 256, 10);
        bc.fillStyle = '#404040'; bc.fillRect(0, y + 10, 256, 6);
      }
      cc.strokeStyle = 'rgba(255,214,158,0.16)'; cc.lineWidth = 3;
      cc.strokeRect(4, 4, 248, 248);
      return { map: prepPkTex(colC, 3, 2, true), bump: prepPkTex(bmpC, 3, 2, false) };
    })();
    const parkourPlatformMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0xb8a992, flatShading: true })
      : new THREE.MeshStandardMaterial({ map: pkPlatPair.map, bumpMap: pkPlatPair.bump, bumpScale: 0.035, roughness: 0.54, metalness: 0.18, envMapIntensity: isFxOn(3) ? 0.55 : 0.0 });
    const wallRunPanelMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0x2a4035, flatShading: true })
      : new THREE.MeshStandardMaterial({ map: pkWallPair.map, bumpMap: pkWallPair.bump, bumpScale: 0.045, roughness: 0.42, metalness: 0.52, envMapIntensity: isFxOn(3) ? 0.85 : 0.0 });

    const addParkourBox = (x, y, z, w, h, d, mat, isWallRunnable = false, accentHex = 0x38bdf8) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = isFxOn(5);
      mesh.receiveShadow = isFxOn(5);
      scene.add(mesh);
      worldMeshes.push(mesh);
      colliders.push({
        id: 'pk_' + colliders.length,
        minX: x - w / 2, maxX: x + w / 2,
        minY: y - h / 2, maxY: y + h / 2,
        minZ: z - d / 2, maxZ: z + d / 2,
        isWallRunnable
      });

      // Glowing directional trim strip on wall-run panels so players spot parkour walls immediately
      if (isWallRunnable) {
        const trimMat = new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: isFxOn(11) ? 2.2 : 1.0,
          roughness: 0.25,
          metalness: 0.2
        });
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, d + 0.08), trimMat);
        strip.position.set(x, y + h * 0.26, z);
        scene.add(strip);
        const stripLow = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), trimMat);
        stripLow.position.set(x, y - h * 0.26, z);
        scene.add(stripLow);
      }
    };

    const addBuffOrb = (x, y, z, buffKey) => {
      const def = BUFF_TYPES[buffKey];
      const group = new THREE.Group();
      group.position.set(x, y, z);

      const coreMat = new THREE.MeshStandardMaterial({
        color: def.hex,
        emissive: def.hex,
        emissiveIntensity: isFxOn(11) ? 3.2 : 1.35,
        roughness: 0.15,
        metalness: 0.2
      });
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 1), coreMat);
      group.add(core);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: def.hex,
        emissiveIntensity: isFxOn(11) ? 2.4 : 1.1,
        roughness: 0.2,
        metalness: 0.4,
        transparent: true,
        opacity: 0.9
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 8, 28), ringMat);
      ring.rotation.x = Math.PI * 0.38;
      group.add(ring);

      // Holographic ghost ring shown while orb is respawning
      const ghostRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.03, 6, 20),
        new THREE.MeshBasicMaterial({ color: def.hex, transparent: true, opacity: 0.28, wireframe: true })
      );
      ghostRing.rotation.x = Math.PI / 2;
      ghostRing.visible = false;
      group.add(ghostRing);

      scene.add(group);
      parkourOrbs.push({
        buffKey,
        baseY: y,
        pos: new THREE.Vector3(x, y, z),
        group, core, ring, ghostRing,
        respawnTimer: 0,
        phase: Math.random() * Math.PI * 2
      });
    };

    // Course 1 (NE): Launch Step -> Cyan Wall-Run Panel -> Elevated Platform -> OVERDRIVE Orb
    addParkourBox(13, 1.5, -5.5, 3.2, 0.55, 3.2, parkourPlatformMat, false);
    addParkourBox(16.6, 3.5, -11.5, 0.7, 4.2, 9.5, wallRunPanelMat, true, 0x38bdf8);
    addParkourBox(13, 4.2, -19.5, 4.2, 0.6, 4.2, parkourPlatformMat, false);
    addBuffOrb(13, 5.6, -19.5, 'overdrive');

    // Course 2 (NW): Twin Wall-Jump Corridor -> High Platform -> POWER SURGE Orb
    addParkourBox(-13, 1.5, -5.5, 3.2, 0.55, 3.2, parkourPlatformMat, false);
    addParkourBox(-16.6, 3.4, -11.5, 0.7, 4.4, 9.2, wallRunPanelMat, true, 0xfbbf24);
    addParkourBox(-10.2, 4.4, -16.8, 0.7, 4.4, 8.2, wallRunPanelMat, true, 0xfbbf24);
    addParkourBox(-13.5, 5.0, -22.5, 4.2, 0.6, 4.2, parkourPlatformMat, false);
    addBuffOrb(-13.5, 6.4, -22.5, 'power');

    // Course 3 (SE): Stepped Stones -> Emerald Wall-Run Panel -> Balcony -> AEGIS SHIELD Orb
    addParkourBox(13.5, 1.6, 6.5, 3.2, 0.55, 3.2, parkourPlatformMat, false);
    addParkourBox(18.0, 3.0, 11.5, 3.2, 0.55, 3.2, parkourPlatformMat, false);
    addParkourBox(21.6, 4.3, 17.5, 0.7, 4.2, 8.8, wallRunPanelMat, true, 0x34d399);
    addParkourBox(16.5, 4.7, 22.8, 4.2, 0.6, 4.2, parkourPlatformMat, false);
    addBuffOrb(16.5, 6.1, 22.8, 'aegis');

    // Course 4 (SW): Wall-Run -> Mid Platform -> Second Wall-Run -> Apex -> HYPER MAG Orb
    addParkourBox(-13.5, 1.6, 6.5, 3.2, 0.55, 3.2, parkourPlatformMat, false);
    addParkourBox(-17.4, 3.4, 12.2, 0.7, 4.2, 9.0, wallRunPanelMat, true, 0xc084fc);
    addParkourBox(-13.5, 3.9, 18.2, 3.6, 0.55, 3.6, parkourPlatformMat, false);
    addParkourBox(-17.4, 5.1, 22.8, 0.7, 4.2, 7.2, wallRunPanelMat, true, 0xc084fc);
    addParkourBox(-13.0, 5.4, 26.8, 4.2, 0.6, 4.2, parkourPlatformMat, false);
    addBuffOrb(-13.0, 6.8, 26.8, 'hypermag');
  }
  const _pkMeshStart = worldMeshes.length;
  const _pkColStart = colliders.length;
  buildParkourCourses();
  const parkourWorldMeshes = worldMeshes.slice(_pkMeshStart);
  const parkourColliders = colliders.slice(_pkColStart);

  let selectedMap = 'greenhouse';
  function setActiveMap(mapId) {
    selectedMap = (mapId === 'office' || mapId === 'rooftop') ? mapId : 'greenhouse';
    greenhouseMapGroup.visible = (selectedMap === 'greenhouse');
    officeMapGroup.visible = (selectedMap === 'office');
    rooftopMapGroup.visible = (selectedMap === 'rooftop');

    worldMeshes.length = 0;
    const baseMeshes = selectedMap === 'office'
      ? officeWorldMeshes
      : (selectedMap === 'rooftop' ? rooftopWorldMeshes : greenhouseWorldMeshes);
    for (let i = 0; i < baseMeshes.length; i++) worldMeshes.push(baseMeshes[i]);
    for (let i = 0; i < parkourWorldMeshes.length; i++) worldMeshes.push(parkourWorldMeshes[i]);

    colliders.length = 0;
    const baseCols = selectedMap === 'office'
      ? officeColliders
      : (selectedMap === 'rooftop' ? rooftopColliders : greenhouseColliders);
    for (let i = 0; i < baseCols.length; i++) colliders.push(baseCols[i]);
    for (let i = 0; i < parkourColliders.length; i++) colliders.push(parkourColliders[i]);

    if (radarLabelEl) {
      radarLabelEl.textContent = selectedMap === 'office'
        ? 'OFFICE RADAR'
        : (selectedMap === 'rooftop' ? 'ROOFTOP RADAR' : 'GREENHOUSE RADAR');
    }
    if (mapSelector) {
      mapSelector.querySelectorAll('.map-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.map === selectedMap);
      });
    }
    if (typeof repositionJumpPadsForMap === 'function') repositionJumpPadsForMap(selectedMap);
    if (typeof applyMapBaseLighting === 'function') applyMapBaseLighting();
  }

  function renderTimedBuffsHUD() {
    if (!timedBuffsEl) return;
    const list = Object.values(activeBuffs);
    if (list.length === 0) {
      if (timedBuffsEl.innerHTML !== '') timedBuffsEl.innerHTML = '';
      return;
    }
    timedBuffsEl.innerHTML = list.map(b => {
      const pct = Math.max(0, Math.min(100, (b.remaining / b.duration) * 100));
      return `<div class="buff-pill" style="border-color:${b.color}">` +
        `<div class="buff-head" style="color:${b.color}"><span>${b.label}</span><span class="buff-time">${b.remaining.toFixed(1)}s</span></div>` +
        `<div class="buff-track"><div class="buff-fill" style="width:${pct.toFixed(1)}%;background:${b.color}"></div></div>` +
        `</div>`;
    }).join('');
  }

  function activateTimedBuff(buffKey) {
    const def = BUFF_TYPES[buffKey];
    if (!def) return;
    activeBuffs[buffKey] = {
      key: def.key,
      label: def.label,
      color: def.color,
      duration: def.duration,
      remaining: def.duration
    };
    if (buffKey === 'aegis') {
      player.hp = Math.min(player.maxHp, player.hp + 35);
      updateHUD();
    }
    healFlashTimer = 0.24;
    SFX.buffOrb();
    showBanner(`${def.label} — ${def.desc} (${def.duration}s)`, 2.0);
    renderTimedBuffsHUD();
  }

  function updateParkourOrbs(dt) {
    const now = performance.now() * 0.001;
    let buffChanged = false;
    for (const k of Object.keys(activeBuffs)) {
      activeBuffs[k].remaining -= dt;
      buffChanged = true;
      if (activeBuffs[k].remaining <= 0) {
        delete activeBuffs[k];
      }
    }
    if (buffChanged) renderTimedBuffsHUD();

    for (const orb of parkourOrbs) {
      if (orb.respawnTimer > 0) {
        orb.respawnTimer -= dt;
        orb.ghostRing.rotation.z += dt * 1.4;
        if (orb.respawnTimer <= 0) {
          orb.core.visible = true;
          orb.ring.visible = true;
          orb.ghostRing.visible = false;
        }
        continue;
      }

      const bob = Math.sin(now * 2.8 + orb.phase) * 0.22;
      orb.group.position.y = orb.baseY + bob;
      orb.core.rotation.y += dt * 2.1;
      orb.core.rotation.x += dt * 1.1;
      orb.ring.rotation.z -= dt * 2.6;

      const dx = player.pos.x - orb.pos.x;
      const dy = (player.pos.y - 0.35) - (orb.baseY + bob);
      const dz = player.pos.z - orb.pos.z;
      if (dx * dx + dy * dy + dz * dz < 1.75 * 1.75) {
        activateTimedBuff(orb.buffKey);
        orb.respawnTimer = 22.0;
        orb.core.visible = false;
        orb.ring.visible = false;
        orb.ghostRing.visible = true;
      }
    }
  }

  // =========================================================
  // FIRST-PERSON WEAPON VIEWMODEL, HANDS & LEGS RIG
  // =========================================================
  const weaponGroup = new THREE.Group();
  camera.add(weaponGroup);

  const playerRifle = createWeaponModel('rifle', false);
  const playerShotgun = createWeaponModel('shotgun', false);
  const playerRailgun = createWeaponModel('railgun', false);
  playerShotgun.group.visible = false;
  playerRailgun.group.visible = false;

  // First-person 3D Samurai Katana Viewmodel (wrapped hilt, golden tsuba, gleaming steel + glowing energy edge)
  function createKatanaModel() {
    const group = new THREE.Group();
    const bladePivot = new THREE.Group();
    group.add(bladePivot);

    const hiltMat = new THREE.MeshStandardMaterial({ color: 0x1e2436, roughness: 0.72, metalness: 0.15 });
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.48, metalness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.85 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.94 });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.45,
      roughness: 0.15,
      metalness: 0.5
    });

    const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.044), hiltMat);
    hilt.position.set(0, -0.14, 0.02);
    bladePivot.add(hilt);

    for (let i = 0; i < 4; i++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.024, 0.048), wrapMat);
      band.position.set(0, -0.06 - i * 0.05, 0.02);
      bladePivot.add(band);
    }

    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.05), goldMat);
    pommel.position.set(0, -0.268, 0.02);
    bladePivot.add(pommel);

    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.016, 16), goldMat);
    tsuba.position.set(0, -0.012, 0.02);
    bladePivot.add(tsuba);

    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.48, 0.044), steelMat);
    blade1.position.set(0, 0.23, 0.015);
    blade1.rotation.x = -0.04;
    bladePivot.add(blade1);

    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.42, 0.038), steelMat);
    blade2.position.set(0, 0.67, -0.012);
    blade2.rotation.x = -0.10;
    bladePivot.add(blade2);

    const edge1 = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.48, 0.010), edgeMat);
    edge1.position.set(0, 0.23, -0.008);
    edge1.rotation.x = -0.04;
    bladePivot.add(edge1);

    const edge2 = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.43, 0.009), edgeMat);
    edge2.position.set(0, 0.67, -0.033);
    edge2.rotation.x = -0.10;
    bladePivot.add(edge2);

    const parryRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.014, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
    );
    parryRing.position.set(0, 0.36, -0.04);
    parryRing.rotation.y = Math.PI / 2;
    parryRing.visible = false;
    bladePivot.add(parryRing);

    bladePivot.position.set(0.06, -0.06, -0.22);
    bladePivot.rotation.set(-0.42, -0.28, 0.22);

    const muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0.55, -0.18);
    bladePivot.add(muzzle);

    return { group, bladePivot, edgeMat, parryRing, muzzle };
  }

  const playerKatana = createKatanaModel();
  playerKatana.group.visible = false;

  // 3D Grenade Launcher [4] Viewmodel (revolving drum + plasma orange core)
  function createGrenadeLauncherModel() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.36, metalness: 0.72 });
    const drumMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.30, metalness: 0.80 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.3, roughness: 0.2 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.56, 12), bodyMat);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, -0.34); group.add(barrel);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.18, 12), drumMat);
    drum.rotation.x = Math.PI / 2; drum.position.set(0, -0.01, -0.10); group.add(drum);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.010, 8, 18), glowMat);
    ring.position.set(0, 0.02, -0.58); group.add(ring);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.07), bodyMat);
    grip.position.set(0, -0.11, 0.04); grip.rotation.x = 0.22; group.add(grip);
    const muzzle = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), new THREE.MeshBasicMaterial({ color: 0xfb923c }));
    muzzle.position.set(0, 0.02, -0.66); muzzle.visible = false; group.add(muzzle);
    return { group, muzzle };
  }

  // 3D Phantom Dual Cyber SMGs Viewmodel (left + right guns with cyan holo glow)
  function createDualSmgModel() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e2436, roughness: 0.34, metalness: 0.78 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.4, roughness: 0.2 });
    const makeSmg = (xOff) => {
      const g = new THREE.Group();
      g.position.set(xOff, -0.02, -0.08);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.085, 0.34), bodyMat);
      g.add(body);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.16, 8), bodyMat);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.01, -0.22); g.add(barrel);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.16, 0.048), bodyMat);
      mag.position.set(0, -0.10, -0.06); mag.rotation.x = -0.18; g.add(mag);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.016, 0.26), accentMat);
      stripe.position.set(0, 0.036, -0.02); g.add(stripe);
      const muzzle = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), new THREE.MeshBasicMaterial({ color: 0x67e8f9 }));
      muzzle.position.set(0, 0.01, -0.32); muzzle.visible = false; g.add(muzzle);
      group.add(g);
      return muzzle;
    };
    const muzzleR = makeSmg(0.02);
    const muzzleL = makeSmg(-0.54);
    return { group, muzzleL, muzzleR };
  }

  const playerGrenade = createGrenadeLauncherModel();
  playerGrenade.group.visible = false;
  const playerDualSmg = createDualSmgModel();
  playerDualSmg.group.visible = false;
  weaponGroup.add(playerRifle.group, playerShotgun.group, playerRailgun.group, playerKatana.group, playerGrenade.group, playerDualSmg.group);

  // Weapon Skins System (Royal Gold, Crimson Oni, Emerald Neon)
  const WEAPON_SKINS = {
    default:      { color: null, emissive: null, metalness: null },
    royal_gold:   { color: 0xf5b942, emissive: 0x6b4400, metalness: 0.92 },
    crimson_oni:  { color: 0xb91c1c, emissive: 0x5c0612, metalness: 0.72 },
    emerald_neon: { color: 0x10b981, emissive: 0x064e3b, metalness: 0.80 }
  };
  function applyWeaponSkin(skinId) {
    const sk = WEAPON_SKINS[skinId] || WEAPON_SKINS.default;
    const targets = [playerRifle.group, playerShotgun.group, playerRailgun.group, playerGrenade.group, playerDualSmg.group, playerKatana.group];
    targets.forEach(grp => {
      grp.traverse(obj => {
        if (!obj.isMesh || !obj.material || !obj.material.isMeshStandardMaterial) return;
        const m = obj.material;
        if (!m.userData._origColor) {
          m.userData._origColor = m.color.getHex();
          m.userData._origEmissive = m.emissive.getHex();
          m.userData._origMetal = m.metalness;
        }
        if (sk.color === null) {
          m.color.setHex(m.userData._origColor);
          m.emissive.setHex(m.userData._origEmissive);
          m.metalness = m.userData._origMetal;
        } else {
          m.color.setHex(sk.color);
          if (m.userData._origEmissive === 0) m.emissive.setHex(sk.emissive);
          m.metalness = sk.metalness;
        }
      });
    });
  }

  // Soft, warm muzzle point light with shorter falloff so shadowed areas don't blow out
  const muzzleLight = new THREE.PointLight(0xffc978, 0, isFxOn(11) ? 6.5 : 4.8, 2.0);
  muzzleLight.position.set(0.24, -0.12, -0.95);
  camera.add(muzzleLight);

  weaponGroup.position.set(0.26, -0.24, -0.35);

  // Shared materials for first-person player limbs (tactical greenhouse ranger kit)
  const playerSleeveMat = new THREE.MeshStandardMaterial({
    color: 0x263830,
    roughness: 0.78,
    metalness: 0.08
  });
  const playerGloveMat = new THREE.MeshStandardMaterial({
    color: 0x1e2428,
    roughness: 0.65,
    metalness: 0.16
  });
  const playerSkinMat = new THREE.MeshStandardMaterial({
    color: 0xd6a784,
    roughness: 0.68,
    metalness: 0.02
  });
  const playerPantsMat = new THREE.MeshStandardMaterial({
    color: 0x1f2b27,
    roughness: 0.82,
    metalness: 0.06
  });
  const playerKneePadMat = new THREE.MeshStandardMaterial({
    color: 0x33413d,
    roughness: 0.52,
    metalness: 0.25
  });
  const playerBootMat = new THREE.MeshStandardMaterial({
    color: 0x14191c,
    roughness: 0.62,
    metalness: 0.18
  });
  const playerAccentTrimMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    roughness: 0.45,
    metalness: 0.3
  });

  // Articulated first-person hand + forearm that anchors directly onto the weapon grip/handguard
  function createWeaponArm(side) {
    // side: 1 = right trigger hand, -1 = left support hand
    const root = new THREE.Group();
    const handPivot = new THREE.Group();
    root.add(handPivot);

    if (side === 1) {
      // Right trigger hand wrapping tightly around pistol grip
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.078, 0.072), playerGloveMat);
      palm.position.set(0.012, -0.01, 0.01);
      handPivot.add(palm);

      const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.026, 0.032), playerKneePadMat);
      knuckle.position.set(0.01, 0.026, -0.012);
      handPivot.add(knuckle);

      // Curled grip fingers wrapping front & left side of pistol grip
      const gripFingers = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.062, 0.036), playerSkinMat);
      gripFingers.position.set(-0.016, -0.018, -0.028);
      gripFingers.rotation.y = 0.25;
      handPivot.add(gripFingers);

      // Trigger finger resting forward along receiver
      const triggerFinger = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.055), playerGloveMat);
      triggerFinger.position.set(0.032, 0.012, -0.042);
      handPivot.add(triggerFinger);

      // Thumb wrapping over left side of grip
      const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.052), playerGloveMat);
      thumb.position.set(-0.032, 0.022, -0.008);
      thumb.rotation.y = 0.35;
      handPivot.add(thumb);
    } else {
      // Left support hand cupping directly underneath the foregrip / handguard
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.046, 0.088), playerGloveMat);
      palm.position.set(0, -0.018, 0);
      handPivot.add(palm);

      // Fingers curling upward along the right side of the handguard
      const curlFingers = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.056, 0.076), playerSkinMat);
      curlFingers.position.set(0.038, 0.012, -0.006);
      curlFingers.rotation.z = 0.22;
      handPivot.add(curlFingers);

      // Thumb gripping up along the left side of the handguard
      const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.034, 0.068), playerGloveMat);
      thumb.position.set(-0.038, 0.016, -0.01);
      thumb.rotation.z = -0.25;
      handPivot.add(thumb);

      const backGuard = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.018, 0.052), playerKneePadMat);
      backGuard.position.set(-0.004, -0.042, 0.005);
      handPivot.add(backGuard);
    }

    // Forearm pivot starts at wrist and aims smoothly back toward the player's shoulder
    const forearmPivot = new THREE.Group();
    forearmPivot.position.set(side * 0.012, -0.018, 0.042);
    root.add(forearmPivot);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.044, 10), playerGloveMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0, 0.02);
    forearmPivot.add(cuff);

    const trimRing = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.011, 10), playerAccentTrimMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.set(0, 0, 0.044);
    forearmPivot.add(trimRing);

    const forearmLen = side === 1 ? 0.42 : 0.48;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.048, forearmLen, 10), playerSleeveMat);
    forearm.rotation.x = Math.PI / 2;
    forearm.position.set(0, 0, forearmLen * 0.5 + 0.035);
    forearmPivot.add(forearm);

    root.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    return { root, handPivot, forearmPivot };
  }

  const playerArmsRig = new THREE.Group();
  const playerRightArm = createWeaponArm(1);
  const playerLeftArm = createWeaponArm(-1);
  playerRightArm.root.position.set(0.008, -0.088, 0.025);
  playerLeftArm.root.position.set(-0.008, -0.068, -0.29);
  playerArmsRig.add(playerRightArm.root, playerLeftArm.root);
  weaponGroup.add(playerArmsRig);

  // Aim forearms smoothly from wrist to player shoulders in weaponGroup local space
  const _rightShoulderLocal = new THREE.Vector3(0.24, -0.26, 0.44);
  const _leftShoulderLocal = new THREE.Vector3(-0.36, -0.28, 0.34);
  function orientWeaponForearms() {
    const rDir = _rightShoulderLocal.clone().sub(playerRightArm.root.position).normalize();
    playerRightArm.forearmPivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), rDir);
    const lDir = _leftShoulderLocal.clone().sub(playerLeftArm.root.position).normalize();
    playerLeftArm.forearmPivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), lDir);
  }
  orientWeaponForearms();

  // First-Person Lower Body & Articulated Legs (visible when looking down & dynamically kicks forward during slide!)
  function createPlayerLeg(side) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.145, -0.04, 0);

    // Thigh
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.074, 0.44, 10), playerPantsMat);
    thigh.position.set(0, -0.22, 0);
    hipPivot.add(thigh);

    // Side cargo pocket on outer thigh
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.11), playerSleeveMat);
    pocket.position.set(side * 0.085, -0.20, 0.01);
    hipPivot.add(pocket);

    // Knee pivot
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.44, 0);
    hipPivot.add(kneePivot);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.065), playerKneePadMat);
    kneePad.position.set(0, 0.01, -0.068);
    kneePivot.add(kneePad);

    // Shin
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.056, 0.43, 10), playerPantsMat);
    shin.position.set(0, -0.215, 0);
    kneePivot.add(shin);

    // Ankle & tactical boot
    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.43, 0);
    kneePivot.add(anklePivot);

    const bootCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.064, 0.10, 10), playerBootMat);
    bootCollar.position.set(0, 0.02, 0);
    anklePivot.add(bootCollar);

    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.095, 0.28), playerBootMat);
    bootFoot.position.set(0, -0.045, -0.075);
    anklePivot.add(bootFoot);

    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.032, 0.295), playerKneePadMat);
    bootSole.position.set(0, -0.09, -0.075);
    anklePivot.add(bootSole);

    const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.055, 0.07), playerAccentTrimMat);
    bootToe.position.set(0, -0.055, -0.205);
    anklePivot.add(bootToe);

    hipPivot.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = !isBaseline;
      }
    });
    return { hipPivot, kneePivot, anklePivot };
  }

  const playerLegsRig = new THREE.Group();
  const playerPelvis = new THREE.Group();
  playerLegsRig.add(playerPelvis);

  // Lower torso & tactical belt (kept slightly back so looking down never clips the camera)
  const playerBelt = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.22), playerBootMat);
  playerBelt.position.set(0, 0.02, 0.02);
  const playerTorsoLower = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.24, 0.20), playerSleeveMat);
  playerTorsoLower.position.set(0, 0.18, 0.04);
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.03), playerAccentTrimMat);
  beltBuckle.position.set(0, 0.02, -0.095);
  playerPelvis.add(playerBelt, playerTorsoLower, beltBuckle);

  const playerLeftLeg = createPlayerLeg(-1);
  const playerRightLeg = createPlayerLeg(1);
  playerPelvis.add(playerLeftLeg.hipPivot, playerRightLeg.hipPivot);
  playerLegsRig.visible = false;
  scene.add(playerLegsRig);

  function updatePlayerBody(dt) {
    // --- 1. First-Person Arms & Hands (adapts for Soldier firearms vs Samurai Katana!) ---
    const isSamurai = selectedClass === 'samurai';
    const isShotgun = player.weaponKey === 'shotgun';
    const armLerp = Math.min(1, dt * 22);

    if (isSamurai) {
      const bp = playerKatana.bladePivot;
      const stormActive = player.bladeStormTimer > 0;
      playerKatana.edgeMat.emissive.setHex(stormActive ? 0xfacc15 : 0x38bdf8);
      playerKatana.edgeMat.emissiveIntensity = stormActive ? 2.6 : (player.parryTimer > 0 ? 2.4 : 1.4);
      playerKatana.parryRing.visible = player.parryTimer > 0 || stormActive;
      if (playerKatana.parryRing.visible) {
        playerKatana.parryRing.rotation.z += dt * 9;
      }

      let tx = 0.06, ty = -0.06, tz = -0.22;
      let rx = -0.42, ry = -0.28, rz = 0.22;

      if (player.parryTimer > 0) {
        tx = -0.18; ty = 0.04; tz = -0.32;
        rx = -0.18; ry = 0.42; rz = 1.28;
      } else if (player.slashAnimTimer > 0) {
        const prog = 1 - Math.max(0, player.slashAnimTimer / 0.22);
        const swing = Math.sin(prog * Math.PI);
        const d = player.slashDir || 1;
        tx = 0.06 - d * swing * 0.48;
        ty = -0.02 - swing * 0.16;
        tz = -0.26 - swing * 0.18;
        rx = -0.55 - swing * 1.15;
        ry = -0.2 + d * swing * 1.35;
        rz = 0.22 + d * swing * 1.45;
      }
      bp.position.x += (tx - bp.position.x) * armLerp;
      bp.position.y += (ty - bp.position.y) * armLerp;
      bp.position.z += (tz - bp.position.z) * armLerp;
      bp.rotation.x += (rx - bp.rotation.x) * armLerp;
      bp.rotation.y += (ry - bp.rotation.y) * armLerp;
      bp.rotation.z += (rz - bp.rotation.z) * armLerp;

      playerRightArm.root.position.lerp(new THREE.Vector3(bp.position.x + 0.02, bp.position.y - 0.12, bp.position.z + 0.06), armLerp);
      playerLeftArm.root.position.lerp(new THREE.Vector3(bp.position.x - 0.04, bp.position.y - 0.20, bp.position.z + 0.09), armLerp);
    } else {
      const leftTargetX = isShotgun ? -0.006 : -0.008;
      const leftTargetY = player.reloading ? -0.165 : (isShotgun ? -0.082 : -0.068);
      const pumpBack = isShotgun ? Math.min(0.08, player.recoilOffset * 0.55) : 0;
      const leftTargetZ = (isShotgun ? -0.40 : -0.29) + pumpBack + (player.reloading ? 0.13 : 0);
      playerLeftArm.root.position.x += (leftTargetX - playerLeftArm.root.position.x) * armLerp;
      playerLeftArm.root.position.y += (leftTargetY - playerLeftArm.root.position.y) * armLerp;
      playerLeftArm.root.position.z += (leftTargetZ - playerLeftArm.root.position.z) * armLerp;

      const rightTargetX = 0.008;
      const rightTargetY = player.reloading ? -0.115 : -0.088;
      const rightTargetZ = isShotgun ? 0.04 : 0.025;
      playerRightArm.root.position.x += (rightTargetX - playerRightArm.root.position.x) * armLerp;
      playerRightArm.root.position.y += (rightTargetY - playerRightArm.root.position.y) * armLerp;
      playerRightArm.root.position.z += (rightTargetZ - playerRightArm.root.position.z) * armLerp;
    }
    orientWeaponForearms();

    // --- 2. First-Person Legs & Lower Body (adapts to walk, sprint, crouch, jump, wall-run & SLIDE!) ---
    const showLegs = gameState === 'playing' || gameState === 'paused' || gameState === 'levelup';
    playerLegsRig.visible = showLegs;
    if (!showLegs) return;

    const feetY = player.pos.y - PLAYER_EYE_HEIGHT;
    const horizSpeed = Math.hypot(player.horizVel.x, player.horizVel.z);
    const targetSlideBlend = player.sliding ? 1.0 : 0.0;
    player.slideBlend += (targetSlideBlend - player.slideBlend) * Math.min(1, dt * (player.sliding ? 15 : 11));
    const sb = player.slideBlend;

    // Position rig at player feet; offset slightly backward while standing so looking straight down shows legs clearly,
    // and shift forward when sliding so the extended lead leg & tucked trail leg appear right in front of view!
    const fwdX = -Math.sin(player.yaw);
    const fwdZ = -Math.cos(player.yaw);
    const backOffset = THREE.MathUtils.lerp(-0.18, 0.24, sb);
    playerLegsRig.position.set(
      player.pos.x + fwdX * backOffset,
      feetY,
      player.pos.z + fwdZ * backOffset
    );
    playerLegsRig.rotation.y = player.yaw;

    // Compute stride cycle from real horizontal velocity
    if (player.onGround && !player.sliding && horizSpeed > 0.35) {
      player.legStridePhase += dt * Math.min(15.5, 4.2 + horizSpeed * 0.92);
    } else if (player.wallRunning) {
      player.legStridePhase += dt * 14.5;
    }
    const strideWeight = (player.onGround && !player.sliding) ? Math.min(1, horizSpeed / 6.5) : (player.wallRunning ? 0.9 : 0);

    // Base standing/crouch/jump targets
    const crouchAmt = (!player.sliding && player.crouching) ? 1.0 : 0.0;
    const airAmt = (!player.onGround && !player.wallRunning) ? 1.0 : 0.0;
    const sSin = Math.sin(player.legStridePhase) * strideWeight;
    const sCos = Math.cos(player.legStridePhase) * strideWeight;

    // Pelvis height & lean
    const standPelvisY = 0.96 - crouchAmt * 0.30 + Math.abs(sSin) * 0.03;
    const slidePelvisY = 0.24;
    playerPelvis.position.y = THREE.MathUtils.lerp(standPelvisY, slidePelvisY, sb);
    playerPelvis.rotation.x = THREE.MathUtils.lerp(crouchAmt * -0.18, -0.58, sb);
    playerPelvis.rotation.z = THREE.MathUtils.lerp(
      player.wallRunning ? -player.wallSide * 0.28 : 0,
      -0.16,
      sb
    );

    // Normal locomotion leg angles (positive hip X pitches thigh forward in -Z)
    let rHipX = sSin * 0.72 + crouchAmt * 0.78 + airAmt * (player.vel.y > 0 ? 0.55 : 0.22);
    let rKneeX = -Math.max(0, -sCos) * 0.85 - crouchAmt * 1.38 - airAmt * (player.vel.y > 0 ? 0.85 : 0.38);
    let rAnkleX = crouchAmt * 0.38;
    let rHipY = 0;
    let rHipZ = 0;

    let lHipX = -sSin * 0.72 + crouchAmt * 0.78 + airAmt * (player.vel.y > 0 ? 0.28 : 0.42);
    let lKneeX = -Math.max(0, sCos) * 0.85 - crouchAmt * 1.38 - airAmt * (player.vel.y > 0 ? 0.48 : 0.65);
    let lAnkleX = crouchAmt * 0.38;
    let lHipY = 0;
    let lHipZ = 0;

    // Slide pose: right leg extends forward along the floor, left leg tucks bent to the side
    const slideRHipX = 1.44;
    const slideRKneeX = -0.16;
    const slideRAnkleX = -0.32;
    const slideRHipY = -0.06;
    const slideRHipZ = -0.08;

    const slideLHipX = 0.92;
    const slideLKneeX = -1.42;
    const slideLAnkleX = -0.45;
    const slideLHipY = 0.36;
    const slideLHipZ = 0.32;

    // Blend smoothly into slide pose
    const legLerp = Math.min(1, dt * 18);
    playerRightLeg.hipPivot.rotation.x += (THREE.MathUtils.lerp(rHipX, slideRHipX, sb) - playerRightLeg.hipPivot.rotation.x) * legLerp;
    playerRightLeg.hipPivot.rotation.y += (THREE.MathUtils.lerp(rHipY, slideRHipY, sb) - playerRightLeg.hipPivot.rotation.y) * legLerp;
    playerRightLeg.hipPivot.rotation.z += (THREE.MathUtils.lerp(rHipZ, slideRHipZ, sb) - playerRightLeg.hipPivot.rotation.z) * legLerp;
    playerRightLeg.kneePivot.rotation.x += (THREE.MathUtils.lerp(rKneeX, slideRKneeX, sb) - playerRightLeg.kneePivot.rotation.x) * legLerp;
    playerRightLeg.anklePivot.rotation.x += (THREE.MathUtils.lerp(rAnkleX, slideRAnkleX, sb) - playerRightLeg.anklePivot.rotation.x) * legLerp;

    playerLeftLeg.hipPivot.rotation.x += (THREE.MathUtils.lerp(lHipX, slideLHipX, sb) - playerLeftLeg.hipPivot.rotation.x) * legLerp;
    playerLeftLeg.hipPivot.rotation.y += (THREE.MathUtils.lerp(lHipY, slideLHipY, sb) - playerLeftLeg.hipPivot.rotation.y) * legLerp;
    playerLeftLeg.hipPivot.rotation.z += (THREE.MathUtils.lerp(lHipZ, slideLHipZ, sb) - playerLeftLeg.hipPivot.rotation.z) * legLerp;
    playerLeftLeg.kneePivot.rotation.x += (THREE.MathUtils.lerp(lKneeX, slideLKneeX, sb) - playerLeftLeg.kneePivot.rotation.x) * legLerp;
    playerLeftLeg.anklePivot.rotation.x += (THREE.MathUtils.lerp(lAnkleX, slideLAnkleX, sb) - playerLeftLeg.anklePivot.rotation.x) * legLerp;
  }

  let _dualSmgSide = 0;
  function getActivePlayerMuzzle() {
    if (selectedClass === 'phantom' && playerDualSmg) {
      _dualSmgSide = 1 - _dualSmgSide;
      return _dualSmgSide === 0 ? playerDualSmg.muzzleL : playerDualSmg.muzzleR;
    }
    if (player.weaponKey === 'grenade' && playerGrenade) return playerGrenade.muzzle;
    if (player.weaponKey === 'railgun') return playerRailgun.muzzle;
    return player.weaponKey === 'rifle' ? playerRifle.muzzle : playerShotgun.muzzle;
  }

  // =========================================================
  // BASE WEAPONS & ROGUELIKE UPGRADE DEFINITIONS
  // =========================================================
  const BASE_WEAPONS = {
    rifle: {
      name: 'RIFLE',
      maxAmmo: 30,
      fireRate: 0.11,
      damage: 26,
      pellets: 1,
      spreadHip: 0.012,
      spreadAds: 0.002,
      reloadTime: 1.35,
      recoil: 0.052,
      auto: true
    },
    shotgun: {
      name: 'SHOTGUN',
      maxAmmo: 8,
      fireRate: 0.72,
      damage: 19,
      pellets: 7,
      spreadHip: 0.065,
      spreadAds: 0.038,
      reloadTime: 1.75,
      recoil: 0.135,
      auto: false
    },
    railgun: {
      name: 'RAILGUN',
      maxAmmo: 4,
      fireRate: 0.92,
      damage: 95,
      pellets: 1,
      spreadHip: 0.004,
      spreadAds: 0.0005,
      reloadTime: 1.85,
      recoil: 0.145,
      auto: false
    },
    grenade: {
      name: 'GRENADE',
      maxAmmo: 6,
      fireRate: 0.78,
      damage: 118,
      pellets: 1,
      spreadHip: 0.01,
      spreadAds: 0.004,
      reloadTime: 1.9,
      recoil: 0.15,
      auto: false
    },
    dualsmg: {
      name: 'DUAL SMG',
      maxAmmo: 48,
      fireRate: 0.068,
      damage: 17,
      pellets: 1,
      spreadHip: 0.026,
      spreadAds: 0.011,
      reloadTime: 1.25,
      recoil: 0.028,
      auto: true
    }
  };

  const UPGRADE_POOL = [
    {
      id: 'damage',
      icon: '💥',
      name: 'Hollow Point',
      rarity: 'common',
      maxRank: 8,
      desc: '+22% Damage semua senjata.',
      apply(mods) { mods.damageMult += 0.22; }
    },
    {
      id: 'firerate',
      icon: '⚡',
      name: 'Overclocked Trigger',
      rarity: 'common',
      maxRank: 6,
      desc: '+18% kecepatan tembak (Fire Rate).',
      apply(mods) { mods.fireRateMult += 0.18; }
    },
    {
      id: 'vitality',
      icon: '🌿',
      name: 'Vitality Bloom',
      rarity: 'common',
      maxRank: 8,
      desc: '+25 Max HP dan langsung pulihkan +35 HP.',
      apply() {
        player.maxHp += 25;
        player.hp = Math.min(player.maxHp, player.hp + 35);
        healFlashTimer = 0.25;
      }
    },
    {
      id: 'speed',
      icon: '👟',
      name: 'Wind Runner',
      rarity: 'common',
      maxRank: 5,
      desc: '+14% Kecepatan gerak & +8% tinggi lompatan.',
      apply(mods) {
        mods.moveSpeedMult += 0.14;
        mods.jumpMult += 0.08;
      }
    },
    {
      id: 'crit',
      icon: '🎯',
      name: 'Deadeye Precision',
      rarity: 'rare',
      maxRank: 5,
      desc: '+45% Multiplier Damage Headshot.',
      apply(mods) { mods.headshotMult += 0.45; }
    },
    {
      id: 'lifesteal',
      icon: '🩸',
      name: 'Siphon Rounds',
      rarity: 'rare',
      maxRank: 5,
      desc: 'Pulihkan +5 HP setiap kali membunuh musuh.',
      apply(mods) { mods.lifesteal += 5; }
    },
    {
      id: 'magnet',
      icon: '🧲',
      name: 'Botanical Magnet',
      rarity: 'common',
      maxRank: 5,
      desc: '+4.5m Radius tarikan EXP Orb & +20% EXP Gain.',
      apply(mods) {
        mods.magnetRadius += 4.5;
        mods.expMult += 0.2;
      }
    },
    {
      id: 'mag',
      icon: '🔋',
      name: 'Extended Mag',
      rarity: 'common',
      maxRank: 5,
      desc: '+35% Kapasitas peluru & -16% waktu reload.',
      apply(mods) {
        mods.magMult += 0.35;
        mods.reloadMult = Math.max(0.35, mods.reloadMult * 0.84);
        player.ammo.rifle = getWeaponStats('rifle').maxAmmo;
        player.ammo.shotgun = getWeaponStats('shotgun').maxAmmo;
        player.ammo.railgun = getWeaponStats('railgun').maxAmmo;
      }
    },
    {
      id: 'multishot',
      icon: '🔱',
      name: 'Split Barrel',
      rarity: 'epic',
      maxRank: 4,
      desc: '+1 Proyektil ekstra tiap tembakan (Rifle & Shotgun).',
      apply(mods) { mods.extraPellets += 1; }
    },
    {
      id: 'armor',
      icon: '🛡️',
      name: 'Thorn Armor',
      rarity: 'rare',
      maxRank: 5,
      desc: 'Kurangi damage yang diterima sebesar 12%.',
      apply(mods) { mods.damageReduction = Math.min(0.6, mods.damageReduction + 0.12); }
    },
    {
      id: 'slam',
      icon: '☄️',
      name: 'Meteor Landing',
      rarity: 'epic',
      maxRank: 4,
      desc: 'Mendarat dari lompatan tinggi meledakkan shockwave AoE ke musuh sekitar.',
      apply(mods) { mods.slam += 1; }
    },
    {
      id: 'reload_nova',
      icon: '🌀',
      name: 'Volatile Reload',
      rarity: 'epic',
      maxRank: 4,
      desc: 'Setiap kali reload melepaskan ledakan plasma AoE di sekitarmu.',
      apply(mods) { mods.reloadNova += 1; }
    },
    {
      id: 'ricochet',
      icon: '💎',
      name: 'Prism Rounds',
      rarity: 'epic',
      maxRank: 3,
      desc: 'Peluru yang mengenai dinding/lantai memantul ke musuh terdekat.',
      apply(mods) { mods.ricochet += 1; }
    }
  ];

  const LEGENDARY_UPGRADES = [
    {
      id: 'solar_overdrive',
      icon: '☀️',
      name: 'Solar Overdrive',
      rarity: 'legendary',
      maxRank: 3,
      desc: 'LEGENDARY: +45% Damage, +30% Fire Rate & +1 Proyektil ekstra.',
      apply(mods) {
        mods.damageMult += 0.45;
        mods.fireRateMult += 0.30;
        mods.extraPellets += 1;
      }
    },
    {
      id: 'aegis_core',
      icon: '👑',
      name: 'Warden Aegis Core',
      rarity: 'legendary',
      maxRank: 3,
      desc: 'LEGENDARY: +60 Max HP, pulihkan HP penuh, +15% Armor & +8 Lifesteal.',
      apply(mods) {
        player.maxHp += 60;
        player.hp = player.maxHp;
        mods.damageReduction = Math.min(0.75, mods.damageReduction + 0.15);
        mods.lifesteal += 8;
        healFlashTimer = 0.35;
      }
    },
    {
      id: 'quantum_prism',
      icon: '🌌',
      name: 'Quantum Prism',
      rarity: 'legendary',
      maxRank: 3,
      desc: 'LEGENDARY: +2 Ricochet, +1 Volatile Reload & +65% Headshot Multiplier.',
      apply(mods) {
        mods.ricochet += 2;
        mods.reloadNova += 1;
        mods.headshotMult += 0.65;
      }
    }
  ];

  // =========================================================
  // GAME STATE
  // =========================================================
  const PLAYER_EYE_HEIGHT = 1.75;
  const PLAYER_RADIUS = 0.55;
  const GRAVITY = 26.5;
  const FALL_GRAVITY_MULT = 1.18;
  const BASE_JUMP_SPEED = 9.35;
  const MAX_MOMENTUM_BONUS = 4.5;
  const MAX_BHOP_STREAK = 8;
  const BHOP_SPEED_PER_STREAK = 2.2;

  let gameState = 'menu';
  let gameMode = 'roguelike'; // 'roguelike' | 'practice'
  let bestScore = Number(localStorage.getItem('greenhouse_fps_best') || 0);
  menuBest.textContent = bestScore;

  let mods = {};
  let upgradeRanks = {};
  let currentChoices = [];

  function resetMods() {
    mods = {
      damageMult: 1.0,
      fireRateMult: 1.0,
      moveSpeedMult: 1.0,
      jumpMult: 1.0,
      headshotMult: 2.0,
      lifesteal: 0,
      magnetRadius: 7.0,
      expMult: 1.0,
      magMult: 1.0,
      reloadMult: 1.0,
      extraPellets: 0,
      damageReduction: 0,
      slam: 0,
      reloadNova: 0,
      ricochet: 0
    };
    upgradeRanks = {};
  }

  const ADMIN_PASSCODE = 'bocilborosair';
  const adminState = {
    unlocked: false,
    open: false,
    godMode: false,
    infAmmo: false,
    superSpeed: false,
    oneHitKill: false,
    flyMode: false,
    freezeEnemies: false,
    slowMo: false,
    prevState: null
  };
  let finalKillSlowMoTimer = 0;

  function getWeaponStats(key) {
    const base = BASE_WEAPONS[key];
    const ocBuff = player.overclockWaves > 0 ? 1.35 : 1.0;
    const fireRateBuff = (activeBuffs.overdrive ? 1.45 : 1.0) * ocBuff;
    const floorLavaMult = selectedChallenge === 'floor_lava'
      ? ((!player.onGround || player.sliding || player.wallRunning) ? 2.0 : 0.6)
      : 1.0;
    const mutDmgMult = activeMutator && activeMutator.id === 'glass_cannon' ? 1.75 : 1.0;
    const dmgBuff = (activeBuffs.power ? 1.75 : 1.0) * floorLavaMult * mutDmgMult * (adminState.oneHitKill ? 12 : 1);
    const recoilBuff = activeBuffs.hypermag ? 0.15 : 1.0;
    return {
      name: base.name,
      maxAmmo: Math.round(base.maxAmmo * mods.magMult),
      fireRate: base.fireRate / (mods.fireRateMult * fireRateBuff),
      damage: Math.round(base.damage * mods.damageMult * dmgBuff),
      pellets: key === 'railgun' ? 1 : base.pellets + mods.extraPellets,
      spreadHip: base.spreadHip + (mods.extraPellets > 0 && key === 'rifle' ? 0.015 : 0),
      spreadAds: base.spreadAds + (mods.extraPellets > 0 && key === 'rifle' ? 0.006 : 0),
      reloadTime: base.reloadTime * mods.reloadMult,
      recoil: base.recoil * recoilBuff,
      auto: base.auto
    };
  }

  const PLAYER_CROUCH_EYE = 1.08;
  const PLAYER_SLIDE_EYE = 0.84;

  const player = {
    pos: new THREE.Vector3(0, PLAYER_EYE_HEIGHT, 12),
    vel: new THREE.Vector3(),
    horizVel: new THREE.Vector3(),
    airVel: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    hp: 100,
    maxHp: 100,
    level: 1,
    exp: 0,
    expToNext: 45,
    pendingLevelUps: 0,
    pendingLegendaryUps: 0,
    onGround: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    lastAirVelY: 0,
    landingDip: 0,
    landingDipVel: 0,
    weaponKey: 'rifle',
    ammo: { rifle: 30, shotgun: 8, railgun: 4 },
    reloading: false,
    reloadTimer: 0,
    fireCooldown: 0,
    recoilOffset: 0,
    ads: false,
    bobTimer: 0,
    crouching: false,
    sliding: false,
    slideTimer: 0,
    slideCooldown: 0,
    slideDir: new THREE.Vector3(),
    slideSpeed: 0,
    slideBufferTimer: 0,
    slideBlend: 0,
    legStridePhase: 0,
    lastStrideSin: 0,
    bhopStreak: 0,
    bhopWindow: 0,
    bhopArmed: false,
    bhopSpeedBonus: 0,
    momentumBonus: 0,
    momentumTimer: 0,
    wallRunning: false,
    wallSide: 0,
    wallNormal: new THREE.Vector3(),
    wallRunTimer: 0,
    wallJumpCooldown: 0,
    lastWallId: null,
    dashCooldown: 0,
    dashTimer: 0,
    bulletTimeCooldown: 0,
    bulletTimeTimer: 0,
    parryCooldown: 0,
    parryTimer: 0,
    invulnTimer: 0,
    bladeStormTimer: 0,
    slashAnimTimer: 0,
    slashDir: 1,
    overclockWaves: 0,
    eyeHeight: PLAYER_EYE_HEIGHT,
    camRoll: 0,
    shakeTimer: 0,
    shakeOffsetX: 0,
    shakeOffsetY: 0,
    shakePitch: 0
  };

  let selectedClass = 'soldier'; // 'soldier' | 'samurai'
  let selectedChallenge = 'standard'; // 'standard' | 'boss_rush' | 'floor_lava' | 'close_quarters'
  let hitStopTimer = 0;
  let runParryCount = 0;
  let achievementToastTimer = 0;

  let wave = 1;
  let score = 0;
  let kills = 0;
  let waveTransitionTimer = 0;
  let bannerTimer = 0;
  let hitmarkerTimer = 0;
  let muzzleTimer = 0;
  let muzzleMaxTimer = 0.036;
  let muzzlePeakIntensity = 2.1;
  let damageFlashTimer = 0;
  let healFlashTimer = 0;
  let expCombo = 0;
  let expComboTimer = 0;

  const keys = {};
  let mouseDownLeft = false;

  const enemies = [];
  const enemyProjectiles = [];
  const playerSlashWaves = [];
  const arenaBarrels = [];
  const poisonClouds = [];
  const jumpPads = [];
  const tracers = [];
  const particles = [];
  const pickups = [];
  const expOrbs = [];

  // =========================================================
  // STYLE RANK METER (D -> S+) + DYNAMIC SYNTH BEAT
  // =========================================================
  const STYLE_RANKS = [
    { id: 'D', cls: 'rank-D', title: 'DULL', min: 0, mult: 1.0 },
    { id: 'C', cls: 'rank-C', title: 'CLEAN', min: 22, mult: 1.15 },
    { id: 'B', cls: 'rank-B', title: 'BRUTAL', min: 48, mult: 1.35 },
    { id: 'A', cls: 'rank-A', title: 'APEX', min: 78, mult: 1.55 },
    { id: 'S', cls: 'rank-S', title: 'SAVAGE', min: 112, mult: 1.80 },
    { id: 'S+', cls: 'rank-SP', title: 'SUN GOD', min: 142, mult: 2.00 }
  ];
  let stylePoints = 0;
  let currentStyleRankIdx = 0;
  let synthBeatAccum = 0;
  let synthBeatStep = 0;

  function getStyleRankInfo() {
    let idx = 0;
    for (let i = STYLE_RANKS.length - 1; i >= 0; i--) {
      if (stylePoints >= STYLE_RANKS[i].min) { idx = i; break; }
    }
    return { idx, rank: STYLE_RANKS[idx] };
  }

  function getStyleMultiplier() {
    return getStyleRankInfo().rank.mult;
  }

  function addStylePoints(amount) {
    if (gameMode === 'practice') return;
    stylePoints = Math.min(165, stylePoints + amount);
    const { idx } = getStyleRankInfo();
    if (idx >= 4) unlockAchievement('style_s');
    if (styleRankWrap) {
      styleRankWrap.style.transform = 'scale(1.08)';
      setTimeout(() => { if (styleRankWrap) styleRankWrap.style.transform = 'scale(1)'; }, 90);
    }
  }

  function updateStyleRank(dt) {
    if (gameMode === 'practice') {
      if (styleRankWrap) styleRankWrap.classList.add('hidden');
      return;
    }
    if (styleRankWrap) styleRankWrap.classList.remove('hidden');
    const decay = stylePoints > 110 ? 7.5 : (stylePoints > 45 ? 5.2 : 3.6);
    stylePoints = Math.max(0, stylePoints - decay * dt);
    const { idx, rank } = getStyleRankInfo();
    currentStyleRankIdx = idx;
    const nextMin = idx < STYLE_RANKS.length - 1 ? STYLE_RANKS[idx + 1].min : 165;
    const pct = Math.min(100, Math.max(0, ((stylePoints - rank.min) / Math.max(1, nextMin - rank.min)) * 100));
    if (styleRankWrap) styleRankWrap.className = rank.cls;
    if (styleRankLetter) styleRankLetter.textContent = rank.id;
    if (styleRankTitle) styleRankTitle.textContent = rank.title;
    if (styleRankMult) styleRankMult.textContent = `x${rank.mult.toFixed(2)} EXP`;
    if (styleRankFill) styleRankFill.style.width = `${pct}%`;

    if (sfxEnabled && userSettings.volume > 0 && enemies.length > 0 && idx >= 1) {
      const bpm = 104 + idx * 10;
      const stepDur = 60 / bpm / 2;
      synthBeatAccum += dt;
      if (synthBeatAccum >= stepDur) {
        synthBeatAccum -= stepDur;
        SFX.beatPulse(synthBeatStep++, idx);
      }
    }
  }

  // =========================================================
  // ACHIEVEMENTS MILESTONES (PERSISTENT + SUN SEEDS REWARDS)
  // =========================================================
  const ACHIEVEMENTS_LIST = [
    { id: 'first_blood', icon: '🎯', name: 'First Harvest', desc: 'Kalahkan 10 musuh dalam satu run.', reward: 15 },
    { id: 'bhop_master', icon: '🐇', name: 'Bunny Hop Pro', desc: 'Capai B-Hop Streak 5x beruntun.', reward: 20 },
    { id: 'parry_god', icon: '🛡', name: 'Steel Reflection', desc: 'Tangkis (Parry) 3 peluru musuh dalam satu run.', reward: 25 },
    { id: 'samurai_way', icon: '⚔', name: 'Way of the Blade', desc: 'Selesaikan Wave 3 menggunakan Class Samurai.', reward: 25 },
    { id: 'barrel_boom', icon: '💥', name: 'Greenhouse Demolition', desc: 'Ledakkan 2+ musuh sekaligus dengan Barrel.', reward: 20 },
    { id: 'style_s', icon: '🔥', name: 'Pure Style', desc: 'Capai Style Rank S atau S+ dalam pertempuran.', reward: 30 },
    { id: 'boss_slayer', icon: '👑', name: 'Warden Slayer', desc: 'Kalahkan Boss Greenhouse Warden.', reward: 35 },
    { id: 'wave_10', icon: '🌿', name: 'Greenhouse Legend', desc: 'Capai Wave 10 di Mode Roguelike.', reward: 50 }
  ];

  function unlockAchievement(id) {
    if (!metaState.achievements) metaState.achievements = {};
    if (metaState.achievements[id]) return;
    const ach = ACHIEVEMENTS_LIST.find(a => a.id === id);
    if (!ach) return;
    metaState.achievements[id] = true;
    metaState.seeds += ach.reward;
    saveMetaState();
    renderArmory();
    renderAchievements();
    SFX.achievement();
    if (achievementToast) {
      achievementToast.textContent = `🏆 ACHIEVEMENT: ${ach.name} (+${ach.reward} 🌱)`;
      achievementToast.classList.remove('hidden');
      achievementToastTimer = 3.6;
    }
  }

  function renderAchievements() {
    if (!achievementsGrid) return;
    if (!metaState.achievements) metaState.achievements = {};
    achievementsGrid.innerHTML = '';
    ACHIEVEMENTS_LIST.forEach(a => {
      const done = !!metaState.achievements[a.id];
      const div = document.createElement('div');
      div.className = `ach-card${done ? ' unlocked' : ''}`;
      div.innerHTML = `
        <div class="armory-top">
          <span class="armory-icon">${a.icon}</span>
          <span class="ach-reward">${done ? '✔ UNLOCKED' : `+${a.reward} 🌱`}</span>
        </div>
        <div class="armory-name">${a.name}</div>
        <div class="armory-desc">${a.desc}</div>
      `;
      achievementsGrid.appendChild(div);
    });
  }

  // =========================================================
  // WAVE MUTATORS & WEATHER CYCLE
  // =========================================================
  const WAVE_MUTATORS = [
    { id: 'low_gravity', label: '🪶 LOW GRAVITY — Lompat Super Tinggi!' },
    { id: 'solar_eclipse', label: '🌑 SOLAR ECLIPSE — Gerhana (+25% EXP)' },
    { id: 'blood_moon', label: '🩸 BLOOD MOON — Musuh Cepat (2x EXP)' },
    { id: 'glass_cannon', label: '💎 GLASS CANNON — Semua Damage 1.75x!' }
  ];
  let activeMutator = null;
  const DEFAULT_SUN_COLOR = sunLight.color.getHex();
  const DEFAULT_SUN_INTENSITY = sunLight.intensity;
  const DEFAULT_HEMI_SKY = hemiLight.color.getHex();
  const DEFAULT_HEMI_GROUND = hemiLight.groundColor.getHex();
  const DEFAULT_HEMI_INTENSITY = hemiLight.intensity;
  const DEFAULT_FOG_COLOR = scene.fog ? scene.fog.color.getHex() : 0xddeee0;

  function applyMapBaseLighting() {
    if (selectedMap === 'rooftop') {
      officeAmbientLight.color.setHex(0xffdfb8);
      officeAmbientLight.intensity = isBaseline ? 0.32 : 0.26;
      sunLight.color.setHex(0xffb060);
      sunLight.intensity = isBaseline ? 0.88 : (isFxOn(5) ? 1.58 : 1.22);
      hemiLight.color.setHex(0xffd6a5);
      hemiLight.groundColor.setHex(0x2b1d28);
      hemiLight.intensity = isBaseline ? 0.58 : 0.42;
      if (scene.fog) scene.fog.color.setHex(0x1f1820);
      if (bloomCompositeMat) {
        bloomCompositeMat.uniforms.uSharpen.value = 0.92;
        bloomCompositeMat.uniforms.uOfficeGrade.value = 1.0;
      }
    } else if (selectedMap === 'office') {
      officeAmbientLight.color.setHex(0xffe0b5);
      officeAmbientLight.intensity = isBaseline ? 0.30 : 0.24;
      sunLight.color.setHex(0xffb054);
      sunLight.intensity = isBaseline ? 0.95 : (isFxOn(5) ? 1.98 : 1.32);
      hemiLight.color.setHex(0xffdeb0);
      hemiLight.groundColor.setHex(0x3a281c);
      hemiLight.intensity = isBaseline ? 0.62 : 0.38;
      if (scene.fog) scene.fog.color.setHex(0x2c2119);
      if (bloomCompositeMat) {
        bloomCompositeMat.uniforms.uSharpen.value = 0.92;
        bloomCompositeMat.uniforms.uOfficeGrade.value = 1.0;
      }
    } else {
      officeAmbientLight.color.setHex(0xffe1b6);
      officeAmbientLight.intensity = isBaseline ? 0.30 : 0.24;
      sunLight.color.setHex(0xffb45a);
      sunLight.intensity = isBaseline ? 0.95 : (isFxOn(5) ? 1.94 : 1.32);
      hemiLight.color.setHex(0xffe0b0);
      hemiLight.groundColor.setHex(0x2f3320);
      hemiLight.intensity = isBaseline ? 0.62 : 0.40;
      if (scene.fog) scene.fog.color.setHex(0x2b241a);
      if (bloomCompositeMat) {
        bloomCompositeMat.uniforms.uSharpen.value = 0.92;
        bloomCompositeMat.uniforms.uOfficeGrade.value = 1.0;
      }
    }
  }
  applyMapBaseLighting();

  function applyWaveMutator(mutId) {
    activeMutator = mutId ? WAVE_MUTATORS.find(m => m.id === mutId) || null : null;
    if (!activeMutator) {
      applyMapBaseLighting();
      if (mutatorBadge) mutatorBadge.classList.add('hidden');
      return;
    }
    if (activeMutator.id === 'solar_eclipse') {
      sunLight.color.setHex(0x6366f1);
      sunLight.intensity = DEFAULT_SUN_INTENSITY * 0.34;
      hemiLight.intensity = DEFAULT_HEMI_INTENSITY * 0.45;
      if (scene.fog) scene.fog.color.setHex(0x161b33);
    } else if (activeMutator.id === 'blood_moon') {
      sunLight.color.setHex(0xf43f5e);
      sunLight.intensity = DEFAULT_SUN_INTENSITY * 0.72;
      hemiLight.intensity = DEFAULT_HEMI_INTENSITY * 0.65;
      if (scene.fog) scene.fog.color.setHex(0x2d121c);
    } else {
      applyMapBaseLighting();
    }
    if (mutatorBadge) {
      mutatorBadge.textContent = activeMutator.label;
      mutatorBadge.classList.remove('hidden');
    }
  }

  // =========================================================
  // THERMAL JUMP PADS & EXPLOSIVE FERTILIZER BARRELS
  // =========================================================
  const JUMP_PAD_COORDS_BY_MAP = {
    greenhouse: [[0, -13.5], [0, 13.5], [-13.5, 0], [13.5, 0]],
    office:     [[0, -13.0], [0, 13.0], [-13.0, 0], [13.0, 0]],
    rooftop:    [[0, -13.5], [0, 13.5], [-13.5, 0], [13.5, 0]]
  };

  function isJumpPadSpotClear(px, pz) {
    const padR = 2.05;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.minY && c.minY > 1.6) continue;
      if (px + padR > c.minX && px - padR < c.maxX && pz + padR > c.minZ && pz - padR < c.maxZ) {
        return false;
      }
    }
    return true;
  }

  function repositionJumpPadsForMap(mapId) {
    const list = JUMP_PAD_COORDS_BY_MAP[mapId] || JUMP_PAD_COORDS_BY_MAP.greenhouse;
    for (let i = 0; i < jumpPads.length && i < list.length; i++) {
      let [px, pz] = list[i];
      if (!isJumpPadSpotClear(px, pz)) {
        const offsets = [[0, 2.5], [0, -2.5], [2.5, 0], [-2.5, 0], [3.5, 3.5], [-3.5, -3.5]];
        for (const [ox, oz] of offsets) {
          if (isJumpPadSpotClear(px + ox, pz + oz)) { px += ox; pz += oz; break; }
        }
      }
      jumpPads[i].pos.set(px, 0, pz);
      jumpPads[i].group.position.set(px, 0.04, pz);
    }
  }

  function buildJumpPads() {
    const padCoords = JUMP_PAD_COORDS_BY_MAP.greenhouse;
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x14b8a6,
      emissiveIntensity: 2.2,
      roughness: 0.2
    });
    padCoords.forEach(([px, pz]) => {
      const grp = new THREE.Group();
      grp.position.set(px, 0.04, pz);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.14, 18), baseMat);
      grp.add(base);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.09, 8, 22), glowMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.12;
      grp.add(ring);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.16, 16), glowMat);
      core.position.y = 0.04;
      grp.add(core);
      scene.add(grp);
      jumpPads.push({ group: grp, ring, pos: new THREE.Vector3(px, 0, pz), cooldown: 0 });
    });
  }
  buildJumpPads();
  repositionJumpPadsForMap(selectedMap);

  function updateJumpPads(dt) {
    const feetY = player.pos.y - PLAYER_EYE_HEIGHT;
    for (const pad of jumpPads) {
      if (pad.cooldown > 0) pad.cooldown -= dt;
      pad.ring.position.y = 0.14 + Math.sin(performance.now() * 0.005) * 0.06;
      if (pad.cooldown <= 0 && feetY < 1.2) {
        const dx = player.pos.x - pad.pos.x;
        const dz = player.pos.z - pad.pos.z;
        if (dx * dx + dz * dz < 1.7 * 1.7) {
          pad.cooldown = 0.65;
          player.vel.y = 19.2 * mods.jumpMult;
          player.onGround = false;
          player.coyoteTimer = 0;
          player.momentumBonus = Math.min(MAX_MOMENTUM_BONUS, Math.max(player.momentumBonus + 2.0, 3.2));
          player.momentumTimer = 1.6;
          SFX.jumpPad();
          spawnParticles(pad.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0x2dd4bf, 10);
          showStyleBanner('THERMAL LAUNCH!');
          addStylePoints(8);
        }
      }
    }
  }

  function spawnArenaBarrels() {
    arenaBarrels.forEach(b => scene.remove(b.group));
    arenaBarrels.length = 0;
    const spots = [[-10, -10], [10, -10], [-10, 10], [10, 10], [0, -18], [0, 18]];
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.35 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.6, roughness: 0.35 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });
    spots.forEach(([bx, bz]) => {
      const grp = new THREE.Group();
      grp.position.set(bx, 0, bz);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.15, 14), bodyMat);
      cyl.position.y = 0.58;
      cyl.castShadow = true;
      grp.add(cyl);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.435, 0.435, 0.22, 14), stripeMat);
      band.position.y = 0.62;
      grp.add(band);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 14), capMat);
      top.position.y = 1.16;
      grp.add(top);
      scene.add(grp);
      const barrelObj = { group: grp, mesh: cyl, band, pos: new THREE.Vector3(bx, 0.6, bz), hp: 25, exploded: false };
      cyl.userData.barrel = barrelObj;
      band.userData.barrel = barrelObj;
      arenaBarrels.push(barrelObj);
    });
  }

  function detonateBarrel(barrel) {
    if (!barrel || barrel.exploded) return;
    barrel.exploded = true;
    const pos = barrel.pos.clone();
    scene.remove(barrel.group);
    const idx = arenaBarrels.indexOf(barrel);
    if (idx !== -1) arenaBarrels.splice(idx, 1);

    SFX.barrelBoom();
    spawnShockwaveRing(new THREE.Vector3(pos.x, 0.15, pos.z), 7.8, 0xf97316, false, 0);
    spawnParticles(pos, 0xf97316, 20);
    spawnParticles(pos, 0x84cc16, 14);
    player.shakeTimer = Math.max(player.shakeTimer, 0.22);

    const dmg = Math.round(135 * mods.damageMult);
    let barrelKills = 0;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hp > 0 && e.group.position.distanceTo(pos) <= 7.8) {
        e.hp -= dmg;
        e.hitFlash = 0.16;
        spawnDamageNumber(e.group.position.clone().add(new THREE.Vector3(0, 1.6, 0)), dmg, 'aoe');
        if (gameMode === 'practice') recordPracticeDamage(dmg);
        if (e.hp <= 0) {
          barrelKills++;
          killEnemy(e, false);
        }
      }
    }
    if (barrelKills >= 2) {
      unlockAchievement('barrel_boom');
      showStyleBanner(`BARREL MULTI-KILL x${barrelKills}!`);
      addStylePoints(24);
    }

    const cloud = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.5, 0.4, 18),
      new THREE.MeshBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.26, depthWrite: false })
    );
    cloud.position.set(pos.x, 0.22, pos.z);
    scene.add(cloud);
    poisonClouds.push({ mesh: cloud, pos: new THREE.Vector3(pos.x, 0.5, pos.z), life: 4.2, tick: 0.35 });

    for (let i = arenaBarrels.length - 1; i >= 0; i--) {
      if (arenaBarrels[i].pos.distanceTo(pos) < 8.5) {
        const nb = arenaBarrels[i];
        setTimeout(() => detonateBarrel(nb), 120);
      }
    }
  }

  function updateBarrelsAndPoison(dt) {
    for (let i = poisonClouds.length - 1; i >= 0; i--) {
      const pc = poisonClouds[i];
      pc.life -= dt;
      pc.tick -= dt;
      pc.mesh.material.opacity = Math.max(0, Math.min(0.28, pc.life * 0.1));
      if (pc.tick <= 0) {
        pc.tick = 0.45;
        const dotDmg = Math.round(16 * mods.damageMult);
        for (let ei = enemies.length - 1; ei >= 0; ei--) {
          const e = enemies[ei];
          if (e.hp > 0 && Math.hypot(e.group.position.x - pc.pos.x, e.group.position.z - pc.pos.z) <= 4.4) {
            e.hp -= dotDmg;
            e.hitFlash = 0.08;
            spawnDamageNumber(e.group.position.clone().add(new THREE.Vector3(0, 1.5, 0)), dotDmg, 'aoe');
            if (e.hp <= 0) killEnemy(e, false);
          }
        }
      }
      if (pc.life <= 0) {
        scene.remove(pc.mesh);
        poisonClouds.splice(i, 1);
      }
    }
  }

  // =========================================================
  // MID-RUN SUPPLY POD (DROPS AFTER BOSS WAVE)
  // =========================================================
  let supplyPod = null;

  function removeSupplyPod() {
    if (supplyPod) {
      scene.remove(supplyPod.group);
      supplyPod = null;
    }
    if (interactPrompt) interactPrompt.classList.add('hidden');
  }

  function spawnSupplyPod() {
    removeSupplyPod();
    const grp = new THREE.Group();
    const podPos = new THREE.Vector3(0, 0, -8.5);
    grp.position.copy(podPos);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.95, 1.65, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 })
    );
    body.position.y = 0.85;
    grp.add(body);
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.45, 9.0, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    beacon.position.y = 5.2;
    grp.add(beacon);
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 2.2 })
    );
    core.position.y = 2.05;
    grp.add(core);
    scene.add(grp);
    supplyPod = { group: grp, core, pos: podPos, life: 22.0 };
    SFX.supplyDrop();
    addKillFeed('📦 SUPPLY POD JATUH DI TENGAH ARENA! Dekati & tekan [G]', 'upgrade');
  }

  function updateSupplyPod(dt) {
    if (!supplyPod) {
      if (interactPrompt) interactPrompt.classList.add('hidden');
      return;
    }
    supplyPod.life -= dt;
    supplyPod.core.rotation.y += dt * 2.4;
    supplyPod.core.position.y = 2.05 + Math.sin(performance.now() * 0.005) * 0.14;
    const dist = Math.hypot(player.pos.x - supplyPod.pos.x, player.pos.z - supplyPod.pos.z);
    if (interactPrompt) {
      interactPrompt.classList.toggle('hidden', dist > 4.6);
    }
    if (supplyPod.life <= 0) {
      removeSupplyPod();
    }
  }

  function openSupplyPod() {
    if (!supplyPod || gameState !== 'playing') return;
    gameState = 'supply';
    document.exitPointerLock?.();
    if (supplyScoreVal) supplyScoreVal.textContent = score;
    if (btnSupplyHeal) btnSupplyHeal.disabled = score < 150 || player.hp >= player.maxHp;
    if (btnSupplyOverclock) btnSupplyOverclock.disabled = score < 250;
    if (btnSupplyUpgrade) btnSupplyUpgrade.disabled = score < 350;
    if (supplyOverlay) supplyOverlay.classList.remove('hidden');
  }

  function closeSupplyPod(openUpgradeAfter = false) {
    if (supplyOverlay) supplyOverlay.classList.add('hidden');
    if (openUpgradeAfter) {
      openLevelUpModal(false);
    } else {
      gameState = 'playing';
      requestPointerLock();
    }
  }

  // =========================================================
  // SAMURAI KATANA SLASH, RANGED WIND-WAVE & PROJECTILE PARRY
  // =========================================================
  function spawnSlashWave(yawOffset = 0, isStorm = false) {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    if (yawOffset !== 0) {
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOffset);
    }
    dir.normalize();
    const crescent = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 6, 18, Math.PI * 0.85),
      new THREE.MeshBasicMaterial({
        color: isStorm ? 0xfde047 : 0x38bdf8,
        transparent: true,
        opacity: 0.92
      })
    );
    const startPos = camera.position.clone().addScaledVector(dir, 1.35);
    crescent.position.copy(startPos);
    crescent.lookAt(startPos.clone().add(dir));
    crescent.rotateZ(player.slashDir > 0 ? -0.45 : 0.45);
    scene.add(crescent);

    const floorLavaMult = selectedChallenge === 'floor_lava'
      ? ((!player.onGround || player.sliding || player.wallRunning) ? 2.0 : 0.6)
      : 1.0;
    const mutMult = activeMutator && activeMutator.id === 'glass_cannon' ? 1.75 : 1.0;
    const baseDmg = Math.round((isStorm ? 46 : 38) * mods.damageMult * floorLavaMult * mutMult);

    playerSlashWaves.push({
      mesh: crescent,
      vel: dir.multiplyScalar(isStorm ? 56 : 48),
      damage: baseDmg,
      life: 0.85,
      hitSet: new Set()
    });
  }

  function fireKatana() {
    if (player.fireCooldown > 0) return;
    const isStorm = player.bladeStormTimer > 0;
    const ocMult = player.overclockWaves > 0 ? 1.35 : 1.0;
    const rateMult = mods.fireRateMult * (activeBuffs.overdrive ? 1.45 : 1.0) * (isStorm ? 1.4 : 1.0) * ocMult;
    player.fireCooldown = Math.max(0.14, 0.34 / rateMult);
    player.slashAnimTimer = 0.22;
    player.slashDir = -(player.slashDir || 1);

    SFX.katanaSlash(isStorm);
    SFX.windWave();

    if (isStorm) {
      spawnSlashWave(-0.16, true);
      spawnSlashWave(0, true);
      spawnSlashWave(0.16, true);
    } else {
      spawnSlashWave(0, false);
    }

    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const floorLavaMult = selectedChallenge === 'floor_lava'
      ? ((!player.onGround || player.sliding || player.wallRunning) ? 2.0 : 0.6)
      : 1.0;
    const cqMult = selectedChallenge === 'close_quarters' ? 1.25 : 1.0;
    const mutMult = activeMutator && activeMutator.id === 'glass_cannon' ? 1.75 : 1.0;
    const isAirCrit = !player.onGround || player.sliding || player.dashTimer > 0;
    const meleeDmg = Math.round(54 * mods.damageMult * floorLavaMult * cqMult * mutMult * (isAirCrit ? 1.35 : 1.0) * (adminState.oneHitKill ? 12 : 1));

    let anyHit = false;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hp <= 0) continue;
      const toE = e.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(player.pos);
      const d = toE.length();
      if (d <= 5.0 && toE.normalize().dot(fwd) > 0.32) {
        e.hp -= meleeDmg;
        e.hitFlash = 0.14;
        anyHit = true;
        spawnParticles(e.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0x38bdf8, 8);
        spawnDamageNumber(e.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), meleeDmg, isAirCrit ? 'crit' : 'rail');
        if (gameMode === 'practice') recordPracticeDamage(meleeDmg);
        if (e.hp <= 0) killEnemy(e, isAirCrit);
      }
    }

    for (let i = arenaBarrels.length - 1; i >= 0; i--) {
      const b = arenaBarrels[i];
      const toB = b.pos.clone().sub(player.pos);
      if (toB.length() <= 5.2 && toB.normalize().dot(fwd) > 0.3) {
        detonateBarrel(b);
      }
    }

    if (anyHit) {
      showHitmarker(isAirCrit);
      SFX.hit(isAirCrit);
    }
  }

  function updateSlashWaves(dt) {
    for (let i = playerSlashWaves.length - 1; i >= 0; i--) {
      const w = playerSlashWaves[i];
      w.life -= dt;
      w.mesh.position.addScaledVector(w.vel, dt);
      w.mesh.scale.setScalar(1 + (0.85 - w.life) * 0.85);
      w.mesh.material.opacity = Math.max(0, w.life / 0.85);

      let remove = w.life <= 0;
      const pos = w.mesh.position;

      if (!remove) {
        for (let ei = enemies.length - 1; ei >= 0; ei--) {
          const e = enemies[ei];
          if (e.hp <= 0 || w.hitSet.has(e)) continue;
          const eCenter = e.group.position.clone().add(new THREE.Vector3(0, e.type === 'drone' ? 0 : 1.15, 0));
          if (eCenter.distanceTo(pos) < (e.type === 'boss' ? 2.4 : 1.65)) {
            w.hitSet.add(e);
            e.hp -= w.damage;
            e.hitFlash = 0.12;
            showHitmarker(false);
            SFX.hit(false);
            spawnParticles(pos, 0x38bdf8, 6);
            spawnDamageNumber(eCenter, w.damage, 'rail');
            if (gameMode === 'practice') recordPracticeDamage(w.damage);
            if (e.hp <= 0) killEnemy(e, false);
          }
        }
        for (let bi = arenaBarrels.length - 1; bi >= 0; bi--) {
          if (arenaBarrels[bi].pos.distanceTo(pos) < 1.5) {
            detonateBarrel(arenaBarrels[bi]);
          }
        }
      }

      if (!remove && (Math.abs(pos.x) > ARENA_HALF - 0.8 || Math.abs(pos.z) > ARENA_HALF - 0.8 || pos.y < 0.05)) {
        remove = true;
      }
      if (remove) {
        scene.remove(w.mesh);
        w.mesh.geometry.dispose();
        w.mesh.material.dispose();
        playerSlashWaves.splice(i, 1);
      }
    }
  }

  function triggerParry() {
    if (gameState !== 'playing' || player.parryCooldown > 0) return;
    const isSamurai = selectedClass === 'samurai';
    player.parryCooldown = isSamurai ? 0.95 : 1.4;
    player.parryTimer = isSamurai ? 0.42 : 0.28;
    SFX.katanaSlash(false);

    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const bashDmg = Math.round((isSamurai ? 45 : 42) * mods.damageMult);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hp <= 0) continue;
      const toE = e.group.position.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(player.pos);
      if (toE.length() <= 3.9 && toE.normalize().dot(fwd) > 0.4) {
        const wasLow = e.hp <= e.maxHp * 0.38;
        e.hp -= wasLow ? e.hp : bashDmg;
        e.hitFlash = 0.14;
        showHitmarker(wasLow);
        SFX.hit(wasLow);
        spawnDamageNumber(e.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), wasLow ? 'FINISH!' : bashDmg, 'crit');
        if (e.hp <= 0) {
          if (wasLow) {
            player.hp = Math.min(player.maxHp, player.hp + 10);
            healFlashTimer = 0.22;
            showStyleBanner('GLORY FINISH +10 HP!');
            addStylePoints(20);
          }
          killEnemy(e, wasLow);
        }
      }
    }
  }

  // =========================================================
  // UI HELPERS
  // =========================================================
  function showBanner(text, duration = 2.0) {
    centerBanner.textContent = text;
    centerBanner.classList.remove('hidden');
    bannerTimer = duration;
  }

  function addKillFeed(text, style = '') {
    const el = document.createElement('div');
    el.className = 'kill-item' + (style ? ' ' + style : '');
    el.textContent = text;
    killFeed.prepend(el);
    while (killFeed.children.length > 4) {
      killFeed.removeChild(killFeed.lastChild);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function showHitmarker(crit) {
    hitmarker.classList.add('show');
    hitmarker.classList.toggle('crit', crit);
    hitmarkerTimer = 0.14;
  }

  function renderActiveUpgrades() {
    activeUpgradesEl.innerHTML = '';
    const allUpgs = UPGRADE_POOL.concat(LEGENDARY_UPGRADES);
    for (const [id, rank] of Object.entries(upgradeRanks)) {
      const def = allUpgs.find(u => u.id === id);
      if (!def) continue;
      const chip = document.createElement('div');
      chip.className = 'upg-chip';
      chip.textContent = `${def.icon} ${def.name} x${rank}`;
      activeUpgradesEl.appendChild(chip);
    }
  }

  function renderPauseStats() {
    if (gameMode === 'practice') {
      pauseStatsEl.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; color: #5eead4;">
          <strong>PRACTICE MODE</strong> — Target Dummies (DPS Meter), Parkour Rings & Railgun gratis aktif!
        </div>
      `;
      return;
    }
    pauseStatsEl.innerHTML = `
      <div>Damage: <strong>${Math.round(mods.damageMult * 100)}%</strong></div>
      <div>Fire Rate: <strong>${Math.round(mods.fireRateMult * 100)}%</strong></div>
      <div>Move Speed: <strong>${Math.round(mods.moveSpeedMult * 100)}%</strong></div>
      <div>Headshot: <strong>${mods.headshotMult.toFixed(2)}x</strong></div>
      <div>Extra Shot: <strong>+${mods.extraPellets}</strong></div>
      <div>Lifesteal: <strong>+${mods.lifesteal} HP/kill</strong></div>
      <div>Armor: <strong>${Math.round(mods.damageReduction * 100)}%</strong></div>
      <div>EXP Magnet: <strong>${mods.magnetRadius.toFixed(1)}m</strong></div>
    `;
  }

  function updateHUD() {
    waveVal.textContent = gameMode === 'practice' ? 'PRACTICE' : wave;
    enemiesVal.textContent = enemies.length;
    levelVal.textContent = player.level;
    scoreVal.textContent = score;

    const hpClamped = Math.max(0, Math.ceil(player.hp));
    hpText.textContent = `${hpClamped} / ${player.maxHp}`;
    const hpPct = (hpClamped / player.maxHp) * 100;
    hpBar.style.width = `${hpPct}%`;
    hpBar.classList.remove('hp-high', 'hp-mid', 'hp-low');
    if (hpPct > 55) {
      hpText.style.color = '#4ade80';
      hpBar.classList.add('hp-high');
    } else if (hpPct > 25) {
      hpText.style.color = '#fde047';
      hpBar.classList.add('hp-mid');
    } else {
      hpText.style.color = '#fb7185';
      hpBar.classList.add('hp-low');
    }

    expLevelLabel.textContent = `LV. ${player.level}`;
    expText.textContent = `${Math.floor(player.exp)} / ${player.expToNext} EXP`;
    expBar.style.width = `${Math.min(100, (player.exp / player.expToNext) * 100)}%`;

    if (selectedClass === 'samurai') {
      ammoCur.textContent = '∞';
      ammoMax.textContent = player.bladeStormTimer > 0 ? 'STORM' : 'KATANA';
      reloadHint.classList.add('hidden');
      tabRifle.textContent = '⚔ KATANA';
      tabShotgun.textContent = '💨 SLASH';
      if (tabRailgun) tabRailgun.textContent = '🛡 DEFLECT';
      if (tabGrenade) tabGrenade.classList.add('hidden');
      tabRifle.classList.add('active');
      tabShotgun.classList.toggle('active', player.bladeStormTimer > 0);
      if (tabRailgun) {
        tabRailgun.classList.remove('locked');
        tabRailgun.classList.toggle('active', player.parryTimer > 0);
      }
    } else if (selectedClass === 'phantom') {
      const w = getWeaponStats('dualsmg');
      ammoCur.textContent = player.ammo.dualsmg;
      ammoMax.textContent = w.maxAmmo;
      reloadHint.classList.toggle('hidden', !player.reloading);
      tabRifle.textContent = '🪝 DUAL SMG';
      tabShotgun.textContent = player.cloakTimer > 0 ? `👻 CLOAK ${player.cloakTimer.toFixed(1)}s` : '👻 CLOAK [Q]';
      if (tabRailgun) tabRailgun.textContent = '🪝 GRAPPLE [E]';
      if (tabGrenade) tabGrenade.classList.add('hidden');
      tabRifle.classList.add('active');
      tabShotgun.classList.toggle('active', player.cloakTimer > 0);
      if (tabRailgun) {
        tabRailgun.classList.remove('locked');
        tabRailgun.classList.toggle('active', grappleState.active);
      }
    } else {
      const w = getWeaponStats(player.weaponKey);
      ammoCur.textContent = player.ammo[player.weaponKey];
      ammoMax.textContent = w.maxAmmo;
      reloadHint.classList.toggle('hidden', !player.reloading);
      tabRifle.textContent = '[1] RIFLE';
      tabShotgun.textContent = '[2] SHOTGUN';
      if (tabRailgun) tabRailgun.textContent = '[3] RAILGUN';
      if (tabGrenade) {
        tabGrenade.classList.remove('hidden');
        tabGrenade.textContent = '[4] GRENADE';
        const glUnlocked = gameMode === 'practice' || metaState.glUnlocked;
        tabGrenade.classList.toggle('locked', !glUnlocked);
        tabGrenade.classList.toggle('active', player.weaponKey === 'grenade');
      }
      tabRifle.classList.toggle('active', player.weaponKey === 'rifle');
      tabShotgun.classList.toggle('active', player.weaponKey === 'shotgun');
      if (tabRailgun) {
        const unlocked = gameMode === 'practice' || metaState.railgunUnlocked;
        tabRailgun.classList.toggle('locked', !unlocked);
        tabRailgun.classList.toggle('active', player.weaponKey === 'railgun');
      }
    }
  }

  // =========================================================
  // ROGUELIKE LEVEL-UP SYSTEM
  // =========================================================
  function calcExpForLevel(lvl) {
    return Math.floor(45 * Math.pow(1.3, lvl - 1));
  }

  function gainExp(amount) {
    const gained = amount * mods.expMult;
    player.exp += gained;
    while (player.exp >= player.expToNext) {
      player.exp -= player.expToNext;
      player.level++;
      player.expToNext = calcExpForLevel(player.level);
      player.pendingLevelUps++;
    }
    updateHUD();

    if (player.pendingLevelUps > 0 && gameState === 'playing') {
      openLevelUpModal(false);
    }
  }

  let currentModalIsLegendary = false;

  function openLevelUpModal(forceLegendary = false) {
    gameState = 'levelup';
    currentModalIsLegendary = forceLegendary;
    mouseDownLeft = false;
    player.ads = false;
    crosshair.classList.remove('ads');
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }

    SFX.levelUp();
    if (levelupBadge) {
      levelupBadge.textContent = forceLegendary ? '★ BOSS LEGENDARY REWARD ★' : 'LEVEL UP!';
    }
    levelupTitle.textContent = forceLegendary
      ? 'PILIH 1 LEGENDARY UPGRADE'
      : `LEVEL ${player.level} — PILIH 1 UPGRADE`;

    if (forceLegendary) {
      currentChoices = LEGENDARY_UPGRADES.slice(0, 3);
    } else {
      const available = UPGRADE_POOL.filter(u => (upgradeRanks[u.id] || 0) < u.maxRank);
      const pool = available.length >= 3 ? available.slice() : UPGRADE_POOL.slice();
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      currentChoices = pool.slice(0, 3);
      if (wave >= 3 && Math.random() < 0.14) {
        currentChoices[0] = LEGENDARY_UPGRADES[Math.floor(Math.random() * LEGENDARY_UPGRADES.length)];
      }
    }

    upgradeCardsEl.innerHTML = '';
    currentChoices.forEach((upg, idx) => {
      const curRank = upgradeRanks[upg.id] || 0;
      const card = document.createElement('div');
      card.className = `upgrade-card ${upg.rarity}`;
      card.innerHTML = `
        <div class="upg-top">
          <span class="upg-icon">${upg.icon}</span>
          <span class="upg-key">TEKAN [${idx + 1}]</span>
        </div>
        <div class="upg-name">${upg.name}</div>
        <div class="upg-desc">${upg.desc}</div>
        <div class="upg-rank">RANK ${curRank} → ${curRank + 1}</div>
      `;
      card.addEventListener('click', () => selectUpgrade(idx));
      upgradeCardsEl.appendChild(card);
    });

    levelupOverlay.classList.remove('hidden');
  }

  function selectUpgrade(index) {
    if (gameState !== 'levelup' || !currentChoices[index]) return;
    const chosen = currentChoices[index];
    upgradeRanks[chosen.id] = (upgradeRanks[chosen.id] || 0) + 1;
    chosen.apply(mods);

    if (currentModalIsLegendary) {
      player.pendingLegendaryUps = Math.max(0, player.pendingLegendaryUps - 1);
    } else {
      player.pendingLevelUps = Math.max(0, player.pendingLevelUps - 1);
    }
    renderActiveUpgrades();
    addKillFeed(`UPGRADE: ${chosen.icon} ${chosen.name}`, 'upgrade');
    SFX.pickup();
    updateHUD();

    if (player.pendingLegendaryUps > 0) {
      openLevelUpModal(true);
      return;
    }
    if (player.pendingLevelUps > 0) {
      openLevelUpModal(false);
      return;
    }

    levelupOverlay.classList.add('hidden');
    gameState = 'playing';
    requestPointerLock();
  }

  // =========================================================
  // COLLISION SOLVER
  // =========================================================
  function resolveHorizontal(pos, radius, feetY) {
    const limit = ARENA_HALF - 1.1 - radius;
    pos.x = Math.max(-limit, Math.min(limit, pos.x));
    pos.z = Math.max(-limit, Math.min(limit, pos.z));

    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (feetY >= c.maxY - 0.15) continue;
      if (c.minY !== undefined && feetY + PLAYER_EYE_HEIGHT <= c.minY + 0.12) continue;

      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const overlap = radius - dist;
          pos.x += (dx / dist) * overlap;
          pos.z += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(pos.x - c.minX);
          const penRight = Math.abs(c.maxX - pos.x);
          const penTop = Math.abs(pos.z - c.minZ);
          const penBot = Math.abs(c.maxZ - pos.z);
          const minPen = Math.min(penLeft, penRight, penTop, penBot);
          if (minPen === penLeft) pos.x = c.minX - radius;
          else if (minPen === penRight) pos.x = c.maxX + radius;
          else if (minPen === penTop) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }

  function getFloorHeightAt(x, z, radius, currentFeetY) {
    let highest = 0;
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (
        x + radius * 0.7 > c.minX &&
        x - radius * 0.7 < c.maxX &&
        z + radius * 0.7 > c.minZ &&
        z - radius * 0.7 < c.maxZ
      ) {
        if (currentFeetY >= c.maxY - 0.42 && c.maxY > highest) {
          highest = c.maxY;
        }
      }
    }
    return highest;
  }

  // Detects a runnable vertical wall on the player's left (-1) or right (+1) side
  function findNearbyWall(pos, feetY, rightVec) {
    const checkDist = PLAYER_RADIUS + 0.45;
    const midY = feetY + 0.95;
    let best = null;
    let bestDist = checkDist;

    // 1. Check tall colliders & parkour wall-run panels
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const cMinY = c.minY !== undefined ? c.minY : 0;
      const height = c.maxY - cMinY;
      if (!c.isWallRunnable && height < 2.4) continue;
      if (midY < cMinY - 0.25 || midY > c.maxY + 0.15) continue;

      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.001 && dist < bestDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        const dotR = nx * rightVec.x + nz * rightVec.z;
        if (Math.abs(dotR) > 0.35) {
          bestDist = dist;
          best = {
            side: dotR > 0 ? -1 : 1, // normal points right -> wall is on left (-1)
            normal: new THREE.Vector3(nx, 0, nz),
            wallId: c.id || ('col_' + i)
          };
        }
      }
    }

    // 2. Also allow wall-running along outer greenhouse perimeter walls
    const limit = ARENA_HALF - 1.1;
    const bounds = [
      { d: Math.abs(pos.x - (-limit)), nx: 1, nz: 0, id: 'arena_w' },
      { d: Math.abs(limit - pos.x), nx: -1, nz: 0, id: 'arena_e' },
      { d: Math.abs(pos.z - (-limit)), nx: 0, nz: 1, id: 'arena_n' },
      { d: Math.abs(limit - pos.z), nx: 0, nz: -1, id: 'arena_s' }
    ];
    for (const b of bounds) {
      if (b.d < bestDist) {
        const dotR = b.nx * rightVec.x + b.nz * rightVec.z;
        if (Math.abs(dotR) > 0.35) {
          bestDist = b.d;
          best = {
            side: dotR > 0 ? -1 : 1,
            normal: new THREE.Vector3(b.nx, 0, b.nz),
            wallId: b.id
          };
        }
      }
    }
    return best;
  }

  // =========================================================
  // FLOATING DAMAGE NUMBERS, STYLE BANNER, SHOCKWAVES & PRACTICE ARENA
  // =========================================================
  const damageNumbers = [];
  const shockwaves = [];
  const practiceRings = [];
  const practiceDummyRespawns = [];
  let practiceDamageLog = [];
  let practiceParkourRunning = false;
  let practiceParkourNextIdx = 0;
  let practiceParkourTime = 0;
  let styleBannerTimer = 0;

  function showStyleBanner(text) {
    if (!styleBanner) return;
    styleBanner.textContent = text;
    styleBanner.classList.remove('hidden');
    styleBannerTimer = 1.65;
  }

  function spawnDamageNumber(worldPos, amount, kind = 'normal') {
    if (!damageNumbersEl) return;
    const el = document.createElement('div');
    el.className = `dmg-num ${kind}`;
    el.textContent = kind === 'crit' ? `${amount}!` : String(amount);
    damageNumbersEl.appendChild(el);
    damageNumbers.push({
      el,
      pos: worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.35, 0.15, (Math.random() - 0.5) * 0.35)),
      velY: 1.35 + Math.random() * 0.45,
      life: 0.72,
      maxLife: 0.72
    });
    if (damageNumbers.length > 28) {
      const oldest = damageNumbers.shift();
      if (oldest && oldest.el.parentNode) oldest.el.parentNode.removeChild(oldest.el);
    }
  }

  function updateDamageNumbers(dt) {
    const tmp = new THREE.Vector3();
    for (let i = damageNumbers.length - 1; i >= 0; i--) {
      const dn = damageNumbers[i];
      dn.life -= dt;
      if (dn.life <= 0) {
        if (dn.el.parentNode) dn.el.parentNode.removeChild(dn.el);
        damageNumbers.splice(i, 1);
        continue;
      }
      dn.pos.y += dn.velY * dt;
      dn.velY *= Math.exp(-3.2 * dt);
      tmp.copy(dn.pos).project(camera);
      if (tmp.z > 1) {
        dn.el.style.display = 'none';
      } else {
        dn.el.style.display = 'block';
        const sx = (tmp.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-tmp.y * 0.5 + 0.5) * window.innerHeight;
        dn.el.style.left = `${sx.toFixed(1)}px`;
        dn.el.style.top = `${sy.toFixed(1)}px`;
        dn.el.style.opacity = String(Math.min(1, (dn.life / dn.maxLife) * 1.6));
      }
    }
  }

  function spawnShockwaveRing(pos, maxRadius, color = 0xf97316, damagesPlayer = false, dmg = 18) {
    const geo = new THREE.RingGeometry(0.68, 1.0, 36);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, pos.y, pos.z);
    mesh.layers.set(POST_AO_LAYER);
    scene.add(mesh);
    shockwaves.push({
      mesh,
      radius: 0.8,
      maxRadius,
      speed: damagesPlayer ? 11.5 : 19.0,
      damagesPlayer,
      dmg,
      hitPlayer: false
    });
  }

  function updateShockwaves(dt) {
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.radius += sw.speed * dt;
      sw.mesh.scale.setScalar(sw.radius);
      const t = sw.radius / sw.maxRadius;
      sw.mesh.material.opacity = Math.max(0, (1 - t) * 0.85);

      if (sw.damagesPlayer && !sw.hitPlayer) {
        const distXZ = Math.hypot(player.pos.x - sw.mesh.position.x, player.pos.z - sw.mesh.position.z);
        const feetY = player.pos.y - PLAYER_EYE_HEIGHT;
        if (Math.abs(distXZ - sw.radius) < 0.85 && feetY < sw.mesh.position.y + 0.95) {
          sw.hitPlayer = true;
          damagePlayer(sw.dmg);
        }
      }

      if (sw.radius >= sw.maxRadius) {
        scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        shockwaves.splice(i, 1);
      }
    }
  }

  function recordPracticeDamage(amount) {
    const now = performance.now();
    practiceDamageLog.push({ t: now, dmg: amount });
    if (pracHitEl) pracHitEl.textContent = String(amount);
  }

  const PRACTICE_DUMMY_SLOTS = [
    { pos: new THREE.Vector3(-6, 0, -6), strafeAmp: 0 },
    { pos: new THREE.Vector3(0, 0, -10), strafeAmp: 0 },
    { pos: new THREE.Vector3(6, 0, -6), strafeAmp: 0 },
    { pos: new THREE.Vector3(-9, 0, -16), strafeAmp: 3.8 },
    { pos: new THREE.Vector3(9, 0, -16), strafeAmp: 4.5 }
  ];

  const PRACTICE_RING_COORDS = [
    new THREE.Vector3(0, 2.3, 4),
    new THREE.Vector3(12, 2.5, -2),
    new THREE.Vector3(16, 4.8, -14),
    new THREE.Vector3(0, 2.6, -24),
    new THREE.Vector3(-15, 4.6, -14),
    new THREE.Vector3(-11, 2.4, 3)
  ];

  function resetPracticeTargets() {
    for (let i = enemies.length - 1; i >= 0; i--) {
      scene.remove(enemies[i].group);
      if (enemies[i].laserLine) scene.remove(enemies[i].laserLine);
      enemies.splice(i, 1);
    }
    practiceDummyRespawns.length = 0;
    practiceDamageLog = [];
    if (pracDpsEl) pracDpsEl.textContent = '0';
    if (pracHitEl) pracHitEl.textContent = '0';
    PRACTICE_DUMMY_SLOTS.forEach((slot, idx) => {
      const d = createEnemy('dummy', slot.pos.clone());
      d.dummySlotIdx = idx;
      d.homePos = slot.pos.clone();
      d.strafeAmp = slot.strafeAmp;
    });
    updateHUD();
  }

  function setupPracticeArena() {
    resetPracticeTargets();
    practiceParkourRunning = false;
    practiceParkourNextIdx = 0;
    practiceParkourTime = 0;
    if (pracTimeEl) pracTimeEl.textContent = '0.00s';
    if (pracBestEl) {
      pracBestEl.textContent = metaState.bestParkourTime ? `${metaState.bestParkourTime.toFixed(2)}s` : '--';
    }

    PRACTICE_RING_COORDS.forEach((pos, idx) => {
      const group = new THREE.Group();
      group.position.copy(pos);
      const isFirst = idx === 0;
      const mat = new THREE.MeshStandardMaterial({
        color: isFirst ? 0x38bdf8 : 0x475569,
        emissive: isFirst ? 0x0ea5e9 : 0x1e293b,
        emissiveIntensity: isFirst ? 1.8 : 0.4,
        roughness: 0.25,
        metalness: 0.5
      });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 10, 28), mat);
      group.add(torus);
      scene.add(group);
      practiceRings.push({ idx, group, torus, mat, pos: pos.clone() });
    });
  }

  function updatePracticeMode(dt) {
    if (gameMode !== 'practice') return;

    // 1. Live DPS calculation over rolling 3-second window
    const now = performance.now();
    while (practiceDamageLog.length > 0 && now - practiceDamageLog[0].t > 3000) {
      practiceDamageLog.shift();
    }
    const total3s = practiceDamageLog.reduce((acc, item) => acc + item.dmg, 0);
    if (pracDpsEl) pracDpsEl.textContent = String(Math.round(total3s / 3));

    // 2. Auto-respawn destroyed target dummies
    for (let i = practiceDummyRespawns.length - 1; i >= 0; i--) {
      practiceDummyRespawns[i].timer -= dt;
      if (practiceDummyRespawns[i].timer <= 0) {
        const slotIdx = practiceDummyRespawns[i].slotIdx;
        const slot = PRACTICE_DUMMY_SLOTS[slotIdx];
        if (slot) {
          const d = createEnemy('dummy', slot.pos.clone());
          d.dummySlotIdx = slotIdx;
          d.homePos = slot.pos.clone();
          d.strafeAmp = slot.strafeAmp;
          updateHUD();
        }
        practiceDummyRespawns.splice(i, 1);
      }
    }

    // 3. Parkour Speedrun Ring course
    if (practiceParkourRunning) {
      practiceParkourTime += dt;
      if (pracTimeEl) pracTimeEl.textContent = `${practiceParkourTime.toFixed(2)}s`;
    }

    for (let i = 0; i < practiceRings.length; i++) {
      const r = practiceRings[i];
      const isNext = i === practiceParkourNextIdx;
      r.torus.rotation.y += dt * (isNext ? 2.6 : 0.7);
      r.mat.color.setHex(isNext ? 0x38bdf8 : 0x475569);
      r.mat.emissive.setHex(isNext ? 0x0ea5e9 : 0x1e293b);
      r.mat.emissiveIntensity = isNext ? 2.1 : 0.35;

      if (isNext && player.pos.distanceTo(r.pos) < 2.25) {
        SFX.ringPass(i);
        if (i === 0) {
          practiceParkourRunning = true;
          practiceParkourTime = 0;
          practiceParkourNextIdx = 1;
          showStyleBanner('PARKOUR START! (1/6)');
        } else if (i === practiceRings.length - 1) {
          practiceParkourRunning = false;
          practiceParkourNextIdx = 0;
          const finalTime = practiceParkourTime;
          if (!metaState.bestParkourTime || finalTime < metaState.bestParkourTime) {
            metaState.bestParkourTime = finalTime;
            saveMetaState();
            if (pracBestEl) pracBestEl.textContent = `${finalTime.toFixed(2)}s`;
            showBanner(`NEW PARKOUR RECORD: ${finalTime.toFixed(2)}s!`, 2.6);
          } else {
            showBanner(`PARKOUR FINISH: ${finalTime.toFixed(2)}s`, 2.2);
          }
          SFX.waveClear();
        } else {
          practiceParkourNextIdx = i + 1;
          showStyleBanner(`RING ${i + 1}/6 • ${practiceParkourTime.toFixed(2)}s`);
        }
      }
    }
  }

  // =========================================================
  // ENEMIES (TROOPER, RUSHER, HEAVY, DRONE, SNIPER, BOSS, DUMMY)
  // =========================================================
  function createEnemy(type, spawnPos) {
    const group = new THREE.Group();
    group.position.copy(spawnPos);

    let bodyColor = 0xdc2626;
    let maxHp = 75 + wave * 12;
    let speed = 4.2 + Math.min(wave * 0.25, 2.6);
    let fireRate = 1.75;
    let damage = 8 + Math.floor(wave * 0.7);
    let scale = 1.0;
    let scoreReward = 100;
    let expReward = 22;
    let weaponType = 'rifle';

    if (type === 'rusher') {
      bodyColor = 0xea580c;
      maxHp = 58 + wave * 8;
      speed = 6.2 + Math.min(wave * 0.3, 2.8);
      fireRate = 1.65;
      damage = 4 + Math.floor(wave * 0.35);
      scale = 0.94;
      scoreReward = 125;
      expReward = 26;
      weaponType = 'shotgun';
    } else if (type === 'heavy') {
      bodyColor = 0x7e22ce;
      maxHp = 185 + wave * 26;
      speed = 2.9 + Math.min(wave * 0.16, 1.4);
      fireRate = 2.0;
      damage = 11 + Math.floor(wave * 0.8);
      scale = 1.24;
      scoreReward = 240;
      expReward = 48;
      weaponType = Math.random() < 0.35 ? 'shotgun' : 'rifle';
    } else if (type === 'drone') {
      bodyColor = 0x0ea5e9;
      maxHp = 62 + wave * 10;
      speed = 5.6 + Math.min(wave * 0.25, 2.4);
      fireRate = 1.55;
      damage = 7 + Math.floor(wave * 0.55);
      scale = 1.0;
      scoreReward = 160;
      expReward = 32;
      weaponType = 'plasma';
      group.position.y = 3.6 + Math.random() * 1.8;
    } else if (type === 'sniper') {
      bodyColor = 0x0f766e;
      maxHp = 70 + wave * 10;
      speed = 3.6 + Math.min(wave * 0.15, 1.2);
      fireRate = 3.1;
      damage = 22 + Math.floor(wave * 1.2);
      scale = 0.98;
      scoreReward = 190;
      expReward = 38;
      weaponType = 'railgun';
    } else if (type === 'boss') {
      bodyColor = 0xb91c1c;
      maxHp = 780 + wave * 110;
      speed = 3.4 + Math.min(wave * 0.12, 1.4);
      fireRate = 1.35;
      damage = 13 + Math.floor(wave * 0.85);
      scale = 2.05;
      scoreReward = 1200;
      expReward = 160;
      weaponType = 'rifle';
    } else if (type === 'dummy') {
      bodyColor = 0x10b981;
      maxHp = 260;
      speed = 0;
      fireRate = 999;
      damage = 0;
      scale = 1.0;
      scoreReward = 0;
      expReward = 0;
      weaponType = 'rifle';
    }

    const bodyMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: bodyColor, flatShading: true })
      : applyProcSurface(new THREE.MeshStandardMaterial({
          color: bodyColor,
          roughness: isFxOn(3) ? 0.36 : 0.65,
          metalness: isFxOn(3) ? 0.48 : 0.1,
          envMapIntensity: isFxOn(3) ? 1.35 : 0.0
        }), 'metalArmor');
    const darkMat = isBaseline
      ? new THREE.MeshLambertMaterial({ color: 0x1e293b, flatShading: true })
      : applyProcSurface(new THREE.MeshStandardMaterial({
          color: type === 'boss' ? 0x111827 : 0x1e293b,
          roughness: isFxOn(3) ? 0.40 : 0.68,
          metalness: isFxOn(3) ? 0.52 : 0.1,
          envMapIntensity: isFxOn(3) ? 1.25 : 0.0
        }), 'metalArmor');
    const visorHex = type === 'drone' ? 0x38bdf8 : (type === 'sniper' ? 0xf43f5e : (type === 'boss' ? 0xfbbf24 : 0xfef08a));
    const visorMat = isBaseline
      ? new THREE.MeshBasicMaterial({ color: visorHex })
      : isFxOn(3)
        ? new THREE.MeshPhysicalMaterial({
            color: visorHex,
            emissive: visorHex,
            emissiveIntensity: isFxOn(11) ? 2.8 : 0.9,
            roughness: 0.04,
            metalness: 0.2,
            clearcoat: 1.0,
            clearcoatRoughness: 0.02,
            reflectivity: 1.0,
            envMapIntensity: 2.3
          })
        : new THREE.MeshStandardMaterial({ color: visorHex, emissive: visorHex, emissiveIntensity: isFxOn(11) ? 2.8 : 0.9, roughness: 0.65 });

    let leftLeg, rightLeg, torso, rightArm, leftArm, weaponHolder, muzzleMesh, head, visor;

    if (type === 'drone') {
      // Flying Hover Drone geometry
      torso = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), bodyMat);
      torso.position.set(0, 0, 0);
      torso.userData.hitPart = 'body';

      head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), darkMat);
      head.position.set(0, 0.05, 0.34);
      head.userData.hitPart = 'head';

      visor = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), visorMat);
      visor.position.set(0, 0.05, 0.54);
      visor.userData.hitPart = 'head';

      const rotorRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 8, 22), darkMat);
      rotorRing.rotation.x = Math.PI / 2;
      group.add(rotorRing);

      // Dummy placeholder limbs so shared hit-mesh array works cleanly
      leftLeg = rotorRing;
      rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.45), darkMat);
      rightLeg.position.set(0, -0.45, 0.15);
      rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.3), darkMat);
      rightArm.position.set(0.62, 0, 0);
      leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.3), darkMat);
      leftArm.position.set(-0.62, 0, 0);

      weaponHolder = new THREE.Group();
      weaponHolder.position.set(0, -0.42, 0.42);
      muzzleMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      muzzleMesh.visible = false;
      weaponHolder.add(muzzleMesh);
      group.add(torso, head, visor, rightLeg, rightArm, leftArm, weaponHolder);
    } else {
      const legGeo = new THREE.BoxGeometry(0.26, 0.75, 0.26);
      leftLeg = new THREE.Mesh(legGeo, darkMat);
      leftLeg.position.set(-0.2, 0.38, 0);
      leftLeg.castShadow = isFxOn(5);
      rightLeg = new THREE.Mesh(legGeo, darkMat);
      rightLeg.position.set(0.2, 0.38, 0);
      rightLeg.castShadow = isFxOn(5);

      torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.94, 0.44), bodyMat);
      torso.position.set(0, 1.22, 0);
      torso.castShadow = isFxOn(5);
      torso.userData.hitPart = 'body';

      rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.56), darkMat);
      rightArm.position.set(0.45, 1.32, 0.24);
      rightArm.castShadow = isFxOn(5);
      rightArm.userData.hitPart = 'body';

      leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.48), darkMat);
      leftArm.position.set(-0.36, 1.28, 0.28);
      leftArm.rotation.y = 0.45;
      leftArm.castShadow = isFxOn(5);
      leftArm.userData.hitPart = 'body';

      const weaponObj = createWeaponModel(weaponType === 'railgun' ? 'railgun' : (weaponType === 'shotgun' ? 'shotgun' : 'rifle'), true);
      weaponHolder = new THREE.Group();
      weaponHolder.position.set(0.36, 1.28, 0.42);
      weaponHolder.rotation.y = Math.PI;
      weaponHolder.scale.setScalar(1.35);
      weaponHolder.add(weaponObj.group);
      if (type === 'dummy') weaponHolder.visible = false;
      muzzleMesh = weaponObj.muzzle;

      head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), type === 'dummy' ? new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 }) : darkMat);
      head.position.set(0, 1.95, 0);
      head.castShadow = !isBaseline;
      head.userData.hitPart = 'head';

      visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.08), visorMat);
      visor.position.set(0, 1.97, 0.23);
      visor.userData.hitPart = 'head';

      if (type === 'boss') {
        const crown = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.56), visorMat);
        crown.position.set(0, 1.66, 0);
        group.add(crown);
      }

      const enemyContactShadow = createContactShadowMesh(type === 'boss' ? 1.5 : 0.76, 0.82);
      if (enemyContactShadow) {
        enemyContactShadow.position.set(0, 0.015, 0);
        group.add(enemyContactShadow);
      }

      group.add(leftLeg, rightLeg, torso, rightArm, leftArm, weaponHolder, head, visor);
    }

    const hpY = type === 'drone' ? 0.95 : 2.48;
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.11),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    hpBg.position.set(0, hpY, 0);

    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.08),
      new THREE.MeshBasicMaterial({ color: type === 'boss' ? 0xfbbf24 : 0x22c55e, side: THREE.DoubleSide })
    );
    hpFill.position.set(0, hpY, 0.01);
    if (type === 'boss') {
      hpBg.visible = false;
      hpFill.visible = false;
    }

    group.add(hpBg, hpFill);
    group.scale.setScalar(scale);

    // Sniper visible red telegraph laser sight
    let laserLine = null;
    if (type === 'sniper') {
      const lGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const lMat = new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.78 });
      laserLine = new THREE.Line(lGeo, lMat);
      laserLine.visible = false;
      scene.add(laserLine);
    }

    const enemy = {
      type,
      weaponType,
      group,
      torso,
      head,
      visor,
      leftLeg,
      rightLeg,
      rightArm,
      leftArm,
      weaponHolder,
      muzzleMesh,
      muzzleTimer: 0,
      burstRemaining: 0,
      burstCooldown: 0,
      hpBg,
      hpFill,
      hp: maxHp,
      maxHp,
      speed,
      fireRate,
      fireTimer: 0.9 + Math.random() * 1.2,
      damage,
      scoreReward,
      expReward,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1.5 + Math.random() * 2,
      hitFlash: 0,
      walkPhase: Math.random() * Math.PI * 2,
      bodyMat,
      hoverY: type === 'drone' ? group.position.y : 0,
      hoverPhase: Math.random() * Math.PI * 2,
      laserLine,
      sniperAimTimer: 0,
      bossShockwaveTimer: 4.5,
      dummySlotIdx: -1,
      homePos: spawnPos.clone(),
      strafeAmp: 0
    };

    [torso, head, visor, leftLeg, rightLeg, rightArm, leftArm].forEach(m => {
      m.userData.enemy = enemy;
      if (!m.userData.hitPart) m.userData.hitPart = 'body';
    });

    scene.add(group);
    enemies.push(enemy);
    return enemy;
  }

  function findValidSpawnPos(minDist = 16) {
    const spawnPos = new THREE.Vector3();
    for (let attempt = 0; attempt < 30; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 20 + Math.random() * 30;
      const x = Math.max(-ARENA_HALF + 4, Math.min(ARENA_HALF - 4, player.pos.x + Math.cos(angle) * dist));
      const z = Math.max(-ARENA_HALF + 4, Math.min(ARENA_HALF - 4, player.pos.z + Math.sin(angle) * dist));
      spawnPos.set(x, 0, z);
      if (spawnPos.distanceTo(new THREE.Vector3(player.pos.x, 0, player.pos.z)) < minDist) continue;

      let blocked = false;
      for (const c of colliders) {
        if (x > c.minX - 1.5 && x < c.maxX + 1.5 && z > c.minZ - 1.5 && z < c.maxZ + 1.5) {
          blocked = true;
          break;
        }
      }
      if (!blocked) break;
    }
    return spawnPos;
  }

  function spawnWave(waveNum) {
    removeSupplyPod();
    spawnArenaBarrels();
    if (player.overclockWaves > 0) player.overclockWaves--;
    if (waveNum >= 10) unlockAchievement('wave_10');

    // Roll a random Wave Mutator every 3 waves (Wave 3, 6, 9, ...)
    if (waveNum >= 3 && waveNum % 3 === 0) {
      const pick = WAVE_MUTATORS[Math.floor(Math.random() * WAVE_MUTATORS.length)];
      applyWaveMutator(pick.id);
    } else {
      applyWaveMutator(null);
    }

    const isBossWave = waveNum % 5 === 0 || selectedChallenge === 'boss_rush';
    if (isBossWave) {
      const bossPos = findValidSpawnPos(24);
      createEnemy('boss', bossPos);
      const escortCount = 3 + Math.floor(waveNum / 5) * 2;
      for (let i = 0; i < escortCount; i++) {
        const escortType = i % 2 === 0 ? 'drone' : 'trooper';
        createEnemy(escortType, findValidSpawnPos(18));
      }
      SFX.bossSpawn();
      showBanner(`⚠ BOSS WAVE ${waveNum}: GREENHOUSE WARDEN ⚠`, 3.0);
      if (bossBarWrap) bossBarWrap.classList.remove('hidden');
      updateHUD();
      return;
    }

    const count = 5 + waveNum * 2;
    for (let i = 0; i < count; i++) {
      const spawnPos = findValidSpawnPos(16);
      let type = 'trooper';
      const r = Math.random();
      if (waveNum >= 3 && r < 0.18) type = 'heavy';
      else if (waveNum >= 3 && r < 0.34) type = 'sniper';
      else if (waveNum >= 2 && r < 0.54) type = 'drone';
      else if (waveNum >= 2 && r < 0.74) type = 'rusher';

      createEnemy(type, spawnPos);
    }
    showBanner(activeMutator ? `WAVE ${waveNum} — ${activeMutator.id.replace('_', ' ').toUpperCase()}` : `WAVE ${waveNum}`, 2.2);
    updateHUD();
  }

  const expOrbGeo = new THREE.OctahedronGeometry(0.26, 0);
  const expOrbMat = isBaseline
    ? new THREE.MeshLambertMaterial({ color: 0x34d399, flatShading: true })
    : new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: isFxOn(11) ? 3.1 : 0.9,
        roughness: 0.18,
        metalness: 0.3
      });

  function spawnExpOrbs(pos, totalExp) {
    const orbCount = totalExp >= 100 ? 6 : (totalExp >= 40 ? 3 : (totalExp >= 24 ? 2 : 1));
    const valEach = totalExp / orbCount;
    for (let i = 0; i < orbCount; i++) {
      const mesh = new THREE.Mesh(expOrbGeo, expOrbMat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 1.4,
        1.0,
        pos.z + (Math.random() - 0.5) * 1.4
      );
      scene.add(mesh);
      const shadow = createContactShadowMesh(0.42, 0.68);
      if (shadow) {
        shadow.position.set(mesh.position.x, 0.015, mesh.position.z);
        scene.add(shadow);
      }
      expOrbs.push({
        mesh,
        shadow,
        value: valEach,
        velY: 3.5 + Math.random() * 2.0,
        life: 35
      });
    }
  }

  function spawnPickup(pos, kind) {
    const group = new THREE.Group();
    group.position.set(pos.x, 0.55, pos.z);

    if (kind === 'medkit') {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.4, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x16a34a, emissiveIntensity: 0.45 })
      );
      const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      cross1.position.y = 0.22;
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.32), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      cross2.position.y = 0.22;
      group.add(box, cross1, cross2);
    } else {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.4, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.5 })
      );
      group.add(box);
    }

    scene.add(group);
    const shadow = createContactShadowMesh(0.52, 0.72);
    if (shadow) {
      shadow.position.set(pos.x, 0.015, pos.z);
      scene.add(shadow);
    }
    pickups.push({ kind, group, shadow, life: 22 });
  }

  // =========================================================
  // EFFECTS (TRACERS & PARTICLES)
  // =========================================================
  function spawnTracer(start, end, color = 0xfef08a, thick = false) {
    if (isFxOn(11) || thick) {
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = Math.max(dir.length(), 0.05);
      const radius = thick ? 0.028 : 0.009;
      const geo = new THREE.CylinderGeometry(radius, radius, len, 6, 1, true);
      const hdrColor = new THREE.Color(color).multiplyScalar(thick ? 2.1 : 1.85);
      const mat = new THREE.MeshBasicMaterial({
        color: hdrColor,
        transparent: true,
        opacity: thick ? 0.88 : 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const beam = new THREE.Mesh(geo, mat);
      beam.position.copy(start).addScaledVector(dir, 0.5);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      beam.layers.set(POST_AO_LAYER);
      scene.add(beam);
      const life = thick ? 0.16 : 0.05;
      tracers.push({ line: beam, life, maxLife: life });
      return;
    }
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.65 });
    const line = new THREE.Line(geo, mat);
    line.layers.set(POST_AO_LAYER);
    scene.add(line);
    tracers.push({ line, life: 0.05, maxLife: 0.05 });
  }

  function spawnParticles(pos, color, count = 8) {
    const geo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      mesh.layers.set(POST_AO_LAYER);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 6,
        Math.random() * 4.5 + 1,
        (Math.random() - 0.5) * 6
      );
      scene.add(mesh);
      particles.push({ mesh, vel, life: 0.35 + Math.random() * 0.2 });
    }
  }

  // =========================================================
  // PLAYER SHOOTING & RELOAD
  // =========================================================
  const raycaster = new THREE.Raycaster();

  // Player Grenade Launcher Projectiles (3D arcing explosive plasma grenades)
  const playerGrenades = [];
  function spawnPlayerGrenade(dmg) {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const start = camera.position.clone().addScaledVector(dir, 0.9);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xfb923c, emissiveIntensity: 2.0, roughness: 0.2 })
    );
    mesh.position.copy(start);
    scene.add(mesh);
    playerGrenades.push({
      mesh,
      pos: start,
      vel: dir.multiplyScalar(28).add(new THREE.Vector3(0, 4.5, 0)),
      dmg,
      life: 2.8
    });
  }

  function explodePlayerGrenade(g) {
    scene.remove(g.mesh);
    const blastRad = 6.8;
    spawnShockwaveRing(new THREE.Vector3(g.pos.x, Math.max(0.18, g.pos.y), g.pos.z), blastRad, 0xf97316, false, 0);
    spawnParticles(g.pos, 0xfb923c, 24);
    SFX.shockwave();
    let hitAny = false;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hp <= 0) continue;
      const d = e.group.position.distanceTo(g.pos);
      if (d <= blastRad) {
        const falloff = Math.max(0.45, 1 - d / (blastRad * 1.15));
        const dealt = Math.round(g.dmg * falloff);
        e.hp -= dealt;
        e.hitFlash = 0.16;
        hitAny = true;
        spawnDamageNumber(e.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), dealt, 'crit');
        if (gameMode === 'practice') recordPracticeDamage(dealt);
        if (e.hp <= 0) killEnemy(e, true);
      }
    }
    if (hitAny) { showHitmarker(true); SFX.hit(true); addStylePoints(14); }
  }

  function updateGrenades(dt) {
    for (let i = playerGrenades.length - 1; i >= 0; i--) {
      const g = playerGrenades[i];
      g.life -= dt;
      g.vel.y -= 22 * dt;
      g.pos.addScaledVector(g.vel, dt);
      g.mesh.position.copy(g.pos);
      let hit = g.life <= 0 || g.pos.y <= 0.22;
      if (!hit) {
        for (const e of enemies) {
          if (e.hp > 0 && e.group.position.distanceTo(g.pos) < 1.35) { hit = true; break; }
        }
      }
      if (!hit) {
        for (const c of colliders) {
          if (g.pos.x > c.minX && g.pos.x < c.maxX && g.pos.z > c.minZ && g.pos.z < c.maxZ && g.pos.y < c.maxY) {
            hit = true; break;
          }
        }
      }
      if (hit) {
        explodePlayerGrenade(g);
        playerGrenades.splice(i, 1);
      }
    }
  }

  function switchWeapon(key) {
    if (selectedClass === 'samurai' || selectedClass === 'phantom') return;
    if (selectedChallenge === 'close_quarters' && key !== 'shotgun') {
      SFX.empty();
      addKillFeed('CLOSE QUARTERS: Hanya Shotgun yang aktif!');
      return;
    }
    if (player.weaponKey === key || player.reloading) return;
    if (key === 'railgun' && gameMode !== 'practice' && !metaState.railgunUnlocked) {
      SFX.empty();
      addKillFeed('RAILGUN TERKUNCI — Buka di Armory (60 🌱)');
      return;
    }
    if (key === 'grenade' && gameMode !== 'practice' && !metaState.glUnlocked) {
      SFX.empty();
      addKillFeed('GRENADE LAUNCHER TERKUNCI — Buka di Armory (80 🌱)');
      return;
    }
    player.weaponKey = key;
    playerRifle.group.visible = key === 'rifle';
    playerShotgun.group.visible = key === 'shotgun';
    playerRailgun.group.visible = key === 'railgun';
    if (playerGrenade) playerGrenade.group.visible = key === 'grenade';
    updateHUD();
  }

  function startReload() {
    if (selectedClass === 'samurai') return;
    const w = getWeaponStats(player.weaponKey);
    if (player.reloading || player.ammo[player.weaponKey] >= w.maxAmmo) return;
    player.reloading = true;
    player.reloadTimer = w.reloadTime;
    SFX.reload();

    // Volatile Reload upgrade: unleash plasma nova on reload!
    if (mods.reloadNova > 0) {
      const novaPos = new THREE.Vector3(player.pos.x, Math.max(0.2, player.pos.y - 1.2), player.pos.z);
      const novaRad = 5.2 + mods.reloadNova * 1.3;
      const novaDmg = Math.round((36 + mods.reloadNova * 22) * mods.damageMult);
      spawnShockwaveRing(novaPos, novaRad, 0x38bdf8, false, 0);
      SFX.shockwave();
      for (let ei = enemies.length - 1; ei >= 0; ei--) {
        const e = enemies[ei];
        if (e.hp > 0 && e.group.position.distanceTo(player.pos) <= novaRad + 1.2) {
          e.hp -= novaDmg;
          e.hitFlash = 0.14;
          spawnDamageNumber(e.group.position.clone().add(new THREE.Vector3(0, 1.7, 0)), novaDmg, 'aoe');
          if (gameMode === 'practice') recordPracticeDamage(novaDmg);
          if (e.hp <= 0) killEnemy(e, false);
        }
      }
    }

    updateHUD();
  }

  function fireWeapon() {
    if (selectedClass === 'samurai') {
      fireKatana();
      return;
    }
    if (player.reloading || player.fireCooldown > 0) return;
    const w = getWeaponStats(player.weaponKey);

    if (!activeBuffs.hypermag && !adminState.infAmmo && player.ammo[player.weaponKey] <= 0) {
      SFX.empty();
      startReload();
      return;
    }

    if (!activeBuffs.hypermag && !adminState.infAmmo) player.ammo[player.weaponKey]--;
    player.fireCooldown = w.fireRate;
    player.recoilOffset = Math.min(0.18, player.recoilOffset + w.recoil);

    // Ambush Crit: breaking Phantom Cloak by firing grants 2x damage on this volley!
    const wasCloaked = player.cloakTimer > 0;
    if (wasCloaked) {
      player.cloakTimer = 0;
      showStyleBanner('AMBUSH CRIT 2x!');
    }

    const activeMuzzle = getActivePlayerMuzzle();
    const isRail = player.weaponKey === 'railgun';
    const isGL = player.weaponKey === 'grenade';
    muzzleLight.color.setHex(isRail ? 0x38bdf8 : (isGL ? 0xf97316 : 0xffc978));
    muzzlePeakIntensity = isFxOn(11) ? (isRail ? 2.4 : 2.1) : 1.35;
    muzzleLight.intensity = muzzlePeakIntensity;
    activeMuzzle.visible = true;
    activeMuzzle.scale.setScalar(1.0);
    if (isFxOn(11)) activeMuzzle.rotation.z = Math.random() * Math.PI * 2;
    muzzleMaxTimer = isRail ? 0.065 : 0.036;
    if (isGL) {
      SFX.shotgun(0.85);
      spawnPlayerGrenade(w.damage * (wasCloaked ? 2 : 1));
      if (player.ammo[player.weaponKey] === 0) startReload();
      updateHUD();
      return;
    }
    muzzleTimer = muzzleMaxTimer;

    crosshair.classList.add('spread');
    setTimeout(() => crosshair.classList.remove('spread'), 85);

    if (player.weaponKey === 'rifle') SFX.rifle(1.0);
    else if (player.weaponKey === 'shotgun') SFX.shotgun(1.0);
    else SFX.railgun(1.0);

    const enemyHitMeshes = [];
    for (const e of enemies) {
      enemyHitMeshes.push(e.head, e.visor, e.torso, e.leftLeg, e.rightLeg, e.rightArm, e.leftArm);
    }
    const barrelHitMeshes = [];
    for (const b of arenaBarrels) {
      if (!b.exploded) barrelHitMeshes.push(b.mesh, b.band);
    }

    const spread = player.ads ? w.spreadAds : w.spreadHip;
    const muzzleWorld = new THREE.Vector3();
    activeMuzzle.getWorldPosition(muzzleWorld);

    let anyHit = false;
    let anyCrit = false;

    for (let p = 0; p < w.pellets; p++) {
      const ndc = new THREE.Vector2(
        (Math.random() - 0.5) * 2 * spread,
        (Math.random() - 0.5) * 2 * spread
      );
      raycaster.setFromCamera(ndc, camera);

      const worldHits = raycaster.intersectObjects(worldMeshes, false);
      const wallDist = worldHits.length > 0 ? worldHits[0].distance : 150;
      const endPoint = worldHits.length > 0
        ? worldHits[0].point
        : raycaster.ray.origin.clone().add(raycaster.ray.direction.clone().multiplyScalar(110));

      const enemyHits = raycaster.intersectObjects(enemyHitMeshes, false);
      const barrelHits = barrelHitMeshes.length > 0 ? raycaster.intersectObjects(barrelHitMeshes, false) : [];

      if (isRail) {
        // Piercing Railgun Beam: damages EVERY enemy and detonates barrels along the beam before wallDist!
        const hitSet = new Set();
        for (const hit of enemyHits) {
          if (hit.distance >= wallDist) break;
          const enemy = hit.object.userData.enemy;
          if (!enemy || enemy.hp <= 0 || hitSet.has(enemy)) continue;
          hitSet.add(enemy);
          const isHead = hit.object.userData.hitPart === 'head';
          const dmg = isHead ? Math.round(w.damage * mods.headshotMult * 1.25) : w.damage;
          enemy.hp -= dmg;
          enemy.hitFlash = 0.14;
          anyHit = true;
          if (isHead) anyCrit = true;
          spawnParticles(hit.point, 0x38bdf8, isHead ? 12 : 7);
          spawnDamageNumber(hit.point, dmg, isHead ? 'crit' : 'rail');
          if (gameMode === 'practice') recordPracticeDamage(dmg);
          if (enemy.hp <= 0) killEnemy(enemy, isHead);
        }
        for (const bHit of barrelHits) {
          if (bHit.distance >= wallDist) break;
          const barrel = bHit.object.userData.barrel;
          if (barrel && !barrel.exploded) {
            anyHit = true;
            detonateBarrel(barrel);
          }
        }
        spawnTracer(muzzleWorld, endPoint, 0x38bdf8, true);
        if (worldHits.length > 0) spawnParticles(worldHits[0].point, 0x38bdf8, 5);
        continue;
      }

      const closestBarrelHit = (barrelHits.length > 0 && barrelHits[0].distance < wallDist) ? barrelHits[0] : null;
      const closestEnemyHit = (enemyHits.length > 0 && enemyHits[0].distance < wallDist) ? enemyHits[0] : null;

      if (closestBarrelHit && (!closestEnemyHit || closestBarrelHit.distance < closestEnemyHit.distance)) {
        const barrel = closestBarrelHit.object.userData.barrel;
        if (barrel && !barrel.exploded) {
          barrel.hp -= w.damage;
          anyHit = true;
          spawnTracer(muzzleWorld, closestBarrelHit.point, 0xf97316);
          spawnParticles(closestBarrelHit.point, 0xf97316, 7);
          if (barrel.hp <= 0) detonateBarrel(barrel);
        }
      } else if (closestEnemyHit) {
        const hit = closestEnemyHit;
        const enemy = hit.object.userData.enemy;
        const isHead = hit.object.userData.hitPart === 'head';
        if (enemy && enemy.hp > 0) {
          const dmg = isHead ? Math.round(w.damage * mods.headshotMult) : w.damage;
          enemy.hp -= dmg;
          enemy.hitFlash = 0.1;
          anyHit = true;
          if (isHead) anyCrit = true;

          spawnTracer(muzzleWorld, hit.point, isHead ? 0xf43f5e : 0xfef08a);
          spawnParticles(hit.point, isHead ? 0xf43f5e : 0xfacc15, isHead ? 10 : 5);
          spawnDamageNumber(hit.point, dmg, isHead ? 'crit' : 'normal');
          if (gameMode === 'practice') recordPracticeDamage(dmg);

          if (enemy.hp <= 0) {
            killEnemy(enemy, isHead);
          }
        }
      } else {
        // Effect 7: Check if bullet ray intersects the fountain water surface
        let hitWater = false;
        if (USE_PLANAR_WATER && raycaster.ray.direction.y < -0.001) {
          const tW = (WATER_Y - raycaster.ray.origin.y) / raycaster.ray.direction.y;
          if (tW > 0.1 && tW < wallDist) {
            const wx = raycaster.ray.origin.x + raycaster.ray.direction.x * tW;
            const wz = raycaster.ray.origin.z + raycaster.ray.direction.z * tW;
            if (Math.abs(wx) <= 4.1 && Math.abs(wz) <= 4.1) {
              hitWater = true;
              const waterHitPt = new THREE.Vector3(wx, WATER_Y, wz);
              addWaterImpact(wx, wz, 1.0);
              spawnTracer(muzzleWorld, waterHitPt, 0xfef08a);
              spawnParticles(waterHitPt, 0xbae6fd, 6);
            }
          }
        }

        if (!hitWater) {
          spawnTracer(muzzleWorld, endPoint, 0xfef08a);
          if (worldHits.length > 0) {
            spawnParticles(worldHits[0].point, 0xd6d3d1, 3);
            // Prism Rounds (Ricochet upgrade): bounce off walls/floors into nearest enemy!
            if (mods.ricochet > 0) {
              let bestTarget = null;
              let bestDist = 16.0;
              const bounceOrigin = worldHits[0].point.clone().addScaledVector(raycaster.ray.direction, -0.15);
              for (const e of enemies) {
                if (e.hp <= 0) continue;
                const targetPt = e.group.position.clone().add(new THREE.Vector3(0, e.type === 'drone' ? 0 : 1.25, 0));
                const d = bounceOrigin.distanceTo(targetPt);
                if (d < bestDist && hasLineOfSight(bounceOrigin, targetPt)) {
                  bestDist = d;
                  bestTarget = { enemy: e, pt: targetPt };
                }
              }
              if (bestTarget) {
                const ricDmg = Math.max(4, Math.round(w.damage * (0.55 + mods.ricochet * 0.2)));
                bestTarget.enemy.hp -= ricDmg;
                bestTarget.enemy.hitFlash = 0.1;
                anyHit = true;
                spawnTracer(bounceOrigin, bestTarget.pt, 0x38bdf8);
                spawnParticles(bestTarget.pt, 0x38bdf8, 5);
                spawnDamageNumber(bestTarget.pt, ricDmg, 'rail');
                if (gameMode === 'practice') recordPracticeDamage(ricDmg);
                if (bestTarget.enemy.hp <= 0) killEnemy(bestTarget.enemy, false);
              }
            }
          }
        }
      }
    }

    if (anyHit) {
      showHitmarker(anyCrit);
      SFX.hit(anyCrit);
    }

    if (player.ammo[player.weaponKey] === 0) {
      startReload();
    }
    updateHUD();
  }

  function killEnemy(enemy, isHeadshot) {
    const idx = enemies.indexOf(enemy);
    if (idx === -1) return;

    const deathPos = enemy.group.position.clone();
    spawnParticles(deathPos.clone().add(new THREE.Vector3(0, enemy.type === 'drone' ? 0 : 1.2, 0)), 0xf43f5e, enemy.type === 'boss' ? 28 : 14);
    scene.remove(enemy.group);
    if (enemy.laserLine) scene.remove(enemy.laserLine);
    enemies.splice(idx, 1);

    // Rich Killfeed entry + Final-Kill Cinematic Slow-Mo!
    const wTag = selectedClass === 'samurai' ? '⚔ KATANA' : (selectedClass === 'phantom' ? '🪝 DUAL SMG' : `🔫 ${BASE_WEAPONS[player.weaponKey]?.name || 'GUN'}`);
    const eLabel = (enemy.type || 'ENEMY').toUpperCase();
    addKillFeed(`${wTag} ☠ ${eLabel}${isHeadshot ? ' [CRIT]' : ''}`);
    if (gameMode === 'roguelike' && enemies.length === 0) {
      finalKillSlowMoTimer = 0.85;
      showStyleBanner('FINAL KILL! SLOW-MO');
    }

    // Practice Mode target dummy: schedule quick respawn, no wave logic
    if (enemy.type === 'dummy') {
      addKillFeed(isHeadshot ? 'HEADSHOT TARGET DUMMY' : 'TARGET DUMMY DESTROYED', isHeadshot ? 'headshot' : '');
      if (enemy.dummySlotIdx >= 0) {
        practiceDummyRespawns.push({ slotIdx: enemy.dummySlotIdx, timer: 1.6 });
      }
      updateHUD();
      return;
    }

    // Style Kill Bonus calculation (rewards movement mastery!)
    let styleTag = '';
    let styleMult = 1.0;
    if (player.wallRunning) {
      styleTag = 'WALL-RUN KILL +65%';
      styleMult = 1.65;
    } else if (player.sliding) {
      styleTag = 'SLIDE KILL +50%';
      styleMult = 1.50;
    } else if (!player.onGround && player.pos.y > PLAYER_EYE_HEIGHT + 1.1) {
      styleTag = 'AIRSHOT +50%';
      styleMult = 1.50;
    } else if (player.bhopStreak >= 2) {
      const pct = Math.min(100, player.bhopStreak * 15);
      styleTag = `B-HOP x${player.bhopStreak} KILL +${pct}%`;
      styleMult = 1 + pct / 100;
    }
    if (styleTag) {
      showStyleBanner(styleTag);
      addStylePoints(18);
    }
    addStylePoints(isHeadshot ? 24 : 14);

    const rankMult = getStyleMultiplier();
    const mutExpMult = activeMutator
      ? (activeMutator.id === 'blood_moon' ? 2.0 : (activeMutator.id === 'solar_eclipse' ? 1.25 : 1.0))
      : 1.0;
    spawnExpOrbs(deathPos, Math.round(enemy.expReward * styleMult * rankMult * mutExpMult));

    const bonusRankHeal = currentStyleRankIdx >= 5 ? 2 : 0;
    if (mods.lifesteal > 0 || bonusRankHeal > 0) {
      player.hp = Math.min(player.maxHp, player.hp + mods.lifesteal + bonusRankHeal);
      healFlashTimer = 0.16;
    }

    kills++;
    if (kills >= 10) unlockAchievement('first_blood');
    const baseBonus = isHeadshot ? Math.round(enemy.scoreReward * 1.5) : enemy.scoreReward;
    const bonus = Math.round(baseBonus * styleMult * rankMult);
    score += bonus;
    if (score > bestScore) {
      bestScore = score;
      localStorage.setItem('greenhouse_fps_best', String(bestScore));
    }

    const label = enemy.type === 'boss'
      ? 'GREENHOUSE WARDEN'
      : `${enemy.type.toUpperCase()} (${enemy.weaponType.toUpperCase()})`;
    addKillFeed(isHeadshot ? `HEADSHOT ${label} +${bonus}` : `${label} +${bonus}`, isHeadshot ? 'headshot' : '');

    if (enemy.type === 'boss') {
      if (bossBarWrap) bossBarWrap.classList.add('hidden');
      const bossSeeds = selectedChallenge === 'boss_rush' ? 22 : 15;
      metaState.seeds += bossSeeds;
      saveMetaState();
      renderArmory();
      unlockAchievement('boss_slayer');
      addKillFeed(`BOSS DEFEATED! +${bossSeeds} 🌱 SUN SEEDS`, 'upgrade');
      showBanner('GREENHOUSE WARDEN DEFEATED!', 2.6);
      spawnSupplyPod();
      player.pendingLegendaryUps++;
      if (gameState === 'playing') {
        openLevelUpModal(true);
      }
    }

    const roll = Math.random();
    if (roll < 0.2) spawnPickup(deathPos, 'medkit');
    else if (roll < 0.3) spawnPickup(deathPos, 'ammo');

    updateHUD();

    if (gameMode === 'roguelike' && enemies.length === 0) {
      SFX.waveClear();
      if (selectedClass === 'samurai' && wave >= 3) unlockAchievement('samurai_way');
      const isPostBoss = wave % 5 === 0 || selectedChallenge === 'boss_rush';
      waveTransitionTimer = isPostBoss ? 14.0 : 2.6;
      showBanner(isPostBoss ? `WAVE ${wave} CLEARED! KUNJUNGI SUPPLY POD [G]` : `WAVE ${wave} CLEARED!`, isPostBoss ? 4.0 : 2.2);
    }
  }

  function damagePlayer(rawAmount) {
    if (gameState !== 'playing') return;
    if (gameMode === 'practice') return;
    if (adminState.godMode) return;
    if (player.invulnTimer > 0) return;
    const mutMult = activeMutator && activeMutator.id === 'glass_cannon' ? 1.75 : 1.0;
    const totalDR = Math.min(0.85, mods.damageReduction + (activeBuffs.aegis ? 0.5 : 0));
    const finalDmg = Math.max(1, Math.round(rawAmount * mutMult * (1 - totalDR)));
    player.hp -= finalDmg;
    stylePoints = Math.max(0, stylePoints - 35);
    damageFlashTimer = 0.28;
    SFX.hurt();
    updateHUD();

    if (player.hp <= 0) {
      triggerGameOver();
    }
  }

  // =========================================================
  // ENEMY WEAPON FIRING, AI, PROJECTILES, EXP ORBS & PICKUPS
  // =========================================================
  const losRay = new THREE.Raycaster();

  function hasLineOfSight(from, to) {
    const dir = to.clone().sub(from);
    const dist = dir.length();
    losRay.set(from, dir.normalize());
    losRay.far = dist;
    const hits = losRay.intersectObjects(worldMeshes, false);
    return hits.length === 0;
  }

  function fireEnemyBullet(enemy, distToPlayer) {
    const muzzleWorld = new THREE.Vector3();
    enemy.muzzleMesh.getWorldPosition(muzzleWorld);
    enemy.muzzleMesh.visible = true;
    if (isFxOn(11)) enemy.muzzleMesh.rotation.z = Math.random() * Math.PI * 2;
    enemy.muzzleTimer = 0.06;

    if (enemy.type !== 'drone') {
      enemy.weaponHolder.position.z = 0.3;
    }

    const distAtten = Math.max(0.12, Math.min(0.45, 10 / Math.max(8, distToPlayer)));

    if (enemy.weaponType === 'shotgun') {
      SFX.shotgun(distAtten);
      const pellets = 5;
      for (let p = 0; p < pellets; p++) {
        const aimTarget = player.pos.clone().add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 2.2,
            (Math.random() - 0.5) * 1.4 - 0.15,
            (Math.random() - 0.5) * 2.2
          )
        );
        const dir = aimTarget.sub(muzzleWorld).normalize();
        const projMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
        if (isFxOn(11)) projMat.color.multiplyScalar(3.4);
        const projMesh = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), projMat);
        projMesh.position.copy(muzzleWorld);
        scene.add(projMesh);
        enemyProjectiles.push({
          mesh: projMesh,
          vel: dir.multiplyScalar(25),
          damage: enemy.damage,
          life: 1.5
        });
      }
    } else if (enemy.weaponType === 'railgun') {
      // Sniper fast lethal bolt
      SFX.railgun(distAtten * 0.85);
      const aimTarget = player.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.28, -0.1, (Math.random() - 0.5) * 0.28));
      const dir = aimTarget.sub(muzzleWorld).normalize();
      const projMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
      if (isFxOn(11)) projMat.color.multiplyScalar(3.8);
      const projMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), projMat);
      projMesh.position.copy(muzzleWorld);
      scene.add(projMesh);
      spawnTracer(muzzleWorld, muzzleWorld.clone().addScaledVector(dir, 36), 0xf43f5e);
      enemyProjectiles.push({
        mesh: projMesh,
        vel: dir.multiplyScalar(62),
        damage: enemy.damage,
        life: 2.2
      });
    } else if (enemy.weaponType === 'plasma') {
      // Flying Drone plasma bolt
      SFX.rifle(distAtten * 0.8);
      const aimTarget = player.pos.clone().add(
        new THREE.Vector3((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.9)
      );
      const dir = aimTarget.sub(muzzleWorld).normalize();
      const projMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      if (isFxOn(11)) projMat.color.multiplyScalar(3.4);
      const projMesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), projMat);
      projMesh.position.copy(muzzleWorld);
      scene.add(projMesh);
      enemyProjectiles.push({
        mesh: projMesh,
        vel: dir.multiplyScalar(27),
        damage: enemy.damage,
        life: 2.8
      });
    } else {
      // Rifle / Boss volley round
      SFX.rifle(distAtten);
      const aimTarget = player.pos.clone().add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.85,
          (Math.random() - 0.5) * 0.5 - 0.12,
          (Math.random() - 0.5) * 0.85
        )
      );
      const dir = aimTarget.sub(muzzleWorld).normalize();
      const projMat = new THREE.MeshBasicMaterial({ color: enemy.type === 'boss' ? 0xfbbf24 : 0xf43f5e });
      if (isFxOn(11)) projMat.color.multiplyScalar(3.6);
      const projMesh = new THREE.Mesh(
        new THREE.SphereGeometry(enemy.type === 'boss' ? 0.16 : 0.11, 6, 6),
        projMat
      );
      projMesh.position.copy(muzzleWorld);
      scene.add(projMesh);
      enemyProjectiles.push({
        mesh: projMesh,
        vel: dir.multiplyScalar(enemy.type === 'boss' ? 31 : 28),
        damage: enemy.damage,
        life: 3.0
      });
    }
  }

  function updateEnemies(dt) {
    const playerFlat = new THREE.Vector3(player.pos.x, 0, player.pos.z);
    let activeBoss = null;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const pos = e.group.position;

      // Hit flash recovery
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        e.bodyMat.emissive.setHex(0xffffff);
        e.bodyMat.emissiveIntensity = 0.7;
      } else {
        e.bodyMat.emissive.setHex(0x000000);
        e.bodyMat.emissiveIntensity = 0;
      }

      // Health bar update
      const hpRatio = Math.max(0, e.hp / e.maxHp);
      e.hpFill.scale.x = Math.max(0.001, hpRatio);
      e.hpFill.position.x = -(1 - hpRatio) * 0.45;
      e.hpBg.lookAt(camera.position);
      e.hpFill.lookAt(camera.position);

      // Practice Dummy: face player, optional strafe, never attacks
      if (e.type === 'dummy') {
        e.group.rotation.y = Math.atan2(player.pos.x - pos.x, player.pos.z - pos.z);
        if (e.strafeAmp > 0) {
          e.walkPhase += dt * 1.9;
          pos.x = e.homePos.x + Math.sin(e.walkPhase) * e.strafeAmp;
        }
        continue;
      }

      if (e.type === 'boss') activeBoss = e;
      if (adminState.freezeEnemies || player.cloakTimer > 0) continue;

      const toPlayer = playerFlat.clone().sub(new THREE.Vector3(pos.x, 0, pos.z));
      const dist = toPlayer.length();
      e.group.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);

      if (e.type !== 'drone') {
        e.weaponHolder.position.z += (0.42 - e.weaponHolder.position.z) * Math.min(1, dt * 14);
      }
      if (e.muzzleTimer > 0) {
        e.muzzleTimer -= dt;
        if (e.muzzleTimer <= 0) e.muzzleMesh.visible = false;
      }

      e.strafeTimer -= dt;
      if (e.strafeTimer <= 0) {
        e.strafeDir *= -1;
        e.strafeTimer = 1.4 + Math.random() * 2.0;
      }

      const forwardDir = dist > 0.001 ? toPlayer.clone().normalize() : new THREE.Vector3(0, 0, 1);
      const rightDir = new THREE.Vector3(-forwardDir.z, 0, forwardDir.x);
      const moveVec = new THREE.Vector3();

      const preferredDist = e.type === 'sniper' ? 28.0 : (e.type === 'drone' ? 15.0 : (e.weaponType === 'shotgun' ? 6.5 : 13.0));
      if (dist > preferredDist) {
        moveVec.addScaledVector(forwardDir, 1.0);
        moveVec.addScaledVector(rightDir, e.strafeDir * 0.35);
      } else if (dist < preferredDist - 4.0) {
        moveVec.addScaledVector(forwardDir, -0.5);
        moveVec.addScaledVector(rightDir, e.strafeDir * 0.85);
      } else {
        moveVec.addScaledVector(rightDir, e.strafeDir * 0.75);
      }

      for (let j = 0; j < enemies.length; j++) {
        if (i === j) continue;
        const diff = pos.clone().sub(enemies[j].group.position);
        diff.y = 0;
        const dSq = diff.lengthSq();
        if (dSq < 2.6 && dSq > 0.001) {
          moveVec.addScaledVector(diff.normalize(), 0.9);
        }
      }

      if (moveVec.lengthSq() > 0.001) {
        moveVec.normalize();
        const moveScale = (e.type === 'sniper' && e.sniperAimTimer > 0) ? 0.25 : 1.0;
        pos.addScaledVector(moveVec, e.speed * moveScale * dt);
        if (e.type === 'drone') {
          const limit = ARENA_HALF - 2.0;
          pos.x = Math.max(-limit, Math.min(limit, pos.x));
          pos.z = Math.max(-limit, Math.min(limit, pos.z));
          e.hoverPhase += dt * 2.4;
          pos.y = e.hoverY + Math.sin(e.hoverPhase) * 0.55;
        } else {
          resolveHorizontal(pos, e.type === 'boss' ? 1.15 : 0.55, 0);
          e.walkPhase += dt * e.speed * 2.6;
          e.leftLeg.rotation.x = Math.sin(e.walkPhase) * 0.45;
          e.rightLeg.rotation.x = -Math.sin(e.walkPhase) * 0.45;
        }
      }

      // Boss ground shockwave ring attack (forces player to jump/wall-run over!)
      if (e.type === 'boss') {
        e.bossShockwaveTimer -= dt;
        if (e.bossShockwaveTimer <= 0 && dist < 34) {
          e.bossShockwaveTimer = 5.4;
          spawnShockwaveRing(new THREE.Vector3(pos.x, 0.25, pos.z), 22.0, 0xfbbf24, true, 16 + Math.floor(wave * 0.6));
          SFX.shockwave();
        }
      }

      // Sniper laser sight telegraph + lethal shot
      if (e.type === 'sniper') {
        const eyeOrigin = new THREE.Vector3(pos.x, 1.75, pos.z);
        if (e.sniperAimTimer > 0) {
          e.sniperAimTimer -= dt;
          if (e.laserLine) {
            const mPos = new THREE.Vector3();
            e.muzzleMesh.getWorldPosition(mPos);
            const pts = e.laserLine.geometry.attributes.position;
            pts.setXYZ(0, mPos.x, mPos.y, mPos.z);
            pts.setXYZ(1, player.pos.x, player.pos.y - 0.15, player.pos.z);
            pts.needsUpdate = true;
            e.laserLine.visible = true;
            e.laserLine.material.opacity = 0.45 + 0.55 * (1 - e.sniperAimTimer / 1.1);
          }
          if (e.sniperAimTimer <= 0) {
            if (e.laserLine) e.laserLine.visible = false;
            if (hasLineOfSight(eyeOrigin, player.pos)) {
              fireEnemyBullet(e, dist);
            }
            e.fireTimer = e.fireRate + Math.random() * 0.6;
          }
        } else {
          if (e.laserLine) e.laserLine.visible = false;
          e.fireTimer -= dt;
          if (e.fireTimer <= 0 && dist < 56 && hasLineOfSight(eyeOrigin, player.pos)) {
            e.sniperAimTimer = 1.1;
          }
        }
        continue;
      }

      // Handle ongoing rifle/boss burst
      if (e.burstRemaining > 0) {
        e.burstCooldown -= dt;
        if (e.burstCooldown <= 0) {
          fireEnemyBullet(e, dist);
          e.burstRemaining--;
          e.burstCooldown = e.type === 'boss' ? 0.11 : 0.14;
        }
      } else {
        e.fireTimer -= dt;
        const maxEngageRange = e.weaponType === 'shotgun' ? 22 : 46;
        if (e.fireTimer <= 0 && dist < maxEngageRange) {
          const eyeOrigin = new THREE.Vector3(pos.x, e.type === 'drone' ? pos.y : (e.type === 'boss' ? 3.2 : 1.65), pos.z);
          if (hasLineOfSight(eyeOrigin, player.pos)) {
            e.fireTimer = e.fireRate + Math.random() * 0.55;
            if (e.weaponType === 'shotgun' || e.weaponType === 'plasma') {
              fireEnemyBullet(e, dist);
            } else {
              e.burstRemaining = e.type === 'boss' ? 4 : (e.type === 'heavy' ? 3 : 2);
              e.burstCooldown = 0;
            }
          } else {
            e.fireTimer = 0.45;
          }
        }
      }
    }

    // Update Boss HUD Bar
    if (bossBarWrap) {
      if (activeBoss) {
        bossBarWrap.classList.remove('hidden');
        const pct = Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100);
        if (bossHpFill) bossHpFill.style.width = `${pct.toFixed(1)}%`;
        if (bossHpText) bossHpText.textContent = `${Math.max(0, Math.ceil(activeBoss.hp))} / ${activeBoss.maxHp}`;
      } else {
        bossBarWrap.classList.add('hidden');
      }
    }
  }

  function updateProjectiles(dt) {
    const canParry = player.parryTimer > 0 || (selectedClass === 'samurai' && player.bladeStormTimer > 0);
    const isSamurai = selectedClass === 'samurai';
    for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
      const p = enemyProjectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      let remove = p.life <= 0;

      if (!remove && p.reflected) {
        // Reflected projectile slices back into enemies!
        for (let ei = enemies.length - 1; ei >= 0; ei--) {
          const e = enemies[ei];
          if (e.hp <= 0) continue;
          const eCenter = e.group.position.clone().add(new THREE.Vector3(0, e.type === 'drone' ? 0 : 1.15, 0));
          if (eCenter.distanceTo(p.mesh.position) < (e.type === 'boss' ? 2.2 : 1.35)) {
            e.hp -= p.damage;
            e.hitFlash = 0.16;
            showHitmarker(true);
            SFX.hit(true);
            spawnParticles(p.mesh.position, 0x38bdf8, 12);
            spawnDamageNumber(eCenter, p.damage, 'crit');
            if (e.hp <= 0) killEnemy(e, true);
            remove = true;
            break;
          }
        }
      } else if (!remove && canParry && p.mesh.position.distanceTo(player.pos) < (isSamurai ? 2.65 : 2.15)) {
        // PARRY / DEFLECT! Reflect projectile back toward camera aim or nearest enemy!
        const aimDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
        const spd = Math.max(38, p.vel.length() * 1.8);
        p.vel.copy(aimDir).multiplyScalar(spd);
        p.damage = Math.round(p.damage * (isSamurai ? 3.5 : 2.5) * mods.damageMult);
        p.reflected = true;
        p.life = 2.4;
        if (p.mesh.material && p.mesh.material.color) {
          p.mesh.material = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        }
        SFX.parry();
        hitStopTimer = 0.048;
        spawnParticles(p.mesh.position, 0x38bdf8, 10);
        if (isSamurai) {
          player.hp = Math.min(player.maxHp, player.hp + 8);
          healFlashTimer = 0.18;
        }
        addStylePoints(35);
        showStyleBanner(isSamurai ? '⚔ KATANA DEFLECT! 3.5x (+8 HP)' : '🛡 PARRY REFLECT! 2.5x');
        runParryCount++;
        if (runParryCount >= 3) unlockAchievement('parry_god');
      } else if (!remove && p.mesh.position.distanceTo(player.pos) < 0.72) {
        damagePlayer(p.damage);
        remove = true;
      }

      if (!remove) {
        const pos = p.mesh.position;
        if (Math.abs(pos.x) > ARENA_HALF - 0.8 || Math.abs(pos.z) > ARENA_HALF - 0.8 || pos.y < 0.1) {
          remove = true;
        } else {
          for (const c of colliders) {
            if (
              pos.x > c.minX && pos.x < c.maxX &&
              pos.z > c.minZ && pos.z < c.maxZ &&
              pos.y < c.maxY
            ) {
              spawnParticles(pos, p.reflected ? 0x38bdf8 : 0xf43f5e, 3);
              remove = true;
              break;
            }
          }
        }
      }

      if (remove) {
        scene.remove(p.mesh);
        enemyProjectiles.splice(i, 1);
      }
    }
  }

  function updateExpOrbs(dt) {
    if (expComboTimer > 0) {
      expComboTimer -= dt;
      if (expComboTimer <= 0) expCombo = 0;
    }

    const targetPos = new THREE.Vector3(player.pos.x, player.pos.y - 0.6, player.pos.z);

    for (let i = expOrbs.length - 1; i >= 0; i--) {
      const orb = expOrbs[i];
      orb.life -= dt;
      orb.mesh.rotation.y += dt * 3.5;
      orb.mesh.rotation.x += dt * 1.8;

      if (orb.mesh.position.y > 0.65 || orb.velY > 0) {
        orb.velY -= 16 * dt;
        orb.mesh.position.y += orb.velY * dt;
        if (orb.mesh.position.y < 0.65) {
          orb.mesh.position.y = 0.65;
          orb.velY = 0;
        }
      }

      const toPlayer = targetPos.clone().sub(orb.mesh.position);
      const dist = toPlayer.length();

      if (dist < mods.magnetRadius) {
        const pullSpeed = 14 + (1 - dist / mods.magnetRadius) * 16;
        orb.mesh.position.addScaledVector(toPlayer.normalize(), pullSpeed * dt);
      }

      if (orb.shadow) {
        orb.shadow.position.set(orb.mesh.position.x, 0.015, orb.mesh.position.z);
        const hFade = Math.max(0.15, 1 - Math.max(0, orb.mesh.position.y - 0.65) * 0.35);
        orb.shadow.material.opacity = 0.68 * hFade;
      }

      if (dist < 1.15) {
        scene.remove(orb.mesh);
        if (orb.shadow) scene.remove(orb.shadow);
        expOrbs.splice(i, 1);
        expCombo++;
        expComboTimer = 1.2;
        SFX.exp(expCombo);
        gainExp(orb.value);
        continue;
      }

      if (orb.life <= 0) {
        scene.remove(orb.mesh);
        if (orb.shadow) scene.remove(orb.shadow);
        expOrbs.splice(i, 1);
      }
    }
  }

  function updatePickups(dt) {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      pk.life -= dt;
      pk.group.rotation.y += dt * 2.2;
      pk.group.position.y = 0.55 + Math.sin(performance.now() * 0.004 + i) * 0.1;
      if (pk.shadow) {
        pk.shadow.material.opacity = 0.72 * (1 - (pk.group.position.y - 0.45) * 0.5);
      }

      const dist = pk.group.position.distanceTo(new THREE.Vector3(player.pos.x, 0.55, player.pos.z));
      if (dist < 1.45) {
        if (pk.kind === 'medkit') {
          player.hp = Math.min(player.maxHp, player.hp + 35);
          healFlashTimer = 0.25;
          addKillFeed('+35 HP MEDKIT');
        } else {
          player.ammo.rifle = getWeaponStats('rifle').maxAmmo;
          player.ammo.shotgun = getWeaponStats('shotgun').maxAmmo;
          player.ammo.railgun = getWeaponStats('railgun').maxAmmo;
          player.reloading = false;
          addKillFeed('AMMO REFILLED');
        }
        SFX.pickup();
        updateHUD();
        scene.remove(pk.group);
        if (pk.shadow) scene.remove(pk.shadow);
        pickups.splice(i, 1);
        continue;
      }

      if (pk.life <= 0) {
        scene.remove(pk.group);
        if (pk.shadow) scene.remove(pk.shadow);
        pickups.splice(i, 1);
      }
    }
  }

  // =========================================================
  // RADAR MINIMAP
  // =========================================================
  function drawRadar() {
    const size = radarCanvas.width;
    const half = size / 2;
    const radarRange = 46;
    const scale = (half - 10) / radarRange;

    radarCtx.clearRect(0, 0, size, size);

    radarCtx.strokeStyle = 'rgba(74, 222, 128, 0.22)';
    radarCtx.lineWidth = 1;
    radarCtx.beginPath();
    radarCtx.arc(half, half, half * 0.45, 0, Math.PI * 2);
    radarCtx.stroke();
    radarCtx.beginPath();
    radarCtx.arc(half, half, half * 0.85, 0, Math.PI * 2);
    radarCtx.stroke();

    const cosY = Math.cos(player.yaw);
    const sinY = Math.sin(player.yaw);

    function toRadar(wx, wz) {
      const dx = wx - player.pos.x;
      const dz = wz - player.pos.z;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      return { x: half + rx * scale, y: half + rz * scale };
    }

    radarCtx.fillStyle = '#34d399';
    for (const orb of expOrbs) {
      const p = toRadar(orb.mesh.position.x, orb.mesh.position.z);
      if (Math.hypot(p.x - half, p.y - half) < half - 6) {
        radarCtx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }
    }

    for (const pk of pickups) {
      const p = toRadar(pk.group.position.x, pk.group.position.z);
      if (Math.hypot(p.x - half, p.y - half) < half - 6) {
        radarCtx.fillStyle = pk.kind === 'medkit' ? '#4ade80' : '#fde047';
        radarCtx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
      }
    }

    for (const e of enemies) {
      const p = toRadar(e.group.position.x, e.group.position.z);
      const distFromCenter = Math.hypot(p.x - half, p.y - half);
      let px = p.x;
      let py = p.y;
      if (distFromCenter > half - 6) {
        const ratio = (half - 6) / distFromCenter;
        px = half + (p.x - half) * ratio;
        py = half + (p.y - half) * ratio;
      }
      if (e.type === 'boss') radarCtx.fillStyle = '#fbbf24';
      else if (e.type === 'drone') radarCtx.fillStyle = '#38bdf8';
      else if (e.type === 'sniper') radarCtx.fillStyle = '#fb923c';
      else if (e.type === 'dummy') radarCtx.fillStyle = '#2dd4bf';
      else if (e.type === 'heavy') radarCtx.fillStyle = '#c084fc';
      else radarCtx.fillStyle = '#f43f5e';
      radarCtx.beginPath();
      radarCtx.arc(px, py, e.type === 'boss' ? 5.2 : 3.6, 0, Math.PI * 2);
      radarCtx.fill();
    }

    radarCtx.fillStyle = '#fef08a';
    radarCtx.beginPath();
    radarCtx.moveTo(half, half - 6);
    radarCtx.lineTo(half - 4.5, half + 5);
    radarCtx.lineTo(half + 4.5, half + 5);
    radarCtx.closePath();
    radarCtx.fill();
  }

  // =========================================================
  // GAME FLOW
  // =========================================================
  function clearDynamicEntities() {
    enemies.forEach(e => {
      scene.remove(e.group);
      if (e.laserLine) scene.remove(e.laserLine);
    });
    enemies.length = 0;
    enemyProjectiles.forEach(p => scene.remove(p.mesh));
    enemyProjectiles.length = 0;
    tracers.forEach(t => scene.remove(t.line));
    tracers.length = 0;
    particles.forEach(pt => scene.remove(pt.mesh));
    particles.length = 0;
    shockwaves.forEach(sw => scene.remove(sw.mesh));
    shockwaves.length = 0;
    practiceRings.forEach(r => scene.remove(r.group));
    practiceRings.length = 0;
    practiceDummyRespawns.length = 0;
    damageNumbers.forEach(dn => { if (dn.el.parentNode) dn.el.parentNode.removeChild(dn.el); });
    damageNumbers.length = 0;
    pickups.forEach(pk => {
      scene.remove(pk.group);
      if (pk.shadow) scene.remove(pk.shadow);
    });
    pickups.length = 0;
    expOrbs.forEach(o => {
      scene.remove(o.mesh);
      if (o.shadow) scene.remove(o.shadow);
    });
    expOrbs.length = 0;
    playerSlashWaves.forEach(w => { scene.remove(w.mesh); });
    playerSlashWaves.length = 0;
    arenaBarrels.forEach(b => { scene.remove(b.group); });
    arenaBarrels.length = 0;
    poisonClouds.forEach(pc => { scene.remove(pc.mesh); });
    poisonClouds.length = 0;
    removeSupplyPod();
    applyWaveMutator(null);
    killFeed.innerHTML = '';
    activeUpgradesEl.innerHTML = '';
    if (bossBarWrap) bossBarWrap.classList.add('hidden');
    if (styleBanner) styleBanner.classList.add('hidden');
    if (bullettimeOverlay) bullettimeOverlay.style.opacity = '0';
  }

  function startNewGame(mode) {
    if (mode === 'roguelike' || mode === 'practice') {
      gameMode = mode;
    }
    ensureAudio();
    clearDynamicEntities();
    resetMods();

    // Apply permanent Armory meta-perks + Class Plus/Minus stats
    const isSamurai = selectedClass === 'samurai';
    const bonusHp = (metaState.vitalityRank || 0) * 15;
    mods.moveSpeedMult += (metaState.bootsRank || 0) * 0.06 + (isSamurai ? 0.18 : 0);
    mods.headshotMult += (metaState.lensRank || 0) * 0.25;

    player.pos.set(0, PLAYER_EYE_HEIGHT, 12);
    player.vel.set(0, 0, 0);
    player.horizVel.set(0, 0, 0);
    player.yaw = 0;
    const isPhantom = selectedClass === 'phantom';
    player.pitch = 0;
    player.maxHp = (isSamurai ? 80 : (isPhantom ? 85 : 100)) + bonusHp;
    player.hp = player.maxHp;
    player.level = 1;
    player.exp = 0;
    player.expToNext = calcExpForLevel(1);
    player.pendingLevelUps = 0;
    player.pendingLegendaryUps = 0;
    player.onGround = true;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.lastAirVelY = 0;
    player.landingDip = 0;
    player.landingDipVel = 0;
    player.weaponKey = isPhantom ? 'dualsmg' : ((!isSamurai && selectedChallenge === 'close_quarters') ? 'shotgun' : 'rifle');
    player.ammo = {
      rifle: getWeaponStats('rifle').maxAmmo,
      shotgun: getWeaponStats('shotgun').maxAmmo,
      railgun: getWeaponStats('railgun').maxAmmo,
      grenade: getWeaponStats('grenade').maxAmmo,
      dualsmg: getWeaponStats('dualsmg').maxAmmo
    };
    player.reloading = false;
    player.reloadTimer = 0;
    player.fireCooldown = 0;
    player.recoilOffset = 0;
    player.ads = false;
    player.airVel.set(0, 0, 0);
    player.crouching = false;
    player.sliding = false;
    player.slideTimer = 0;
    player.slideCooldown = 0;
    player.slideSpeed = 0;
    player.slideBufferTimer = 0;
    player.slideBlend = 0;
    player.legStridePhase = 0;
    player.lastStrideSin = 0;
    player.bhopStreak = 0;
    player.bhopWindow = 0;
    player.bhopArmed = false;
    player.bhopSpeedBonus = 0;
    player.momentumBonus = 0;
    player.momentumTimer = 0;
    player.wallRunning = false;
    player.wallSide = 0;
    player.wallRunTimer = 0;
    player.wallJumpCooldown = 0;
    player.lastWallId = null;
    player.dashCooldown = 0;
    player.dashTimer = 0;
    player.bulletTimeCooldown = 0;
    player.bulletTimeTimer = 0;
    player.parryCooldown = 0;
    player.parryTimer = 0;
    player.invulnTimer = 0;
    player.bladeStormTimer = 0;
    player.slashAnimTimer = 0;
    player.slashDir = 1;
    player.cloakTimer = 0;
    player.inspectTimer = 0;
    player.overclockWaves = 0;
    player.eyeHeight = PLAYER_EYE_HEIGHT;
    player.camRoll = 0;
    player.shakeTimer = 0;
    player.shakeOffsetX = 0;
    player.shakeOffsetY = 0;
    player.shakePitch = 0;
    for (const k of Object.keys(activeBuffs)) delete activeBuffs[k];
    renderTimedBuffsHUD();
    if (momentumHudEl) momentumHudEl.classList.add('hidden');
    playerRifle.group.visible = !isSamurai && !isPhantom && player.weaponKey === 'rifle';
    playerShotgun.group.visible = !isSamurai && !isPhantom && player.weaponKey === 'shotgun';
    playerRailgun.group.visible = false;
    if (playerGrenade) playerGrenade.group.visible = false;
    if (playerDualSmg) playerDualSmg.group.visible = isPhantom;
    playerKatana.group.visible = isSamurai;
    if (typeof applyWeaponSkin === 'function') applyWeaponSkin(metaState.activeSkin || 'default');
    playerLegsRig.visible = true;

    wave = 1;
    score = 0;
    kills = 0;
    stylePoints = 0;
    runParryCount = 0;
    hitStopTimer = 0;
    waveTransitionTimer = 0;
    styleBannerTimer = 0;

    menuOverlay.classList.add('hidden');
    if (armoryOverlay) armoryOverlay.classList.add('hidden');
    if (achievementsOverlay) achievementsOverlay.classList.add('hidden');
    if (supplyOverlay) supplyOverlay.classList.add('hidden');
    if (settingsOverlay) settingsOverlay.classList.add('hidden');
    levelupOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    if (practiceHud) practiceHud.classList.toggle('hidden', gameMode !== 'practice');

    gameState = 'playing';
    spawnArenaBarrels();
    if (gameMode === 'practice') {
      setupPracticeArena();
      showBanner(`PRACTICE (${selectedClass.toUpperCase()}) — TARGETS & PARKOUR`, 2.4);
    } else {
      spawnWave(wave);
    }
    updateHUD();
    updateSkillsHUD();
    requestPointerLock();
  }

  function returnToMenu() {
    gameState = 'menu';
    mouseDownLeft = false;
    player.ads = false;
    crosshair.classList.remove('ads');
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    clearDynamicEntities();
    playerLegsRig.visible = false;
    pauseOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    levelupOverlay.classList.add('hidden');
    if (armoryOverlay) armoryOverlay.classList.add('hidden');
    if (settingsOverlay) settingsOverlay.classList.add('hidden');
    if (practiceHud) practiceHud.classList.add('hidden');
    hud.classList.add('hidden');
    if (menuSeeds) menuSeeds.textContent = metaState.seeds;
    menuOverlay.classList.remove('hidden');
  }

  function triggerGameOver() {
    gameState = 'gameover';
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    let earnedSeeds = 0;
    if (gameMode === 'roguelike') {
      earnedSeeds = Math.max(5, Math.floor(wave * 6 + kills * 1.5 + score / 250));
      metaState.seeds += earnedSeeds;
      saveMetaState();
      renderArmory();
    }
    goWave.textContent = wave;
    goLevel.textContent = player.level;
    goKills.textContent = kills;
    goScore.textContent = score;
    goBest.textContent = bestScore;
    menuBest.textContent = bestScore;
    if (goSeedsEl) goSeedsEl.textContent = earnedSeeds;
    if (menuSeeds) menuSeeds.textContent = metaState.seeds;
    gameoverOverlay.classList.remove('hidden');
  }

  function requestPointerLock() {
    const el = renderer.domElement;
    if (!el.requestPointerLock) return;
    try {
      // Use raw unadjusted mouse input (bypasses Windows pointer acceleration & OS smoothing delay)
      const p = el.requestPointerLock({ unadjustedMovement: true });
      if (p && typeof p.catch === 'function') p.catch(() => el.requestPointerLock());
    } catch (_) {
      el.requestPointerLock();
    }
  }

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === renderer.domElement;
    if (!locked && gameState === 'playing') {
      gameState = 'paused';
      mouseDownLeft = false;
      player.ads = false;
      renderPauseStats();
      pauseOverlay.classList.remove('hidden');
    }
  });

  // =========================================================
  // PASSWORD-PROTECTED ADMIN PANEL (Hotkey: ` , Code: bocilborosair)
  // =========================================================
  const adminOverlayEl = document.getElementById('admin-overlay');
  const adminLockViewEl = document.getElementById('admin-lock-view');
  const adminControlsViewEl = document.getElementById('admin-controls-view');
  const adminCodeInputEl = document.getElementById('admin-code-input');
  const adminCodeErrorEl = document.getElementById('admin-code-error');

  function syncAdminButtons() {
    const setBtn = (id, label, on) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = `${label}: ${on ? 'ON' : 'OFF'}`;
      el.classList.toggle('active', !!on);
    };
    setBtn('btn-adm-god', '🛡 GOD MODE', adminState.godMode);
    setBtn('btn-adm-ammo', '∞ INFINITE AMMO', adminState.infAmmo);
    setBtn('btn-adm-speed', '⚡ SUPER SPEED', adminState.superSpeed);
    setBtn('btn-adm-ohk', '💀 ONE-HIT KILL', adminState.oneHitKill);
    setBtn('btn-adm-fly', '🛸 FLY / NOCLIP', adminState.flyMode);
    setBtn('btn-adm-freeze', '❄ FREEZE ENEMIES', adminState.freezeEnemies);
    setBtn('btn-adm-slowmo', '⏱ SLOW-MO', adminState.slowMo);
    const ghBtn = document.getElementById('btn-adm-map-gh');
    const offBtn = document.getElementById('btn-adm-map-off');
    const roofBtn = document.getElementById('btn-adm-map-roof');
    if (ghBtn) ghBtn.classList.toggle('active', selectedMap === 'greenhouse');
    if (offBtn) offBtn.classList.toggle('active', selectedMap === 'office');
    if (roofBtn) roofBtn.classList.toggle('active', selectedMap === 'rooftop');
  }

  function openAdminPanel() {
    if (!adminOverlayEl || adminState.open) return;
    adminState.open = true;
    adminState.prevState = gameState;
    if (gameState === 'playing') {
      gameState = 'paused';
      if (document.pointerLockElement) document.exitPointerLock();
    }
    adminOverlayEl.classList.remove('hidden');
    if (adminState.unlocked) {
      if (adminLockViewEl) adminLockViewEl.classList.add('hidden');
      if (adminControlsViewEl) adminControlsViewEl.classList.remove('hidden');
      syncAdminButtons();
    } else {
      if (adminLockViewEl) adminLockViewEl.classList.remove('hidden');
      if (adminControlsViewEl) adminControlsViewEl.classList.add('hidden');
      if (adminCodeErrorEl) adminCodeErrorEl.classList.add('hidden');
      if (adminCodeInputEl) {
        adminCodeInputEl.value = '';
        setTimeout(() => adminCodeInputEl.focus(), 30);
      }
    }
  }

  function closeAdminPanel() {
    if (!adminOverlayEl || !adminState.open) return;
    adminState.open = false;
    adminOverlayEl.classList.add('hidden');
    if (adminState.prevState === 'playing' && gameState === 'paused') {
      gameState = 'playing';
      renderer.domElement.requestPointerLock();
    }
    adminState.prevState = null;
  }

  function attemptAdminUnlock() {
    if (!adminCodeInputEl) return;
    if (adminCodeInputEl.value.trim() === ADMIN_PASSCODE) {
      adminState.unlocked = true;
      if (adminCodeErrorEl) adminCodeErrorEl.classList.add('hidden');
      if (adminLockViewEl) adminLockViewEl.classList.add('hidden');
      if (adminControlsViewEl) adminControlsViewEl.classList.remove('hidden');
      syncAdminButtons();
      showBanner('ADMIN PANEL UNLOCKED', 1.6);
    } else {
      if (adminCodeErrorEl) adminCodeErrorEl.classList.remove('hidden');
      adminCodeInputEl.value = '';
      adminCodeInputEl.focus();
    }
  }

  const _admBind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  _admBind('btn-admin-unlock', attemptAdminUnlock);
  _admBind('btn-admin-cancel', closeAdminPanel);
  _admBind('btn-adm-close', closeAdminPanel);
  _admBind('btn-adm-lock', () => {
    adminState.unlocked = false;
    if (adminLockViewEl) adminLockViewEl.classList.remove('hidden');
    if (adminControlsViewEl) adminControlsViewEl.classList.add('hidden');
    if (adminCodeInputEl) { adminCodeInputEl.value = ''; adminCodeInputEl.focus(); }
  });
  if (adminCodeInputEl) {
    adminCodeInputEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); attemptAdminUnlock(); }
      if (e.key === 'Escape') { e.preventDefault(); closeAdminPanel(); }
    });
  }
  _admBind('btn-adm-god', () => {
    adminState.godMode = !adminState.godMode;
    syncAdminButtons();
    showBanner(`GOD MODE: ${adminState.godMode ? 'ON' : 'OFF'}`, 1.4);
  });
  _admBind('btn-adm-ammo', () => {
    adminState.infAmmo = !adminState.infAmmo;
    if (adminState.infAmmo) {
      player.reloading = false;
      Object.keys(player.ammo).forEach(k => { player.ammo[k] = getWeaponStats(k).maxAmmo; });
      updateHUD();
    }
    syncAdminButtons();
    showBanner(`INFINITE AMMO: ${adminState.infAmmo ? 'ON' : 'OFF'}`, 1.4);
  });
  _admBind('btn-adm-speed', () => {
    adminState.superSpeed = !adminState.superSpeed;
    mods.moveSpeedMult += adminState.superSpeed ? 0.65 : -0.65;
    mods.jumpMult += adminState.superSpeed ? 0.35 : -0.35;
    syncAdminButtons();
    showBanner(`SUPER SPEED: ${adminState.superSpeed ? 'ON' : 'OFF'}`, 1.4);
  });
  _admBind('btn-adm-ohk', () => {
    adminState.oneHitKill = !adminState.oneHitKill;
    syncAdminButtons();
    showBanner(`ONE-HIT KILL: ${adminState.oneHitKill ? 'ON' : 'OFF'}`, 1.4);
  });
  _admBind('btn-adm-heal', () => {
    player.hp = player.maxHp;
    player.reloading = false;
    Object.keys(player.ammo).forEach(k => { player.ammo[k] = getWeaponStats(k).maxAmmo; });
    updateHUD();
    showBanner('FULL HEAL & AMMO RESTORED', 1.4);
  });
  _admBind('btn-adm-killall', () => {
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].hp > 0) { enemies[i].hp = 0; killEnemy(enemies[i], true); }
    }
    showBanner('ALL ENEMIES ELIMINATED', 1.4);
  });
  _admBind('btn-adm-wave', () => {
    for (let i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].hp > 0) { enemies[i].hp = 0; killEnemy(enemies[i], false); }
    }
    wave++;
    spawnWave(wave);
    updateHUD();
    showBanner(`SKIPPED TO WAVE ${wave}`, 1.6);
  });
  _admBind('btn-adm-level', () => {
    closeAdminPanel();
    openLevelUpModal(true);
  });
  _admBind('btn-adm-score', () => {
    score += 5000;
    updateHUD();
    showBanner('+5,000 SCORE ADDED', 1.4);
  });
  _admBind('btn-adm-seeds', () => {
    metaState.seeds = (metaState.seeds || 0) + 500;
    if (typeof saveMetaState === 'function') saveMetaState();
    const ms = document.getElementById('menu-seeds');
    if (ms) ms.textContent = metaState.seeds;
    showBanner('+500 SUN SEEDS ADDED', 1.4);
  });
  _admBind('btn-adm-pod', () => {
    if (typeof spawnSupplyPod === 'function') spawnSupplyPod();
    showBanner('SUPPLY POD DEPLOYED', 1.4);
  });
  _admBind('btn-adm-weapons', () => {
    metaState.railgunUnlocked = true;
    metaState.glUnlocked = true;
    if (typeof saveMetaState === 'function') saveMetaState();
    Object.keys(player.ammo).forEach(k => { player.ammo[k] = getWeaponStats(k).maxAmmo; });
    updateHUD();
    showBanner('ALL WEAPONS UNLOCKED', 1.4);
  });
  _admBind('btn-adm-fly', () => {
    adminState.flyMode = !adminState.flyMode;
    syncAdminButtons();
    showBanner(`FLY / NOCLIP: ${adminState.flyMode ? 'ON' : 'OFF'}`, 1.4);
  });
  _admBind('btn-adm-freeze', () => {
    adminState.freezeEnemies = !adminState.freezeEnemies;
    syncAdminButtons();
    showBanner(`FREEZE ENEMIES: ${adminState.freezeEnemies ? 'ON' : 'OFF'}`, 1.4);
  });
  _admBind('btn-adm-slowmo', () => {
    adminState.slowMo = !adminState.slowMo;
    syncAdminButtons();
    showBanner(`CINEMATIC SLOW-MO: ${adminState.slowMo ? 'ON' : 'OFF'}`, 1.4);
  });
  _admBind('btn-adm-boss', () => {
    const bPos = findValidSpawnPos(18);
    createEnemy('boss', bPos);
    showBanner('BOSS SPAWNED!', 1.5);
  });
  _admBind('btn-adm-map-gh', () => {
    setActiveMap('greenhouse');
    syncAdminButtons();
    showBanner('MAP: GREENHOUSE', 1.4);
  });
  _admBind('btn-adm-map-off', () => {
    setActiveMap('office');
    syncAdminButtons();
    showBanner('MAP: OFFICE', 1.4);
  });
  _admBind('btn-adm-map-roof', () => {
    setActiveMap('rooftop');
    syncAdminButtons();
    showBanner('MAP: NEON ROOFTOP', 1.4);
  });

  // =========================================================
  // INPUT LISTENERS
  // =========================================================
  window.addEventListener('keydown', e => {
    if ((e.code === 'Backquote' || e.key === '`') && !e.repeat) {
      e.preventDefault();
      if (adminState.open) closeAdminPanel();
      else openAdminPanel();
      return;
    }
    if (adminState.open) {
      if (e.code === 'Escape') { e.preventDefault(); closeAdminPanel(); }
      return;
    }

    keys[e.code] = true;

    if (gameState === 'levelup') {
      if (e.code === 'Digit1') selectUpgrade(0);
      if (e.code === 'Digit2') selectUpgrade(1);
      if (e.code === 'Digit3') selectUpgrade(2);
      return;
    }

    if (gameState !== 'playing') return;

    if (e.code === 'KeyR' && selectedClass !== 'samurai') startReload();
    if (e.code === 'Digit1') switchWeapon('rifle');
    if (e.code === 'Digit2') switchWeapon('shotgun');
    if (e.code === 'Digit3') switchWeapon('railgun');
    if (e.code === 'Digit4') switchWeapon('grenade');
    if (e.code === 'KeyV' && !e.repeat) {
      player.inspectTimer = 1.15;
      SFX.pickup();
    }
    if (e.code === 'KeyE' && !e.repeat) triggerAirDash();
    if (e.code === 'KeyQ' && !e.repeat) triggerBulletTime();
    if (e.code === 'KeyF' && !e.repeat) triggerParry();
    if (e.code === 'KeyG' && !e.repeat && supplyPod) {
      const dist = Math.hypot(player.pos.x - supplyPod.pos.x, player.pos.z - supplyPod.pos.z);
      if (dist <= 4.8) openSupplyPod();
    }
    if (e.code === 'KeyT' && !e.repeat && gameMode === 'practice') {
      resetPracticeTargets();
      showBanner('PRACTICE TARGETS RESET', 1.2);
    }
    if (e.code === 'KeyM') {
      sfxEnabled = !sfxEnabled;
      audioBadge.textContent = sfxEnabled ? '[M] SFX: ON' : '[M] SFX: OFF';
    }
    // Trigger fast, long slide (Shift + W + C) or buffer it mid-air for instant B-Hop landing slide!
    if (e.code === 'KeyC' && !e.repeat) {
      const sprintHeld = keys['ShiftLeft'] || keys['ShiftRight'];
      const forwardHeld = keys['KeyW'] || keys['ArrowUp'];
      if (sprintHeld && forwardHeld && !player.ads) {
        if (player.onGround && !player.sliding && player.slideCooldown <= 0) {
          executePlayerSlide();
        } else if (!player.onGround) {
          player.slideBufferTimer = 0.18;
        }
      }
    }

    // Buffer Space jump for snappy ground takeoff & handle Wall Jump mid-air
    if (e.code === 'Space' && !e.repeat) {
      player.jumpBufferTimer = 0.13;
      if (!player.onGround && player.coyoteTimer <= 0 && player.wallJumpCooldown <= 0) {
        const rightVec = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
        const fwdVec = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        const feetY = player.pos.y - PLAYER_EYE_HEIGHT;
        const nearWall = player.wallRunning
          ? { side: player.wallSide, normal: player.wallNormal.clone(), wallId: player.lastWallId }
          : findNearbyWall(player.pos, feetY, rightVec);
        if (nearWall) {
          player.wallRunning = false;
          player.wallSide = 0;
          player.wallRunTimer = 0;
          player.wallJumpCooldown = 0.18;
          player.jumpBufferTimer = 0;
          player.lastWallId = nearWall.wallId;
          player.vel.y = BASE_JUMP_SPEED * mods.jumpMult * 1.10;
          player.horizVel.addScaledVector(nearWall.normal, 7.6).addScaledVector(fwdVec, 2.6);
          player.airVel.copy(nearWall.normal).multiplyScalar(2.4);
          player.momentumBonus = Math.min(MAX_MOMENTUM_BONUS, Math.max(player.momentumBonus + 1.6, 2.6));
          player.momentumTimer = 1.1;
          SFX.wallJump();
        }
      }
    }
  });

  window.addEventListener('keyup', e => {
    keys[e.code] = false;
  });

  window.addEventListener('mousemove', e => {
    if (gameState !== 'playing' || document.pointerLockElement !== renderer.domElement) return;
    // Reject sporadic OS pointer-lock wake spikes
    if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return;
    const sens = (player.ads ? 0.0014 : 0.0022) * userSettings.sensitivity;
    player.yaw -= e.movementX * sens;
    player.pitch -= e.movementY * sens;
    const maxPitch = Math.PI / 2 - 0.06;
    player.pitch = Math.max(-maxPitch, Math.min(maxPitch, player.pitch));
    // Immediate zero-latency camera sync before next frame
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;
  });

  window.addEventListener('mousedown', e => {
    if (gameState !== 'playing') return;
    if (document.pointerLockElement !== renderer.domElement) {
      requestPointerLock();
      return;
    }
    if (e.button === 0) {
      mouseDownLeft = true;
      fireWeapon();
    } else if (e.button === 2) {
      if (selectedClass === 'samurai') {
        triggerParry();
      } else {
        player.ads = true;
        crosshair.classList.add('ads');
      }
    }
  });

  window.addEventListener('mouseup', e => {
    if (e.button === 0) mouseDownLeft = false;
    if (e.button === 2) {
      player.ads = false;
      crosshair.classList.remove('ads');
    }
  });

  window.addEventListener('contextmenu', e => e.preventDefault());

  // Class & Challenge Mode Selectors
  if (classSelectorEl) {
    classSelectorEl.querySelectorAll('.class-card').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedClass = btn.dataset.class || 'soldier';
        classSelectorEl.querySelectorAll('.class-card').forEach(b => b.classList.toggle('active', b === btn));
      });
    });
  }
  if (challengeSelectorEl) {
    challengeSelectorEl.querySelectorAll('.challenge-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedChallenge = btn.dataset.challenge || 'standard';
        challengeSelectorEl.querySelectorAll('.challenge-btn').forEach(b => b.classList.toggle('active', b === btn));
      });
    });
  }

  btnPlay.addEventListener('click', () => startNewGame('roguelike'));
  if (btnPractice) btnPractice.addEventListener('click', () => startNewGame('practice'));
  btnRetry.addEventListener('click', () => startNewGame(gameMode));
  btnRestartPause.addEventListener('click', () => startNewGame(gameMode));
  if (btnMenuPause) btnMenuPause.addEventListener('click', returnToMenu);
  if (btnMenuGo) btnMenuGo.addEventListener('click', returnToMenu);
  btnResume.addEventListener('click', () => {
    pauseOverlay.classList.add('hidden');
    gameState = 'playing';
    requestPointerLock();
  });

  if (btnArmory) {
    btnArmory.addEventListener('click', () => {
      renderArmory();
      menuOverlay.classList.add('hidden');
      if (armoryOverlay) armoryOverlay.classList.remove('hidden');
    });
  }
  if (btnArmoryClose) {
    btnArmoryClose.addEventListener('click', () => {
      if (armoryOverlay) armoryOverlay.classList.add('hidden');
      menuOverlay.classList.remove('hidden');
    });
  }
  if (btnAchievementsMenu) {
    btnAchievementsMenu.addEventListener('click', () => {
      renderAchievements();
      menuOverlay.classList.add('hidden');
      if (achievementsOverlay) achievementsOverlay.classList.remove('hidden');
    });
  }
  if (btnAchievementsClose) {
    btnAchievementsClose.addEventListener('click', () => {
      if (achievementsOverlay) achievementsOverlay.classList.add('hidden');
      menuOverlay.classList.remove('hidden');
    });
  }
  if (btnSupplyHeal) {
    btnSupplyHeal.addEventListener('click', () => {
      if (score < 150 || player.hp >= player.maxHp) return;
      score -= 150;
      player.hp = player.maxHp;
      healFlashTimer = 0.28;
      SFX.pickup();
      addKillFeed('📦 SUPPLY POD: FULL HEAL!', 'upgrade');
      updateHUD();
      closeSupplyPod(false);
    });
  }
  if (btnSupplyOverclock) {
    btnSupplyOverclock.addEventListener('click', () => {
      if (score < 250) return;
      score -= 250;
      player.overclockWaves = Math.max(player.overclockWaves, 2);
      SFX.buffOrb();
      addKillFeed('⚡ SUPPLY POD: WEAPON OVERCLOCK (2 WAVE)!', 'upgrade');
      updateHUD();
      closeSupplyPod(false);
    });
  }
  if (btnSupplyUpgrade) {
    btnSupplyUpgrade.addEventListener('click', () => {
      if (score < 350) return;
      score -= 350;
      SFX.levelUp();
      removeSupplyPod();
      updateHUD();
      closeSupplyPod(true);
    });
  }
  if (btnSupplyClose) {
    btnSupplyClose.addEventListener('click', () => closeSupplyPod(false));
  }

  let settingsReturnTarget = 'menu';
  function openSettingsModal(from) {
    settingsReturnTarget = from;
    syncSettingsUI();
    if (from === 'menu') menuOverlay.classList.add('hidden');
    if (from === 'pause') pauseOverlay.classList.add('hidden');
    if (settingsOverlay) settingsOverlay.classList.remove('hidden');
  }
  if (btnSettingsMenu) btnSettingsMenu.addEventListener('click', () => openSettingsModal('menu'));
  if (btnSettingsPause) btnSettingsPause.addEventListener('click', () => openSettingsModal('pause'));
  if (btnSettingsClose) {
    btnSettingsClose.addEventListener('click', () => {
      saveSettings();
      if (settingsOverlay) settingsOverlay.classList.add('hidden');
      if (settingsReturnTarget === 'pause') pauseOverlay.classList.remove('hidden');
      else menuOverlay.classList.remove('hidden');
    });
  }
  if (setSensInput) {
    setSensInput.addEventListener('input', () => {
      userSettings.sensitivity = Number(setSensInput.value);
      if (setSensVal) setSensVal.textContent = `${userSettings.sensitivity.toFixed(2)}x`;
      saveSettings();
    });
  }
  if (setVolInput) {
    setVolInput.addEventListener('input', () => {
      userSettings.volume = Number(setVolInput.value) / 100;
      if (setVolVal) setVolVal.textContent = `${Math.round(userSettings.volume * 100)}%`;
      saveSettings();
    });
  }
  if (setGfxGroup) {
    setGfxGroup.querySelectorAll('.seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        userSettings.graphics = btn.dataset.gfx;
        applyGraphicsQuality();
        syncSettingsUI();
        saveSettings();
      });
    });
  }
  if (setLowPerfGroup) {
    setLowPerfGroup.querySelectorAll('.seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        userSettings.lowPerfMode = (btn.dataset.lowperf === 'on');
        applyGraphicsQuality();
        syncSettingsUI();
        saveSettings();
      });
    });
  }
  if (setCrosshairGroup) {
    setCrosshairGroup.querySelectorAll('.swatch').forEach(btn => {
      btn.addEventListener('click', () => {
        userSettings.crosshairColor = btn.dataset.color;
        applyCrosshairColor();
        syncSettingsUI();
        saveSettings();
      });
    });
  }
  if (mapSelector) {
    mapSelector.querySelectorAll('.map-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        setActiveMap(btn.dataset.map);
      });
    });
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    resizePostTargets();
  });

  // =========================================================
  // MAIN GAME LOOP
  // =========================================================
  const clock = new THREE.Clock();

  // Phantom Grappling Hook state & 3D neon tether line
  const grappleState = { active: false, anchor: new THREE.Vector3(), timer: 0 };
  const grappleLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const grappleLineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.92 });
  const grappleLine = new THREE.Line(grappleLineGeo, grappleLineMat);
  grappleLine.visible = false;
  grappleLine.frustumCulled = false;
  scene.add(grappleLine);

  function triggerGrapple() {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    raycaster.set(camera.position, dir);
    raycaster.far = 48;
    const hits = raycaster.intersectObjects(worldMeshes, false);
    if (hits.length === 0) {
      SFX.empty();
      showStyleBanner('NO GRAPPLE SURFACE!');
      return;
    }
    grappleState.active = true;
    grappleState.anchor.copy(hits[0].point);
    grappleState.timer = 0.72;
    player.dashCooldown = 3.2;
    player.onGround = false;
    grappleLine.visible = true;
    SFX.dash();
    spawnParticles(hits[0].point, 0x22d3ee, 10);
    showStyleBanner('GRAPPLE HOOK!');
    addStylePoints(12);
  }

  function updateGrapple(dt) {
    if (!grappleState.active) {
      grappleLine.visible = false;
      return;
    }
    grappleState.timer -= dt;
    const toAnchor = grappleState.anchor.clone().sub(player.pos);
    const dist = toAnchor.length();
    if (grappleState.timer <= 0 || dist < 3.0) {
      grappleState.active = false;
      grappleLine.visible = false;
      player.vel.y = Math.max(player.vel.y, 7.5);
      return;
    }
    const pull = toAnchor.normalize().multiplyScalar(32 * mods.moveSpeedMult);
    player.horizVel.set(pull.x, 0, pull.z);
    player.vel.y = pull.y + 3.2;
    player.onGround = false;
    const startPt = camera.position.clone().add(new THREE.Vector3(0, -0.25, 0));
    const posAttr = grappleLine.geometry.attributes.position;
    posAttr.setXYZ(0, startPt.x, startPt.y, startPt.z);
    posAttr.setXYZ(1, grappleState.anchor.x, grappleState.anchor.y, grappleState.anchor.z);
    posAttr.needsUpdate = true;
  }

  function triggerAirDash() {
    if (gameState !== 'playing' || player.dashCooldown > 0) return;
    if (selectedClass === 'phantom') {
      triggerGrapple();
      return;
    }
    const isSamurai = selectedClass === 'samurai';
    player.dashCooldown = isSamurai ? (selectedChallenge === 'close_quarters' ? 3.0 : 4.0) : 4.5;
    player.dashTimer = isSamurai ? 0.22 : 0.20;
    if (isSamurai) {
      player.invulnTimer = 0.34;
      player.slashAnimTimer = 0.22;
      player.slashDir = -(player.slashDir || 1);
      enemies.forEach(e => { e._iaiHit = false; });
    }
    const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const rgt = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const dir = new THREE.Vector3();
    if (keys['KeyW'] || keys['ArrowUp']) dir.add(fwd);
    if (keys['KeyS'] || keys['ArrowDown']) dir.sub(fwd);
    if (keys['KeyD'] || keys['ArrowRight']) dir.add(rgt);
    if (keys['KeyA'] || keys['ArrowLeft']) dir.sub(rgt);
    if (dir.lengthSq() < 0.01) dir.copy(fwd);
    dir.normalize();
    const dashSpeed = ((isSamurai ? 28.5 : 24.5) + player.bhopSpeedBonus * 0.5) * mods.moveSpeedMult;
    player.horizVel.copy(dir).multiplyScalar(dashSpeed);
    player.vel.y = Math.max(player.vel.y, isSamurai ? 2.4 : 3.2);
    player.momentumBonus = Math.min(MAX_MOMENTUM_BONUS, Math.max(player.momentumBonus + 1.8, 3.0));
    player.momentumTimer = Math.max(player.momentumTimer, 1.1);
    SFX.dash();
    if (isSamurai) {
      SFX.katanaSlash(true);
      spawnShockwaveRing(new THREE.Vector3(player.pos.x, Math.max(0.2, player.pos.y - 1.1), player.pos.z), 3.6, 0x38bdf8, false, 0);
      showStyleBanner('IAI BLINK SLASH!');
    } else {
      showStyleBanner('AIR DASH!');
    }
  }

  function triggerBulletTime() {
    if (gameState !== 'playing' || player.bulletTimeCooldown > 0) return;
    if (selectedClass === 'samurai') {
      player.bulletTimeCooldown = 11.0;
      player.bladeStormTimer = 4.5;
      SFX.katanaSlash(true);
      SFX.buffOrb();
      showStyleBanner('BLADE STORM! (TRIPLE SLASH + AUTO-DEFLECT)');
      addStylePoints(14);
      return;
    }
    if (selectedClass === 'phantom') {
      player.bulletTimeCooldown = 11.5;
      player.cloakTimer = 5.5;
      player.momentumBonus = Math.min(MAX_MOMENTUM_BONUS, player.momentumBonus + 3.0);
      player.momentumTimer = 5.5;
      SFX.buffOrb();
      showStyleBanner('PHANTOM CLOAK! (INVISIBLE + 2x AMBUSH CRIT)');
      addStylePoints(14);
      return;
    }
    player.bulletTimeCooldown = 10.0;
    player.bulletTimeTimer = 2.6;
    SFX.bulletTime();
    showStyleBanner('BULLET TIME');
  }

  function updateSkillsHUD() {
    const isSamurai = selectedClass === 'samurai';
    const isPhantom = selectedClass === 'phantom';
    if (skillDashNameEl) skillDashNameEl.textContent = isSamurai ? 'IAI BLINK' : (isPhantom ? 'GRAPPLE' : 'AIR DASH');
    if (skillBtNameEl) skillBtNameEl.textContent = isSamurai ? 'BLADE STORM' : (isPhantom ? 'CLOAK' : 'BULLET TIME');
    if (skillParryKeyEl) skillParryKeyEl.textContent = isSamurai ? 'F/R' : 'F';
    if (skillParryNameEl) skillParryNameEl.textContent = isSamurai ? 'DEFLECT' : 'PARRY';

    if (skillDashEl && skillDashCdEl) {
      const active = player.dashTimer > 0;
      const ready = player.dashCooldown <= 0;
      skillDashEl.classList.toggle('ready', ready);
      skillDashEl.classList.toggle('active', active);
      skillDashEl.classList.toggle('cooldown', !ready && !active);
      skillDashCdEl.textContent = ready ? 'READY' : `${player.dashCooldown.toFixed(1)}s`;
    }
    if (skillBtEl && skillBtCdEl) {
      const active = isSamurai ? player.bladeStormTimer > 0 : player.bulletTimeTimer > 0;
      const activeTime = isSamurai ? player.bladeStormTimer : player.bulletTimeTimer;
      const ready = player.bulletTimeCooldown <= 0 && !active;
      skillBtEl.classList.toggle('ready', ready);
      skillBtEl.classList.toggle('active', active);
      skillBtEl.classList.toggle('cooldown', !ready && !active);
      skillBtCdEl.textContent = active ? `${activeTime.toFixed(1)}s` : (ready ? 'READY' : `${player.bulletTimeCooldown.toFixed(1)}s`);
    }
    if (skillParryEl && skillParryCdEl) {
      const active = player.parryTimer > 0 || (isSamurai && player.bladeStormTimer > 0);
      const ready = player.parryCooldown <= 0 && !active;
      skillParryEl.classList.toggle('ready', ready);
      skillParryEl.classList.toggle('active', active);
      skillParryEl.classList.toggle('cooldown', !ready && !active);
      skillParryCdEl.textContent = active ? 'GUARD' : (ready ? 'READY' : `${player.parryCooldown.toFixed(1)}s`);
    }
  }

  function resetBhopStreak() {
    if (player.bhopStreak > 0 || player.bhopSpeedBonus > 0) {
      player.bhopStreak = 0;
      player.bhopSpeedBonus = 0;
      player.bhopArmed = false;
      player.bhopWindow = 0;
      // Clamp horizontal velocity back toward base speed when streak fails
      const curSpd = Math.hypot(player.horizVel.x, player.horizVel.z);
      const baseCap = 10.4 * mods.moveSpeedMult;
      if (curSpd > baseCap && !player.sliding) {
        player.horizVel.multiplyScalar(baseCap / curSpd);
      }
    } else {
      player.bhopArmed = false;
      player.bhopWindow = 0;
    }
  }

  function executePlayerSlide() {
    const buffSpeedMult = activeBuffs.overdrive ? 1.25 : 1.0;
    // If chained right from a Jump (bhopArmed) or within active B-Hop window, increment streak!
    if (player.bhopArmed || player.bhopWindow > 0) {
      player.bhopStreak = Math.min(MAX_BHOP_STREAK, player.bhopStreak + 1);
      player.bhopSpeedBonus = player.bhopStreak * BHOP_SPEED_PER_STREAK;
      player.bhopArmed = true;
      player.bhopWindow = 0.45;
      SFX.bhopChime(player.bhopStreak);
    }
    player.sliding = true;
    player.crouching = true;
    player.slideBufferTimer = 0;
    // Longer, faster slide that scales with B-Hop streak
    player.slideTimer = 0.92;
    player.momentumBonus = Math.min(MAX_MOMENTUM_BONUS, Math.max(player.momentumBonus + 1.8, 3.0));
    player.momentumTimer = 1.15;
    const curSpeed = Math.hypot(player.horizVel.x, player.horizVel.z);
    const baseSlide = 19.6 + player.bhopSpeedBonus + player.momentumBonus * 0.45;
    const targetSlideSpd = Math.max(curSpeed + 3.2, baseSlide) * mods.moveSpeedMult * buffSpeedMult;
    player.slideSpeed = Math.min((34.0 + player.bhopSpeedBonus) * mods.moveSpeedMult * buffSpeedMult, targetSlideSpd);
    player.slideDir.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)).normalize();
    player.horizVel.copy(player.slideDir).multiplyScalar(player.slideSpeed);
    SFX.slide();
  }

  function updatePlayer(dt) {
    let moveForward = 0;
    let moveRight = 0;
    if (keys['KeyW'] || keys['ArrowUp']) moveForward += 1;
    if (keys['KeyS'] || keys['ArrowDown']) moveForward -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) moveRight += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) moveRight -= 1;

    const sprintHeld = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    const crouchHeld = !!keys['KeyC'];
    if (player.slideCooldown > 0) player.slideCooldown = Math.max(0, player.slideCooldown - dt);
    if (player.slideBufferTimer > 0) player.slideBufferTimer = Math.max(0, player.slideBufferTimer - dt);
    if (player.wallJumpCooldown > 0) player.wallJumpCooldown = Math.max(0, player.wallJumpCooldown - dt);
    if (player.coyoteTimer > 0) player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    if (player.jumpBufferTimer > 0) player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
    if (player.bulletTimeCooldown > 0) player.bulletTimeCooldown = Math.max(0, player.bulletTimeCooldown - dt);
    if (player.bulletTimeTimer > 0) player.bulletTimeTimer = Math.max(0, player.bulletTimeTimer - dt);
    if (player.parryCooldown > 0) player.parryCooldown = Math.max(0, player.parryCooldown - dt);
    if (player.parryTimer > 0) player.parryTimer = Math.max(0, player.parryTimer - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.bladeStormTimer > 0) player.bladeStormTimer = Math.max(0, player.bladeStormTimer - dt);
    if (player.slashAnimTimer > 0) player.slashAnimTimer = Math.max(0, player.slashAnimTimer - dt);
    if (player.cloakTimer > 0) player.cloakTimer = Math.max(0, player.cloakTimer - dt);
    if (player.inspectTimer > 0) player.inspectTimer = Math.max(0, player.inspectTimer - dt);
    if (player.bhopStreak >= 5) unlockAchievement('bhop_master');

    // Admin Sandbox: Fly / Noclip Mode (WASD + Space up + Shift/C down)
    if (adminState.flyMode) {
      const flySpd = 24 * mods.moveSpeedMult;
      const lookFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
      const lookRgt = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
      const moveVec = new THREE.Vector3();
      if (moveForward !== 0) moveVec.addScaledVector(lookFwd, moveForward);
      if (moveRight !== 0) moveVec.addScaledVector(lookRgt, moveRight);
      if (keys['Space']) moveVec.y += 1;
      if (crouchHeld || sprintHeld) moveVec.y -= 1;
      if (moveVec.lengthSq() > 0.001) moveVec.normalize().multiplyScalar(flySpd * dt);
      player.pos.add(moveVec);
      player.pos.y = Math.max(1.2, Math.min(34, player.pos.y));
      player.vel.set(0, 0, 0);
      player.horizVel.set(0, 0, 0);
      player.onGround = false;
      camera.position.copy(player.pos);
      camera.rotation.order = 'YXZ';
      camera.rotation.y = player.yaw;
      camera.rotation.x = player.pitch;
      camera.rotation.z = 0;
      return;
    }

    // Samurai Iai Blink Slash damages enemies along dash path!
    if (selectedClass === 'samurai' && player.dashTimer > 0) {
      const iaiDmg = Math.round(95 * mods.damageMult * (activeMutator && activeMutator.id === 'glass_cannon' ? 1.75 : 1.0));
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.hp > 0 && !e._iaiHit && e.group.position.distanceTo(player.pos) <= 3.6) {
          e._iaiHit = true;
          e.hp -= iaiDmg;
          e.hitFlash = 0.16;
          showHitmarker(true);
          SFX.hit(true);
          spawnParticles(e.group.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0x38bdf8, 10);
          spawnDamageNumber(e.group.position.clone().add(new THREE.Vector3(0, 1.8, 0)), iaiDmg, 'crit');
          addStylePoints(16);
          if (gameMode === 'practice') recordPracticeDamage(iaiDmg);
          if (e.hp <= 0) killEnemy(e, true);
        }
      }
    }

    // Tighter, more realistic momentum window & quicker natural settle back to base speed
    if (player.momentumTimer > 0) {
      player.momentumTimer = Math.max(0, player.momentumTimer - dt);
      player.momentumBonus = Math.max(0, player.momentumBonus - dt * 1.45);
    } else if (player.momentumBonus > 0) {
      player.momentumBonus = Math.max(0, player.momentumBonus - dt * 7.5);
    }

    // B-Hop streak failure check: staying grounded past window, stopping forward movement, or ADS breaks streak!
    if (player.onGround && !player.sliding) {
      if (player.bhopWindow > 0) {
        player.bhopWindow = Math.max(0, player.bhopWindow - dt);
        if (player.bhopWindow <= 0) {
          resetBhopStreak();
        }
      } else if (player.bhopStreak > 0) {
        resetBhopStreak();
      }
      if ((moveForward <= 0 || player.ads) && (player.bhopStreak > 0 || player.bhopArmed)) {
        resetBhopStreak();
      }
    } else if (player.ads && player.bhopStreak > 0) {
      resetBhopStreak();
    }

    // Execute buffered mid-air Shift+Slide instantaneously on ground contact!
    if (player.slideBufferTimer > 0 && player.onGround && !player.sliding && player.slideCooldown <= 0 && sprintHeld && moveForward > 0 && !player.ads) {
      executePlayerSlide();
    }

    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const buffSpeedMult = (activeBuffs.overdrive ? 1.25 : 1.0) * (player.bladeStormTimer > 0 ? 1.35 : 1.0);

    // Update active slide (longer, faster glide with gentle friction) or normal crouch state
    if (player.sliding) {
      player.slideTimer -= dt;
      const slideDrag = Math.exp(-1.15 * dt);
      player.slideSpeed = Math.max(0, player.slideSpeed * slideDrag - 4.8 * mods.moveSpeedMult * dt);
      // Responsive carving/steering during high-speed slide
      if (moveRight !== 0) {
        player.slideDir.addScaledVector(right, moveRight * 1.45 * dt).normalize();
      }
      player.horizVel.copy(player.slideDir).multiplyScalar(player.slideSpeed);

      const minSlideCutoff = 5.4 * mods.moveSpeedMult * buffSpeedMult;
      if (player.slideTimer <= 0 || !player.onGround || player.slideSpeed <= minSlideCutoff) {
        player.sliding = false;
        player.slideCooldown = 0.18;
        player.crouching = crouchHeld;
        if (player.bhopStreak > 0) { player.bhopWindow = 0.36; }
      }
    } else {
      player.crouching = crouchHeld;
    }

    // Wall-Run detection & physics (when airborne next to a wall while holding W)
    const feetYPre = player.pos.y - PLAYER_EYE_HEIGHT;
    if (!player.onGround && !player.sliding && moveForward > 0 && player.wallJumpCooldown <= 0) {
      const wall = findNearbyWall(player.pos, feetYPre, right);
      if (wall && (player.wallRunning || wall.wallId !== player.lastWallId)) {
        if (!player.wallRunning) {
          player.wallRunning = true;
          player.wallRunTimer = 1.65;
          player.lastWallId = wall.wallId;
          player.vel.y = Math.max(player.vel.y, 1.4);
          player.momentumBonus = Math.min(MAX_MOMENTUM_BONUS, Math.max(player.momentumBonus + 1.5, 2.5));
          player.momentumTimer = Math.max(player.momentumTimer, 1.0);
        }
        player.wallSide = wall.side;
        player.wallNormal.copy(wall.normal);
        player.wallRunTimer -= dt;
        if (player.wallRunTimer <= 0) {
          player.wallRunning = false;
          player.wallSide = 0;
        }
      } else {
        player.wallRunning = false;
        player.wallSide = 0;
      }
    } else {
      player.wallRunning = false;
      player.wallSide = 0;
    }

    const isSprinting = !player.sliding && !player.crouching && sprintHeld && moveForward > 0 && !player.ads;
    const rawMoveSpeed = player.crouching ? 4.2 : (player.ads ? 4.8 : (isSprinting ? 10.4 : 7.3));
    const activeMomentum = (player.crouching && !player.sliding) ? player.momentumBonus * 0.3 : player.momentumBonus;
    const maxGroundSpeed = (rawMoveSpeed + activeMomentum + player.bhopSpeedBonus) * mods.moveSpeedMult * buffSpeedMult;

    const moveDir = new THREE.Vector3();
    moveDir.addScaledVector(forward, moveForward);
    moveDir.addScaledVector(right, moveRight);
    const isMoving = moveDir.lengthSq() > 0;
    if (isMoving) moveDir.normalize();

    // Realistic horizontal physics: ground acceleration & friction, air inertia & limited air strafe
    if (player.dashTimer > 0) {
      // Maintain explosive Air Dash momentum with minimal drag
      player.horizVel.multiplyScalar(Math.exp(-1.5 * dt));
    } else if (player.wallRunning) {
      const wallTangent = new THREE.Vector3(-player.wallNormal.z, 0, player.wallNormal.x);
      if (wallTangent.dot(forward) < 0) wallTangent.negate();
      const wallSpeed = (11.2 + player.momentumBonus + player.bhopSpeedBonus * 0.65) * mods.moveSpeedMult * buffSpeedMult;
      const targetWallVel = wallTangent.multiplyScalar(wallSpeed);
      player.horizVel.lerp(targetWallVel, Math.min(1, dt * 12));
    } else if (!player.sliding) {
      if (player.onGround) {
        // Lighter friction during active B-Hop landing window so chained hops preserve speed cleanly
        const groundFriction = player.bhopWindow > 0 ? 2.2 : (player.crouching ? 14.5 : 11.8);
        const speed = Math.hypot(player.horizVel.x, player.horizVel.z);
        if (speed > 0.001) {
          const drop = Math.max(speed, 2.2) * groundFriction * dt;
          const newSpeed = Math.max(0, speed - drop);
          player.horizVel.multiplyScalar(newSpeed / speed);
        }
        if (isMoving) {
          const targetVelX = moveDir.x * maxGroundSpeed;
          const targetVelZ = moveDir.z * maxGroundSpeed;
          const accel = Math.min(1, dt * (player.crouching ? 14 : 18));
          player.horizVel.x += (targetVelX - player.horizVel.x) * accel;
          player.horizVel.z += (targetVelZ - player.horizVel.z) * accel;
        }
      } else {
        // Airborne: preserve jump & B-Hop inertia, subtle air drag, and responsive air-strafe
        const airDrag = Math.exp(-0.28 * dt);
        player.horizVel.multiplyScalar(airDrag);
        if (isMoving) {
          const airAccel = (15.5 + player.bhopStreak * 1.4) * mods.moveSpeedMult;
          const curProj = player.horizVel.x * moveDir.x + player.horizVel.z * moveDir.z;
          const airCap = Math.max(maxGroundSpeed * 0.96, 6.5);
          const addSpeed = Math.max(0, airCap - curProj);
          const accelStep = Math.min(addSpeed, airAccel * dt);
          player.horizVel.x += moveDir.x * accelStep;
          player.horizVel.z += moveDir.z * accelStep;
        }
      }
    }

    // Apply residual wall-jump launch impulse with smooth air drag
    if (player.airVel.lengthSq() > 0.001) {
      player.horizVel.addScaledVector(player.airVel, dt * 4.0);
      const drag = Math.exp(-7.5 * dt);
      player.airVel.multiplyScalar(drag);
      if (player.airVel.lengthSq() < 0.01) player.airVel.set(0, 0, 0);
    }

    // Ground jump with coyote time, jump buffer & B-Hop Streak chaining!
    const canGroundJump = player.onGround || player.coyoteTimer > 0;
    if ((player.jumpBufferTimer > 0 || (keys['Space'] && player.onGround)) && canGroundJump) {
      if (player.sliding) {
        // Slide -> Jump: arms B-Hop and boosts forward launch speed!
        player.sliding = false;
        player.crouching = false;
        player.slideCooldown = 0.16;
        player.bhopStreak = Math.min(MAX_BHOP_STREAK, Math.max(1, player.bhopStreak + 1));
        player.bhopSpeedBonus = player.bhopStreak * BHOP_SPEED_PER_STREAK;
        player.bhopArmed = true;
        player.momentumBonus = Math.min(MAX_MOMENTUM_BONUS, player.momentumBonus + 1.0);
        player.momentumTimer = Math.max(player.momentumTimer, 1.15);
        const launchSpd = Math.max(Math.hypot(player.horizVel.x, player.horizVel.z), (14.5 + player.bhopSpeedBonus) * mods.moveSpeedMult * buffSpeedMult);
        player.horizVel.copy(forward).multiplyScalar(launchSpd);
        SFX.bhopChime(player.bhopStreak);
      } else if (sprintHeld && moveForward > 0 && !player.ads) {
        // Jump while sprinting (arms B-Hop so landing into Shift+Slide chains the streak!)
        player.bhopArmed = true;
        if (player.bhopWindow > 0 && player.bhopStreak > 0) {
          player.bhopStreak = Math.min(MAX_BHOP_STREAK, player.bhopStreak + 1);
          player.bhopSpeedBonus = player.bhopStreak * BHOP_SPEED_PER_STREAK;
          const hopSpd = Math.max(Math.hypot(player.horizVel.x, player.horizVel.z), (12.5 + player.bhopSpeedBonus) * mods.moveSpeedMult * buffSpeedMult);
          player.horizVel.copy(forward).multiplyScalar(hopSpd);
          SFX.bhopChime(player.bhopStreak);
        }
      } else {
        resetBhopStreak();
      }
      const lowGravJump = (activeMutator && activeMutator.id === 'low_gravity') ? 1.22 : 1.0;
      player.vel.y = BASE_JUMP_SPEED * mods.jumpMult * lowGravJump;
      player.onGround = false;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
    }

    // Asymmetric realistic gravity (slightly weightier fall arc, reduced on wall-run)
    if (player.wallRunning) {
      player.vel.y = Math.max(-0.55, player.vel.y - 3.8 * dt);
    } else {
      const lowGravMult = (activeMutator && activeMutator.id === 'low_gravity') ? 0.58 : 1.0;
      const g = (player.vel.y < 0 ? GRAVITY * FALL_GRAVITY_MULT : GRAVITY) * lowGravMult;
      player.vel.y -= g * dt;
    }

    // Integrate position & clip horizontal velocity naturally against walls/obstacles
    const prevX = player.pos.x;
    const prevZ = player.pos.z;
    player.pos.x += player.horizVel.x * dt;
    player.pos.z += player.horizVel.z * dt;
    player.pos.y += player.vel.y * dt;

    const feetY = player.pos.y - PLAYER_EYE_HEIGHT;
    resolveHorizontal(player.pos, PLAYER_RADIUS, feetY);

    if (dt > 0.0001) {
      const actualVx = (player.pos.x - prevX) / dt;
      const actualVz = (player.pos.z - prevZ) / dt;
      // If blocked by a wall, clip velocity and break B-Hop streak on hard collision
      if (Math.hypot(actualVx - player.horizVel.x, actualVz - player.horizVel.z) > 1.2) {
        player.horizVel.set(actualVx, 0, actualVz);
        if (Math.hypot(actualVx, actualVz) < 4.5) {
          if (player.sliding) {
            player.sliding = false;
            player.slideCooldown = 0.22;
          }
          resetBhopStreak();
        }
      }
    }

    const wasOnGround = player.onGround;
    if (!wasOnGround) {
      player.lastAirVelY = player.vel.y;
    }

    const floorY = getFloorHeightAt(player.pos.x, player.pos.z, PLAYER_RADIUS, feetY);
    if (player.pos.y <= floorY + PLAYER_EYE_HEIGHT && player.vel.y <= 0.01) {
      if (!wasOnGround) {
        if (player.lastAirVelY < -4.5) {
          const impact = Math.min(1.0, (-player.lastAirVelY - 4.5) / 14.0);
          player.landingDipVel -= 1.55 * impact;
          SFX.land(impact);

          // Meteor Landing upgrade: heavy landing unleashes AoE shockwave!
          if (mods.slam > 0 && player.lastAirVelY < -10.5) {
            const slamPos = new THREE.Vector3(player.pos.x, floorY + 0.12, player.pos.z);
            const slamRadius = 5.5 + mods.slam * 1.4;
            const slamDmg = Math.round((48 + mods.slam * 24) * mods.damageMult);
            spawnShockwaveRing(slamPos, slamRadius, 0xf97316, false, 0);
            SFX.shockwave();
            showStyleBanner('METEOR SLAM!');
            for (let ei = enemies.length - 1; ei >= 0; ei--) {
              const e = enemies[ei];
              const d = Math.hypot(e.group.position.x - slamPos.x, e.group.position.z - slamPos.z);
              if (d <= slamRadius && e.hp > 0) {
                e.hp -= slamDmg;
                e.hitFlash = 0.14;
                spawnDamageNumber(e.group.position.clone().add(new THREE.Vector3(0, 1.8, 0)), slamDmg, 'aoe');
                if (gameMode === 'practice') recordPracticeDamage(slamDmg);
                if (e.hp <= 0) killEnemy(e, false);
              }
            }
          }
        }
        // Open B-Hop landing grace window when touching down from an armed jump
        if (player.bhopArmed || player.bhopStreak > 0) {
          player.bhopWindow = 0.42;
        }
      }
      player.pos.y = floorY + PLAYER_EYE_HEIGHT;
      player.vel.y = 0;
      player.onGround = true;
      player.coyoteTimer = 0.10;
      player.wallRunning = false;
      player.wallSide = 0;
      player.lastWallId = null;
      player.airVel.multiplyScalar(0.35);
    } else {
      player.onGround = false;
    }

    // Update damped spring for landing impact dip
    const springK = 145;
    const springDamp = 18;
    const springAcc = -springK * player.landingDip - springDamp * player.landingDipVel;
    player.landingDipVel += springAcc * dt;
    player.landingDip += player.landingDipVel * dt;
    player.landingDip = Math.max(-0.22, Math.min(0.08, player.landingDip));

    // Smooth eye-height transition for standing, crouching & sliding
    const targetEye = player.sliding ? PLAYER_SLIDE_EYE : (player.crouching ? PLAYER_CROUCH_EYE : PLAYER_EYE_HEIGHT);
    player.eyeHeight += (targetEye - player.eyeHeight) * Math.min(1, dt * 14);

    // Locomotion screen shake & camera roll (wall-run tilt, sprint shake, walk shake, slide rumble)
    let targetShakeX = 0;
    let targetShakeY = 0;
    let targetShakePitch = 0;
    let targetCamRoll = 0;
    const horizSpeedNow = Math.hypot(player.horizVel.x, player.horizVel.z);

    if (player.wallRunning) {
      player.shakeTimer += dt * 16.0;
      targetShakeX = Math.cos(player.shakeTimer) * 0.022;
      targetShakeY = (Math.abs(Math.sin(player.shakeTimer)) - 0.5) * 0.055;
      targetShakePitch = Math.sin(player.shakeTimer * 2.0) * 0.0045;
      targetCamRoll = -player.wallSide * 0.19;
    } else if (player.sliding && player.onGround) {
      player.shakeTimer += dt * 28.0;
      const slideFade = Math.min(1, player.slideTimer / 0.25);
      targetShakeX = Math.sin(player.shakeTimer) * 0.013 * slideFade;
      targetShakeY = Math.cos(player.shakeTimer * 1.35) * 0.010 * slideFade;
      targetShakePitch = Math.sin(player.shakeTimer * 1.1) * 0.0025 * slideFade;
      targetCamRoll = -0.115 * slideFade;
    } else if (horizSpeedNow > 0.6 && player.onGround) {
      const adsScale = player.ads ? 0.35 : 1.0;
      const spdFactor = Math.min(1.35, horizSpeedNow / 7.5);
      if (isSprinting || player.momentumBonus > 1.4 || player.bhopStreak > 0) {
        const mBoost = 1 + Math.min(0.45, (player.momentumBonus + player.bhopSpeedBonus * 0.4) * 0.06);
        player.shakeTimer += dt * 14.0 * mBoost;
        targetShakeX = Math.cos(player.shakeTimer) * 0.038 * adsScale * spdFactor;
        targetShakeY = (Math.abs(Math.sin(player.shakeTimer)) - 0.5) * 0.090 * adsScale * spdFactor;
        targetShakePitch = Math.sin(player.shakeTimer * 2.0) * 0.0075 * adsScale;
        targetCamRoll = Math.cos(player.shakeTimer) * 0.015 * adsScale;
      } else if (player.crouching) {
        player.shakeTimer += dt * 6.5;
        targetShakeX = Math.cos(player.shakeTimer) * 0.006 * adsScale;
        targetShakeY = (Math.abs(Math.sin(player.shakeTimer)) - 0.5) * 0.014 * adsScale;
        targetShakePitch = Math.sin(player.shakeTimer * 2.0) * 0.0012 * adsScale;
        targetCamRoll = Math.cos(player.shakeTimer) * 0.0022 * adsScale;
      } else {
        player.shakeTimer += dt * 9.5;
        targetShakeX = Math.cos(player.shakeTimer) * 0.012 * adsScale * spdFactor;
        targetShakeY = (Math.abs(Math.sin(player.shakeTimer)) - 0.5) * 0.028 * adsScale * spdFactor;
        targetShakePitch = Math.sin(player.shakeTimer * 2.0) * 0.0022 * adsScale;
        targetCamRoll = Math.cos(player.shakeTimer) * 0.0044 * adsScale;
      }
    }

    const shakeLerp = Math.min(1, dt * 14);
    player.shakeOffsetX += (targetShakeX - player.shakeOffsetX) * shakeLerp;
    player.shakeOffsetY += (targetShakeY - player.shakeOffsetY) * shakeLerp;
    player.shakePitch += (targetShakePitch - player.shakePitch) * shakeLerp;
    player.camRoll += (targetCamRoll - player.camRoll) * Math.min(1, dt * 12);

    camera.position.set(
      player.pos.x + right.x * player.shakeOffsetX,
      player.pos.y + (player.eyeHeight - PLAYER_EYE_HEIGHT) + player.shakeOffsetY + player.landingDip,
      player.pos.z + right.z * player.shakeOffsetX
    );
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch + player.shakePitch + player.landingDip * 0.16;
    camera.rotation.z = player.camRoll;

    const dashFov = player.dashTimer > 0 ? 9 : 0;
    const momentumFov = player.ads ? 0 : Math.min(14, player.momentumBonus * 1.3 + player.bhopStreak * 1.5);
    const baseFov = player.ads ? 52 : (player.wallRunning ? 84 : (player.sliding ? 86 : (isSprinting ? 81 : (player.crouching ? 72 : 75))));
    const targetFov = baseFov + momentumFov + dashFov;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
    camera.updateProjectionMatrix();

    // Update Momentum / B-Hop Streak / Wall-Run HUD pill
    if (momentumHudEl) {
      if (player.wallRunning) {
        momentumHudEl.textContent = 'WALL RUN — SPACE TO WALL JUMP';
        momentumHudEl.classList.remove('hidden');
        momentumHudEl.classList.add('wallrun');
      } else if (player.bhopStreak > 0) {
        const spdPct = Math.round((player.bhopSpeedBonus / 10.4) * 100);
        momentumHudEl.textContent = `B-HOP STREAK x${player.bhopStreak}  •  +${spdPct}% SPD`;
        momentumHudEl.classList.remove('hidden', 'wallrun');
      } else if (player.momentumBonus > 0.5) {
        const pct = Math.min(100, Math.round((player.momentumBonus / MAX_MOMENTUM_BONUS) * 100));
        momentumHudEl.textContent = `MOMENTUM +${pct}% (${player.momentumTimer.toFixed(1)}s)`;
        momentumHudEl.classList.remove('hidden', 'wallrun');
      } else {
        momentumHudEl.classList.add('hidden');
      }
    }

    if (player.fireCooldown > 0) player.fireCooldown -= dt;

    if (player.reloading) {
      player.reloadTimer -= dt;
      if (player.reloadTimer <= 0) {
        player.reloading = false;
        player.ammo[player.weaponKey] = getWeaponStats(player.weaponKey).maxAmmo;
        updateHUD();
      }
    } else if (mouseDownLeft && BASE_WEAPONS[player.weaponKey].auto) {
      fireWeapon();
    }

    player.recoilOffset = Math.max(0, player.recoilOffset - dt * 0.65);
    if ((horizSpeedNow > 0.6 || player.sliding || player.wallRunning) && (player.onGround || player.wallRunning)) {
      player.bobTimer += dt * (player.sliding ? 4 : (player.wallRunning ? 15 : (isSprinting ? 14 : (player.crouching ? 6 : 9))));
    } else {
      player.bobTimer = 0;
    }

    const bobAmp = player.sliding ? 0.45 : (player.wallRunning ? 1.35 : (isSprinting ? 1.55 : (player.crouching ? 0.5 : 1.0)));
    const bobX = (horizSpeedNow > 0.6 || player.wallRunning) ? Math.cos(player.bobTimer) * 0.012 * bobAmp : 0;
    const bobY = (horizSpeedNow > 0.6 || player.wallRunning) ? Math.abs(Math.sin(player.bobTimer)) * 0.014 * bobAmp : 0;

    const targetX = player.ads ? 0.0 : (player.sliding ? 0.22 : 0.26);
    const targetY = (player.reloading ? -0.38 : (player.ads ? -0.17 : (player.sliding ? -0.27 : -0.24))) + player.landingDip * 0.25;
    const targetZ = (player.ads ? -0.28 : -0.35) + player.recoilOffset;

    weaponGroup.position.x += (targetX + bobX - weaponGroup.position.x) * Math.min(1, dt * 16);
    weaponGroup.position.y += (targetY - bobY - weaponGroup.position.y) * Math.min(1, dt * 16);
    weaponGroup.position.z += (targetZ - weaponGroup.position.z) * Math.min(1, dt * 20);
    if (player.inspectTimer > 0) {
      const p = 1 - (player.inspectTimer / 1.15);
      const spin = Math.sin(p * Math.PI);
      weaponGroup.rotation.x = spin * 0.42;
      weaponGroup.rotation.y = Math.sin(p * Math.PI * 2) * 0.58;
      weaponGroup.rotation.z = -spin * 0.52;
    } else {
      weaponGroup.rotation.x = player.reloading ? -0.55 : player.recoilOffset * 1.4;
      weaponGroup.rotation.y += (0 - weaponGroup.rotation.y) * Math.min(1, dt * 14);
      const targetWeaponRoll = player.wallRunning ? -player.wallSide * 0.18 : (player.sliding ? -0.22 : 0);
      weaponGroup.rotation.z += (targetWeaponRoll - weaponGroup.rotation.z) * Math.min(1, dt * 12);
    }

    updatePlayerBody(dt);

    // Dynamic footsteps synced to leg stride zero-crossings
    if (player.onGround && !player.sliding && horizSpeedNow > 1.2) {
      const curSin = Math.sin(player.legStridePhase);
      if ((player.lastStrideSin <= 0 && curSin > 0) || (player.lastStrideSin >= 0 && curSin < 0)) {
        SFX.footstep(isSprinting || horizSpeedNow > 9.0);
      }
      player.lastStrideSin = curSin;
    } else {
      player.lastStrideSin = 0;
    }
  }

  function updateEffects(dt) {
    if (muzzleTimer > 0) {
      muzzleTimer -= dt;
      if (muzzleTimer <= 0) {
        muzzleLight.intensity = 0;
        playerRifle.muzzle.visible = false;
        playerShotgun.muzzle.visible = false;
        playerRailgun.muzzle.visible = false;
        if (playerGrenade) playerGrenade.muzzle.visible = false;
        if (playerDualSmg) { playerDualSmg.muzzleL.visible = false; playerDualSmg.muzzleR.visible = false; }
      } else {
        // Soft quadratic fade-out so flash never snaps harshly under shadows
        const tNorm = Math.max(0, muzzleTimer / muzzleMaxTimer);
        muzzleLight.intensity = muzzlePeakIntensity * tNorm * tNorm;
        const activeMuzzle = getActivePlayerMuzzle();
        activeMuzzle.scale.setScalar(0.75 + 0.25 * tNorm);
      }
    }

    if (hitmarkerTimer > 0) {
      hitmarkerTimer -= dt;
      if (hitmarkerTimer <= 0) hitmarker.classList.remove('show');
    }

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) centerBanner.classList.add('hidden');
    }

    if (styleBannerTimer > 0) {
      styleBannerTimer -= dt;
      if (styleBannerTimer <= 0 && styleBanner) styleBanner.classList.add('hidden');
    }

    if (achievementToastTimer > 0) {
      achievementToastTimer -= dt;
      if (achievementToastTimer <= 0 && achievementToast) achievementToast.classList.add('hidden');
    }

    if (bullettimeOverlay) {
      bullettimeOverlay.style.opacity = player.bulletTimeTimer > 0
        ? String(Math.min(1, player.bulletTimeTimer / 0.35))
        : '0';
    }

    if (damageFlashTimer > 0) {
      damageFlashTimer -= dt;
      damageOverlay.style.opacity = String(Math.max(0, damageFlashTimer / 0.28));
    } else {
      damageOverlay.style.opacity = '0';
    }

    if (healFlashTimer > 0) {
      healFlashTimer -= dt;
      healOverlay.style.opacity = String(Math.max(0, healFlashTimer / 0.25));
    } else {
      healOverlay.style.opacity = '0';
    }

    for (let i = tracers.length - 1; i >= 0; i--) {
      const t = tracers[i];
      t.life -= dt;
      t.line.material.opacity = Math.max(0, t.life / t.maxLife);
      if (t.life <= 0) {
        scene.remove(t.line);
        t.line.geometry.dispose();
        tracers.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      pt.vel.y -= 14 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 2));
      if (pt.life <= 0) {
        scene.remove(pt.mesh);
        particles.splice(i, 1);
      }
    }
  }

  // =========================================================
  // DETERMINISTIC INSPECTION SHOWCASE (?cam=1..7 &fire=1)
  // =========================================================
  const SHOWCASE_CAMS = {
    1: { pos: [42, 13.5, 42], look: [0, 2.2, 0], fov: 65, weapon: false, hud: false },
    2: { pos: [-13.5, 2.2, 16.5], look: [-10, 0.85, 10], fov: 55, weapon: false, hud: false },
    3: { pos: [42, 1.75, 18], look: [56, 4.2, 18], fov: 75, weapon: true, hud: true },
    4: { pos: [-14.5, 1.15, 12.2], look: [-4, 1.55, 8.5], fov: 65, weapon: false, hud: false },
    5: { pos: [-7.5, 2.3, -5.2], look: [18, 12, 12.5], fov: 65, weapon: false, hud: false },
    6: { pos: [6.2, 3.6, 6.2], look: [0, 1.25, 0], fov: 58, weapon: false, hud: false },
    7: { pos: [-20, 1.75, 6], look: [-6, 1.65, -4], fov: 70, weapon: true, hud: true }
  };

  function setupInspectionMode() {
    const spec = SHOWCASE_CAMS[CAM_PARAM];
    if (!spec) return;

    gameState = 'inspect';
    menuOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    levelupOverlay.classList.add('hidden');
    hud.classList.toggle('hidden', !spec.hud);

    camera.fov = spec.fov;
    camera.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    camera.lookAt(spec.look[0], spec.look[1], spec.look[2]);
    camera.updateProjectionMatrix();

    weaponGroup.visible = spec.weapon;
    playerRifle.group.visible = spec.weapon;
    playerShotgun.group.visible = false;

    // Deterministic showcase enemies
    const showcaseEnemies = [
      { type: 'trooper', pos: [-6.5, 0, 8.5] },
      { type: 'rusher', pos: [-3.2, 0, 9.8] },
      { type: 'heavy', pos: [-6.5, 0, -4.0] },
      { type: 'trooper', pos: [-9.2, 0, -5.5] },
      { type: 'rusher', pos: [-4.0, 0, -6.2] },
      { type: 'trooper', pos: [8.5, 0, -6.0] }
    ];
    showcaseEnemies.forEach(se => {
      createEnemy(se.type, new THREE.Vector3(se.pos[0], se.pos[1], se.pos[2]));
    });
    // Orient enemies toward active camera and freeze HP bars facing camera
    enemies.forEach(e => {
      const dx = camera.position.x - e.group.position.x;
      const dz = camera.position.z - e.group.position.z;
      e.group.rotation.y = Math.atan2(dx, dz);
      e.hpBg.lookAt(camera.position);
      e.hpFill.lookAt(camera.position);
    });

    if (FIRE_FREEZE) {
      if (spec.weapon) {
        playerRifle.muzzle.visible = true;
        muzzleLight.intensity = isFxOn(11) ? 7.8 : 3.5;
      }

      enemies.forEach((e, idx) => {
        e.muzzleMesh.visible = true;
        const mPos = new THREE.Vector3();
        e.muzzleMesh.getWorldPosition(mPos);
        const tracerTarget = idx % 2 === 0
          ? new THREE.Vector3(camera.position.x + (idx - 1) * 0.8, camera.position.y - 0.35, camera.position.z)
          : new THREE.Vector3(-10, 1.15, 10);
        spawnTracer(mPos, tracerTarget, idx % 2 === 0 ? 0xf43f5e : 0xfef08a);

        const dir = tracerTarget.clone().sub(mPos).normalize();
        const projMat = new THREE.MeshBasicMaterial({ color: e.weaponType === 'shotgun' ? 0xfb923c : 0xf43f5e });
        if (isFxOn(11)) projMat.color.multiplyScalar(3.8);
        const projMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 8),
          projMat
        );
        projMesh.position.copy(mPos).addScaledVector(dir, 2.2);
        scene.add(projMesh);
      });

      if (spec.weapon) {
        const pMuzzle = new THREE.Vector3();
        playerRifle.muzzle.getWorldPosition(pMuzzle);
        spawnTracer(pMuzzle, new THREE.Vector3(spec.look[0], spec.look[1], spec.look[2]), 0xfef08a);
      }

      const orbCoords = [
        [-8.2, 0.72, 9.2],
        [-7.1, 0.72, 7.6],
        [-5.2, 0.72, -3.2],
        [-8.0, 0.72, -3.8],
        [-11.8, 0.72, 12.2],
        [4.5, 0.72, 3.0]
      ];
      orbCoords.forEach(([ox, oy, oz]) => {
        const mesh = new THREE.Mesh(expOrbGeo, expOrbMat);
        mesh.position.set(ox, oy, oz);
        scene.add(mesh);
        const shadow = createContactShadowMesh(0.42, 0.68);
        if (shadow) {
          shadow.position.set(ox, 0.015, oz);
          scene.add(shadow);
        }
        expOrbs.push({ mesh, shadow, value: 15, velY: 0, life: 999 });
      });
    }

    if (spec.hud) {
      updateHUD();
      drawRadar();
    }
    renderFrame();
  }

  function animate() {
    requestAnimationFrame(animate);
    const rawDt = clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    if (rawDt > 0.001 && rawDt < 0.25) {
      drsAvgDt = drsAvgDt * 0.90 + rawDt * 0.10;
      drsTimer += rawDt;
      if (drsTimer > 0.65) {
        drsTimer = 0;
        if (fpsBadgeEl) {
          const fpsNow = Math.max(1, Math.round(1 / Math.max(drsAvgDt, 0.004)));
          const tierLbl = userSettings.lowPerfMode ? 'LOW-PERF' : (perfTier === 0 ? 'FULL' : (perfTier === 1 ? 'MED' : 'LOW'));
          const dc = (renderer.info && renderer.info.render) ? renderer.info.render.calls : 0;
          const trisK = (renderer.info && renderer.info.render) ? Math.round(renderer.info.render.triangles / 1000) : 0;
          fpsBadgeEl.textContent = isSoftwareWebGL
            ? `${fpsNow} FPS • CPU-WEBGL! • ${dc}dc ${trisK}kΔ`
            : `${fpsNow} FPS • ${tierLbl} • ${dc}dc ${trisK}kΔ`;
          fpsBadgeEl.style.color = isSoftwareWebGL ? '#fb7185' : (fpsNow >= 50 ? '#4ade80' : (fpsNow >= 30 ? '#fde68a' : '#fb923c'));
        }
        // Only run dynamic canvas scaling when Low Performance Mode is ON; when OFF, keep 100% full original graphics untouched!
        if (gameState !== 'inspect' && userSettings.lowPerfMode) {
          let nextDirect = directScale;
          if (drsAvgDt > 0.022 && directScale > 0.56) nextDirect = Math.max(0.56, Number((directScale - 0.08).toFixed(2)));
          else if (drsAvgDt < 0.017 && directScale < 0.92) nextDirect = Math.min(0.92, Number((directScale + 0.06).toFixed(2)));
          if (nextDirect !== directScale) {
            directScale = nextDirect;
            renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0) * directScale);
            renderer.setSize(window.innerWidth, window.innerHeight);
          }
        }
      }
    }

    if (gameState === 'inspect') {
      playerLegsRig.visible = false;
      renderFrame();
      return;
    }

    waterTime += dt;

    if (gameState === 'playing') {
      if (hitStopTimer > 0) {
        hitStopTimer -= dt;
        renderFrame();
        return;
      }
      if (finalKillSlowMoTimer > 0) finalKillSlowMoTimer = Math.max(0, finalKillSlowMoTimer - dt);
      const worldScale = finalKillSlowMoTimer > 0
        ? 0.25
        : (adminState.slowMo ? 0.35 : (player.bulletTimeTimer > 0 ? 0.32 : 1.0));
      const worldDt = dt * worldScale;

      updatePlayer(dt);
      updateGrapple(dt);
      updateGrenades(worldDt);
      updateRooftopRain(dt);
      updateSlashWaves(dt);
      updateJumpPads(dt);
      const enemyDt = worldDt * (activeMutator && activeMutator.id === 'blood_moon' ? 1.22 : 1.0);
      updateEnemies(enemyDt);
      updateProjectiles(worldDt);
      updateBarrelsAndPoison(worldDt);
      updateExpOrbs(dt);
      updateParkourOrbs(dt);
      updatePickups(dt);
      updateSupplyPod(dt);
      updateShockwaves(worldDt);
      updatePracticeMode(dt);
      updateStyleRank(dt);
      updateEffects(dt);
      updateDamageNumbers(dt);
      updateSkillsHUD();
      if (renderFrameIdx % 3 === 0) drawRadar();

      if (gameMode === 'roguelike' && waveTransitionTimer > 0) {
        waveTransitionTimer -= dt;
        if (waveTransitionTimer <= 0) {
          wave++;
          spawnWave(wave);
        }
      }
    } else if (gameState === 'menu') {
      playerLegsRig.visible = false;
      const t = performance.now() * 0.00022;
      camera.position.set(Math.cos(t) * 34, 11, Math.sin(t) * 34);
      camera.lookAt(0, 2.5, 0);
    }

    renderFrame();
  }

  applyCrosshairColor();
  applyGraphicsQuality();
  syncSettingsUI();
  renderArmory();
  renderAchievements();

  if (INSPECT_MODE) {
    setupInspectionMode();
  }
  animate();
})();
