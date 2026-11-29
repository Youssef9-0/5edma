const CIRCUMFERENCE = 2 * Math.PI * 74;

const state = {
  mark: 0,
  kiro: 0,
  frozen: false,
  resolved: false,
  soundEnabled: true,
  lastTickStep: { mark: 0, kiro: 0 }
};

// مؤثرات صوتية مدمجة بدون ملفات خارجية
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type, duration, delay = 0) {
  if (!state.soundEnabled) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);

  gain.gain.setValueAtTime(0.15, audioCtx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(audioCtx.currentTime + delay);
  osc.stop(audioCtx.currentTime + delay + duration);
}

function playSoundEffect(kind) {
  if (kind === 'step') {
    playTone(340, 'triangle', 0.12);
    playTone(490, 'triangle', 0.14, 0.08);
  } else if (kind === 'freeze') {
    playTone(880, 'sawtooth', 0.25, 0);
    playTone(620, 'sawtooth', 0.25, 0.22);
    playTone(920, 'sawtooth', 0.35, 0.44);
  } else if (kind === 'lose') {
    playTone(290, 'sawtooth', 0.25, 0);
    playTone(210, 'sawtooth', 0.25, 0.22);
    playTone(135, 'sawtooth', 0.5, 0.44);
  } else if (kind === 'win') {
    playTone(523.25, 'triangle', 0.18, 0);
    playTone(659.25, 'triangle', 0.18, 0.15);
    playTone(783.99, 'triangle', 0.18, 0.3);
    playTone(1046.5, 'triangle', 0.45, 0.45);
  }
}

function updateUI() {
  ['mark', 'kiro'].forEach((player) => {
    const val = state[player];
    const arc = document.getElementById(`arc-${player}`);
    const pct = document.getElementById(`percent-${player}`);
    const status = document.getElementById(`status-${player}`);
    const scaler = document.getElementById(`scaler-${player}`);
    const fireRing = document.getElementById(`fire-${player}`);
    const card = document.getElementById(`card-${player}`);
    const svg = document.getElementById(`svg-${player}`);
    const slider = document.getElementById(`slider-${player}`);

    const offset = CIRCUMFERENCE * (1 - val / 100);
    arc.style.strokeDashoffset = offset;
    pct.textContent = `${val}%`;

    const dynamicScale = 0.88 + (val / 100) * 0.32;
    scaler.style.transform = `scale(${dynamicScale.toFixed(2)})`;

    let activeColor = '#22c55e';
    if (val === 0) {
      activeColor = '#22c55e';
      arc.setAttribute('stroke', activeColor);
      status.textContent = 'هادئ';
      fireRing.style.opacity = '0';
      scaler.classList.remove('burning');
    } else if (val <= 35) {
      activeColor = '#84cc16';
      arc.setAttribute('stroke', activeColor);
      status.textContent = 'بدأ يتضايق';
      fireRing.style.opacity = '0.15';
      scaler.classList.remove('burning');
    } else if (val <= 75) {
      activeColor = '#f97316';
      arc.setAttribute('stroke', activeColor);
      status.textContent = 'بيسخن!';
      fireRing.style.opacity = '0.55';
      scaler.classList.remove('burning');
    } else {
      activeColor = '#ef4444';
      arc.setAttribute('stroke', activeColor);
      status.textContent = 'غضب شديد!';
      fireRing.style.opacity = '1';
      scaler.classList.toggle('burning', !state.resolved);
    }

    if (slider) {
      const clampedSliderVal = Math.min(99, val);
      slider.value = clampedSliderVal;
      const fillPct = (clampedSliderVal / 99) * 100;
      slider.style.background = `linear-gradient(to left, ${activeColor} ${fillPct}%, #1e293b ${fillPct}%)`;
    }

    card.classList.toggle('hot', val >= 75 && !state.resolved);

    const browL = svg.querySelector('.brow-l');
    const browR = svg.querySelector('.brow-r');
    const mouth = svg.querySelector('.char-mouth');
    const flush = svg.querySelector('.face-flush');
    const aura = svg.querySelector('.anger-aura');

    if (val >= 75) {
      browL.setAttribute('d', 'M46 53 L64 62');
      browR.setAttribute('d', 'M94 53 L76 62');
      mouth.setAttribute('d', 'M56 93 Q70 81 84 93');
      flush.setAttribute('opacity', '0.32');
      aura.setAttribute('opacity', '0.45');
    } else if (val >= 35) {
      browL.setAttribute('d', 'M47 56 L64 60');
      browR.setAttribute('d', 'M93 56 L76 60');
      mouth.setAttribute('d', 'M58 90 L82 90');
      flush.setAttribute('opacity', '0.12');
      aura.setAttribute('opacity', '0.15');
    } else {
      browL.setAttribute('d', 'M47 58 Q56 55 64 59');
      browR.setAttribute('d', 'M93 58 Q84 55 76 59');
      mouth.setAttribute('d', 'M58 88 Q70 96 82 88');
      flush.setAttribute('opacity', '0');
      aura.setAttribute('opacity', '0');
    }
  });

  if (state.resolved) return;

  const maxAnger = Math.max(state.mark, state.kiro);
  const banner = document.getElementById('stageBanner');
  const stageTitle = document.getElementById('stageTitle');
  const stageDesc = document.getElementById('stageDesc');

  if (maxAnger === 0) {
    banner.className = 'stage-banner stage-0';
    stageTitle.textContent = 'الوضع الحالي: هدوء تام (0%)';
    stageDesc.textContent = 'البداية: الأعصاب هادية والعداد عند الصفر';
    setTasoniMood('neutral', 'أهلاً يا أبطال! يلا نشوف مارك وكيرو هيتصرفوا إزاي 👀');
  } else if (maxAnger <= 35) {
    banner.className = 'stage-banner stage-1';
    stageTitle.textContent = 'المرحلة الأولى (0% - 35%): بداية المشكلة';
    stageDesc.textContent = 'وصف لبداية المشكلة وبداية ارتفاع العداد';
    setTasoniMood('surprised', 'خلي بالكم.. العداد بدأ يكبر! تفتكروا هيهدا ولا هيسخن؟ 😲');
  } else if (maxAnger <= 75) {
    banner.className = 'stage-banner stage-2';
    stageTitle.textContent = 'المرحلة الثانية (35% - 75%): المعضلة وذروة المشكلة';
    stageDesc.textContent = 'المشكلة بتكبر والعداد بيسخن بسرعة';
    setTasoniMood('scared', 'يا ساتر! العداد عمال يكبر ويسخن بسرعة! 😱');
  } else if (maxAnger < 99) {
    banner.className = 'stage-banner stage-3';
    stageTitle.textContent = 'المرحلة الثالثة (75% - 99%): نهاية الخلاف والتمهيد لاختيار الكروت';
    stageDesc.textContent = 'قربنا على 99%.. استعدوا لقرار الطلاب!';
    setTasoniMood('scared', 'قربنا على 99%! استعدوا يا أبطال عشان توقفوهم! ⚡');
  }

  if (maxAnger >= 99 && !state.frozen) {
    triggerFreeze();
  }
}

function setTasoniMood(mood, speechText) {
  const wrapper = document.getElementById('tasoniCharacter');
  const speech = document.getElementById('tasoniSpeech');
  const fx = document.getElementById('tasoniFx');

  wrapper.className = `tasoni-wrapper state-${mood}`;
  speech.textContent = speechText;

  if (mood === 'surprised') {
    fx.innerHTML = '<span class="fx-item">😲</span><span class="fx-item">❗</span>';
  } else if (mood === 'scared' || mood === 'worried') {
    fx.innerHTML = '<span class="fx-item">😱</span><span class="fx-item">⚡</span>';
  } else if (mood === 'angry') {
    fx.innerHTML = '<span class="fx-item">💢</span><span class="fx-item">💔</span>';
  } else if (mood === 'happy') {
    fx.innerHTML = '<span class="fx-item">🎉</span><span class="fx-item">❤️</span>';
  } else {
    fx.innerHTML = '';
  }
}

function setPlayerAnger(player, newValue) {
  if (state.resolved) return;

  const clamped = Math.max(0, Math.min(99, Math.round(newValue)));
  state[player] = clamped;

  if (state.mark < 99 && state.kiro < 99 && state.frozen) {
    state.frozen = false;
    document.body.classList.remove('freeze-mode');
    document.getElementById('freezeBadge').classList.add('hidden');
    document.getElementById('cardsDock').classList.add('hidden');
  }

  const tickBucket = Math.floor(clamped / 12);
  if (tickBucket !== state.lastTickStep[player]) {
    state.lastTickStep[player] = tickBucket;
    playSoundEffect('step');
  }

  updateUI();
}

// ربط شريط السحب بالماوس والسحب المباشر على الدايرة لكل لاعب
['mark', 'kiro'].forEach((player) => {
  const slider = document.getElementById(`slider-${player}`);
  if (slider) {
    slider.addEventListener('input', (e) => {
      setPlayerAnger(player, Number(e.target.value));
    });
  }

  const scaler = document.getElementById(`scaler-${player}`);
  if (scaler) {
    let dragging = false;

    const updateFromPointer = (clientX, clientY) => {
      const rect = scaler.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let deg = Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI) + 90;
      if (deg < 0) deg += 360;
      const pct = deg >= 356 ? 99 : Math.round((deg / 360) * 100);
      setPlayerAnger(player, pct);
    };

    scaler.addEventListener('pointerdown', (e) => {
      if (state.resolved) return;
      dragging = true;
      scaler.setPointerCapture(e.pointerId);
      updateFromPointer(e.clientX, e.clientY);
    });

    scaler.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromPointer(e.clientX, e.clientY);
    });

    scaler.addEventListener('pointerup', () => {
      dragging = false;
    });

    scaler.addEventListener('pointercancel', () => {
      dragging = false;
    });
  }
});

function triggerFreeze() {
  state.frozen = true;
  state.mark = 99;
  state.kiro = 99;

  document.body.classList.add('freeze-mode');
  document.getElementById('freezeBadge').classList.remove('hidden');
  document.getElementById('cardsDock').classList.remove('hidden');

  const banner = document.getElementById('stageBanner');
  banner.className = 'stage-banner stage-3';
  document.getElementById('stageTitle').textContent = 'توقف! FREEZE (99%)';
  document.getElementById('stageDesc').textContent = 'انتظاراً لقرار الطلاب واختيار الكارت';

  setTasoniMood('scared', 'ستووووب! العداد وصل 99%.. اختاروا كارت ينقذهم! 🛑');
  playSoundEffect('freeze');
  updateUI();
}

function selectCard(choice) {
  state.resolved = true;
  document.body.classList.remove('freeze-mode', 'victory-mode', 'lose-red-mode', 'lose-yellow-mode');
  document.getElementById('freezeBadge').classList.add('hidden');
  document.getElementById('cardsDock').classList.add('hidden');
  document.querySelectorAll('.slider-control').forEach((el) => el.classList.add('hidden'));

  const resultBanner = document.getElementById('resultBanner');
  const resultTitle = document.getElementById('resultTitle');
  const resultSubtitle = document.getElementById('resultSubtitle');
  resultBanner.classList.remove('hidden', 'win', 'lose', 'lose-yellow');

  if (choice === 'violence') {
    state.mark = 100;
    state.kiro = 100;
    updateUI();
    document.body.classList.add('lose-red-mode');
    resultBanner.classList.add('lose');
    resultTitle.textContent = 'GAME OVER 💥';
    resultSubtitle.textContent = 'الرد بالعنف والضرب خسّرنا اللعبة!';
    setTasoniMood('angry', 'أخص! الضرب والعنف عمرهم ما حلوا مشكلة.. كده خسرنا! 😠💔');
    playSoundEffect('lose');
  } else if (choice === 'bullying') {
    state.mark = 100;
    state.kiro = 100;
    updateUI();
    document.body.classList.add('lose-yellow-mode');
    resultBanner.classList.add('lose-yellow');
    resultTitle.textContent = 'GAME OVER 🗣️';
    resultSubtitle.textContent = 'التنمر والشتيمة جرحوا بعض وخسروا صداقتهم!';
    setTasoniMood('angry', 'لأ يا خسارة! الكلام الجارح والتنمر بيزعلوا ربنا وبيخسرونا صحابنا! 😡💢');
    playSoundEffect('lose');
  } else if (choice === 'selfcontrol') {
    state.mark = 0;
    state.kiro = 0;
    updateUI();
    document.body.classList.add('victory-mode');
    resultBanner.classList.add('win');
    resultTitle.textContent = 'VICTORY! 🏆';
    resultSubtitle.textContent = 'ضبط النفس: "اِغْضَبُوا وَلاَ تُخْطِئُوا" (أفسس ٤: ٢٦)';
    setTasoniMood('happy', 'برافوووو عليكم! ضبط النفس هو البطولة الحقيقية.. فرحتوني أوي! 🎉❤️');
    playSoundEffect('win');
  }
}

function setStagePreset(stageNum) {
  state.resolved = false;
  state.frozen = false;
  document.body.classList.remove('freeze-mode', 'victory-mode', 'lose-red-mode', 'lose-yellow-mode');
  document.getElementById('freezeBadge').classList.add('hidden');
  document.getElementById('cardsDock').classList.add('hidden');
  document.getElementById('resultBanner').classList.add('hidden');
  document.querySelectorAll('.slider-control').forEach((el) => el.classList.remove('hidden'));

  if (stageNum === 1) {
    state.mark = 35;
    state.kiro = 20;
    playSoundEffect('step');
    updateUI();
  } else if (stageNum === 2) {
    state.mark = 75;
    state.kiro = 55;
    playSoundEffect('step');
    updateUI();
  } else if (stageNum === 3) {
    triggerFreeze();
  }
}

function resetGame() {
  state.mark = 0;
  state.kiro = 0;
  state.frozen = false;
  state.resolved = false;

  document.body.classList.remove('freeze-mode', 'victory-mode', 'lose-red-mode', 'lose-yellow-mode');
  document.getElementById('freezeBadge').classList.add('hidden');
  document.getElementById('cardsDock').classList.add('hidden');
  document.getElementById('resultBanner').classList.add('hidden');
  document.querySelectorAll('.slider-control').forEach((el) => el.classList.remove('hidden'));

  updateUI();
}

document.getElementById('soundToggle').addEventListener('click', (e) => {
  state.soundEnabled = !state.soundEnabled;
  e.target.textContent = state.soundEnabled ? '🔊' : '🔇';
});

function toggleGmPanels() {
  document.querySelectorAll('.gm-panel').forEach((el) => el.classList.toggle('hidden'));
}

document.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === '1') setStagePreset(1);
  if (key === '2') setStagePreset(2);
  if (key === '3') setStagePreset(3);
  if (key === 'r') resetGame();
  if (key === 'h') toggleGmPanels();
});

updateUI();