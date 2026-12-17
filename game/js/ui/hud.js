export function createHud(game) {
  const $ = (id) => document.getElementById(id);
  const prompt = $('prompt');
  const promptKey = $('prompt-key');
  const promptLabel = $('prompt-label');
  const promptProgressWrap = $('prompt-progress-wrap');
  const promptProgress = $('prompt-progress');
  const playerWidget = $('player-widget');
  const toastEl = $('toast');
  const soundBtn = $('btn-sound');
  const notebookBtn = $('btn-notebook');
  const phoneBtn = $('btn-phone');
  const pauseBtn = $('btn-pause');

  let toastTimer = null;
  let lastKey = '';
  let lastLabel = '';

  function toast(text, duration = 2.4) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), duration * 1000);
  }

  function update(game) {
    const p = game.scene ? game.scene.getPrompt() : null;
    const visible = !!p && !game.busy && !game.paused;
    prompt.classList.toggle('show', visible);
    prompt.classList.toggle('thin', !!(visible && p.thin));
    if (visible) {
      if (p.key !== lastKey) {
        promptKey.textContent = p.key;
        lastKey = p.key;
      }
      if (p.label !== lastLabel) {
        promptLabel.textContent = p.label;
        lastLabel = p.label;
      }
      if (p.thin) {
        promptProgressWrap.classList.remove('active');
      } else {
        promptProgressWrap.classList.add('active');
        const progress = Math.round((p.progress || 0) * 100);
        promptProgress.style.width = `${progress}%`;
      }
    }

    const hasPlayer = game.state.hasItem('player');
    const nearThin = !!(game.scene && game.scene.nearThinSpot());
    playerWidget.classList.toggle('disabled', !hasPlayer);
    playerWidget.classList.toggle('ready', hasPlayer && nearThin);
    playerWidget.setAttribute('aria-disabled', String(!hasPlayer));
    if (soundBtn) {
      soundBtn.classList.toggle('muted', !!game.audio?.muted);
      soundBtn.setAttribute('aria-pressed', String(!game.audio?.muted));
    }
  }

  playerWidget.addEventListener('click', () => {
    if (game.busy) return;
    if (!game.state.hasItem('player')) {
      toast('Сначала найди плеер.');
      return;
    }
    game.scene.handlePlayerSwitch();
  });

  notebookBtn.addEventListener('click', () => {
    if (!game.busy) game.openNotebook();
  });

  phoneBtn.addEventListener('click', () => {
    if (game.busy) return;
    const thread = game.scene && game.scene.world === 'still' ? 'still' : 'artyom';
    game.openPhone(thread);
  });

  soundBtn.addEventListener('click', () => {
    game.audio?.toggleMute?.();
    update(game);
  });

  pauseBtn.addEventListener('click', () => {
    game.togglePause();
  });

  return { update, toast };
}
