const MODES = {
  focus: { seconds: 25 * 60, label: 'Foco' },
  short: { seconds: 5 * 60, label: 'Pausa Curta' },
  long: { seconds: 15 * 60, label: 'Pausa Longa' },
};

const STORAGE_SESSIONS_KEY = 'pomodoro_sessions_v1';
const STORAGE_THEME_KEY = 'pomodoro_theme_v1';

let currentMode = 'focus';
let tempo = MODES.focus.seconds;
let intervalo = null;
let completedSessions = loadSessions();

function loadSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSIONS_KEY);
    return raw ? Math.max(0, Number.parseInt(raw, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveSessions(count) {
  try {
    localStorage.setItem(STORAGE_SESSIONS_KEY, String(count));
  } catch {
    /* ignore storage errors */
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = theme === 'dark' ? 'Modo Claro' : 'Modo Escuro';
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try {
    localStorage.setItem(STORAGE_THEME_KEY, next);
  } catch {
    /* ignore storage errors */
  }
}

function formatar(segundos) {
  const m = String(Math.floor(segundos / 60)).padStart(2, '0');
  const s = String(segundos % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function atualizarTela(statusTexto) {
  const formatted = formatar(tempo);
  document.getElementById('timer').textContent = formatted;
  document.title = `${formatted} — ${MODES[currentMode].label} | Pomodoro JS`;

  if (statusTexto) {
    document.getElementById('status-label').textContent = statusTexto;
  }

  const sessionEl = document.getElementById('session-count');
  if (sessionEl) {
    sessionEl.textContent = `Sessões de foco concluídas: ${completedSessions}`;
  }

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === currentMode);
  });
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.35);
    });
  } catch {
    /* ignore audio errors */
  }
}

function setMode(mode) {
  if (!MODES[mode]) return;
  clearInterval(intervalo);
  intervalo = null;
  currentMode = mode;
  tempo = MODES[mode].seconds;
  atualizarTela(`Modo: ${MODES[mode].label} · Pronto para iniciar`);
}

function startPomodoro() {
  if (intervalo) return;
  atualizarTela(`Modo: ${MODES[currentMode].label} · Em andamento`);
  intervalo = setInterval(() => {
    tempo--;
    atualizarTela();
    if (tempo <= 0) {
      clearInterval(intervalo);
      intervalo = null;
      playChime();
      if (currentMode === 'focus') {
        completedSessions += 1;
        saveSessions(completedSessions);
      }
      const nextMode = currentMode === 'focus' ? (completedSessions % 4 === 0 ? 'long' : 'short') : 'focus';
      notificar(
        currentMode === 'focus'
          ? 'Pomodoro finalizado! Hora de descansar.'
          : 'Pausa finalizada! Hora de focar.'
      );
      setMode(nextMode);
    }
  }, 1000);
}

function pausePomodoro() {
  if (!intervalo) return;
  clearInterval(intervalo);
  intervalo = null;
  atualizarTela(`Modo: ${MODES[currentMode].label} · Pausado`);
}

function resetPomodoro() {
  clearInterval(intervalo);
  intervalo = null;
  tempo = MODES[currentMode].seconds;
  atualizarTela(`Modo: ${MODES[currentMode].label} · Pronto para iniciar`);
}

function resetSessions() {
  completedSessions = 0;
  saveSessions(0);
  atualizarTela();
}

function notificar(msg) {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification(msg);
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then((permissao) => {
      if (permissao === 'granted') {
        new Notification(msg);
      }
    });
  }
}

document.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.code === 'Space') {
    e.preventDefault();
    if (intervalo) pausePomodoro();
    else startPomodoro();
  } else if (e.key === 'r' || e.key === 'R') {
    resetPomodoro();
  } else if (e.key === '1') {
    setMode('focus');
  } else if (e.key === '2') {
    setMode('short');
  } else if (e.key === '3') {
    setMode('long');
  }
});

try {
  applyTheme(localStorage.getItem(STORAGE_THEME_KEY) === 'dark' ? 'dark' : 'light');
} catch {
  applyTheme('light');
}
atualizarTela(`Modo: ${MODES[currentMode].label} · Pronto para iniciar`);
