import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import {
  COUNTRIES,
  MODES,
  REGION_CODES,
  dailyShuffle,
  shuffle,
  type Country,
  type Mode,
} from './data'

type Difficulty = 'easy' | 'medium' | 'hard'
type RoundKind = 'standard' | 'endless' | 'time' | 'ten' | 'daily' | 'learning'
type Screen = 'home' | 'game' | 'result'
type EndReason = 'complete' | 'cleared' | 'mistake' | 'time'

interface Preferences {
  sound: boolean
  motion: boolean
  choices: boolean
  difficulty: Difficulty
}

interface SavedStats {
  totalScore: number
  correct: number
  answers: number
  rounds: number
  bestScore: number
  bestStreak: number
  modeBest: Record<string, number>
  seen: Record<string, { lastSeen: number; correct: number }>
  missed: string[]
}

interface Feedback {
  correct: boolean
  text: string
}

interface Round {
  modeKey: string
  title: string
  kind: RoundKind
  pool: Country[]
  index: number
  current: Country
  options: Country[]
  score: number
  correct: number
  answered: number
  streak: number
  bestStreak: number
  locked: boolean
  gameOver: boolean
  saved: boolean
  difficulty: Difficulty
  feedback: Feedback | null
  selectedAnswer: string | null
  timeLeft: number
}

const STORAGE_KEY = 'flaggenfieber-save-v1'

const DEFAULT_PREFERENCES: Preferences = {
  sound: false,
  motion: true,
  choices: false,
  difficulty: 'medium',
}

function emptyStats(): SavedStats {
  return {
    totalScore: 0,
    correct: 0,
    answers: 0,
    rounds: 0,
    bestScore: 0,
    bestStreak: 0,
    modeBest: {},
    seen: {},
    missed: [],
  }
}

function readSavedData(): { preferences: Preferences; stats: SavedStats } {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as {
      preferences?: Partial<Preferences>
      stats?: Partial<SavedStats>
    }
    const stats = { ...emptyStats(), ...saved.stats }
    stats.modeBest = saved.stats?.modeBest || {}
    stats.seen = saved.stats?.seen || {}
    stats.missed = (saved.stats?.missed || []).filter(code =>
      COUNTRIES.some(country => country.code === code),
    )
    const difficulty = saved.preferences?.difficulty
    return {
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...saved.preferences,
        difficulty: ['easy', 'medium', 'hard'].includes(difficulty || '')
          ? difficulty as Difficulty
          : 'medium',
      },
      stats,
    }
  } catch {
    try { localStorage.removeItem(STORAGE_KEY) } catch { /* Browser storage may be disabled. */ }
    return { preferences: DEFAULT_PREFERENCES, stats: emptyStats() }
  }
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase('de')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]/g, '')
}

function isCorrect(answer: string, country: Country): boolean {
  const candidate = normalize(answer)
  return [country.name, country.code, ...country.aliases]
    .some(value => normalize(value) === candidate)
}

function makeOptions(country: Country, pool: Country[]): Country[] {
  const source = pool.length >= 4 ? pool : COUNTRIES
  return shuffle([
    country,
    ...shuffle(source.filter(option => option.code !== country.code)).slice(0, 3),
  ])
}

function displayDifficulty(difficulty: Difficulty): string {
  return { easy: 'Entspannt', medium: 'Knifflig', hard: 'Experte' }[difficulty]
}

function pointsFor(difficulty: Difficulty, streak: number): number {
  const multiplier = { easy: 1, medium: 1.5, hard: 2 }[difficulty]
  return Math.round(100 * multiplier + Math.max(0, streak - 1) * 20)
}

function countryPool(modeKey: string, stats: SavedStats): { title: string; kind: RoundKind; pool: Country[] } {
  const mode = MODES.find(item => item.key === modeKey)
  if (mode) {
    const pool = mode.region ? COUNTRIES.filter(country => country.region === mode.region) : COUNTRIES
    return { title: mode.name, kind: 'standard', pool: shuffle(pool) }
  }
  if (modeKey === 'endless') return { title: 'Endlos', kind: 'endless', pool: shuffle(COUNTRIES) }
  if (modeKey === 'time') return { title: 'Zeitmodus', kind: 'time', pool: shuffle(COUNTRIES) }
  if (modeKey === 'ten') return { title: '10 Fragen', kind: 'ten', pool: shuffle(COUNTRIES).slice(0, 10) }
  if (modeKey === 'daily') {
    const seed = Number(new Date().toISOString().slice(0, 10).replace(/-/g, ''))
    return { title: 'Tägliches Quiz', kind: 'daily', pool: dailyShuffle(COUNTRIES, seed).slice(0, 10) }
  }
  const missed = stats.missed
    .map(code => COUNTRIES.find(country => country.code === code))
    .filter((country): country is Country => Boolean(country))
  return { title: 'Lernmodus', kind: 'learning', pool: shuffle(missed) }
}

function playTone(correct: boolean): void {
  try {
    const AudioContextClass = window.AudioContext
    if (!AudioContextClass) return
    const context = new AudioContextClass()
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = correct ? 660 : 220
    gain.gain.setValueAtTime(0.08, context.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.18)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start()
    oscillator.stop(context.currentTime + 0.19)
    oscillator.onended = () => void context.close()
  } catch { /* Audio may not be available in the browser. */ }
}

function App() {
  const [savedData] = useState(readSavedData)
  const [preferences, setPreferences] = useState(savedData.preferences)
  const [stats, setStats] = useState(savedData.stats)
  const [round, setRound] = useState<Round | null>(null)
  const [screen, setScreen] = useState<Screen>('home')
  const [answer, setAnswer] = useState('')
  const [flagFailed, setFlagFailed] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [endReason, setEndReason] = useState<EndReason>('complete')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ preferences, stats }))
    } catch {
      setToast('Dein Browser kann den Fortschritt gerade nicht speichern.')
    }
  }, [preferences, stats])

  useEffect(() => {
    document.body.classList.toggle('no-motion', !preferences.motion)
    return () => document.body.classList.remove('no-motion')
  }, [preferences.motion])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(''), 3100)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    if (screen !== 'game' || round?.kind !== 'time' || round.saved || round.timeLeft === 0) return
    const timeout = window.setTimeout(() => {
      setRound(current => current?.kind === 'time' && !current.saved
        ? { ...current, timeLeft: Math.max(0, current.timeLeft - 1) }
        : current)
    }, 1000)
    return () => window.clearTimeout(timeout)
  }, [round, screen])

  useEffect(() => {
    if (screen === 'game' && round?.kind === 'time' && round.timeLeft === 0 && !round.saved) {
      finishRound('time')
    }
  }, [round, screen])

  function showToast(message: string): void {
    setToast(message)
  }

  function startMode(modeKey: string): void {
    if (modeKey === 'learning' && stats.missed.length === 0) {
      showToast('Noch keine falschen Antworten zum Üben – starte zuerst eine Runde!')
      return
    }
    const setup = countryPool(modeKey, stats)
    if (!setup.pool.length) {
      showToast('Für diesen Modus sind gerade keine Fragen verfügbar.')
      return
    }
    const current = setup.pool[0]
    setRound({
      modeKey,
      title: setup.title,
      kind: setup.kind,
      pool: setup.pool,
      index: 0,
      current,
      options: makeOptions(current, setup.pool),
      score: 0,
      correct: 0,
      answered: 0,
      streak: 0,
      bestStreak: 0,
      locked: false,
      gameOver: false,
      saved: false,
      difficulty: preferences.difficulty,
      feedback: null,
      selectedAnswer: null,
      timeLeft: 60,
    })
    setAnswer('')
    setFlagFailed(false)
    setEndReason('complete')
    setScreen('game')
  }

  function finishRound(reason: EndReason): void {
    if (!round || round.saved) return
    const completed = { ...round, saved: true }
    setRound(completed)
    setEndReason(reason)
    setScreen('result')
    setStats(previous => {
      const best = Math.max(previous.modeBest[round.modeKey] || 0, round.score)
      return {
        ...previous,
        rounds: previous.rounds + 1,
        totalScore: previous.totalScore + round.score,
        bestScore: Math.max(previous.bestScore, round.score),
        modeBest: { ...previous.modeBest, [round.modeKey]: best },
      }
    })
  }

  function submitAnswer(value = answer): void {
    if (!round || round.locked || round.saved) return
    if (!value.trim()) {
      showToast('Gib zuerst einen Ländernamen ein.')
      return
    }
    const correct = isCorrect(value, round.current)
    const streak = correct ? round.streak + 1 : 0
    const earned = correct ? pointsFor(round.difficulty, streak) : 0
    const penalty = correct ? 0 : round.kind === 'time' ? 50 : 25
    const nextScore = Math.max(0, round.score + earned - penalty)
    const feedback: Feedback = correct
      ? { correct: true, text: `Richtig! ${round.current.name} – +${earned} Punkte.` }
      : { correct: false, text: `Leider falsch – die richtige Antwort ist ${round.current.name}.` }

    setRound({
      ...round,
      score: nextScore,
      correct: round.correct + Number(correct),
      answered: round.answered + 1,
      streak,
      bestStreak: Math.max(round.bestStreak, streak),
      locked: true,
      gameOver: !correct && round.kind === 'endless',
      feedback,
      selectedAnswer: value,
    })
    setStats(previous => {
      const oldCountry = previous.seen[round.current.code]
      const seen = {
        ...previous.seen,
        [round.current.code]: {
          lastSeen: Date.now(),
          correct: (oldCountry?.correct || 0) + Number(correct),
        },
      }
      return {
        ...previous,
        correct: previous.correct + Number(correct),
        answers: previous.answers + 1,
        bestStreak: Math.max(previous.bestStreak, round.bestStreak, streak),
        seen,
        missed: correct
          ? previous.missed.filter(code => code !== round.current.code)
          : previous.missed.includes(round.current.code)
            ? previous.missed
            : [...previous.missed, round.current.code],
      }
    })
    if (preferences.sound) playTone(correct)
  }

  function continueRound(): void {
    if (!round) return
    if (round.gameOver) {
      finishRound('mistake')
      return
    }
    const nextIndex = round.index + 1
    if (nextIndex >= round.pool.length) {
      finishRound(round.kind === 'endless' ? 'cleared' : 'complete')
      return
    }
    const current = round.pool[nextIndex]
    setRound({
      ...round,
      index: nextIndex,
      current,
      options: makeOptions(current, round.pool),
      locked: false,
      feedback: null,
      selectedAnswer: null,
    })
    setAnswer('')
    setFlagFailed(false)
  }

  function goHome(): void {
    setRound(null)
    setScreen('home')
  }

  function changePreference<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
    setPreferences(previous => ({ ...previous, [key]: value }))
  }

  const recentCountries = Object.entries(stats.seen)
    .filter(([code]) => COUNTRIES.some(country => country.code === code))
    .sort((a, b) => b[1].lastSeen - a[1].lastSeen)
    .slice(0, 7)
  const discoveredCount = Object.keys(stats.seen).length
  const finalAccuracy = round?.answered ? Math.round((round.correct / round.answered) * 100) : 0
  const progress = round
    ? round.kind === 'endless' || round.kind === 'time'
      ? Math.min(100, (round.index / COUNTRIES.length) * 100)
      : (round.index / round.pool.length) * 100
    : 0

  return (
    <>
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <div className="app-shell mx-auto min-h-screen">
        <header className="topbar flex items-center justify-between">
          <a className="brand" href="#" onClick={event => { event.preventDefault(); goHome() }} aria-label="Flaggenfieber Startseite">
            <span className="brand-mark" aria-hidden="true">✦</span>
            <span>flaggen<span className="brand-accent">fieber</span></span>
          </a>
          <nav className="top-actions" aria-label="Hauptnavigation">
            <span className="nav-stat"><span className="online-dot" /> {stats.rounds} {stats.rounds === 1 ? 'Runde' : 'Runden'} gespielt</span>
            <button className="icon-button" onClick={() => setSettingsOpen(true)} type="button" aria-label="Einstellungen öffnen" title="Einstellungen">⚙</button>
          </nav>
        </header>

        {screen === 'home' && (
          <main className="screen home-screen">
            <section className="hero" aria-labelledby="welcomeTitle">
              <div className="hero-copy">
                <span className="eyebrow"><span className="eyebrow-dot" /> DEIN WELTWEITES QUIZ-ABENTEUER</span>
                <h1 id="welcomeTitle">Wie gut kennst du<br /><span>die Welt?</span></h1>
                <p>Erkenne Flaggen, sammle Punkte und entdecke Länder rund um den Globus – eine Flagge nach der anderen.</p>
                <div className="hero-meta">
                  <span><span className="meta-icon">◎</span> {COUNTRIES.length} Länder</span>
                  <span><span className="meta-icon">↗</span> Dein Tempo, deine Runde</span>
                </div>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="orbit orbit-one" /><div className="orbit orbit-two" />
                <div className="hero-globe">🌍</div>
                <span className="float-flag flag-one">🇯🇵</span><span className="float-flag flag-two">🇧🇷</span>
                <span className="float-flag flag-three">🇬🇷</span><span className="float-flag flag-four">🇿🇦</span>
                <span className="spark spark-one">✦</span><span className="spark spark-two">✧</span>
              </div>
            </section>

            <section className="quick-stats" aria-label="Deine Statistiken">
              <StatCard icon="◈" tone="violet" label="GESAMTPUNKTE" value={stats.totalScore.toLocaleString('de-DE')} />
              <StatCard icon="✓" tone="green" label="RICHTIGE ANTWORTEN" value={stats.correct.toLocaleString('de-DE')} />
              <StatCard icon="♛" tone="orange" label="BESTE RUNDE" value={<>{stats.bestScore.toLocaleString('de-DE')} <small>PKT</small></>} />
              <StatCard icon="◎" tone="blue" label="LÄNDER ENTDECKT" value={<>{discoveredCount} <small>/ {COUNTRIES.length}</small></>} />
            </section>

            <div className="section-heading">
              <div><span className="eyebrow">WÄHLE DEIN ABENTEUER</span><h2>Ein Modus für jede Stimmung</h2></div>
              <label className="difficulty-select">Schwierigkeit
                <select aria-label="Schwierigkeitsgrad" value={preferences.difficulty} onChange={event => changePreference('difficulty', event.target.value as Difficulty)}>
                  <option value="easy">Entspannt</option><option value="medium">Knifflig</option><option value="hard">Experte</option>
                </select>
              </label>
            </div>
            <div className="mode-grid" aria-label="Spielmodi">
              {MODES.map(mode => <ModeCard key={mode.key} mode={mode} count={mode.region ? REGION_CODES[mode.region].length : COUNTRIES.length} onClick={() => startMode(mode.key)} />)}
              <ModeCard mode={{ key: 'endless', name: 'Endlos', region: null, icon: '∞', description: 'Eine falsche Antwort und die Runde ist vorbei.', color: '#bd9fff', bg: 'rgba(155,131,255,.14)' }} count="bis zum Fehler" onClick={() => startMode('endless')} />
              <ModeCard mode={{ key: 'time', name: 'Zeitmodus', region: null, icon: '◷', description: '60 Sekunden. Sammle so viele Punkte wie möglich.', color: '#ffb267', bg: 'rgba(255,178,103,.12)' }} count="60 Sekunden" onClick={() => startMode('time')} />
              <ModeCard mode={{ key: 'ten', name: '10 Fragen', region: null, icon: '✦', description: 'Eine kurze Runde mit zehn zufälligen Flaggen.', color: '#63ddb0', bg: 'rgba(99,221,176,.12)' }} count="10 Fragen" onClick={() => startMode('ten')} />
              <ModeCard mode={{ key: 'learning', name: 'Lernmodus', region: null, icon: '↻', description: 'Übe Länder, die du zuvor falsch beantwortet hast.', color: '#70b9ff', bg: 'rgba(112,185,255,.12)' }} count={`${stats.missed.length} zum Üben`} onClick={() => startMode('learning')} />
            </div>

            <section className="bottom-panels">
              <article className="daily-panel">
                <div className="daily-icon" aria-hidden="true">☀</div>
                <div className="daily-copy"><span className="eyebrow">JEDEN TAG NEU</span><h3>Dein tägliches Flaggenquiz</h3><p>Zehn Flaggen. Jeden Tag ein neues Quiz. Kannst du deinen Lauf schaffen?</p></div>
                <button className="button button-primary" type="button" onClick={() => startMode('daily')}>Quiz starten <span aria-hidden="true">→</span></button>
              </article>
              <article className="recent-panel">
                <div className="recent-heading"><div><span className="eyebrow">DEIN FORTSCHRITT</span><h3>Zuletzt gelernt</h3></div><span className="recent-count">{discoveredCount} {discoveredCount === 1 ? 'Land' : 'Länder'}</span></div>
                <div className="recent-countries">
                  {recentCountries.length
                    ? recentCountries.map(([code]) => {
                      const country = COUNTRIES.find(item => item.code === code)
                      return country ? <span className="recent-country" key={code} title={country.name} aria-label={country.name}>{country.emoji}</span> : null
                    })
                    : <span className="empty-note">Deine entdeckten Länder erscheinen hier.</span>}
                </div>
                <button className="text-button" type="button" onClick={() => startMode('learning')}>Falsche Antworten üben <span aria-hidden="true">→</span></button>
              </article>
            </section>
            <footer className="footer"><span>Mit Neugier um die Welt <span className="footer-heart">✦</span></span><span>Flaggen: FlagCDN · Fortschritt bleibt auf diesem Gerät</span></footer>
          </main>
        )}

        {screen === 'game' && round && (
          <main className="screen game-screen" aria-labelledby="gameTitle">
            <div className="game-top">
              <button className="back-button" onClick={goHome} type="button"><span aria-hidden="true">←</span> Modus wechseln</button>
              <div className="game-progress">
                <div className="progress-label"><span>{round.title.toLocaleUpperCase('de')}</span><span>{round.index + 1} / {round.kind === 'endless' || round.kind === 'time' ? '∞' : round.pool.length}</span></div>
                <div className="progress-track" role="progressbar" aria-label="Rundenfortschritt" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><span style={{ width: `${progress}%` }} /></div>
              </div>
              {round.kind === 'time' && <div className={`timer-badge ${round.timeLeft <= 10 ? 'urgent' : ''}`} aria-live="polite"><span>◷</span> {round.timeLeft}s</div>}
              <div className="score-pill"><span>✦</span> {round.score.toLocaleString('de-DE')}</div>
            </div>

            <div className="question-area">
              <div className="question-heading">
                <span className="eyebrow">{round.kind === 'endless' ? `FLAGGE ${round.index + 1}` : `FRAGE ${round.index + 1}`}</span>
                <h1 id="gameTitle">Welches Land zeigt diese Flagge?</h1>
                <p className="streak-text">{round.streak > 1 ? `🔥 ${round.streak}er-Streak! Bleib im Lauf für Bonuspunkte.` : 'Jede richtige Antwort bringt dich näher an deinen Bestwert.'}</p>
              </div>
              <div className="flag-card">
                <span className="flag-glow" aria-hidden="true" />
                <div className="flag-image-wrap">
                  {flagFailed
                    ? <span className="flag-fallback">{round.current.emoji}</span>
                    : <img src={`https://flagcdn.com/w640/${round.current.code.toLowerCase()}.png`} alt={`Flagge von ${round.current.name}`} width="640" height="480" onError={() => setFlagFailed(true)} />}
                </div>
                <div className="flag-caption"><span className="live-dot" /> WELTWEITE FLAGGENSAMMLUNG</div>
              </div>

              {preferences.choices
                ? <div className="choice-grid" role="group" aria-label="Antwort auswählen">
                  {round.options.map(country => (
                    <button
                      className={`choice-button ${round.locked && country.code === round.current.code ? 'correct' : ''} ${round.locked && round.selectedAnswer === country.name && !round.feedback?.correct ? 'wrong' : ''}`}
                      type="button"
                      key={country.code}
                      disabled={round.locked}
                      onClick={() => submitAnswer(country.name)}
                    >{country.name}</button>
                  ))}
                </div>
                : <form className="answer-form" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); submitAnswer() }} autoComplete="off">
                  <label htmlFor="answerInput">Deine Antwort</label>
                  <div className="answer-input-row">
                    <input id="answerInput" type="text" list="countrySuggestions" placeholder="Tippe einen Ländernamen …" autoCapitalize="words" spellCheck={false} value={answer} disabled={round.locked} onChange={event => setAnswer(event.target.value)} />
                    <datalist id="countrySuggestions">{round.pool.map(country => <option value={country.name} key={country.code} />)}</datalist>
                    <button className="button button-primary submit-button" type="submit" disabled={round.locked}>Antworten <span aria-hidden="true">↗</span></button>
                  </div>
                  <p className="answer-hint">Tipp: Du kannst auch mit der Eingabetaste bestätigen.</p>
                </form>}

              {round.feedback && <div className={`feedback ${round.feedback.correct ? 'correct' : 'wrong'}`} role="status" aria-live="polite">{round.feedback.text}</div>}
              {round.locked && <button className="button button-primary continue-button" type="button" onClick={continueRound}>{round.gameOver || round.index >= round.pool.length - 1 ? 'Ergebnis ansehen →' : 'Weiter →'}</button>}
              <div className="game-footnote"><span>✦</span> {displayDifficulty(round.difficulty)}<span className="footnote-divider" />{round.title}</div>
            </div>
          </main>
        )}

        {screen === 'result' && round && (
          <main className="screen game-screen">
            <section className="result-area" aria-labelledby="resultTitle">
              <div className="result-badge">✦ RUNDE ABGESCHLOSSEN ✦</div>
              <div className="result-confetti" aria-hidden="true">✦　✧　✦</div>
              <h1 id="resultTitle">{round.score >= 1000 ? 'Weltklasse!' : round.score >= 500 ? 'Stark gespielt!' : 'Gut gemacht!'}</h1>
              <p>{resultText(endReason, round)}</p>
              <div className="result-score"><span>DEIN ERGEBNIS</span><strong>{round.score.toLocaleString('de-DE')}</strong><small>PUNKTE</small></div>
              <div className="result-stats">
                <div><span>Trefferquote</span><strong>{finalAccuracy}%</strong></div>
                <div><span>Richtig</span><strong>{round.correct} / {round.answered}</strong></div>
                <div><span>Bester Streak</span><strong>{round.bestStreak}</strong></div>
                <div><span>Bestleistung</span><strong>{(stats.modeBest[round.modeKey] || round.score).toLocaleString('de-DE')}</strong></div>
              </div>
              <div className="result-actions"><button className="button button-primary" type="button" onClick={() => startMode(round.modeKey)}>Nochmal spielen <span aria-hidden="true">↗</span></button><button className="button button-secondary" type="button" onClick={goHome}>Zur Startseite</button></div>
            </section>
          </main>
        )}
      </div>

      {settingsOpen && (
        <div className="settings-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSettingsOpen(false) }}>
          <dialog open className="settings-dialog" aria-labelledby="settingsTitle" aria-modal="true">
            <div className="settings-card">
              <div className="settings-heading"><div><span className="eyebrow">DEIN SPIEL, DEINE REGELN</span><h2 id="settingsTitle">Einstellungen</h2></div><button className="icon-button close-dialog" type="button" onClick={() => setSettingsOpen(false)} aria-label="Schließen">×</button></div>
              <Setting label="Soundeffekte" description="Kurze Töne bei richtigen und falschen Antworten" checked={preferences.sound} onChange={value => changePreference('sound', value)} />
              <Setting label="Bewegung" description="Sanfte Übergänge und Animationen" checked={preferences.motion} onChange={value => changePreference('motion', value)} />
              <Setting label="Vier Antwortmöglichkeiten" description="Antworten auswählen statt eintippen" checked={preferences.choices} onChange={value => changePreference('choices', value)} />
              <button className="button button-primary settings-done" type="button" onClick={() => setSettingsOpen(false)}>Fertig</button>
            </div>
          </dialog>
        </div>
      )}
      {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
    </>
  )
}

function ModeCard({ mode, count, onClick }: { mode: Mode; count: string | number; onClick: () => void }) {
  return (
    <button className="mode-card" style={{ '--mode-color': mode.color, '--mode-bg': mode.bg, '--mode-glow': mode.bg } as CSSProperties} type="button" onClick={onClick}>
      <span className="mode-top"><span className="mode-icon" aria-hidden="true">{mode.icon}</span><span className="mode-count">{typeof count === 'number' ? `${count} Flaggen` : count}</span></span>
      <h3>{mode.name}</h3><p>{mode.description}{mode.region ? ` ${count} Flaggen.` : ''}</p><span className="mode-arrow" aria-hidden="true">→</span>
    </button>
  )
}

function StatCard({ icon, tone, label, value }: { icon: string; tone: string; label: string; value: ReactNode }) {
  return <div className="quick-stat"><span className={`stat-icon stat-${tone}`}>{icon}</span><div><span className="stat-label">{label}</span><strong>{value}</strong></div></div>
}

function Setting({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="setting-row"><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} /></label>
  )
}

function resultText(reason: EndReason, round: Round): string {
  if (reason === 'mistake') return `Dein Lauf endete nach ${round.correct} richtigen Antworten. Beim nächsten Mal knackst du deinen Rekord!`
  if (reason === 'time') return `Die Zeit ist um! Du hast ${round.correct} Flaggen richtig erkannt.`
  if (reason === 'cleared') return `Alle ${round.pool.length} Flaggen erkannt – was für eine Reise!`
  return `Du hast ${round.correct} von ${round.answered} Flaggen richtig erkannt.`
}

export default App
