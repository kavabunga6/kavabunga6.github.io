'use strict';

const text = {
  ru: {
    title: 'Николай Кондрашин — разработчик',
    skip: 'Перейти к проектам', navigation: 'Навигация', projects: 'Проекты',
    about: 'Обо мне', contact: 'Контакты', menu: 'Меню', settings: 'Язык и тема',
    language: 'Язык', theme: 'Тема', system: 'Системная', light: 'Светлая', dark: 'Тёмная',
    hello: 'Привет, я', first: 'Николай', last: 'Кондрашин',
    pitch: 'Разрабатываю инструменты для тестирования, утилиты для ПК и приложения для Android.',
    show: 'Смотреть проекты', write: 'Связаться', selected: 'Избранные проекты',
    filters: 'Фильтр проектов', all: 'Все', testing: 'Тестирование', desktop: 'Десктоп',
    count: 'Показано проектов', stack: 'Технологии', close: 'Закрыть',
    repo: 'Код на GitHub', release: 'Последний релиз',
    bio: 'Занимаюсь автоматизацией тестирования. Для работы с Android я создал ферму эмуляторов с управлением из браузера. А чтобы сравнивать результаты автотестов от сборки к сборке, разрабатываю TestHistory.',
    workflow: 'Ещё пишу небольшие программы для рабочего стола. Например, моё расширение для Проводника показывает миниатюры 3D-моделей. Так можно найти нужную деталь, не открывая каждый файл.',
    languages: 'Языки', ui: 'Интерфейсы', tools: 'Инструменты',
    invitation: 'Есть вопрос или идея для проекта? Напишите мне.',
    copy: 'Скопировать адрес', copied: 'Адрес скопирован', copyManually: 'Адрес выделен для копирования',
    support: 'Поддержать разработчика', back: 'Наверх'
  },
  en: {
    title: 'Nikolay Kondrashin — Software Developer',
    skip: 'Skip to projects', navigation: 'Navigation', projects: 'Projects',
    about: 'About me', contact: 'Contact', menu: 'Menu', settings: 'Language and theme',
    language: 'Language', theme: 'Theme', system: 'System', light: 'Light', dark: 'Dark',
    hello: 'Hi, I’m', first: 'Nikolay', last: 'Kondrashin',
    pitch: 'I build software testing tools, desktop utilities and Android apps.',
    show: 'View projects', write: 'Get in touch', selected: 'Selected projects',
    filters: 'Filter projects', all: 'All', testing: 'Testing', desktop: 'Desktop',
    count: 'Projects shown', stack: 'Technologies', close: 'Close',
    repo: 'Code on GitHub', release: 'Latest release',
    bio: 'I work on test automation. I built an Android emulator farm that you can control from a browser. I’m also developing TestHistory to compare automated test results across builds.',
    workflow: 'I write small desktop utilities, too. My extension for Windows File Explorer shows thumbnails of 3D models so you can find the right part without opening each file.',
    languages: 'Languages', ui: 'Interfaces', tools: 'Tools',
    invitation: 'Have a question or a project idea? Send me an email.',
    copy: 'Copy email address', copied: 'Email address copied', copyManually: 'Email address selected for copying',
    support: 'Support the developer', back: 'Back to top'
  }
};

const projects = [
  {
    id: 'farm', name: 'Remote Device Farm', repo: 'remote-device-farm',
    categories: ['testing', 'android'], stack: ['TypeScript', 'React', 'Docker'],
    ru: {
      brief: 'Ферма Android-эмуляторов для тестирования в браузере и CI.',
      details: 'Сервис запускает эмуляторы на вашем сервере с Linux и KVM. В браузере можно установить APK, управлять экраном и смотреть Logcat. Для автотестов можно выделить устройство на время сборки. Проект в альфа-версии.',
      alt: 'Рабочее место с Android-эмулятором и журналом Logcat'
    },
    en: {
      brief: 'A self-hosted Android emulator farm for manual tests in a browser and automated tests in CI.',
      details: 'The service runs emulators on your own Linux server with KVM. Install an APK, control the screen and read Logcat in a browser, or reserve a device for a CI job. The project is in alpha.',
      alt: 'Android emulator and Logcat in a browser workspace'
    }
  },
  {
    id: 'history', name: 'TestHistory', repo: 'TestHistory',
    categories: ['testing'], stack: ['TypeScript', 'React', 'PostgreSQL'],
    ru: {
      brief: 'История запусков и аналитика автотестов на основе результатов Allure.',
      details: 'Платформа собирает данные из allure-results. В карточке теста можно сравнить запуски, найти шаг, на котором возникла ошибка, и изучить вложения. Проект в разработке. На скриншоте показаны демонстрационные данные.',
      alt: 'Панель TestHistory с результатами тестов'
    },
    en: {
      brief: 'Test run history and analytics built from existing Allure results.',
      details: 'TestHistory imports allure-results. Open a test case to compare runs, find the failing step and review attachments. The platform is in development. The screenshot uses sample data.',
      alt: 'TestHistory dashboard with test results'
    }
  },
  {
    id: 'preview', name: 'QuickPreview', repo: 'QuickPreview-Windows', released: true,
    categories: ['desktop'], stack: ['C#', 'WPF', 'Rust'],
    ru: {
      brief: 'Быстрый просмотр файлов в Проводнике Windows по нажатию пробела.',
      details: 'Выберите файл и нажмите пробел, чтобы увидеть его содержимое. Можно листать изображения стрелками, читать код и вращать 3D-модели прямо в окне просмотра. Работает в Windows 10 и 11.',
      alt: 'Просмотр объёмной модели турбины в QuickPreview'
    },
    en: {
      brief: 'Press Space in Windows File Explorer to preview a selected file.',
      details: 'Select a file and press Space to see what’s inside. Browse images with the arrow keys, read source code or rotate 3D models in the preview window. Supports Windows 10 and 11.',
      alt: 'QuickPreview showing a 3D turbine model'
    }
  },
  {
    id: 'models', name: '3D Thumbnail Preview', repo: 'STL-3MF-Thumbnail-Preview-Windows', released: true,
    categories: ['desktop'], stack: ['C#', '.NET', 'COM'],
    ru: {
      brief: 'Миниатюры 3D-моделей и файлов для печати в Проводнике Windows.',
      details: 'Расширение для Windows 10 и 11 x64 создаёт миниатюры STL, 3MF, OBJ и других моделей прямо в папке. Для некоторых STEP-файлов виден только каркас. Изображения формируются локально, запускать CAD-программу не нужно.'
    },
    en: {
      brief: 'Thumbnails for 3D models and print files in Windows File Explorer.',
      details: 'This shell extension for Windows 10 and 11 x64 renders thumbnails of STL, 3MF, OBJ and other model files right in the folder. Some STEP files display as wireframes. All rendering happens locally without opening a CAD application.'
    }
  },
  {
    id: 'widget', name: 'Device Widget', repo: 'device-widget-for-android', released: true,
    categories: ['desktop', 'android'], stack: ['C#', 'Avalonia', 'Kotlin'],
    ru: {
      brief: 'Виджет для управления Android-устройствами с компьютера через ADB.',
      details: 'Каждому телефону соответствует своя карточка. Перетащите на неё файл для отправки на устройство, установите APK или откройте трансляцию экрана через scrcpy. Для работы не нужен аккаунт. В релизе доступны сборки для Windows.',
      alt: 'Карточка подключённого телефона в Device Widget'
    },
    en: {
      brief: 'A desktop widget to manage connected Android devices over ADB.',
      details: 'Each phone has its own card. Drop a file on a card to send it, install an APK or mirror the screen with scrcpy. No account is required. The published release includes Windows builds.',
      alt: 'Connected phone card in Device Widget'
    }
  },
  {
    id: 'space', name: 'Space Cleaner', repo: 'space-cleaner',
    categories: ['desktop', 'android'], stack: ['Rust', 'Java', 'Android'],
    ru: {
      brief: 'Интерактивная карта диска для поиска крупных файлов на ПК и Android.',
      details: 'Размер каждого сектора показывает, сколько места занимает папка. Выберите сектор, проверьте файлы и решите, что удалить. Сканирование выполняется локально. Версия для Android пока тестовая.',
      alt: 'Кольцевая карта диска и дерево папок в Space Cleaner'
    },
    en: {
      brief: 'An interactive storage map to find large files on desktop and Android.',
      details: 'Each segment shows how much space a folder uses. Pick a segment, review the files and decide what to delete. Scanning is local. The Android version is a test build.',
      alt: 'Space Cleaner folder tree and storage map'
    }
  }
];

const find = selector => document.querySelector(selector);
const github = find('.github').href;
const dialog = find('#project-dialog');
const settingsButton = find('.settings-toggle');
const menuButton = find('.menu-toggle');
const language = navigator.language.toLowerCase().startsWith('en') ? 'en' : 'ru';
let locale = language;
let theme = document.documentElement.dataset.theme || 'system';
let selected = 'all';
try { locale = localStorage.getItem('language') || language; } catch {}
if (!['en', 'ru'].includes(locale)) locale = language;
if (!['system', 'dark', 'light'].includes(theme)) theme = 'system';

function renderCards() {
  const active = projects.filter(project => selected === 'all' || project.categories.includes(selected));
  const cards = active.map(project => {
    const card = find('#card').content.firstElementChild.cloneNode(true);
    card.dataset.id = project.id;
    card.querySelector('.project-title span').textContent = project.name;
    card.querySelector('.project-title').addEventListener('click', () => showProject(project, card));
    card.querySelector('.project-description').textContent = project[locale].brief;
    const stack = card.querySelector('.project-stack');
    stack.setAttribute('aria-label', text[locale].stack);
    for (const tech of project.stack) {
      const tag = document.createElement('li');
      tag.textContent = tech;
      stack.append(tag);
    }
    return card;
  });
  find('.cards').replaceChildren(...cards);
  find('#filter-count').textContent = text[locale].count + ': ' + cards.length;
}

function showProject(project, card) {
  const view = find('#project-view');
  const content = project[locale];
  find('#dialog-heading').textContent = project.name;
  find('#project-details').textContent = content.details;
  if (content.alt) {
    const image = new Image();
    image.src = './assets/screens/' + project.id + '.webp';
    image.alt = content.alt;
    view.replaceChildren(image);
  } else {
    view.replaceChildren(card.querySelector('.artwork').cloneNode(true));
  }
  dialog.dataset.id = project.id;
  const url = github + '/' + project.repo;
  find('.repo').href = url;
  find('.releases').hidden = !project.released;
  if (project.released) find('.releases').href = url + '/releases/latest';
  else find('.releases').removeAttribute('href');
  dialog.showModal();
  dialog.scrollTop = 0;
}

function localize() {
  const strings = text[locale];
  document.documentElement.lang = locale;
  document.title = strings.title;
  find('meta[name=description]').content = strings.pitch;
  find('#language').textContent = locale.toUpperCase();
  find('input[name=language][value=' + locale + ']').checked = true;
  for (const el of document.querySelectorAll('[data-text]')) {
    el.textContent = el.dataset.text === 'full' ? strings.first + ' ' + strings.last : strings[el.dataset.text];
  }
  for (const el of document.querySelectorAll('[data-label]')) {
    el.setAttribute('aria-label', strings[el.dataset.label]);
    if (el.matches('button, a')) el.title = strings[el.dataset.label];
  }
  renderCards();
}

function toggle(button, open) {
  if ((button.getAttribute('aria-expanded') === 'true') === open) return;
  const target = document.getElementById(button.getAttribute('aria-controls'));
  button.setAttribute('aria-expanded', open);
  target.classList.toggle('open', open);
  if (button === settingsButton) target.hidden = !open;
  else {
    button.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
    if (open) target.querySelector('a').focus({preventScroll: true});
  }
}

for (const button of [settingsButton, menuButton]) {
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => toggle(button, button.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (!button.contains(event.target) && (!panel.contains(event.target) || event.target.closest('a'))) {
      toggle(button, false);
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.classList.contains('open')) {
      toggle(button, false);
      button.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!panel.contains(event.target) && event.target !== button) toggle(button, false);
  });
}

find('#settings').addEventListener('change', ({target}) => {
  if (target.name === 'language') {
    locale = target.value;
    localize();
  } else {
    theme = target.value;
    document.documentElement.dataset.theme = theme;
  }
  try { localStorage.setItem(target.name, target.value); } catch {}
});

find('.filters').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || selected === button.dataset.filter) return;
  selected = button.dataset.filter;
  for (const filter of document.querySelectorAll('[data-filter]')) {
    filter.setAttribute('aria-pressed', filter === button);
  }
  renderCards();
});

find('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});

let copyTimeout;
find('.copy').addEventListener('click', async () => {
  const email = find('.email');
  const status = find('#copy-result');
  const icon = find('.copy use');
  clearTimeout(copyTimeout);
  try {
    await navigator.clipboard.writeText(email.textContent);
    icon.setAttribute('href', '#i-check');
    status.textContent = text[locale].copied;
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(email);
    status.textContent = text[locale].copyManually;
  }
  copyTimeout = setTimeout(() => {
    status.textContent = '';
    icon.setAttribute('href', '#i-copy');
  }, 2400);
});

find('input[name=theme][value=' + theme + ']').checked = true;
find('.profile-link').href = github;
find('#year').textContent = new Date().getFullYear();
localize();
