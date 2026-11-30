const MODES = {
  focus: { seconds: 25 * 60, label: 'Foco' },
  short: { seconds: 5 * 60, label: 'Pausa Curta' },
  long: { seconds: 15 * 60, label: 'Pausa Longa' },
};

let currentMode = 'focus';
let tempo = MODES.focus.seconds;
let intervalo = null;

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
      const nextMode = currentMode === 'focus' ? 'short' : 'focus';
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

atualizarTela(`Modo: ${MODES[currentMode].label} · Pronto para iniciar`);
