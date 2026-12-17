// All spoken content for the prototype lives in data files. Dialogue nodes
// are plain objects; `effect` callbacks receive the Game instance.

export const DIALOGUES = {
  artyom: {
    id: 'artyom',
    speaker: 'Артём',
    portrait: 'artyom',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Артём',
        text: 'Так ты какой, на связи? Я писал ещё вчера.',
        choices: [
          {
            text: 'Давай. Кофе в «На углу»?',
            next: 'b',
            effect: (g) => g.setFlag('artyom_reply', 'coffee'),
          },
          {
            text: 'Сегодня не могу. В поселочке.',
            next: 'c',
            effect: (g) => g.setFlag('artyom_reply', 'decline'),
          },
        ],
      },
      b: {
        speaker: 'Артём',
        text: 'Ок. Я буду у окна. Только без теорий про звук — я всё равно не пойму.',
        next: 'end',
      },
      c: {
        speaker: 'Артём',
        text: 'Ладно. Ну ты и всегда. Стучи, когда выйдешь.',
        next: 'end',
      },
      end: { next: 'end' },
    },
  },

  vera: {
    id: 'vera',
    speaker: 'Вера Павловна',
    portrait: 'vera',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Вера Павловна',
        text: 'Максим? Осторожно, он тяжёлый. Осторожно!',
        next: 'b',
      },
      b: {
        speaker: 'Вера Павловна',
        text: 'Он был у мужа. Муж — ушёл, приёмник остался. Иногда ночью гудит, и я не могу заснуть. Ты возьмёшь?',
        choices: [
          {
            text: 'Заберу. Посмотрю сегодня же.',
            next: 'v1',
            effect: (g) => g.setFlag('vera_trust', 1),
          },
          {
            text: 'Он не мой. Я временно занялся.',
            next: 'v2',
            effect: (g) => g.setFlag('vera_trust', 0),
          },
          {
            text: 'Почему не выбросите?',
            next: 'v3',
            effect: (g) => {
              g.setFlag('vera_trust', 2);
              g.unlockNote('vera');
            },
          },
        ],
      },
      v1: {
        speaker: 'Вера Павловна',
        text: 'Спасибо, Максим. Включать не надо — просто послушать, что там.',
        next: 'v_end',
      },
      v2: {
        speaker: 'Вера Павловна',
        text: 'Ну да. Как тебе сказать... Он старый, но добрый. Не выбрасывай, ладно?',
        next: 'v_end',
      },
      v3: {
        speaker: 'Вера Павловна',
        text: 'Выбросить? Он последнее, что от него осталось. Иногда он ещё шепчет. Ты не поверишь, но...',
        next: 'v_end',
      },
      v_end: {
        speaker: 'Вера Павловна',
        text: 'И ещё: не включай после полуночи. Он... привыкает. Ну, спасибо.',
        next: 'end',
      },
      end: { next: 'end' },
    },
  },

  master: {
    id: 'master',
    speaker: 'Мастер',
    portrait: 'master',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Мастер',
        text: 'Не подходи так близко. Я ещё не всё сложил.',
        choices: [
          { text: 'Что вы делаете?', next: 'q1', effect: (g) => g.setFlag('master_asked', (g.getFlag('master_asked') || 0) + 1) },
          { text: 'Почему здесь тихо?', next: 'q2', effect: (g) => g.setFlag('master_asked', (g.getFlag('master_asked') || 0) + 1) },
          { text: 'Что такое «Штиль»?', next: 'q3', effect: (g) => g.setFlag('master_asked', (g.getFlag('master_asked') || 0) + 1) },
          { text: 'Я ухожу.', next: 'end' },
        ],
      },
      q1: {
        speaker: 'Мастер',
        text: 'Приёмник. Я чинил его в три часа ночи. Он не должен был звучать. Слышишь щёлканье? Не оборачивайся.',
        next: 'q_choices',
        effect: (g) => g.unlockNote('master'),
      },
      q2: {
        speaker: 'Мастер',
        text: 'Звук ушёл вверх. Смотри: дождь стоит, как будто его подняли. Так бывает, когда граница тонкая.',
        next: 'q_choices',
        effect: (g) => g.unlockNote('light'),
      },
      q3: {
        speaker: 'Мастер',
        text: 'То, что остаётся, когда взяли всё, что можно было забрать. Здесь нет людей — есть их последние движения.',
        next: 'q_choices',
        effect: (g) => g.unlockNote('seam'),
      },
      q_choices: {
        speaker: 'Мастер',
        text: 'Свет — не весь. Если включишь — они увидят тебя. Если выключишь — слышат шаги.',
        choices: [
          {
            text: 'Спросить ещё',
            next: 'a',
            condition: (g) => (g.getFlag('master_asked') || 0) < 2,
          },
          { text: 'Отойти.', next: 'end' },
        ],
      },
      end: { next: 'end' },
    },
  },
};

// Phone threads are rendered by the phone UI. `choices` lead to an
// outgoing message and an incoming reply.
export const PHONE_THREADS = {
  artyom: {
    id: 'artyom',
    name: 'Артём',
    avatar: 'artyom',
    messages: [
      { from: 'them', time: '07:04', text: 'Так ты какой, на связи? Я писал ещё вчера.' },
      { from: 'them', time: '07:05', text: 'Кофе в «На углу»? У меня до половины пятого свободно.' },
    ],
    choices: [
      {
        text: 'Давай. Через десять.',
        reply: { from: 'me', time: '07:06', text: 'Давай. Только умоюсь — меня нельзя видеть до ста.' },
        incoming: { from: 'them', time: '07:07', text: 'Ок. Я у окна. И без теорий про звук.' },
        effect: (g) => g.setFlag('artyom_reply', 'coffee'),
      },
      {
        text: 'Сегодня не могу. В поселочке.',
        reply: { from: 'me', time: '07:06', text: 'Сегодня не могу. В поселочке.' },
        incoming: { from: 'them', time: '07:08', text: 'Ладно. Ну ты и всегда.' },
        effect: (g) => g.setFlag('artyom_reply', 'decline'),
      },
    ],
  },
  vera: {
    id: 'vera',
    name: 'Вера Павловна',
    avatar: 'vera',
    messages: [
      { from: 'them', time: '06:41', text: 'Максим, у меня опять гудит тот приёмник. Если будете рядом — загляните.' },
    ],
    choices: [],
    note: 'Загляни — значит, в подъезде.',
  },
  still: {
    id: 'still',
    name: 'Я',
    avatar: 'unknown',
    static: true,
    messages: [
      { from: 'them', time: '03:14', text: 'Не включай свет. Сними стену у окна.' },
    ],
    choices: [
      {
        text: 'Ты кто?',
        reply: { from: 'me', time: '03:14', text: 'Ты кто?' },
        incoming: { from: 'them', time: '03:14', text: 'Тот, кто ещё помнит, как было светло.' },
        effect: (g) => g.unlockNote('message'),
      },
      {
        text: 'Почему я должен верить?',
        reply: { from: 'me', time: '03:14', text: 'Почему я должен верить?' },
        incoming: { from: 'them', time: '03:14', text: 'Не должен. Просто не включай.' },
        effect: (g) => g.unlockNote('message'),
      },
    ],
  },
};
