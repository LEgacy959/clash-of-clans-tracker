(() => {
  'use strict';

  const STORE_KEY = 'flaggenfieber-save-v1';
  const REGION_CODES = {
    Afrika: 'DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW'.split(' '),
    Asien: 'AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TJ TH TL TR TM AE UZ VN YE'.split(' '),
    Europa: 'AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT MD MC ME MK NL NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA'.split(' '),
    Nordamerika: 'AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US'.split(' '),
    Südamerika: 'AR BO BR CL CO EC GY PY PE SR UY VE'.split(' '),
    Ozeanien: 'AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU'.split(' ')
  };

  const COUNTRY_OVERRIDES = {
    CD: { name: 'Demokratische Republik Kongo', aliases: ['Kongo-Kinshasa', 'DR Kongo', 'Demokratische Republik Congo'] },
    CG: { name: 'Republik Kongo', aliases: ['Kongo-Brazzaville', 'Kongo'] },
    CI: { name: 'Elfenbeinküste', aliases: ['Côte d’Ivoire', 'Cote d Ivoire', 'Ivory Coast'] },
    CZ: { name: 'Tschechien', aliases: ['Tschechische Republik'] },
    GB: { name: 'Vereinigtes Königreich', aliases: ['Großbritannien', 'Grossbritannien', 'England', 'United Kingdom', 'UK'] },
    KR: { name: 'Südkorea', aliases: ['Republik Korea', 'South Korea', 'Korea'] },
    KP: { name: 'Nordkorea', aliases: ['Demokratische Volksrepublik Korea', 'North Korea'] },
    MD: { name: 'Moldau', aliases: ['Republik Moldau', 'Moldawien'] },
    MK: { name: 'Nordmazedonien', aliases: ['Mazedonien', 'North Macedonia'] },
    PS: { name: 'Palästina', aliases: ['Palästinensische Gebiete', 'Palestine'] },
    RU: { name: 'Russland', aliases: ['Russische Föderation'] },
    SZ: { name: 'Eswatini', aliases: ['Swasiland'] },
    TL: { name: 'Osttimor', aliases: ['Timor-Leste', 'East Timor'] },
    TR: { name: 'Türkei', aliases: ['Türkiye', 'Turkiye'] },
    TW: { name: 'Taiwan', aliases: ['Republik China'] },
    US: { name: 'Vereinigte Staaten', aliases: ['USA', 'Vereinigte Staaten von Amerika', 'United States'] },
    VA: { name: 'Vatikanstadt', aliases: ['Vatikan', 'Heiliger Stuhl'] },
    VN: { name: 'Vietnam', aliases: ['Viet Nam'] }
  };

  const REGION_META = [
    { name: 'Alle Flaggen', key: 'all', region: null, icon: '🌍', description: 'Die ganze Welt. Wie viele erkennst du?', color: '#a995ff', bg: 'rgba(155,131,255,.13)' },
    { name: 'Europa', key: 'europa', region: 'Europa', icon: '🏰', description: 'Von den Alpen bis zum Nordkap.', color: '#70b9ff', bg: 'rgba(112,185,255,.12)' },
    { name: 'Asien', key: 'asien', region: 'Asien', icon: '🏯', description: 'Entdecke den größten Kontinent.', color: '#ff9eae', bg: 'rgba(255,116,130,.12)' },
    { name: 'Afrika', key: 'afrika', region: 'Afrika', icon: '🦁', description: 'Farben und Vielfalt eines Kontinents.', color: '#ffbb72', bg: 'rgba(255,178,103,.12)' },
    { name: 'Nordamerika', key: 'nordamerika', region: 'Nordamerika', icon: '🗽', description: 'Von Kanada bis zur Karibik.', color: '#62ddb0', bg: 'rgba(99,221,176,.12)' },
    { name: 'Südamerika', key: 'suedamerika', region: 'Südamerika', icon: '🌴', description: 'Auf Entdeckungsreise im Süden.', color: '#9be275', bg: 'rgba(155,226,117,.12)' },
    { name: 'Ozeanien', key: 'ozeanien', region: 'Ozeanien', icon: '🪸', description: 'Inseln und Flaggen im Pazifik.', color: '#68d7e8', bg: 'rgba(104,215,232,.12)' }
  ];

  const countries = createCountries();
  const countryByCode = new Map(countries.map(country => [country.code, country]));
  const state = {
    preferences: { sound: false, motion: true, choices: false, difficulty: 'medium' },
    stats: emptyStats(),
    round: null,
    timerInterval: null,
    toastTimeout: null
  };

  const $ = id => document.getElementById(id);
  const elements = {
    home: $('homeScreen'),
    game: $('gameScreen'),
    modeGrid: $('modeGrid'),
    answerForm: $('answerForm'),
    answerInput: $('answerInput'),
    answerLabel: $('answerLabel'),
    answerHint: $('answerHint'),
    choiceGrid: $('choiceGrid'),
    feedback: $('feedback'),
    continueButton: $('continueButton'),
    questionArea: $('questionArea'),
    resultArea: $('resultArea'),
    flagImage: $('flagImage'),
    flagFallback: $('flagFallback'),
    progressBar: document.querySelector('.progress-track'),
    toast: $('toast')
  };

  function createCountries() {
    const displayNames = new Intl.DisplayNames(['de'], { type: 'region' });
    const all = [];
    for (const [region, codes] of Object.entries(REGION_CODES)) {
      for (const code of codes) {
        const override = COUNTRY_OVERRIDES[code];
        let name = override?.name;
        if (!name) {
          try { name = displayNames.of(code); } catch { name = code; }
        }
        all.push({
          code,
          name: name || code,
          region,
          aliases: override?.aliases || [],
          emoji: String.fromCodePoint(...[...code].map(char => char.charCodeAt(0) + 127397))
        });
      }
    }
    return all;
  }

  function emptyStats() {
    return { totalScore: 0, correct: 0, answers: 0, rounds: 0, bestScore: 0, bestStreak: 0, modeBest: {}, seen: {}, missed: [] };
  }

  function loadSavedData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      if (saved && typeof saved === 'object') {
        if (saved.preferences && typeof saved.preferences === 'object') {
          state.preferences = { ...state.preferences, ...saved.preferences };
        }
        if (saved.stats && typeof saved.stats === 'object') {
          state.stats = { ...emptyStats(), ...saved.stats };
          if (!state.stats.modeBest || typeof state.stats.modeBest !== 'object') state.stats.modeBest = {};
          if (!state.stats.seen || typeof state.stats.seen !== 'object') state.stats.seen = {};
          if (!Array.isArray(state.stats.missed)) state.stats.missed = [];
          state.stats.missed = state.stats.missed.filter(code => countryByCode.has(code));
        }
      }
    } catch {
      try { localStorage.removeItem(STORE_KEY); } catch { /* Storage can be disabled. */ }
    }
    state.preferences.difficulty = ['easy', 'medium', 'hard'].includes(state.preferences.difficulty)
      ? state.preferences.difficulty
      : 'medium';
  }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ preferences: state.preferences, stats: state.stats }));
    } catch {
      showToast('Dein Browser kann den Fortschritt gerade nicht speichern.');
    }
  }

  function normalize(value) {
    return String(value || '')
      .trim()
      .toLocaleLowerCase('de')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]/g, '');
  }

  function isCorrectAnswer(answer, country) {
    const candidate = normalize(answer);
    return [country.name, country.code, ...country.aliases].some(value => normalize(value) === candidate);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function shuffled(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function seededShuffle(items, seed) {
    let value = seed || 1;
    const random = () => {
      value = (value * 16807) % 2147483647;
      return (value - 1) / 2147483646;
    };
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function createModeCard(mode, count) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'mode-card';
    card.style.setProperty('--mode-color', mode.color || '#b6a5ff');
    card.style.setProperty('--mode-bg', mode.bg || 'rgba(155,131,255,.12)');
    card.style.setProperty('--mode-glow', mode.glow || 'rgba(155,131,255,.13)');
    card.innerHTML = `<span class="mode-top"><span class="mode-icon" aria-hidden="true">${mode.icon}</span><span class="mode-count">${count}</span></span><h3>${escapeHtml(mode.name)}</h3><p>${escapeHtml(mode.description)}</p><span class="mode-arrow" aria-hidden="true">→</span>`;
    card.addEventListener('click', () => startMode(mode.key));
    return card;
  }

  function renderHome() {
    $('headerPlayed').textContent = `${state.stats.rounds} ${state.stats.rounds === 1 ? 'Runde' : 'Runden'} gespielt`;
    $('totalScore').textContent = state.stats.totalScore.toLocaleString('de-DE');
    $('totalCorrect').textContent = state.stats.correct.toLocaleString('de-DE');
    $('bestScore').innerHTML = `${state.stats.bestScore.toLocaleString('de-DE')} <small>PKT</small>`;
    $('countriesSeen').innerHTML = `${Object.keys(state.stats.seen).length} <small>/ ${countries.length}</small>`;
    $('difficultySelect').value = state.preferences.difficulty;

    elements.modeGrid.replaceChildren();
    for (const mode of REGION_META) {
      const count = mode.region ? REGION_CODES[mode.region].length : countries.length;
      elements.modeGrid.append(createModeCard({ ...mode, description: `${mode.description} ${count} Flaggen.` }, `${count} Flaggen`));
    }
    const specialModes = [
      { key: 'endless', name: 'Endlos', icon: '∞', description: 'Eine falsche Antwort und die Runde ist vorbei.', count: 'bis zum Fehler', color: '#bd9fff', bg: 'rgba(155,131,255,.14)' },
      { key: 'time', name: 'Zeitmodus', icon: '◷', description: '60 Sekunden. Sammle so viele Punkte wie möglich.', count: '60 Sekunden', color: '#ffb267', bg: 'rgba(255,178,103,.12)' },
      { key: 'ten', name: '10 Fragen', icon: '✦', description: 'Eine kurze Runde mit zehn zufälligen Flaggen.', count: '10 Fragen', color: '#63ddb0', bg: 'rgba(99,221,176,.12)' },
      { key: 'learning', name: 'Lernmodus', icon: '↻', description: 'Übe Länder, die du zuvor falsch beantwortet hast.', count: `${state.stats.missed.length} zum Üben`, color: '#70b9ff', bg: 'rgba(112,185,255,.12)' }
    ];
    for (const mode of specialModes) {
      const card = createModeCard(mode, mode.count);
      if (mode.key === 'learning' && state.stats.missed.length === 0) card.classList.add('mode-unavailable');
      elements.modeGrid.append(card);
    }
    renderRecentCountries();
  }

  function renderRecentCountries() {
    const recent = Object.entries(state.stats.seen)
      .filter(([code]) => countryByCode.has(code))
      .sort((a, b) => b[1].lastSeen - a[1].lastSeen)
      .slice(0, 7);
    $('recentCount').textContent = `${Object.keys(state.stats.seen).length} ${Object.keys(state.stats.seen).length === 1 ? 'Land' : 'Länder'}`;
    const recentEl = $('recentCountries');
    recentEl.replaceChildren();
    if (!recent.length) {
      const note = document.createElement('span');
      note.className = 'empty-note';
      note.textContent = 'Deine entdeckten Länder erscheinen hier.';
      recentEl.append(note);
      return;
    }
    for (const [code] of recent) {
      const country = countryByCode.get(code);
      const item = document.createElement('span');
      item.className = 'recent-country';
      item.title = country.name;
      item.setAttribute('aria-label', country.name);
      item.textContent = country.emoji;
      recentEl.append(item);
    }
  }

  function buildPool(modeKey) {
    const mode = REGION_META.find(item => item.key === modeKey);
    if (mode) {
      const pool = mode.region ? countries.filter(country => country.region === mode.region) : countries;
      return { title: mode.name, pool: shuffled(pool), kind: 'standard' };
    }
    if (modeKey === 'endless') return { title: 'Endlos', pool: shuffled(countries), kind: 'endless' };
    if (modeKey === 'time') return { title: 'Zeitmodus', pool: shuffled(countries), kind: 'time' };
    if (modeKey === 'ten') return { title: '10 Fragen', pool: shuffled(countries).slice(0, 10), kind: 'ten' };
    if (modeKey === 'daily') {
      const dateSeed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''));
      return { title: 'Tägliches Quiz', pool: seededShuffle(countries, dateSeed).slice(0, 10), kind: 'daily' };
    }
    if (modeKey === 'learning') {
      const missed = state.stats.missed.map(code => countryByCode.get(code)).filter(Boolean);
      return { title: 'Lernmodus', pool: shuffled(missed), kind: 'learning' };
    }
    return { title: 'Alle Flaggen', pool: shuffled(countries), kind: 'standard' };
  }

  function startMode(modeKey) {
    if (modeKey === 'learning' && state.stats.missed.length === 0) {
      showToast('Noch keine falschen Antworten zum Üben – starte zuerst eine Runde!');
      return;
    }
    stopTimer();
    const setup = buildPool(modeKey);
    if (!setup.pool.length) {
      showToast('Für diesen Modus sind gerade keine Fragen verfügbar.');
      return;
    }
    state.round = {
      modeKey,
      title: setup.title,
      kind: setup.kind,
      pool: setup.pool,
      index: -1,
      score: 0,
      correct: 0,
      answered: 0,
      streak: 0,
      bestStreak: 0,
      locked: false,
      gameOver: false,
      saved: false,
      timeLeft: 60,
      difficulty: state.preferences.difficulty
    };
    elements.home.classList.add('hidden');
    elements.game.classList.remove('hidden');
    $('timerBadge').classList.toggle('hidden', setup.kind !== 'time');
    $('difficultyLabel').textContent = difficultyName(state.round.difficulty);
    $('modeName').textContent = setup.title;
    elements.questionArea.classList.remove('hidden');
    elements.resultArea.classList.add('hidden');
    if (setup.kind === 'time') startTimer();
    loadNextQuestion();
  }

  function difficultyName(difficulty) {
    return { easy: 'Entspannt', medium: 'Knifflig', hard: 'Experte' }[difficulty] || 'Knifflig';
  }

  function startTimer() {
    updateTimerDisplay();
    state.timerInterval = window.setInterval(() => {
      if (!state.round || state.round.saved) return;
      state.round.timeLeft -= 1;
      updateTimerDisplay();
      if (state.round.timeLeft <= 0) finishRound('time');
    }, 1000);
  }

  function stopTimer() {
    if (state.timerInterval !== null) window.clearInterval(state.timerInterval);
    state.timerInterval = null;
  }

  function updateTimerDisplay() {
    if (!state.round) return;
    $('timerValue').textContent = String(Math.max(0, state.round.timeLeft));
    $('timerBadge').classList.toggle('urgent', state.round.timeLeft <= 10);
  }

  function loadNextQuestion() {
    const round = state.round;
    if (!round || round.gameOver) return;
    const nextIndex = round.index + 1;
    if (nextIndex >= round.pool.length) {
      finishRound(round.kind === 'endless' ? 'cleared' : 'complete');
      return;
    }
    round.index = nextIndex;
    round.current = round.pool[round.index];
    round.locked = false;
    $('roundLabel').textContent = round.title.toLocaleUpperCase('de');
    $('progressLabel').textContent = round.kind === 'endless' || round.kind === 'time'
      ? `${round.index + 1} / ∞`
      : `${round.index + 1} / ${round.pool.length}`;
    const progress = round.kind === 'endless' || round.kind === 'time'
      ? Math.min(100, (round.index / countries.length) * 100)
      : (round.index / round.pool.length) * 100;
    elements.progressBar.setAttribute('aria-valuenow', String(Math.round(progress)));
    $('progressFill').style.width = `${progress}%`;
    $('questionEyebrow').textContent = round.kind === 'endless' ? `FLAGGE ${round.index + 1}` : `FRAGE ${round.index + 1}`;
    $('roundScore').textContent = round.score.toLocaleString('de-DE');
    $('streakText').textContent = round.streak > 1
      ? `🔥 ${round.streak}er-Streak! Bleib im Lauf für Bonuspunkte.`
      : 'Jede richtige Antwort bringt dich näher an deinen Bestwert.';
    elements.feedback.className = 'feedback hidden';
    elements.feedback.textContent = '';
    elements.continueButton.classList.add('hidden');
    elements.answerInput.value = '';
    elements.answerInput.disabled = false;
    $('submitButton').disabled = false;
    $('flagFallback').classList.add('hidden');
    elements.flagImage.classList.remove('hidden');
    elements.flagImage.alt = `Flagge von ${round.current.name}`;
    elements.flagImage.src = `https://flagcdn.com/w640/${round.current.code.toLowerCase()}.png`;
    elements.flagFallback.textContent = round.current.emoji;
    renderAnswerOptions(round.current);
    elements.answerInput.focus({ preventScroll: true });
  }

  function renderAnswerOptions(correctCountry) {
    const round = state.round;
    const available = (round.pool.length >= 4 ? round.pool : countries).filter(country => country.code !== correctCountry.code);
    const distractors = shuffled(available).slice(0, 3);
    const choices = shuffled([correctCountry, ...distractors]);
    $('countrySuggestions').replaceChildren();
    for (const country of round.pool) {
      const option = document.createElement('option');
      option.value = country.name;
      $('countrySuggestions').append(option);
    }
    elements.answerForm.classList.toggle('hidden', state.preferences.choices);
    elements.choiceGrid.classList.toggle('hidden', !state.preferences.choices);
    elements.answerInput.required = !state.preferences.choices;
    elements.answerLabel.textContent = 'Deine Antwort';
    elements.choiceGrid.replaceChildren();
    if (state.preferences.choices) {
      for (const country of choices) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'choice-button';
        button.textContent = country.name;
        button.addEventListener('click', () => handleAnswer(country.name, button));
        elements.choiceGrid.append(button);
      }
    }
  }

  function handleAnswer(answer, selectedButton = null) {
    const round = state.round;
    if (!round || round.locked || round.saved) return;
    if (!String(answer).trim()) {
      showToast('Gib zuerst einen Ländernamen ein.');
      elements.answerInput.focus();
      return;
    }
    round.locked = true;
    round.answered += 1;
    const country = round.current;
    const correct = isCorrectAnswer(answer, country);
    if (correct) {
      round.correct += 1;
      round.streak += 1;
      round.bestStreak = Math.max(round.bestStreak, round.streak);
      const multiplier = { easy: 1, medium: 1.5, hard: 2 }[round.difficulty] || 1.5;
      const earned = Math.round(100 * multiplier + Math.max(0, round.streak - 1) * 20);
      round.score += earned;
      state.stats.correct += 1;
      state.stats.seen[country.code] = {
        lastSeen: Date.now(),
        correct: (state.stats.seen[country.code]?.correct || 0) + 1
      };
      state.stats.missed = state.stats.missed.filter(code => code !== country.code);
      showFeedback(true, `Richtig! ${country.name} – +${earned} Punkte.`);
      playSound(true);
    } else {
      round.streak = 0;
      const penalty = round.kind === 'time' ? 50 : 25;
      round.score = Math.max(0, round.score - penalty);
      state.stats.seen[country.code] = {
        lastSeen: Date.now(),
        correct: state.stats.seen[country.code]?.correct || 0
      };
      if (!state.stats.missed.includes(country.code)) state.stats.missed.push(country.code);
      showFeedback(false, `Leider falsch – die richtige Antwort ist ${country.name}.`);
      playSound(false);
      if (round.kind === 'endless') round.gameOver = true;
    }
    state.stats.answers += 1;
    state.stats.bestStreak = Math.max(state.stats.bestStreak, round.bestStreak);
    $('roundScore').textContent = round.score.toLocaleString('de-DE');
    $('streakText').textContent = round.streak > 1
      ? `🔥 ${round.streak}er-Streak! Bleib im Lauf für Bonuspunkte.`
      : 'Weiter geht’s – die nächste Flagge wartet.';
    elements.answerInput.disabled = true;
    $('submitButton').disabled = true;
    elements.choiceGrid.querySelectorAll('button').forEach(button => {
      button.disabled = true;
      if (button.textContent === country.name) button.classList.add('correct');
      if (selectedButton === button && !correct) button.classList.add('wrong');
    });
    if (selectedButton && correct) selectedButton.classList.add('correct');
    save();
    renderHome();
    const lastQuestion = round.index >= round.pool.length - 1;
    elements.continueButton.textContent = round.gameOver || lastQuestion ? 'Ergebnis ansehen →' : 'Weiter →';
    elements.continueButton.classList.remove('hidden');
    if (round.kind === 'time') elements.answerInput.disabled = true;
  }

  function showFeedback(correct, text) {
    elements.feedback.className = `feedback ${correct ? 'correct' : 'wrong'}`;
    elements.feedback.textContent = text;
  }

  function continueRound() {
    const round = state.round;
    if (!round) return;
    if (round.gameOver) {
      finishRound('mistake');
      return;
    }
    if (round.kind === 'time' && round.timeLeft <= 0) {
      finishRound('time');
      return;
    }
    loadNextQuestion();
  }

  function finishRound(reason) {
    const round = state.round;
    if (!round || round.saved) return;
    round.saved = true;
    stopTimer();
    state.stats.rounds += 1;
    state.stats.totalScore += round.score;
    state.stats.bestScore = Math.max(state.stats.bestScore, round.score);
    state.stats.modeBest[round.modeKey] = Math.max(state.stats.modeBest[round.modeKey] || 0, round.score);
    save();
    elements.questionArea.classList.add('hidden');
    elements.resultArea.classList.remove('hidden');
    $('timerBadge').classList.add('hidden');
    $('finalScore').textContent = round.score.toLocaleString('de-DE');
    $('finalCorrect').textContent = `${round.correct} / ${round.answered}`;
    $('finalAccuracy').textContent = `${round.answered ? Math.round((round.correct / round.answered) * 100) : 0}%`;
    $('finalStreak').textContent = String(round.bestStreak);
    $('finalBest').textContent = (state.stats.modeBest[round.modeKey] || 0).toLocaleString('de-DE');
    $('resultTitle').textContent = round.score >= 1000 ? 'Weltklasse!' : round.score >= 500 ? 'Stark gespielt!' : 'Gut gemacht!';
    $('resultSubtitle').textContent = resultMessage(reason, round);
    renderHome();
  }

  function resultMessage(reason, round) {
    if (reason === 'mistake') return `Dein Lauf endete nach ${round.correct} richtigen Antworten. Beim nächsten Mal knackst du deinen Rekord!`;
    if (reason === 'time') return `Die Zeit ist um! Du hast ${round.correct} Flaggen richtig erkannt.`;
    if (reason === 'cleared') return `Alle ${round.pool.length} Flaggen erkannt – was für eine Reise!`;
    return `Du hast ${round.correct} von ${round.answered} Flaggen richtig erkannt.`;
  }

  function goHome() {
    stopTimer();
    state.round = null;
    elements.game.classList.add('hidden');
    elements.home.classList.remove('hidden');
    renderHome();
  }

  function playSound(correct) {
    if (!state.preferences.sound) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = correct ? 660 : 220;
      gain.gain.setValueAtTime(0.08, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.18);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.19);
      oscillator.onended = () => context.close();
    } catch { /* Audio may be unavailable or blocked by the browser. */ }
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.remove('hidden');
    window.clearTimeout(state.toastTimeout);
    state.toastTimeout = window.setTimeout(() => elements.toast.classList.add('hidden'), 3100);
  }

  function syncPreferences() {
    document.body.classList.toggle('no-motion', !state.preferences.motion);
    $('soundToggle').checked = state.preferences.sound;
    $('motionToggle').checked = state.preferences.motion;
    $('choicesToggle').checked = state.preferences.choices;
  }

  function openSettings() {
    syncPreferences();
    const dialog = $('settingsDialog');
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  elements.flagImage.addEventListener('error', () => {
    elements.flagImage.classList.add('hidden');
    elements.flagFallback.classList.remove('hidden');
  });
  elements.answerForm.addEventListener('submit', event => {
    event.preventDefault();
    handleAnswer(elements.answerInput.value);
  });
  elements.continueButton.addEventListener('click', continueRound);
  $('backButton').addEventListener('click', goHome);
  $('homeButton').addEventListener('click', goHome);
  $('playAgainButton').addEventListener('click', () => {
    if (state.round) startMode(state.round.modeKey);
  });
  $('dailyButton').addEventListener('click', () => startMode('daily'));
  $('learnButton').addEventListener('click', () => startMode('learning'));
  $('settingsButton').addEventListener('click', openSettings);
  $('difficultySelect').addEventListener('change', event => {
    state.preferences.difficulty = event.target.value;
    save();
  });
  $('soundToggle').addEventListener('change', event => {
    state.preferences.sound = event.target.checked;
    save();
  });
  $('motionToggle').addEventListener('change', event => {
    state.preferences.motion = event.target.checked;
    syncPreferences();
    save();
  });
  $('choicesToggle').addEventListener('change', event => {
    state.preferences.choices = event.target.checked;
    if (state.round && !state.round.saved && !state.round.locked) renderAnswerOptions(state.round.current);
    save();
  });
  $('settingsDialog').addEventListener('click', event => {
    if (event.target === $('settingsDialog')) $('settingsDialog').close();
  });
  $('homeLink').addEventListener('click', event => {
    event.preventDefault();
    if (!elements.game.classList.contains('hidden')) goHome();
    else window.scrollTo({ top: 0, behavior: state.preferences.motion ? 'smooth' : 'auto' });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && state.round && !state.round.saved && !$('settingsDialog').open) goHome();
  });

  loadSavedData();
  syncPreferences();
  renderHome();
})();
