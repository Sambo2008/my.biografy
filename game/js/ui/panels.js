import { drawPortrait } from '../render/characters.js';
import { NOTES } from '../data/notes.js';

const SUB = {
  artyom: 'друг',
  vera: 'этажом ниже',
  master: 'из «Штиля»',
  unknown: 'неизвестный',
};

const ICONS = {
  cassette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="5" width="20" height="14" rx="3"/><rect x="5" y="8" width="7" height="8" rx="1"/><rect x="12" y="8" width="7" height="8" rx="1"/><circle cx="8" cy="12" r="1"/><circle cx="16" cy="12" r="1"/></svg>`,
  fuse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="7" y="4" width="10" height="16" rx="2"/><path d="M10 7h4M10 11h4M10 15h4"/></svg>`,
  radio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="8" width="20" height="13" rx="2"/><circle cx="7" cy="14" r="2"/><path d="M12 11h5M16 14h2"/></svg>`,
  lamp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M9 3h6l1 4H8l1-4z"/><path d="M10 7v11"/><path d="M8 21h8"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  ripple: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><ellipse cx="12" cy="13" rx="8" ry="3"/><ellipse cx="12" cy="13" rx="5" ry="2"/><path d="M12 5v3"/></svg>`,
  wall: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-6h6v6"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 5h4"/></svg>`,
  master: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="9" r="3"/><path d="M6 21c0-4 3-6 6-6s6 2 6 6"/><path d="M8 9h8"/></svg>`,
  photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="M4 17l5-5 4 4 3-3 4 4"/></svg>`,
};

function itemInfo(id) {
  if (id === 'player') return { name: 'Кассетный плеер', desc: 'Кнопка Play. Внутри — тишина и щелчки.' };
  if (id === 'fuse') return { name: 'Предохранник', desc: 'Рабочий. Из «Штиля».' };
  if (id === 'radio') return { name: 'Радио «Маяк»', desc: 'Гудит. Не включать после 23:00.' };
  return { name: id, desc: '' };
}

export function createPanels(game) {
  const $ = (id) => document.getElementById(id);
  const dialogueScreen = $('dialogue-screen');
  const dialogueText = $('dialogue-text');
  const dialogueChoices = $('dialogue-choices');
  const dialogueHint = $('dialogue-hint');
  const speakerName = $('speaker-name');
  const speakerSub = $('speaker-sub');
  const portrait = $('portrait');
  const phoneScreen = $('phone-screen');
  const phoneName = $('phone-name');
  const phoneStatus = $('phone-status');
  const phoneMessages = $('phone-messages');
  const phoneChoices = $('phone-choices');
  const phoneAvatar = $('phone-avatar');
  const phoneCard = phoneScreen.querySelector('.phone-card');
  const notebookScreen = $('notebook-screen');
  const notesList = $('notes-list');
  const itemsList = $('items-list');
  const cameraScreen = $('camera-screen');
  const photoScreen = $('photo-screen');
  const photoImg = $('photo-img');
  const photoTitle = $('photo-title');
  const photoBody = $('photo-body');
  const pauseScreen = $('pause-screen');
  const pauseSound = $('pause-sound');
  const endScreen = $('end-screen');

  // -------------------------------------------------------------------------
  // Wiring
  // -------------------------------------------------------------------------
  dialogueScreen.addEventListener('click', (e) => {
    if (e.target.closest('.choice')) return;
    if (typing) finishTyping();
    else game.dialogueAdvance();
  });
  $('phone-close').addEventListener('click', () => game.phoneClose());
  $('notebook-close').addEventListener('click', () => game.closeNotebook());
  $('camera-close').addEventListener('click', (e) => { e.stopPropagation(); game.closeCamera(); });
  cameraScreen.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    game.cameraClick(e.clientX, e.clientY);
  });
  $('photo-close').addEventListener('click', () => hidePhoto());
  $('pause-resume').addEventListener('click', () => game.resumePause());
  $('pause-notebook').addEventListener('click', () => { game.resumePause(); game.openNotebook(); });
  $('pause-sound').addEventListener('click', () => {
    game.audio?.toggleMute?.();
    showPause();
  });
  $('btn-restart').addEventListener('click', () => game.restart());

  // -------------------------------------------------------------------------
  // Dialogue
  // -------------------------------------------------------------------------
  let typingTimer = null;
  let fullText = '';
  let typing = false;

  function stopTyping() {
    if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }
    typing = false;
  }

  function finishTyping() {
    stopTyping();
    dialogueText.textContent = fullText;
  }

  function typeText(text) {
    stopTyping();
    fullText = text;
    dialogueText.textContent = '';
    if (!text) return;
    let i = 0;
    typing = true;
    typingTimer = setInterval(() => {
      i += 1;
      dialogueText.textContent = text.slice(0, i);
      if (i >= text.length) stopTyping();
    }, 17);
  }

  function drawPortraitFor(who) {
    portrait.width = 168;
    portrait.height = 168;
    const ctx = portrait.getContext('2d');
    drawPortrait(ctx, who, 168);
  }

  function renderChoices(runner) {
    dialogueChoices.innerHTML = '';
    const choices = runner.choices;
    if (!choices.length) {
      dialogueHint.classList.remove('hidden');
      return;
    }
    dialogueHint.classList.add('hidden');
    choices.forEach((choice, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice';
      const num = document.createElement('span');
      num.className = 'num';
      num.textContent = String(i + 1);
      const label = document.createElement('span');
      label.textContent = choice.text;
      btn.append(num, label);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        game.dialogueChoose(i);
      });
      dialogueChoices.appendChild(btn);
    });
  }

  function refresh(runner) {
    const node = runner.node;
    speakerName.textContent = node.speaker || '—';
    speakerSub.textContent = SUB[runner.dialogue.portrait] || '';
    drawPortraitFor(runner.dialogue.portrait || 'max');
    if (runner.hasChoices) {
      dialogueText.textContent = node.text || '';
      renderChoices(runner);
    } else {
      renderChoices(runner);
      typeText(node.text || '');
    }
  }

  function show(runner) {
    dialogueScreen.classList.remove('hidden');
    refresh(runner);
  }

  function hide() {
    stopTyping();
    dialogueChoices.innerHTML = '';
    dialogueScreen.classList.add('hidden');
  }

  // -------------------------------------------------------------------------
  // Phone
  // -------------------------------------------------------------------------
  function renderMessages(thread) {
    phoneMessages.innerHTML = '';
    for (const msg of thread.messages) {
      const div = document.createElement('div');
      div.className = `message ${msg.from}`;
      const p = document.createElement('span');
      p.textContent = msg.text;
      const time = document.createElement('span');
      time.className = 'time';
      time.textContent = msg.time;
      div.append(p, time);
      phoneMessages.appendChild(div);
    }
    requestAnimationFrame(() => {
      phoneMessages.scrollTop = phoneMessages.scrollHeight;
    });
  }

  function renderPhoneChoices(thread) {
    phoneChoices.innerHTML = '';
    (thread.choices || []).forEach((choice, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice';
      const num = document.createElement('span');
      num.className = 'num';
      num.textContent = String(i + 1);
      const label = document.createElement('span');
      label.textContent = choice.text;
      btn.append(num, label);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        game.phoneChoose(i);
      });
      phoneChoices.appendChild(btn);
    });
  }

  function showPhone(threadId) {
    const thread = game.phoneThreadData || null;
    if (!thread) return;
    phoneScreen.classList.remove('hidden');
    phoneCard.classList.toggle('static', !!thread.static);
    phoneName.textContent = thread.name;
    phoneStatus.textContent = thread.static ? 'сигнал нестабилен' : 'онлайн';
    phoneAvatar.width = 48;
    phoneAvatar.height = 48;
    drawPortrait(phoneAvatar.getContext('2d'), thread.avatar || 'max', 48);
    renderMessages(thread);
    renderPhoneChoices(thread);
  }

  function refreshPhone(thread) {
    if (!thread) return;
    renderMessages(thread);
    renderPhoneChoices(thread);
  }

  function hidePhone() {
    phoneScreen.classList.add('hidden');
  }

  // -------------------------------------------------------------------------
  // Notebook
  // -------------------------------------------------------------------------
  function renderNotes() {
    notesList.innerHTML = '';
    const entries = Object.values(NOTES).filter((n) => game.state.hasNote(n.id));
    if (!entries.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = 'Пока пусто. Иди по квартире — что-нибудь найдёшь.';
      notesList.appendChild(p);
      return;
    }
    for (const note of entries) {
      const wrap = document.createElement('div');
      wrap.className = 'note';
      const dot = document.createElement('span');
      dot.className = 'note-dot';
      const body = document.createElement('div');
      const head = document.createElement('div');
      head.className = 'note-head';
      const tag = document.createElement('span');
      tag.className = 'note-tag';
      tag.textContent = note.tag;
      const title = document.createElement('h4');
      title.className = 'note-title';
      title.textContent = note.title;
      head.append(tag, title);
      const p = document.createElement('p');
      p.className = 'note-body';
      p.textContent = note.body;
      body.append(head, p);
      wrap.append(dot, body);
      notesList.appendChild(wrap);
    }
  }

  function renderItems() {
    itemsList.innerHTML = '';
    const ids = [...game.state.items];
    if (!ids.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = 'Руки пусты.';
      itemsList.appendChild(p);
      return;
    }
    for (const id of ids) {
      const info = itemInfo(id);
      const row = document.createElement('div');
      row.className = 'item';
      const icon = document.createElement('div');
      icon.className = 'item-icon';
      icon.innerHTML = ICONS[id] || ICONS.cassette;
      const text = document.createElement('div');
      const name = document.createElement('p');
      name.className = 'item-name';
      name.textContent = info.name;
      const desc = document.createElement('p');
      desc.className = 'item-desc';
      desc.textContent = info.desc;
      text.append(name, desc);
      row.append(icon, text);
      itemsList.appendChild(row);
    }
  }

  function showNotebook() {
    notebookScreen.classList.remove('hidden');
    renderNotes();
    renderItems();
  }

  function hideNotebook() {
    notebookScreen.classList.add('hidden');
  }

  // -------------------------------------------------------------------------
  // Camera / photo
  // -------------------------------------------------------------------------
  function showCamera() {
    cameraScreen.classList.remove('hidden');
  }

  function hideCamera() {
    cameraScreen.classList.add('hidden');
  }

  function showPhoto(dataUrl, target) {
    if (dataUrl) photoImg.src = dataUrl;
    const note = NOTES[target.note];
    photoTitle.textContent = note ? note.title : 'Снимок';
    photoBody.textContent = note ? note.body : 'На плёнке — что-то, что не должно было попасть в кадр.';
    photoScreen.classList.remove('hidden');
  }

  function hidePhoto() {
    photoScreen.classList.add('hidden');
  }

  // -------------------------------------------------------------------------
  // Pause / end
  // -------------------------------------------------------------------------
  function showPause() {
    pauseSound.textContent = game.audio?.muted ? 'Звук: выключен' : 'Звук: включён';
    pauseScreen.classList.remove('hidden');
  }

  function hidePause() {
    pauseScreen.classList.add('hidden');
  }

  function showEnd() {
    endScreen.classList.remove('hidden');
  }

  function hideEnd() {
    endScreen.classList.add('hidden');
  }

  // -------------------------------------------------------------------------
  // Overlay bookkeeping
  // -------------------------------------------------------------------------
  function setOverlay(name) {
    if (name !== 'dialogue') hide();
    if (name !== 'phone') hidePhone();
    if (name !== 'notebook') hideNotebook();
    if (name !== 'camera') hideCamera();
    if (name !== 'pause') hidePause();
    if (name !== 'end') hideEnd();
  }

  return {
    setOverlay,
    dialogue: { show, hide, refresh },
    phone: { show: showPhone, refresh: refreshPhone, hide: hidePhone },
    notebook: { show: showNotebook, hide: hideNotebook },
    camera: { show: showCamera, hide: hideCamera, photo: showPhoto },
    photo: { show: showPhoto, hide: hidePhoto },
    pause: { show: showPause, hide: hidePause },
    end: { show: showEnd, hide: hideEnd },
  };
}
