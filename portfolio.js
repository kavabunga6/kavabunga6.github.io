'use strict';

const text = {
  ru: {
    title: 'Николай Кондрашин — разработчик и Senior SDET',
    skip: 'Перейти к проектам', navigation: 'Навигация', projects: 'Проекты',
    experience: 'Опыт и резюме', contact: 'Контакты', menu: 'Меню', settings: 'Язык и тема',
    language: 'Язык', theme: 'Тема', system: 'Системная', light: 'Светлая', dark: 'Тёмная',
    hello: 'Привет, я', first: 'Николай', last: 'Кондрашин',
    pitch: 'Делаю программы для ПК, приложения и игры для Android. Помогаю командам находить ошибки в мобильных приложениях до релиза.',
    show: 'Мои проекты', write: 'Связаться', selected: 'Мои проекты',
    filters: 'Фильтр проектов', all: 'Все', testing: 'Для QA', desktop: 'Для ПК',
    count: 'Показано проектов', stack: 'Технологии', close: 'Закрыть',
    repo: 'Код на GitHub', release: 'Релиз на GitHub', download: 'Скачать', cv: 'Резюме · PDF',
    versions: 'Все версии на GitHub',
    review: 'На проверке', playReview: 'На проверке в Google Play',
    cases: 'Примеры из моих проектов',
    summary: 'Специализируюсь на автоматизации тестирования Android и iOS. Пишу автотесты и разрабатываю сервисы, которые помогают запускать их при каждом изменении кода.',
    devices: 'Ферма устройств',
    devicesStory: 'С нуля разработал сервис, который управляет реальными устройствами и эмуляторами. Через него команды запускают тесты на Android, iOS и Smart TV.',
    pipeline: 'Автотесты в CI',
    pipelineStory: 'Ускорил полный регресс Android за счёт параллельного запуска тестов и доработки раннеров. Настроил быстрые проверки при каждом запросе на слияние кода.',
    mocks: 'Изоляция тестов',
    mocksStory: 'Разработал мок-сервер, который подменяет ответы бэкенда. Так команды воспроизводят нужные условия в сквозных тестах независимо от состояния сервера.',
    mentoring: 'Разработал программу адаптации для QA. Провожу технические собеседования и помогаю новым инженерам освоиться в команде.',
    inspect: 'Посмотреть проект',
    invitation: 'Вопрос о программе, идея или предложение о работе? Напишите мне.',
    copy: 'Скопировать адрес', copied: 'Адрес скопирован', copyManually: 'Адрес выделен для копирования',
    support: 'Поддержать разработчика', back: 'Наверх'
  },
  en: {
    title: 'Nikolay Kondrashin — Developer and Senior SDET',
    skip: 'Skip to projects', navigation: 'Navigation', projects: 'Projects',
    experience: 'Experience & CV', contact: 'Contact', menu: 'Menu', settings: 'Language and theme',
    language: 'Language', theme: 'Theme', system: 'System', light: 'Light', dark: 'Dark',
    hello: 'Hi, I’m', first: 'Nikolay', last: 'Kondrashin',
    pitch: 'I build desktop apps, Android apps and mobile games. I help teams catch bugs in mobile apps before they reach users.',
    show: 'My projects', write: 'Get in touch', selected: 'My projects',
    filters: 'Filter projects', all: 'All', testing: 'QA tools', desktop: 'Desktop',
    count: 'Projects shown', stack: 'Technologies', close: 'Close',
    repo: 'Code on GitHub', release: 'GitHub release', download: 'Download', cv: 'Download CV · PDF',
    versions: 'All releases on GitHub',
    review: 'In review', playReview: 'In review on Google Play',
    cases: 'Examples from my own projects',
    summary: 'I specialize in Android and iOS test automation. I write tests and build services that help teams run them on every code change.',
    devices: 'Device farm',
    devicesStory: 'I built a service from scratch to manage physical devices and emulators. Teams use it to run tests on Android, iOS and Smart TV.',
    pipeline: 'Continuous testing',
    pipelineStory: 'I sped up the Android regression suite by improving test runners and running tests in parallel. I also set up smoke checks for pull requests.',
    mocks: 'Test isolation',
    mocksStory: 'I built a mock server that substitutes backend responses. Teams can reproduce specific conditions in end-to-end tests independently of the live backend.',
    mentoring: 'I designed an onboarding programme for the QA team. I conduct technical interviews and mentor new engineers.',
    inspect: 'View project',
    invitation: 'Questions about an app, a project idea or a job opportunity? Get in touch.',
    copy: 'Copy email address', copied: 'Email address copied', copyManually: 'Email address selected for copying',
    support: 'Support the developer', back: 'Back to top'
  }
};

const projects = [
  {
    id: 'farm', name: 'Remote Device Farm', repo: 'remote-device-farm', platform: 'Android · Alpha',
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
    id: 'history', name: 'TestHistory', repo: 'TestHistory', platform: 'Web · Allure',
    categories: ['testing'], stack: ['TypeScript', 'React', 'PostgreSQL'],
    ru: {
      brief: 'Сравнивайте запуски автотестов и находите шаг, на котором появилась ошибка.',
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
    id: 'preview', name: 'QuickPreview', repo: 'QuickPreview-Windows', platform: 'Windows 10 / 11',
    version: '1.3.13', files: { x64: 'QuickPreview-Setup.exe' },
    categories: ['desktop'], stack: ['C#', 'WPF', 'Rust'],
    ru: {
      brief: 'Выберите файл в Проводнике и нажмите пробел, чтобы посмотреть, что внутри.',
      install: 'Для Windows 10 и 11 на процессорах Intel или AMD. Запустите установщик, затем выберите файл в Проводнике и нажмите пробел.',
      details: 'Выберите файл и нажмите пробел, чтобы увидеть его содержимое. Можно листать изображения стрелками, читать код и вращать 3D-модели прямо в окне просмотра. Работает в Windows 10 и 11.',
      alt: 'Просмотр объёмной модели турбины в QuickPreview'
    },
    en: {
      brief: 'Press Space in Windows File Explorer to preview a selected file.',
      install: 'For Windows 10 and 11 on Intel or AMD processors. Run the installer, select a file in File Explorer and press Space.',
      details: 'Select a file and press Space to see what’s inside. Browse images with the arrow keys, read source code or rotate 3D models in the preview window. Supports Windows 10 and 11.',
      alt: 'QuickPreview showing a 3D turbine model'
    }
  },
  {
    id: 'models', name: '3D Thumbnail Preview', repo: 'STL-3MF-Thumbnail-Preview-Windows', platform: 'Windows x64',
    version: '1.2.5', files: { x64: 'STL-3MF-Thumbnail-Preview-Windows-1.2.5.exe' },
    categories: ['desktop'], stack: ['C#', '.NET', 'COM'],
    ru: {
      brief: 'Находите нужную 3D-модель по миниатюре в папке, не открывая файлы по очереди.',
      install: 'Для Windows 10 и 11 x64. Требуется .NET 6 Desktop Runtime. При установке выберите форматы файлов, затем включите крупные значки в Проводнике.',
      details: 'Расширение для Windows 10 и 11 x64 создаёт миниатюры STL, 3MF, OBJ и других моделей прямо в папке. Для некоторых STEP-файлов виден только каркас. Изображения формируются локально, запускать CAD-программу не нужно.'
    },
    en: {
      brief: 'Thumbnails for 3D models and print files in Windows File Explorer.',
      install: 'For Windows 10 and 11 x64. Requires .NET 6 Desktop Runtime. Select the file types during installation and use large icons in File Explorer.',
      details: 'This shell extension for Windows 10 and 11 x64 renders thumbnails of STL, 3MF, OBJ and other model files right in the folder. Some STEP files display as wireframes. All rendering happens locally without opening a CAD application.'
    }
  },
  {
    id: 'widget', name: 'Device Widget', repo: 'device-widget-for-android', platform: 'Windows + Android',
    version: '0.1.14', files: {
      x64: 'DeviceWidget-for-Android-0.1.14-win-x64-Setup.exe',
      ARM64: 'DeviceWidget-for-Android-0.1.14-win-arm64-Setup.exe'
    },
    categories: ['desktop', 'android'], stack: ['C#', 'Avalonia', 'Kotlin'],
    ru: {
      brief: 'Перетаскивайте файлы на телефон и смотрите его экран на компьютере.',
      install: 'Установите виджет на компьютер. Для Intel или AMD выберите x64, для Windows на ARM — ARM64. Тип системы указан в настройках Windows в разделе «О системе».',
      details: 'Каждому телефону соответствует своя карточка. Перетащите на неё файл для отправки на устройство, установите APK или откройте трансляцию экрана через scrcpy. Для работы не нужен аккаунт. В релизе доступны сборки для Windows.',
      alt: 'Карточка подключённого телефона в Device Widget'
    },
    en: {
      brief: 'Drag files to your Android phone and mirror its screen on your computer.',
      install: 'Install the widget on your PC. Choose x64 for Intel or AMD, or ARM64 for Windows on ARM. Look for System type under Settings → System → About.',
      details: 'Each phone has its own card. Drop a file on a card to send it, install an APK or mirror the screen with scrcpy. No account is required. The published release includes Windows builds.',
      alt: 'Connected phone card in Device Widget'
    }
  },
  {
    id: 'space', name: 'Space Cleaner', repo: 'space-cleaner', platform: 'Desktop + Android',
    categories: ['desktop', 'android'], stack: ['Rust', 'Java', 'Android'],
    ru: {
      brief: 'Посмотрите, какие папки занимают больше всего места, и выберите файлы для удаления.',
      details: 'Размер каждого сектора показывает, сколько места занимает папка. Выберите сектор, проверьте файлы и решите, что удалить. Сканирование выполняется локально. Версия для Android пока тестовая.',
      alt: 'Кольцевая карта диска и дерево папок в Space Cleaner'
    },
    en: {
      brief: 'An interactive storage map to find large files on desktop and Android.',
      details: 'Each segment shows how much space a folder uses. Pick a segment, review the files and decide what to delete. Scanning is local. The Android version is a test build.',
      alt: 'Space Cleaner folder tree and storage map'
    }
  },
  {
    id: 'smenka', playId: 'ru.kava.work_schedule', platform: 'Android',
    categories: ['android'], stack: ['Kotlin', 'Jetpack Compose', 'Material 3'],
    ru: {
      name: 'Сменка',
      brief: 'Ведите график смен и смотрите, сколько заработаете за месяц.',
      details: 'Задайте график 2/2 или свой цикл, укажите ставки для каждого места работы. После смены можно уточнить часы и перерывы. «Сменка» покажет, сколько вы уже заработали и сколько получите к концу месяца. Календарь работает без интернета и регистрации.',
      screens: [
        ['smenka-calendar', 'Календарь смен с разными цветами для двух мест работы'],
        ['smenka-income', 'Заработок за отработанные смены и прогноз до конца месяца']
      ]
    },
    en: {
      name: 'Smenka',
      brief: 'Plan your shifts and see how much you’re likely to earn this month.',
      details: 'Set up a repeating schedule and enter a pay rate for each job. Adjust your hours and breaks after each shift to see what you’ve earned so far and your projected income for the month. The calendar works offline without an account.',
      screens: [
        ['smenka-calendar', 'Shift calendar with a different color for each job'],
        ['smenka-income', 'Earnings to date and a forecast for the rest of the month']
      ]
    }
  },
  {
    id: 'kitten-watch', playId: 'ru.kava.catcatgo', campaign: 'kw_launch', platform: 'Android',
    categories: ['android'], stack: ['Godot', 'GDScript', 'Android'],
    ru: {
      name: 'Муркин дозор',
      guide: 'Как пережить первую ночь',
      brief: 'Днём стройте башни, а ночью управляйте котёнком и защищайте дом.',
      details: 'Два моста и семь монет. Поставите по башне у каждого моста или потратите четыре монеты на частокол? Ночью вы сами ведёте котёнка к месту прорыва. В этой стратегии без рекламы все 120 уровней можно пройти без покупок. Есть платные облики, спутники и усиления.',
      screens: [
        ['kitten-watch-day-ru', 'Расстановка башен на острове перед началом боя'],
        ['kitten-watch-night-ru', 'Ночная защита дома от гигантского краба']
      ],
      site: 'https://kavabunga6.github.io/privacy-docs/catcatgo/game/ru/', siteLabel: 'Страница игры'
    },
    en: {
      name: 'Kitten Watch',
      guide: 'First night guide',
      brief: 'Build towers by day and guide your kitten through the night to defend your home.',
      details: 'Two bridges, seven coins. Do you build a tower at each bridge or spend four coins on a fence? At night, steer your kitten to the rescue. This ad-free tower defense game has 120 stages you can play without paying. Outfits, companions and boosts are optional purchases.',
      screens: [
        ['kitten-watch-day-en', 'Tower placement on an island before the battle'],
        ['kitten-watch-night-en', 'Defending the house from a giant crab at night']
      ],
      site: 'https://kavabunga6.github.io/privacy-docs/catcatgo/game/', siteLabel: 'Game website'
    }
  },
  {
    id: 'lasthearth', playId: 'ru.kava.lasthearth', inReview: true, platform: 'Android',
    categories: ['android'], stack: ['Java', 'Android Canvas'],
    ru: {
      name: 'Последний очаг',
      brief: 'Постройте поселение у реки и помогите жителям пережить первую зиму.',
      details: 'Распределите работу между поселенцами, соберите урожай и запаситесь дровами до холодов. Отправляйте экспедиции в долину и торгуйте с соседями. В редакторе модов можно придумать новые здания и события для своей колонии.',
      screens: [['lasthearth-ru', 'Дома, огород и мост через реку в лесной колонии']],
      site: 'https://kavabunga6.github.io/lasthearth/', siteLabel: 'Страница игры', guide: 'Об игре', guidePath: ''
    },
    en: {
      name: 'LastHearth',
      brief: 'Build a riverside settlement and help your colonists survive their first winter.',
      details: 'Assign jobs, gather the harvest and stockpile firewood before the cold sets in. Send expeditions into the valley and trade with neighboring settlements. Use the mod editor to design new buildings and events for your colony.',
      screens: [['lasthearth-en', 'A woodland colony with houses, crops and a bridge across the river']],
      site: 'https://kavabunga6.github.io/lasthearth/en/', siteLabel: 'Game website', guide: 'About the game', guidePath: ''
    }
  }
];

const examples = {
  farm: {
    stack: 'TypeScript · Playwright · OpenAPI',
    ru: ['Когда тесту нужен реальный API', 'В большинстве браузерных тестов я имитирую ответы API. Запуск сессии, изменение прав и выход проверяю ещё и через реальные HTTP-маршруты с временной базой. Запросы и ответы сверяются с контрактом OpenAPI.', 'Интеграционные тесты', 'Запуск в CI'],
    en: ['Where to use a real API', 'I mock API responses for most browser scenarios. For session startup, permission changes and sign-out, I also test against real HTTP routes with a temporary database. The suite checks requests and responses against the OpenAPI contract.', 'Integration tests', 'CI run'],
    links: ['blob/main/frontend/e2e-api/api-ui.spec.ts#L35-L88', 'actions/runs/45851449339/job/140018716595']
  },
  history: {
    stack: 'Java · Espresso · JUnit · Allure',
    ru: ['Как сохранить причину падения', 'В тестовом Android-приложении я намеренно вызываю сбои. Правило JUnit снимает экран до закрытия приложения и сохраняет Logcat. Так можно проверить, что в отчёт попадут данные для разбора ошибки.', 'Сценарии сбоев', 'Сбор артефактов'],
    en: ['Preserving failure evidence', 'I deliberately trigger failures in a sample Android app. A JUnit rule takes a screenshot before the activity closes and collects Logcat. This lets me check that the report contains enough evidence to investigate the failure.', 'Failure scenarios', 'Evidence collection'],
    links: ['blob/main/samples/android-allure-testhistory/app/src/androidTest/java/com/testhistory/sample/FailureShowcaseTest.java#L22-L45', 'blob/main/samples/android-allure-testhistory/app/src/androidTest/java/com/testhistory/sample/evidence/AllureEvidenceRule.java#L103-L158']
  },
  preview: {
    stack: 'C# · Windows UI Automation · Rust',
    ru: ['Проверка в Проводнике Windows', 'При быстрой навигации окно просмотра может отстать от выбора в папке. Тест меняет сортировку, размер окна и вид значков, затем сверяет выбранный файл с содержимым превью в настоящем Проводнике.', 'Тесты навигации', 'Сравнение изображений'],
    en: ['Testing in Windows File Explorer', 'When users move quickly through a folder, the preview can lag behind the selection. The test changes sorting, window size and icon layout, then compares the preview with the selected file in Windows File Explorer.', 'Navigation tests', 'Image comparison'],
    links: ['blob/main/tests/DirectionalNavigationSmoke/FullDirectionalCases.cs#L32-L114', 'blob/main/tests/ImageWorkerComparison/Program.cs#L75-L94']
  }
};

const order = ['preview', 'widget', 'models', 'smenka', 'kitten-watch', 'lasthearth', 'space', 'farm', 'history'];
projects.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
const find = selector => document.querySelector(selector);
const github = find('.github').href;
const dialog = find('#project-dialog');
const settingsButton = find('.settings-toggle');
const menuButton = find('.menu-toggle');
const language = navigator.language.toLowerCase().startsWith('en') ? 'en' : 'ru';
let locale = language;
let theme = document.documentElement.dataset.theme || 'system';
let selected = 'all';
let exampleId = 'farm';
try { locale = localStorage.getItem('language') || language; } catch {}
if (!['en', 'ru'].includes(locale)) locale = language;
if (!['system', 'dark', 'light'].includes(theme)) theme = 'system';

function playUrl(project) {
  const url = new URL('https://play.google.com/store/apps/details');
  url.searchParams.set('id', project.playId);
  if (project.campaign) {
    url.searchParams.set('referrer', new URLSearchParams({
      utm_source: 'portfolio', utm_medium: 'referral', utm_campaign: project.campaign + '_' + locale
    }).toString());
  }
  return url.href;
}

function renderCards() {
  const active = projects.filter(project => selected === 'all' || project.categories.includes(selected));
  if (selected === 'android') active.sort((a, b) => Number(!!b.playId) - Number(!!a.playId));
  const cards = active.map(project => {
    const card = find('#card').content.firstElementChild.cloneNode(true);
    card.dataset.id = project.id;
    if (project.playId) card.querySelector('.sprite').classList.add('app-icon');
    const name = project[locale].name || project.name;
    card.querySelector('.project-title span').textContent = name;
    card.querySelector('.project-title').addEventListener('click', () => showProject(project, card));
    const description = card.querySelector('.project-description');
    const content = project[locale];
    description.textContent = content.brief;
    if (content.guide) {
      const guide = document.createElement('a');
      guide.className = 'guide-link';
      guide.href = content.site + (content.guidePath ?? '#bridges');
      guide.textContent = content.guide;
      description.append(' ', guide);
    }
    card.querySelector('.platform').textContent = project.platform;
    const button = card.querySelector('button.quick-link');
    const link = card.querySelector('a.quick-link');
    if (project.files) {
      link.remove();
      button.setAttribute('aria-label', text[locale].download + ' · ' + name);
      button.querySelector('span').textContent = text[locale].download;
      button.addEventListener('click', () => showDownloads(project));
    } else if (project.inReview) {
      button.remove();
      link.remove();
      const status = card.querySelector('.review');
      status.hidden = false;
      status.title = text[locale].playReview;
      status.querySelector('span').textContent = text[locale].review;
    } else {
      button.remove();
      if (project.playId) {
        link.href = playUrl(project);
        link.querySelector('use').setAttribute('href', '#i-play');
        link.querySelector('span').textContent = 'Google Play';
      } else {
        link.href = github + '/' + project.repo;
      }
      link.setAttribute('aria-label', link.querySelector('span').textContent + ' · ' + name);
    }
    return card;
  });
  find('.cards').replaceChildren(...cards);
  find('#filter-count').textContent = text[locale].count + ': ' + cards.length;
}

function showDownloads(project) {
  const releases = github + '/' + project.repo + '/releases';
  find('#download-heading').textContent = project.name;
  find('#install-info').textContent = project[locale].install;
  find('.installers').replaceChildren(...Object.entries(project.files).map(([arch, file]) => {
    const link = document.createElement('a');
    link.className = 'button primary';
    link.href = releases + '/download/v' + project.version + '/' + file;
    link.title = file;
    link.append(find('.cv svg').cloneNode(true), 'Windows ' + arch + ' · .exe');
    return link;
  }));
  find('.versions').href = releases;
  find('.versions span').textContent = 'v' + project.version + ' · ' + text[locale].versions;
  find('#download-dialog').showModal();
}

function showProject(project, card) {
  const view = find('#project-view');
  const content = project[locale];
  find('#dialog-heading').textContent = content.name || project.name;
  find('#project-details').textContent = content.details;
  const stack = find('#detail-stack');
  stack.setAttribute('aria-label', text[locale].stack);
  stack.replaceChildren(...project.stack.map(tech => {
    const tag = document.createElement('li');
    tag.textContent = tech;
    return tag;
  }));
  const screens = content.screens || (content.alt && [[project.id, content.alt]]);
  if (screens) {
    view.replaceChildren(...screens.map(([file, alt]) => {
      const image = new Image();
      image.src = './assets/screens/' + file + '.webp';
      image.alt = alt;
      return image;
    }));
  } else {
    view.replaceChildren(card.querySelector('.artwork').cloneNode(true));
  }
  dialog.dataset.id = project.id;
  const repo = project.repo && github + '/' + project.repo;
  setDialogLink('.repo', repo);
  setDialogLink('.releases', project.files && repo + '/releases/latest');
  setDialogLink('.play-link', project.playId && !project.inReview && playUrl(project));
  setDialogLink('.project-site', content.site);
  find('.project-site span').textContent = content.siteLabel || '';
  find('.dialog-actions .review').hidden = !project.inReview;
  dialog.showModal();
  dialog.scrollTop = 0;
}

function setDialogLink(selector, url) {
  const link = dialog.querySelector(selector);
  link.hidden = !url;
  if (url) link.href = url;
  else link.removeAttribute('href');
}

function renderExample() {
  const example = examples[exampleId];
  const project = projects.find(item => item.id === exampleId);
  const [title, description, ...links] = example[locale];
  find('#example-stack').textContent = example.stack;
  find('#example-title').textContent = title;
  find('#example-description').textContent = description;
  const image = find('#example-shot');
  image.src = './assets/screens/' + project.id + '.webp';
  image.alt = project[locale].alt;
  find('.example-view').setAttribute('aria-label', text[locale].inspect + ' · ' + project.name);
  find('.example-view').onclick = () => showProject(project);
  find('.sources').replaceChildren(...links.map((label, index) => {
    const link = document.createElement('a');
    link.href = github + '/' + project.repo + '/' + example.links[index];
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = label;
    link.append(find('.github .small').cloneNode(true));
    return link;
  }));
}

for (const tab of document.querySelectorAll('[data-case]')) {
  tab.addEventListener('click', () => {
    if (exampleId === tab.dataset.case) return;
    find('[data-case][aria-pressed=true]').setAttribute('aria-pressed', 'false');
    tab.setAttribute('aria-pressed', 'true');
    exampleId = tab.dataset.case;
    renderExample();
  });
}

function localize() {
  const strings = text[locale];
  document.documentElement.lang = locale;
  document.title = strings.title;
  find('meta[name=description]').content = strings.pitch;
  find('#language').textContent = locale.toUpperCase();
  find('.cv').href = './output/pdf/nikolay-kondrashin-' + locale + '.pdf';
  find('input[name=language][value=' + locale + ']').checked = true;
  for (const el of document.querySelectorAll('[data-text]')) {
    el.textContent = el.dataset.text === 'full' ? strings.first + ' ' + strings.last : strings[el.dataset.text];
  }
  for (const el of document.querySelectorAll('[data-label]')) {
    el.setAttribute('aria-label', strings[el.dataset.label]);
    if (el.matches('button, a')) el.title = strings[el.dataset.label];
  }
  renderCards();
  renderExample();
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

for (const modal of document.querySelectorAll('dialog')) {
  modal.querySelector('.close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
}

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
