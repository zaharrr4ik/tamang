# Tamang — Telegram Mini App «Тамагочи для изучения языков»

`tamang-app` — пиксельный Telegram Mini App на React: виртуальный питомец-лягушка живёт в верхней половине экрана, а нижняя половина — сменяемая рабочая зона (меню, карта уроков, магазин, гардероб, настройки). В уроках игрок собирает перевод английских фраз из банка русских слов, получает XP, монеты и наряжает питомца.

**Статус: v0.1.0 (по `package.json`), рабочая версия с динамической картой болота.** Бэкенда нет: уроки и товары — статические мок-данные в `src/data`, прогресс и настройки хранятся в `localStorage` через Zustand `persist`.

---

## Содержание

- [1. О проекте и стек](#1-о-проекте-и-стек)
  - [1.1. Что умеет приложение](#11-что-умеет-приложение)
  - [1.2. Технологии и версии](#12-технологии-и-версии)
  - [1.3. Шрифты](#13-шрифты)
  - [1.4. Стили и дизайн-токены](#14-стили-и-дизайн-токены)
  - [1.5. Команды запуска](#15-команды-запуска)
  - [1.6. Сборка и деплой](#16-сборка-и-деплой)
- [2. Архитектура и структура](#2-архитектура-и-структура)
  - [2.1. Слои и направление зависимостей](#21-слои-и-направление-зависимостей)
  - [2.2. Дерево директорий](#22-дерево-директорий)
  - [2.3. Навигация и модель экранов](#23-навигация-и-модель-экранов)
  - [2.4. Управление состоянием](#24-управление-состоянием)
  - [2.5. Система отклика: звук и вибрация](#25-система-отклика-звук-и-вибрация)
  - [2.6. Анимации и движение питомца](#26-анимации-и-движение-питомца)
  - [2.7. Telegram-слой и темы](#27-telegram-слой-и-темы)
- [3. Справочник по файлам `src/`](#3-справочник-по-файлам-src)
- [4. Сторы состояния: поля и экшены](#4-сторы-состояния-поля-и-экшены)
- [5. Проверка и публикация](#5-проверка-и-публикация)
- [6. Ограничения и планы](#6-ограничения-и-планы)
- [Приложение A. Дизайн-токены](#приложение-a-дизайн-токены)

---

## 1. О проекте и стек

### 1.1. Что умеет приложение

| Зона | Реализовано |
|---|---|
| Стартовый экран | Один кликабельный элемент — пиксельная лягушка-«устройство»; тап запускает приложение |
| Питомец (верхняя половина) | Спрайтовая лягушка медленно блуждает по полу, смотрит на указатель, реагирует на тап (сердца, pop-анимация), переносится drag-and-drop с падением и приземлением |
| HUD питомца | Уровень и XP-шкала (`getLevelProgress`), серия ежедневных заходов (`streak`), монеты |
| Меню (главная вкладка) | Тёмная игровая панель: сытость, запас клубники, CTA «На болото» |
| Карта болота | Динамическая змейка кувшинок по числу уроков, статусы «пройден / текущий / заблокирован», звёзды, боковые награды, разделитель глав, автоскролл к текущему уроку |
| Урок | 4 урока по 5 заданий: реплика питомца, сборка перевода из слов, проверка, круг исправления ошибок, сегментированный прогресс-бар, итоговый экран с «Добычей» |
| Магазин | Сетка мок-товаров; предметы с `ownedByDefault` можно надеть/снять, остальные — «Скоро» (покупки не реализованы) |
| Гардероб | Наряды и аксессуары из магазина, надевание/снятие через `petStore` |
| Настройки | Тумблеры звука, вибрации, анимаций; инлайн-подтверждение сброса питомца и прогресса уроков; блок «О приложении» |
| Telegram-интеграция | `ready()`, `expand()`, отключение вертикальных свайпов, синхронизация светлой/тёмной темы, тактильный отклик, чтение пользователя из `initDataUnsafe` |
| Вне Telegram | Полноценный fallback: системная тема через `matchMedia`, haptics — no-op |
| Доступность | ARIA-роли (`progressbar`, `switch`, `aria-current`), работа с клавиатуры (Enter/Space на питомце), `prefers-reduced-motion`, пиксельная рамка фокуса |

### 1.2. Технологии и версии

| Слой | Технология | Версия | Примечание |
|---|---|---|---|
| UI | React | 18.3.1 | функциональные компоненты и хуки, `React.StrictMode` |
| UI | React DOM | 18.3.1 | `createRoot` |
| Язык | TypeScript | 5.6.3 | `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` |
| Сборка | Vite | 5.4.11 | `@vitejs/plugin-react` 4.3.3, dev-сервер `host: true`, `base: './'` |
| Состояние | Zustand | 4.5.5 | 4 стора, middleware `persist`, селекторы |
| Стили | Tailwind CSS | 3.4.15 | `darkMode: 'class'`, кастомные токены и утилиты |
| Стили | PostCSS + Autoprefixer | 8.4.49 / 10.4.20 | стандартный pipeline |
| Пакетный менеджер | pnpm | 11 | `nodeLinker: hoisted`, `allowBuilds: esbuild` |
| CI/CD | GitHub Actions | — | деплой на GitHub Pages |

Псевдоним путей: `@/` → `src/` (настроен и в `tsconfig.json`, и в `vite.config.ts`).

### 1.3. Шрифты

Все шрифты **self-hosted**, внешних CDN нет. Подключение — в `src/index.css` через `@font-face`.

| Шрифт | Файл | Роль |
|---|---|---|
| Mediocre Cartoon | `src/assets/fonts/mediocre-cartoon.ttf` (TTF, weight 400) | Основной шрифт интерфейса: латиница, кириллица, цифры, базовая пунктуация |
| Pixelify Sans | `src/assets/fonts/pixelify-sans-cyrillic.woff2`, `src/assets/fonts/pixelify-sans-latin.woff2` (weight 400–700, с `unicode-range`) | Фолбэк для редких глифов, которых нет в Mediocre Cartoon (например `…`, `№`, `«»`) |

В `tailwind.config.js` семейства `font-app` и `font-display` указывают на `"Mediocre Cartoon"`, затем `"Pixelify Sans"`, затем моноширинные системные шрифты. Лицензия Mediocre Cartoon — `src/assets/fonts/mediocre-cartoon-COPYRIGHT.txt`.

### 1.4. Стили и дизайн-токены

Дизайн — «retro-tamagotchi × Duolingo»: жёсткие пиксельные рамки, тени без размытия, отсутствие скруглений у игровых рамок, крупная типографика.

- **Цвета** заданы CSS-переменными `--app-*` в `:root` (светлая тема) и `html.dark` (тёмная тема) в `src/index.css`; Tailwind-классы `bg-app-*`, `text-app-*`, `border-app-*` маппятся на них в `tailwind.config.js`. Хардкод цветов в компонентах не приветствуется; исключения — игровые оверлеи карты и урока, где палитра задана литералами (`#141D1C`, `#EFE1C6`, `#B4E391` и т.п.).
- **Типографика**: увеличенная шкала `text-xs…text-2xl` = 15/17/19/21/24/28 px с фиксированными line-height.
- **Формы**: рамки 2–3 px цветом `--app-ink`, тени `4px 4px 0` (и варианты 2 px / 6 px), радиусы `--app-radius` (10 px) и `--app-radius-sm` (6 px); у `.pixel-frame` и `.pixel-screen` радиус принудительно 0.
- **Утилиты** (`@layer utilities` в `src/index.css`): `.pixel-frame`, `.pixel-frame-sm`, `.pixel-screen`, `.pixel-screen-inner`, `.pixel-floor`, `.pixel-checker`, `.lcd-scanlines`, `.pixel-grid-bg`, `.retro-room-bg`, `.pixel-btn`, `.pixel-btn-sm`, `.pixel-chip`, `.pixel-plate`, `.sprite-frame`, `.pixelated`.
- **Анимации**: keyframes `pixel-bob`, `pixel-pop`, `pet-rise`, `hop-squash` + Tailwind `float`/`pop`; классы `.animate-pixel-bob`, `.animate-pixel-pop`, `.animate-pet-rise`, `.animate-hop-squash`. При `prefers-reduced-motion: reduce` все анимации и transition отключаются.
- **Пиксельность**: `img { image-rendering: pixelated }` глобально; спрайты масштабируются только целыми коэффициентами.
- **Пиксельное сердце** рисуется CSS-маской 5×5 (`PixelHeart`), а не картинкой.

Полная таблица токенов — в [Приложении A](#приложение-a-дизайн-токены).

### 1.5. Команды запуска

Node.js и pnpm **не добавлены в PATH** на машине разработки, поэтому используется обёртка `C:\Users\kotaz\Downloads\tamang\run-pnpm.cmd` — она задаёт путь к `node.exe` и `pnpm.mjs`, переходит в `tamang-app` и пробрасывает аргументы.

```bat
:: установка зависимостей
C:\Users\kotaz\Downloads\tamang\run-pnpm.cmd install

:: dev-сервер (Vite, host: true, http://localhost:5173)
C:\Users\kotaz\Downloads\tamang\run-pnpm.cmd dev

:: только проверка типов
C:\Users\kotaz\Downloads\tamang\run-pnpm.cmd typecheck

:: типы + production-сборка в dist/
C:\Users\kotaz\Downloads\tamang\run-pnpm.cmd build

:: локальная раздача dist/
C:\Users\kotaz\Downloads\tamang\run-pnpm.cmd preview
```

Соответствие npm-скриптам (`package.json`):

| Скрипт | Команда | Что делает |
|---|---|---|
| `dev` | `vite --host` | Dev-сервер с HMR на порту 5173, доступен по сети |
| `typecheck` | `tsc --noEmit` | Проверка типов без эмита |
| `build` | `tsc --noEmit && vite build` | Проверка типов и production-сборка в `dist/` |
| `preview` | `vite preview --host` | Локальная раздача собранного `dist/` |

Если Node/pnpm доступны в PATH, те же команды можно выполнять как `pnpm dev`, `pnpm typecheck`, `pnpm build`, `pnpm preview`.

### 1.6. Сборка и деплой

- Репозиторий: `github.com/zaharrr4ik/tamang`, ветка `main`.
- Хостинг: GitHub Pages, источник — GitHub Actions.
- Workflow `.github/workflows/deploy.yml`: на каждый push в `main` (и вручную через `workflow_dispatch`) запускается `pnpm install --frozen-lockfile`, `pnpm build`, создаётся `dist/.nojekyll`, артефакт публикуется через `actions/deploy-pages`.
- `vite.config.ts` использует `base: './'`, поэтому статика работает и на GitHub Pages, и на любом поддомене/Vercel без правок.
-После деплоя адрес: `https://zaharrr4ik.github.io/tamang/`. Чтобы Telegram увидел обновление, достаточно перезапустить Mini App.

---

## 2. Архитектура и структура

### 2.1. Слои и направление зависимостей

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ Точка входа: src/main.tsx                                                │
│   ReactDOM.createRoot(#root).render(<App/>)                              │
├──────────────────────────────────────────────────────────────────────────┤
│ src/App.tsx — только композиция:                                         │
│   <TelegramProvider> → <div class="h-full …"> → <RootScreen/>            │
├──────────────────────────────────────────────────────────────────────────┤
│ Экраны:  RootScreen ──► StartScreen | MainScreen                         │
│                              MainScreen = PetHalf (верх) + BottomHalf    │
│                              BottomHalf = [tab.Component] + BottomNav    │
├──────────────────────────────────────────────────────────────────────────┤
│ Реестр вкладок: src/modules/registry.tsx                                 │
│   BottomTabId → { title, emoji, order, inNav, Component }                │
│   menu → MenuView | lesson → LessonView | shop → ShopView                │
│   wardrobe → WardrobeView | settings → SettingsView                      │
├──────────────────────────────────────────────────────────────────────────┤
│ Фичи: src/features/<module>/*.tsx — только своя вкладка                  │
│   читают сторы через селекторы, вызывают экшены, импортируют ui/ и pet/  │
├──────────────────────────────────────────────────────────────────────────┤
│ Общие слои: src/components/{ui,pet,hooks}, src/lib, src/data             │
│ Контракт:   src/types/index.ts (замороженные доменные типы)              │
│ Состояние:  src/store/*.ts (Zustand + persist)                           │
└──────────────────────────────────────────────────────────────────────────┘
```

Правила, заложенные в структуру:

1. **Однонаправленные зависимости.** `types` ← `data` ← `store` ← `components` ← `features` ← `modules` ← `App`. Модули не импортируют друг друга.
2. **Состояние только через сторы.** Компоненты читают данные селекторами (`usePetStore((s) => s.coins)`), мутируют — только экшенами. Прямого `setState` глобального стейта нет.
3. **Сторы — единственный мост между модулями.** Например, завершение урока в `lessonStore` начисляет XP через `usePetStore.getState().addXp(...)`; фичи про это не знают.
4. **UI-примитивы переиспользуются.** `PixelButton`, `PixelPanel`, `PixelIcon`, `PixelHeart`, `FrogSprite` не знают о бизнес-логике.
5. **Данные отделены от представления.** Уроки, товары, конфиг питомца — статические массивы/объекты в `src/data`; их можно заменить импортом из JSON/API без правок компонентов.
6. **Типы — единый контракт.** Всё доменное описано в `src/types/index.ts`; реализаций там нет.

### 2.2. Дерево директорий

```text
tamang-app/
├── .github/workflows/deploy.yml   # CI: pnpm install → build → GitHub Pages
├── docs/                          # ARCHITECTURE.md, CONTRACT.md, QA-REPORT.md (исторические)
├── public/                        # статика Vite (если есть)
├── src/
│   ├── main.tsx                   # bootstrap React + StrictMode
│   ├── App.tsx                    # TelegramProvider + RootScreen
│   ├── index.css                  # Tailwind, @font-face, токены --app-*, утилиты, keyframes
│   ├── vite-env.d.ts              # reference vite/client
│   ├── assets/
│   │   ├── start-frog.png         # лягушка стартового экрана
│   │   ├── fonts/                 # Mediocre Cartoon (TTF) + Pixelify Sans (WOFF2)
│   │   ├── icons/                 # PNG/JPG иконки и фоны (20 файлов)
│   │   └── pet/                   # спрайт-листы лягушки (7 файлов)
│   ├── types/index.ts             # доменные типы и контракты сервисов
│   ├── data/
│   │   ├── lessons.ts             # 4 мок-урока по 5 заданий
│   │   ├── petConfig.ts           # дефолты, лимиты, экономика, уровни
│   │   └── shopItems.ts           # 7 мок-товаров магазина
│   ├── store/
│   │   ├── index.ts               # barrel-экспорт всех сторов
│   │   ├── petStore.ts            # питомец, статы, coins, food, streak
│   │   ├── lessonStore.ts         # сессия урока + прогресс
│   │   ├── settingsStore.ts       # звук, вибрация, анимации
│   │   └── uiStore.ts             # экран и активная вкладка (без persist)
│   ├── lib/
│   │   ├── audio.ts               # заглушка AudioService
│   │   ├── voice.ts               # заглушка VoiceInputService
│   │   └── telegram/
│   │       ├── index.ts           # barrel-экспорт Telegram-слоя
│   │       ├── types.ts           # минимальная типизация window.Telegram.WebApp
│   │       ├── useTelegram.ts     # контекст и хук
│   │       └── TelegramProvider.tsx # SDK init, тема, haptics, user
│   ├── modules/
│   │   ├── index.ts               # barrel-экспорт реестра
│   │   └── registry.tsx           # реестр вкладок нижней зоны
│   ├── components/
│   │   ├── RootScreen.tsx         # переключатель start/main
│   │   ├── StartScreen.tsx        # тап по лягушке
│   │   ├── MainScreen.tsx         # PetHalf + BottomHalf
│   │   ├── BottomHalf.tsx         # динамическая зона вкладки + навигация
│   │   ├── BottomNav.tsx          # постоянная нижняя навигация
│   │   ├── BackButton.tsx         # возврат в меню
│   │   ├── hooks/useUiFeedback.ts # звук + вибрация с учётом настроек
│   │   ├── ui/
│   │   │   ├── PixelButton.tsx    # кнопка с жёсткой тенью
│   │   │   ├── PixelPanel.tsx     # панель с пиксельной рамкой
│   │   │   └── PixelIcon.tsx      # иконка из набора PNG
│   │   └── pet/
│   │       ├── PetHalf.tsx        # верхняя половина: HUD + LCD-сцена
│   │       ├── PetHud.tsx         # уровень / streak / монеты
│   │       ├── PetStage.tsx       # сцена: пол, лягушка, сердца
│   │       ├── useFrogWalk.ts     # блуждание, drag&drop, падение (844 строки)
│   │       ├── FrogSprite.tsx     # один кадр спрайта
│   │       ├── petSprites.ts      # метаданные спрайт-листов и CSS-кадров
│   │       ├── PetStats.tsx       # полоски здоровья/настроения (скрыт)
│   │       ├── PetOutfitSlot.tsx  # эмодзи-бейджи надетых предметов (скрыт)
│   │       └── PixelHeart.tsx     # CSS-сердце 5×5
│   └── features/
│       ├── menu/MenuView.tsx      # главная вкладка
│       ├── lesson/
│       │   ├── LessonView.tsx     # SwampMap | LessonSession
│       │   ├── SwampMap.tsx       # карта болота
│       │   ├── LessonSession.tsx  # прохождение урока (534 строки)
│       │   └── useWordChipFlip.ts # FLIP-анимация плашек слов
│       ├── shop/ShopView.tsx      # витрина товаров
│       ├── wardrobe/WardrobeView.tsx # наряды и аксессуары
│       └── settings/SettingsView.tsx # настройки и сбросы
├── index.html                     # viewport-fit=cover, theme-color, Telegram SDK
├── package.json                   # скрипты и зависимости
├── tsconfig.json                  # strict, alias @/* → src/*
├── vite.config.ts                 # base './', alias @, host: true, port 5173
├── tailwind.config.js             # токены → классы, шрифты, анимации
├── postcss.config.js              # tailwindcss + autoprefixer
├── pnpm-workspace.yaml            # allowBuilds: esbuild, nodeLinker: hoisted
└── README.md                      # этот документ
```

### 2.3. Навигация и модель экранов

Навигация полностью клиентская и описана двумя полями `uiStore`:

- `screen: 'start' | 'main'` — приложение всегда стартует со `start` (стор не персистится). Тап по лягушке вызывает `start()` → `screen='main'`, `bottomTab='menu'`.
- `bottomTab: BottomTabId` = `'menu' | 'lesson' | 'shop' | 'wardrobe' | 'settings'` — активная вкладка нижней зоны.

`BottomHalf` берёт вкладку из реестра `getBottomTab(bottomTab)` и рендерит её `Component`. Для `menu` рисуется тёмная панель без скролла, для остальных — шапка «Назад + название» и скроллируемый контент. `bottomTabRegistry` отдаёт вкладки, отсортированные по `order`; `lesson` помечен `inNav: false` и открывается только кнопкой «На болото», поэтому в нижней полосе его нет.

Оверлеи поверх навигации (`z-50`, `fixed inset-0`):

- `SwampMap` — карта болота (вкладка `lesson` при `currentLessonId === null`);
- `LessonSession` — экран прохождения (когда `currentLessonId` указывает на существующий урок).

Выход из оверлеев: `backToMenu()` (карта) или `exitLesson()` (урок). `LessonView` выбирает между картой и сессией по `currentLessonId`, поэтому «открыть урок» и «покинуть урок» — это изменения прогресса/сессии в `lessonStore`, а не отдельный роутер.

Кнопка «Назад» (`BackButton`) показывается во всех вкладках, кроме `menu`, и вызывает `backToMenu()`. В оверлеях есть собственные кнопки выхода с той же семантикой.

### 2.4. Управление состоянием

Четыре Zustand-стора; экспортируются через barrel `src/store/index.ts`.

| Стор | Назначение | Persist-ключ | Версия | Что сохраняется |
|---|---|---|---|---|
| `usePetStore` | Питомец: имя, статы, XP, монеты, еда, streak, надетые предметы | `tamang.pet` | 2 | всё, кроме `expression` |
| `useLessonStore` | Сессия урока + завершённые уроки | `tamang.lesson-progress` | 1 | только `completedLessonIds` |
| `useSettingsStore` | Звук, вибрация, анимации | `tamang.settings` | 1 | все три флага |
| `useUiStore` | Экран и активная вкладка | — (без persist) | — | — |

Принципы:

- чтение — только селекторами, чтобы компонент перерисовывался лишь при изменении своего поля;
- мутация — только экшенами стора; экшены валидируют входные данные (конечные числа, непустые строки, индексы в границах);
- персистится минимальный срез через `partialize`, поэтому служебные поля (`expression`, `status`) не «залипают» после перезапуска;
- `petStore` имеет `version: 2` и миграцию `migratePersistedState`, терпимую к старым/битым сейвам (нет `satiety`, монет, еды, streak);
- межсторовое взаимодействие — только через `getState()` (например, `lessonStore` начисляет XP и настроение питомцу);
- сбросы: `resetPet()`, `resetProgress()`, `resetSettings()`.

Подробный разбор полей и экшенов — в [разделе 4](#4-сторы-состояния-поля-и-экшены).

### 2.5. Система отклика: звук и вибрация

Единая точка входа — хук `useUiFeedback()` (`src/components/hooks/useUiFeedback.ts`):

- `playSound(sound: SoundId)` — вызывает `audioService.play(sound)`, только если `settingsStore.soundEnabled === true`;
- `vibrate(type: 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning')` — вызывает `useTelegram().haptic(type)`, только если `hapticsEnabled === true`.

`SoundId` = `'tap' | 'correct' | 'wrong' | 'level-up' | 'purchase'`. Сервисы `audioService` и `voiceInputService` — осознанные заглушки с зафиксированным интерфейсом: `isSupported = false`, звук не воспроизводится, микрофон не запрашивается. `RootScreen` синхронизирует `audioService.setEnabled(soundEnabled)` при изменении настройки.

Haptics внутри Telegram использует `HapticFeedback.notificationOccurred` для success/error/warning и `impactOccurred` для остальных стилей; вне Telegram — безопасный no-op (методы обёрнуты в `try/catch`).

### 2.6. Анимации и движение питомца

Анимации делятся на три уровня:

1. **CSS** — Tailwind keyframes (`float`, `pop`) и утилиты из `src/index.css` (`animate-pixel-bob`, `animate-pixel-pop`, `animate-pet-rise`, `animate-hop-squash`). Используются в стартовом экране, сердцах, отклике на тап, сне.
2. **rAF-цикл `useFrogWalk`** — блуждание, развороты, ховер-подскоки, drag-and-drop, падение и приземление. Позиция и тень пишутся напрямую в DOM (`transform`/`opacity`), React-рендер происходит только при смене кадра спрайта, поэтому 60 fps не вызывают ре-рендеров.
3. **FLIP-анимация `useWordChipFlip`** — плашки слов перелетают между банком и строкой ответа: перед изменением состояния запоминаются `getBoundingClientRect`, после рендера элемент получает старую позицию и плавно возвращается на место (`transform 290ms cubic-bezier(0.22, 1, 0.36, 1)`).

Глобальный выключатель — `settingsStore.animationsEnabled`. Когда он `false`: rAF-цикл не запускается, сердца не спавнятся, CSS-анимации не применяются, FLIP отключается; при этом клики, drag-and-drop и логика урока продолжают работать. Дополнительно `@media (prefers-reduced-motion: reduce)` отключает анимации на уровне CSS.

Ключевые константы движения (`useFrogWalk.ts`): скорость ходьбы 6–10 px/с по X и 4–7 px/с по Y, паузы 1.2–3 с (в основном 1.5–2.5 с), вероятность новой цели 0.75, смещение целей к центру 0.7, порог drag 6 px, длительность приземления 300 мс, пауза разворота 170 мс.

### 2.7. Telegram-слой и темы

`TelegramProvider` (в `App.tsx`) оборачивает всё приложение:

- **Инициализация SDK**: `webApp.ready()`, `webApp.expand()`, `disableVerticalSwipes?.()`, `setHeaderColor`/`setBackgroundColor` по `themeParams`; всё в `try/catch`, потому что старые клиенты не поддерживают часть методов.
- **Определение окружения**: `detectTelegram` считает приложением внутри Telegram, если `webApp.initData !== ''` или известна `platform` (не пустая и не `'unknown'`). Одного наличия `window.Telegram.WebApp` мало — скрипт SDK подключён и в обычном браузере.
- **Тема**: внутри Telegram — `colorScheme` из SDK с подпиской на событие `themeChanged`; вне — `matchMedia('(prefers-color-scheme: dark)')`. Тема применяется классами/атрибутами на `<html>`: `.dark` и `data-theme="light|dark"`, на них завязаны CSS-токены.
- **Пользователь**: `initDataUnsafe.user` читается только при валидных `id: number` и `first_name: string`; вне Telegram — `null`.
- **Haptics**: функция `haptic(type)` с проверкой наличия `HapticFeedback`.
- **Контекст**: `{ isTelegram, webApp, colorScheme, user, haptic }`, доступ через `useTelegram()`; хук бросает ошибку вне провайдера.

`index.html` подключает официальный скрипт `https://telegram.org/js/telegram-web-app.js`, задаёт `viewport-fit=cover`, `theme-color` для светлой/тёмной схемы и favicon из `src/assets/icons/lily.png`.

---

## 3. Справочник по файлам `src/`

Ниже — разбор всех 48 файлов кода в `src/` (4 корневых, 6 экранных компонентов, 3 UI-примитива, 1 хук, 9 файлов питомца, 3 файла данных, 4 файла уроков, 4 файла остальных фич, 2 сервиса, 4 файла Telegram-слоя, 2 файла модулей, 5 файлов сторов, 1 файл типов) и всех 32 файлов ассетов.

Обозначения: `→` — возвращаемый тип; параметры указаны с типами; «экспорт» — публичный символ модуля.

### 3.1. Корневые файлы

#### `src/main.tsx`

Точка входа приложения.

| Символ | Вид | Сигнатура / поведение |
|---|---|---|
| — | bootstrap | `ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(<React.StrictMode><App /></React.StrictMode>)` |

Логика: монтирует `<App/>` в `#root`, подключает `./index.css`. Провайдеры (Telegram и др.) намеренно поднимаются внутри `App`, чтобы bootstrap оставался минимальным.

#### `src/App.tsx`

Корневая композиция.

| Символ | Вид | Сигнатура |
|---|---|---|
| `App` | default-export компонент | `function App(): JSX.Element` |

Логика: `<TelegramProvider>` → `<div className="h-full w-full overflow-hidden bg-app-bg text-app-text">` → `<RootScreen />`. Никакой бизнес-логики.

#### `src/index.css`

Единственный глобальный stylesheet: директивы `@tailwind base/components/utilities`, `@font-face` для обоих шрифтов, дизайн-токены, базовые стили и пиксельные утилиты.

| Блок | Содержимое |
|---|---|
| `@font-face` ×3 | `Mediocre Cartoon` (TTF, 400); `Pixelify Sans` cyrillic (WOFF2, unicode-range кириллицы); `Pixelify Sans` latin (WOFF2, unicode-range латиницы и пунктуации) |
| `:root` | Светлая тема: ~40 переменных `--app-*` (bg, card, text, hint, ink, accent, blue, yellow, purple, orange, success, danger, screen, floor, panel, nav, level, food, satiety, тени, радиусы, safe-area) |
| `html.dark` | Тёмная тема: переопределение фонов/текста/ink; LCD-экран и игровая панель остаются прежними |
| `@layer base` | `html, body, #root { height: 100% }`; `body` — шрифт приложения, фон, `overflow: hidden`, `overscroll-behavior: none`, отключение tap-highlight; `img { image-rendering: pixelated }` |
| `@layer utilities` | `.pixel-frame`, `.pixel-frame-sm`, `.pixel-screen`, `.pixel-screen-inner`, `.pixel-floor`, `.pixel-checker`, `.lcd-scanlines`, `.pixel-grid-bg`, `.retro-room-bg`, `.pixel-btn` (+`:active`), `.pixel-btn-sm` (+`:active`), `.pixel-chip`, `.pixel-plate`, `.sprite-frame`, `.pixelated` |
| Анимации | `@keyframes pixel-bob`, `pixel-pop`, `pet-rise`, `hop-squash`; классы `.animate-pixel-bob`, `.animate-pixel-pop`, `.animate-pet-rise`, `.animate-hop-squash` |
| Медиа | `@media (prefers-reduced-motion: reduce)` отключает анимации и transition; `@supports (height: 100dvh)` задаёт динамическую высоту |

#### `src/vite-env.d.ts`

| Символ | Содержимое |
|---|---|
| — | `/// <reference types="vite/client" />` — типы импортов ассетов (`.png`, `.jpg`, `.woff2`, `.ttf`) и `import.meta.env` |

### 3.2. `src/types/` — контракт домена

#### `src/types/index.ts`

Единственный источник доменных типов; реализаций и импортов (кроме самого TypeScript) нет. Изменяется как контракт между модулями.

| Символ | Вид | Состав / сигнатура |
|---|---|---|
| `AppScreen` | type | `'start' \| 'main'` — экран приложения |
| `BottomTabId` | type | `'menu' \| 'lesson' \| 'shop' \| 'wardrobe' \| 'settings'` — id вкладок |
| `LessonStatus` | type | `'idle' \| 'assembling' \| 'correct' \| 'wrong' \| 'completed'` |
| `LessonMode` | type | `'choice' \| 'voice'` (`voice` — резерв) |
| `PetExpression` | type | `'idle' \| 'happy' \| 'sad' \| 'sleeping'` |
| `PetStats` | interface | `health: number; mood: number; satiety: number` (шкала 0..100) |
| `PetState` | interface | `name: string; stats: PetStats; expression: PetExpression; equippedItemIds: string[]; totalXp: number; lastInteractionAt: number \| null; coins: number; food: number; streak: number; lastVisitDate: string \| null` |
| `WordToken` | interface | `id: string; text: string` |
| `LessonTaskStatus` | type | `'pending' \| 'correct' \| 'wrong'` |
| `LessonTask` | interface | `id: string; petPhrase: string; translation: string; words: WordToken[]; correctWordIds: string[]` |
| `Lesson` | interface | `id: string; title: string; instruction: string; tasks: LessonTask[]; xpReward: number; mode?: LessonMode` |
| `LessonSession` | interface | `lessonId: string; selectedWordIds: string[]; status: LessonStatus; attempts: number` |
| `ShopItem` | interface | `id: string; title: string; description: string; emoji: string; price: number; category: 'outfit' \| 'food' \| 'accessory'; ownedByDefault?: boolean` |
| `TelegramUser` | interface | `id: number; first_name: string; last_name?: string; username?: string; language_code?: string; is_premium?: boolean` |
| `Unsubscribe` | type | `() => void` |
| `SoundId` | type | `'tap' \| 'correct' \| 'wrong' \| 'level-up' \| 'purchase'` |
| `AudioService` | interface | `isSupported: boolean; setEnabled(enabled: boolean): void; play(sound: SoundId): void; playPhrase(text: string, lang?: string): Promise<boolean>; stopAll(): void` |
| `VoiceInputService` | interface | `isSupported: boolean; isListening: boolean; start(): Promise<boolean>; stop(): void; onResult(callback: (text: string) => void): Unsubscribe` |
| `BottomTabModule` | interface | `id: BottomTabId; title: string; emoji: string; order: number; inNav?: boolean` |

### 3.3. `src/data/` — статические данные и конфигурация

#### `src/data/petConfig.ts`

Единственное место с дефолтами, лимитами и экономикой питомца; UI и сторы читают числа отсюда.

| Символ | Вид | Сигнатура / значение |
|---|---|---|
| `PetConfig` | interface | `defaultName: string; defaultStats: PetStats; expressions: Record<PetExpression, string>; maxStat: number; minStat: number; clickMoodGain: number; clickHealthGain: number; reactionTimeoutMs: number; levelThresholds: readonly number[]; defaultCoins: number; defaultFood: number` |
| `PET_CONFIG` | const | `defaultName: 'Таманг'`, `defaultStats: { health: 100, mood: 100, satiety: 60 }`, `expressions: { idle: '🐥', happy: '🥰', sad: '😢', sleeping: '😴' }`, `maxStat: 100`, `minStat: 0`, `clickMoodGain: 4`, `clickHealthGain: 1`, `reactionTimeoutMs: 1200`, `levelThresholds: [0, 50, 120, 220, 350, 520, 750, 1050]`, `defaultCoins: 120`, `defaultFood: 2` |
| `getPetLevel` | функция | `(totalXp: number): number` — уровень с 1: `0 → 1`, `50 → 2`, `120 → 3`; невалидный/отрицательный XP → 1 |
| `LevelProgress` | interface | `level: number; xpInLevel: number; xpForNextLevel: number \| null; percent: number` |
| `getLevelProgress` | функция | `(totalXp: number): LevelProgress` — прогресс внутри текущего уровня; на максимальном уровне `xpForNextLevel = null`, `percent = 100` |

#### `src/data/lessons.ts`

Мок-уроки английского языка и константа награды за верный ответ.

| Символ | Вид | Значение / сигнатура |
|---|---|---|
| `LESSON_CORRECT_MOOD_GAIN` | const | `4` — прибавка настроения за верный ответ |
| `lessons` | const `Lesson[]` | 4 урока × 5 заданий = 20 заданий |

Состав уроков:

| id | title | xpReward | Задания |
|---|---|---|---|
| `lesson-greetings` | Приветствие | 10 | `greetings-1…5` |
| `lesson-breakfast` | Завтрак | 15 | `breakfast-1…5` |
| `lesson-cat` | Питомец и кот | 20 | `cat-1…5` |
| `lesson-politeness` | Вежливость | 20 | `politeness-1…5` |

Правила данных (зафиксированы комментарием в файле): id слов уникальны внутри урока; `correctWordIds` ссылаются только на существующие `words.id` и задают верный порядок; `translation` совпадает с фразой из правильных слов, соединённых пробелом; в банке слов есть дистракторы; `mode: 'choice'` у всех уроков.

#### `src/data/shopItems.ts`

Мок-товары магазина и гардероба.

| Символ | Вид | Значение |
|---|---|---|
| `shopItems` | const `ShopItem[]` | 7 товаров |

| id | title | category | price | `ownedByDefault` |
|---|---|---|---|---|
| `item-hat` | Шляпа | outfit | 30 | да |
| `item-scarf` | Шарф | accessory | 40 | да |
| `item-fish` | Рыбка | food | 15 | да |
| `item-crown` | Корона | accessory | 120 | нет |
| `item-glasses` | Очки | accessory | 80 | нет |
| `item-sweater` | Свитер | outfit | 90 | нет |
| `item-cookie` | Печенье | food | 20 | нет |

### 3.4. `src/lib/` — сервисы

#### `src/lib/audio.ts`

Заглушка аудио-сервиса с зафиксированным интерфейсом `AudioService` (позже сюда можно подключить Web Audio API / HTMLAudioElement без правок вызывающего кода).

| Символ | Вид | Сигнатура / поведение |
|---|---|---|
| `audioEnabled` | module-level `let` | Текущий флаг включённости звука (по умолчанию `true`) |
| `audioService` | const `AudioService` | `isSupported: false` |
| — | метод | `setEnabled(enabled: boolean): void` — запоминает флаг |
| — | метод | `play(_sound: SoundId): void` — no-op; при выключенном звуке сразу выходит |
| — | метод | `playPhrase(_text: string, _lang?: string): Promise<boolean>` — всегда `Promise.resolve(false)` |
| — | метод | `stopAll(): void` — ничего не останавливает (заглушка) |

#### `src/lib/voice.ts`

Заглушка сервиса голосового ввода с интерфейсом `VoiceInputService`; микрофон не запрашивается, `isSupported = false`.

| Символ | Вид | Сигнатура / поведение |
|---|---|---|
| `voiceInputService` | const `VoiceInputService` | `isSupported: false`, `isListening: false` |
| — | метод | `start(): Promise<boolean>` — `Promise.resolve(false)` |
| — | метод | `stop(): void` — no-op |
| — | метод | `onResult(_callback: (text: string) => void): Unsubscribe` — возвращает корректную пустую функцию отписки |

#### `src/lib/telegram/index.ts`

Barrel-экспорт Telegram-слоя: `export * from './types'`, `'./useTelegram'`, `'./TelegramProvider'`.

#### `src/lib/telegram/types.ts`

Минимальная типизация официального SDK `window.Telegram.WebApp` — только используемые поля, без `any`; методы, которых может не быть в старых клиентах, опциональны.

| Символ | Вид | Состав |
|---|---|---|
| `TelegramThemeParams` | interface | `bg_color?`, `secondary_bg_color?`, `text_color?`, `hint_color?`, `link_color?`, `button_color?`, `button_text_color?`, `header_bg_color?` — все `string` |
| `TelegramHapticFeedback` | interface | `impactOccurred(style: 'light' \| 'medium' \| 'heavy' \| 'rigid' \| 'soft'): void; notificationOccurred(type: 'error' \| 'success' \| 'warning'): void; selectionChanged(): void` |
| `TelegramInitDataUnsafe` | interface | `user?: TelegramUser` |
| `TelegramWebApp` | interface | `initData: string; initDataUnsafe: TelegramInitDataUnsafe; colorScheme: 'light' \| 'dark'; themeParams: TelegramThemeParams; isExpanded: boolean; platform?: string; ready(): void; expand(): void; close(): void; disableVerticalSwipes?(): void; setHeaderColor?(color: string): void; setBackgroundColor?(color: string): void; onEvent(event: string, handler: () => void): void; offEvent(event: string, handler: () => void): void; HapticFeedback?: TelegramHapticFeedback` |
| `TelegramNamespace` | interface | `WebApp?: TelegramWebApp` |
| `Window` (global) | declaration | `interface Window { Telegram?: TelegramNamespace }` |

#### `src/lib/telegram/useTelegram.ts`

Контекст и хук доступа к Telegram-окружению. Контекст создан здесь, а не в провайдере, чтобы избежать циклического импорта.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `TelegramHapticType` | type | `'light' \| 'medium' \| 'heavy' \| 'success' \| 'error' \| 'warning'` |
| `TelegramContextValue` | interface | `isTelegram: boolean; webApp: TelegramWebApp \| null; colorScheme: 'light' \| 'dark'; user: TelegramUser \| null; haptic: (type: TelegramHapticType) => void` |
| `TelegramContext` | const | `createContext<TelegramContextValue \| null>(null)` |
| `useTelegram` | хук | `(): TelegramContextValue` — бросает `Error('useTelegram должен использоваться внутри <TelegramProvider>')` вне провайдера |

#### `src/lib/telegram/TelegramProvider.tsx`

Провайдер Telegram-окружения: инициализация SDK, синхронизация темы (внутри Telegram — из SDK, вне — из системных настроек), haptics, чтение пользователя.

| Символ | Вид | Сигнатура / поведение |
|---|---|---|
| `ColorScheme` | type (локальный) | `'light' \| 'dark'` |
| `THEME_EVENT` | const (локальный) | `'themeChanged'` |
| `getWebApp` | функция (локальная) | `(): TelegramWebApp \| null` — достаёт `window.Telegram?.WebApp`, если есть метод `ready` |
| `detectTelegram` | функция (локальная) | `(webApp: TelegramWebApp \| null): boolean` — `true`, если `initData !== ''` или `platform` не пустая и не `'unknown'` |
| `getPreferredScheme` | функция (локальная) | `(): ColorScheme` — `matchMedia('(prefers-color-scheme: dark)')`, фолбэк `'light'` |
| `getWebAppScheme` | функция (локальная) | `(webApp: TelegramWebApp): ColorScheme` — `colorScheme === 'dark' ? 'dark' : 'light'` |
| `readUser` | функция (локальная) | `(webApp: TelegramWebApp \| null): TelegramUser \| null` — проверяет `id: number` и `first_name: string` |
| `applyColorScheme` | функция (локальная) | `(scheme: ColorScheme): void` — `classList.toggle('dark', …)` и `data-theme` на `<html>` |
| `TelegramProvider` | компонент | `({ children }: { children: ReactNode }): JSX.Element` |

Внутренняя логика компонента: `useMemo` для `webApp`/`isTelegram`; `useState colorScheme`; эффект init SDK (`ready`, `expand`, `disableVerticalSwipes`, `setHeaderColor`, `setBackgroundColor` в `try/catch`); эффект подписки на тему (SDK `onEvent/offEvent` либо `matchMedia change`); эффект применения темы; `useCallback haptic(type)`; `useMemo user`; `useMemo value = { isTelegram, webApp, colorScheme, user, haptic }`; рендер `<TelegramContext.Provider>`.

### 3.5. `src/modules/` — реестр вкладок

#### `src/modules/index.ts`

`export * from './registry'` — публичный API слоя модулей. UI берёт вкладки через реестр, а не импортирует фичи напрямую.

#### `src/modules/registry.tsx`

Реестр вкладок нижней зоны: метаданные модуля + компонент контента.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `BottomTabEntry` | interface | `extends BottomTabModule { Component: ComponentType }` |
| `tabEntries` | const (локальная) | `BottomTabEntry[]` до сортировки |
| `bottomTabRegistry` | const | `BottomTabEntry[]`, отсортированный по `order` |
| `bottomTabById` | const (локальная) | `Map<BottomTabId, BottomTabEntry>`, строится один раз |
| `getBottomTab` | функция | `(id: BottomTabId): BottomTabEntry` — бросает `Error(\`Вкладка не найдена в реестре: ${id}\`)` при рассинхроне |

Записи реестра:

| id | title | emoji | order | inNav | Component |
|---|---|---|---|---|---|
| `menu` | Главная | 🏠 | 0 | да | `MenuView` |
| `shop` | Магазин | 🛍️ | 1 | да | `ShopView` |
| `wardrobe` | Гардероб | 👑 | 2 | да | `WardrobeView` |
| `settings` | Настройки | ⚙️ | 3 | да | `SettingsView` |
| `lesson` | Урок | 📖 | 4 | нет | `LessonView` |

Чтобы добавить вкладку: расширить `BottomTabId` в `src/types/index.ts`, создать модуль в `src/features/<module>/`, добавить запись в `tabEntries`.

### 3.6. `src/components/` — экранные компоненты

#### `src/components/RootScreen.tsx`

Корневой роутер экранов: читает `uiStore.screen` и рендерит `StartScreen` или `MainScreen`.

| Символ | Вид | Сигнатура |
|---|---|---|
| `RootScreen` | компонент | `function RootScreen()` |

Логика: селекторы `screen`, `soundEnabled`, `registerVisit`; эффект синхронизации `audioService.setEnabled(soundEnabled)`; эффект однократной отметки захода `registerVisit()`; рендер `screen === 'start' ? <StartScreen/> : <MainScreen/>`.

#### `src/components/StartScreen.tsx`

Стартовый экран: только пиксельная лягушка по центру, без текста; тап запускает приложение.

| Символ | Вид | Сигнатура |
|---|---|---|
| `StartScreen` | компонент | `function StartScreen()` |
| `handleStart` | локальная функция | `(): void` — `playSound('tap')`, `vibrate('light')`, `start()` |

Фон — `.retro-room-bg` (тёплая комната с мятным свечением и пиксельной сеткой), safe-area через `pt/pb-[calc(var(--app-safe-*)+1.5rem)]`. Картинка `start-frog.png` рендерится с `pixelated`, шириной `min(86vw,380px)`, анимацией `animate-pixel-bob` и `active:translate-y-1` только при включённых анимациях.

#### `src/components/MainScreen.tsx`

Главный экран из двух половин.

| Символ | Вид | Сигнатура |
|---|---|---|
| `MainScreen` | компонент | `function MainScreen()` |

Верхняя половина (`PetHalf`) постоянна и не размонтируется при смене вкладок, нижняя (`BottomHalf`) — динамическая зона.

#### `src/components/BottomHalf.tsx`

Нижняя половина: динамическая зона вкладки + постоянная навигация.

| Символ | Вид | Сигнатура |
|---|---|---|
| `BottomHalf` | компонент | `function BottomHalf()` |

Логика: `bottomTab` из `uiStore`; `tab = getBottomTab(bottomTab)`; `isMenu = bottomTab === 'menu'`. Для меню — тёмная панель `bg-app-panel` без скролла; для остальных вкладок — шапка `BackButton + tab.title` и скроллируемый контейнер `overflow-y-auto overscroll-contain`. Внизу всегда `<BottomNav/>`. Корневой `<section>` имеет `relative`, `border-t-3`, `min-h-0 flex-1` — это позволяет оверлеям карты/урока с `fixed inset-0 z-50` перекрывать навигацию.

#### `src/components/BottomNav.tsx`

Постоянная нижняя навигация: вкладки из реестра с `inNav !== false`, активная подсвечена.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `NAV_ICONS` | const (локальная) | `Record<BottomTabId, PixelIconName>` = `{ menu: 'lily', lesson: 'book', shop: 'chest', wardrobe: 'crown', settings: 'compass' }` |
| `navTabs` | const (локальная) | `bottomTabRegistry.filter((tab) => tab.inNav !== false)` |
| `BottomNav` | компонент | `function BottomNav()` |
| `handleOpen` | локальная функция | `(tab: BottomTabId): void` — `playSound('tap')`, `vibrate('light')`, `openTab(tab)` |

Каждая кнопка: `min-h-[62px]`, иконка `h-8 w-8`, подпись `text-[13px]`; активная — `bg-app-nav-active text-app-nav-active-text`, `aria-current="page"`. У контейнера `pb-[var(--app-safe-bottom)]`.

#### `src/components/BackButton.tsx`

Кнопка «Назад» в главное меню нижней зоны (показывается во всех вкладках, кроме `menu`).

| Символ | Вид | Сигнатура |
|---|---|---|
| `BackButton` | компонент | `function BackButton()` |
| `handleClick` | локальная функция | `(): void` — звук, вибрация, `backToMenu()` |

Стрелка нарисована CSS-треугольником (в Mediocre Cartoon нет глифа «←»), кнопка `pixel-btn-sm min-h-[44px]`, `aria-label="Вернуться в главное меню"`.

#### `src/components/hooks/useUiFeedback.ts`

Единая точка обратной связи интерфейса: звук и вибрация с учётом пользовательских настроек.

| Символ | Вид | Сигнатура / поведение |
|---|---|---|
| `HapticType` | type (локальный) | `'light' \| 'medium' \| 'heavy' \| 'success' \| 'error' \| 'warning'` |
| `useUiFeedback` | хук | `(): { playSound(sound: SoundId): void; vibrate(type?: HapticType): void }` |
| `playSound` | `useCallback` | `(sound: SoundId): void` — вызывает `audioService.play(sound)`, если `soundEnabled` |
| `vibrate` | `useCallback` | `(type: HapticType = 'light'): void` — вызывает `haptic(type)`, если `hapticsEnabled` |

Зависимости: `useTelegram().haptic`, `useSettingsStore(soundEnabled/hapticsEnabled)`.

### 3.7. `src/components/ui/` — пиксельные UI-примитивы

#### `src/components/ui/PixelButton.tsx`

Кнопка в стиле Duolingo: жёсткая 4 px тень, «вдавливание» при нажатии; цвета только из токенов.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `PixelButtonTone` | type | `'green' \| 'blue' \| 'cream' \| 'yellow'` |
| `PixelButtonSize` | type | `'md' \| 'sm'` |
| `TONE_CLASS` | const (локальная) | `Record<PixelButtonTone, string>`: green → `bg-app-accent text-app-accent-contrast`, blue → `bg-app-blue text-app-blue-contrast`, cream → `bg-app-card text-app-text`, yellow → `bg-app-yellow text-app-ink` |
| `SIZE_CLASS` | const (локальная) | `md`: `min-h-[52px] px-5 py-3 text-xl font-semibold`; `sm`: `min-h-[44px] px-3 py-2 text-base font-semibold` |
| `PixelButtonProps` | interface | `extends ButtonHTMLAttributes<HTMLButtonElement> { tone?: PixelButtonTone; size?: PixelButtonSize; children: ReactNode }` |
| `PixelButton` | компонент | `(props: PixelButtonProps)` — классы: базовый `pixel-btn`/`pixel-btn-sm`, flex-центрирование, тон, размер, пользовательский `className`; `type` по умолчанию `'button'` |

#### `src/components/ui/PixelPanel.tsx`

Панель с жёсткой 3 px рамкой и тенью 4 px без размытия.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `PixelPanelTone` | type | `'card' \| 'screen' \| 'cream'` |
| `TONE_CLASS` | const (локальная) | card → `bg-app-card`, screen → `bg-app-screen`, cream → `bg-app-accent-soft` |
| `PixelPanelProps` | interface | `{ children: ReactNode; className?: string; tone?: PixelPanelTone }` |
| `PixelPanel` | компонент | `(props: PixelPanelProps)` — `<div className="pixel-frame …">` |

#### `src/components/ui/PixelIcon.tsx`

Одна пиксельная иконка из набора игры; декоративная, скрыта от скринридеров.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `PixelIconName` | type | `'lily' \| 'chest' \| 'crown' \| 'compass' \| 'heart' \| 'coin' \| 'fire' \| 'strawberry' \| 'book'` |
| `ICON_SOURCES` | const (локальная) | `Record<PixelIconName, string>` — импорты PNG из `src/assets/icons` |
| `PixelIconProps` | interface (не экспортируется) | `{ name: PixelIconName; className?: string; style?: CSSProperties }` |
| `PixelIcon` | компонент | `({ name, className, style }: PixelIconProps)` — `<img alt="" aria-hidden draggable={false} className="pixelated shrink-0 select-none …">` |

### 3.8. `src/components/pet/` — питомец и сцена

#### `src/components/pet/FrogSprite.tsx`

Один кадр пиксельной лягушки; взгляд вправо реализуется зеркалированием `scaleX(-1)`.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `FrogSpriteState` | interface | `sheet: FrogSheetName; frame: number; facing: 'left' \| 'right'` |
| `FrogSpriteProps` | interface (локальная) | `{ sprite: FrogSpriteState }` |
| `FrogSprite` | компонент | `({ sprite }: FrogSpriteProps)` — обёртка с зеркалом + внутренний `.sprite-frame.pixelated` со `style={getFrogFrameStyle(sheet, frame)}` |

#### `src/components/pet/petSprites.ts`

Метаданные спрайт-листов лягушки и расчёт CSS-кадра.

| Символ | Вид | Сигнатура / значение |
|---|---|---|
| `SPRITE_FRAME_SIZE` | const | `64` — размер кадра во всех листах |
| `FrogSheetName` | type | `'idle' \| 'jump' \| 'fall' \| 'land' \| 'turn'` |
| `FrogSheet` | interface (локальная) | `url: string; frameWidth: number; frameHeight: number; columns: number; rows: number; frameCount: number` |
| `FROG_SHEETS` | const | `Record<FrogSheetName, FrogSheet>`: idle 2×2 (4 кадра), land 2×1 (2 кадра), jump/fall/turn 1×1 (1 кадр) |
| `FROG_CROP` | const | `{ x: 18, y: 24, width: 28, height: 16 }` — обрезка прозрачных полей; низ = линия лап |
| `FROG_IDLE_FRAME` | const | `1` — фиксированный idle-кадр (надутый живот, без «дыхания») |
| `FROG_SCALE` | const | `6` — целый масштаб |
| `FROG_DISPLAY_WIDTH` | const | `28 * 6 = 168` px |
| `FROG_DISPLAY_HEIGHT` | const | `16 * 6 = 96` px |
| `getFrogFrameStyle` | функция | `(sheetName: FrogSheetName, frame: number, scale: number = FROG_SCALE): CSSProperties` — clamp кадра, вычисление колонки/строки и `backgroundPosition` с учётом `FROG_CROP`; возвращает `width`, `height`, `backgroundImage`, `backgroundSize`, `backgroundPosition` |

#### `src/components/pet/PetHalf.tsx`

Верхняя половина главного экрана — «тамагочи-экран» с LCD-рамкой; не размонтируется при смене вкладок.

| Символ | Вид | Сигнатура |
|---|---|---|
| `PetHalf` | компонент | `function PetHalf()` |

Структура: `<section>` высотой `h-[58%] min-h-[240px]` (на экранах ≤640 px — `52%`) → тёмная полоса `bg-app-panel` с `PetHud` → `div.pixel-screen` (mint-LCD, `relative flex-1 overflow-hidden`) с `PetStage` внутри `absolute inset-0` и слоем `.lcd-scanlines` (`pointer-events-none`). Слой `PetOutfitSlot` временно не рендерится (закомментирован до появления пиксельных нарядов).

#### `src/components/pet/PetHud.tsx`

Верхний HUD: три тёмные плашки — уровень, серия заходов, монеты.

| Символ | Вид | Сигнатура / значение |
|---|---|---|
| `INK_TEXT_FROM_PERCENT` | const (локальная) | `25` — с какого заполнения текст на заливке тёмный |
| `PetHud` | компонент | `function PetHud()` |

Логика: селекторы `totalXp`, `coins`, `streak`; `progress = getLevelProgress(totalXp)`; плашка уровня — фон `bg-app-level-track`, заливка `bg-app-level-fill` шириной `progress.percent%`, подпись `Ур. {level}`; плашки серии (`PixelIcon fire`) и монет (`PixelIcon coin`). Высота полосы 42 px, «пиксельные» плашки `.pixel-plate`.

#### `src/components/pet/PetStage.tsx`

Сцена питомца: пол, тень, спрайт-лягушка (блуждание, ховер, клик, drag-and-drop) и пиксельные сердца.

| Символ | Вид | Сигнатура / значение |
|---|---|---|
| `MIN_FLOOR_HEIGHT` | const | `48` px |
| `FLOOR_HEIGHT_RATIO` | const | `0.22` — доля высоты сцены под пол |
| `HEART_ABOVE_HEAD_PX` | const | `14` — зазор сердец над спрайтом |
| `HEART_RISE_JITTER_PX` | const | `8` — случайный разброс вверх |
| `HEART_LIFETIME_MS` | const | `1000` — жизнь всплеска |
| `HEART_STAGGER_MS` | const | `70` — задержка между сердцами |
| `HEART_MIN_COUNT` / `HEART_MAX_COUNT` | const | `2` / `4` — сердец за всплеск |
| `HEART_TONES` | const | `['danger', 'accent', 'yellow']` |
| `HeartSpec` | interface (локальная) | `id: number; tone: HeartTone; leftPct: number; bottomPx: number; delayMs: number` |
| `TapFx` | interface (локальная) | `id: number; kind: 'none' \| 'tap' \| 'land'` |
| `clamp` | функция (локальная) | `(value: number, min: number, max: number): number` |
| `PetStage` | компонент | `function PetStage()` |

Внутренняя логика компонента:

- refs: `stageRef`, `frogRef`, `shadowRef`, `heartIdRef`, `heartTimersRef`, `fxIdRef`;
- state: `stageSize {width,height}`, `hitCount`, `hearts`, `fx`;
- `useLayoutEffect` — замер сцены через `ResizeObserver` (fallback `window resize`);
- `floorHeight = max(48, round(stageHeight * 0.22))` (`useMemo`);
- `clearHeartTimers()` — очистка таймеров; эффекты на выключение анимаций и размонтирование;
- `spawnHearts()` — 2–4 сердца над головой по реальному rect лягушки, со случайным разбросом, stagger и удалением по таймеру;
- `handleTap()` — `hitCount++`, `petClick()`, `vibrate('light')`, `playSound('tap')`, сердца и pop-эффект при включённых анимациях;
- `handleLand()` — squash-эффект приземления;
- `useFrogWalk({ stageRef, frogRef, shadowRef, stageWidth, stageHeight, floorHeight, animationsEnabled, onTap: handleTap, onLand: handleLand })` — источник `sprite` и pointer-хендлеров;
- `handleStagePointerMove` — для `mouse`/`pen` вызывает `reactToPointer(clientX)`; `handleKeyDown` — Enter/Space = тап; `handleContextMenu` — блок контекстного меню;
- рендер: пол `.pixel-floor`; тень (`FROG_SHADOW_WIDTH`, `bg-app-ink opacity-25`); лягушка `role="button"` (`168×96`, `touch-none`, `data-hit-count`); слой сердец с `.animate-pet-rise`.

#### `src/components/pet/useFrogWalk.ts`

Самый большой хук проекта (844 строки): блуждание по полу, развороты, ховер-реакции, drag-and-drop, падение и приземление.

Экспортируемые значения:

| Символ | Вид | Сигнатура / значение |
|---|---|---|
| `FROG_SHADOW_WIDTH` | const | `Math.round(168 * 0.6) = 101` px |
| `DRAG_THRESHOLD` | const | `6` px |
| `FrogMode` | type (локальный) | `'walk' \| 'held' \| 'lifted' \| 'hop' \| 'falling' \| 'landing'` |
| `WalkPhase` | type (локальный) | `'idle' \| 'turning' \| 'moving'` |
| `PressState` | interface (локальная) | `pointerId: number; startClientX: number; startClientY: number; grabOffsetX: number; startLift: number; startBaseline: number; lifted: boolean` |
| `SceneSize` | interface (локальная) | `width: number; height: number; floorHeight: number` |
| `WalkBounds` | interface (локальная) | `minX: number; maxX: number; horizonY: number; maxY: number` |
| `WalkGoal` | interface (локальная) | `x: number; baselineY: number` |
| `WalkMotion` | interface (локальная) | `speedX: number; speedY: number` |
| `FrogDirection` | type (локальный) | `1 \| -1` |
| `FrogFacing` | interface (локальная) | `{ value: 'left' \| 'right' }` |
| `UseFrogWalkParams` | interface | `stageRef; frogRef; shadowRef: RefObject<HTMLDivElement>; stageWidth: number; stageHeight: number; floorHeight: number; animationsEnabled: boolean; onTap: () => void; onLand: () => void` |
| `UseFrogWalkResult` | interface | `sprite: FrogSpriteState; handlePointerDown/Move/Up/Cancel/LostPointerCapture: (event: ReactPointerEvent<HTMLDivElement>) => void; reactToPointer: (clientX: number) => void` |
| `clamp` | функция (локальная) | `(value: number, min: number, max: number): number` |
| `randomBetween` | функция (локальная) | `(min: number, max: number): number` — `[min, max)` |
| `getBobLift` | функция (локальная) | `(phase: number): number` — `abs(sin(phase / 16 * π)) * 2` |
| `getIdlePauseMs` | функция (локальная) | `(): number` — 70% случаев 1500–2500 мс, иначе 1200–3000 мс |
| `pickCenterBiased` | функция (локальная) | `(min: number, max: number): number` — с вероятностью 0.7 попадает в среднюю треть |
| `useFrogWalk` | хук | `(params: UseFrogWalkParams): UseFrogWalkResult` |

Внутренние ref-состояния: позиция `xRef`, `baselineYRef`, `liftRef`, направление/взгляд, режим, фаза, цель, скорости, пауза, фаза покачивания, время разворота, параметры подскока/падения, время приземления, время последней ховер-реакции, активный `PressState`, флаг инициализации, размер сцены, флаги/колбэки анимаций, `spriteStateRef` + state `sprite`.

Ключевые внутренние функции:

| Функция | Сигнатура | Логика |
|---|---|---|
| `applySprite` | `(next: FrogSpriteState): void` | Меняет кадр только при реальном изменении (sheet/frame/facing) |
| `writeVisual` | `(): void` | Пишет `transform` лягушки и тени напрямую в DOM; тень сплющивается и бледнеет с высотой |
| `getWalkBounds` | `(): WalkBounds` | X — 8–92% ширины с поправкой на половину спрайта; Y — от горизонта пола до `height - 6`; при слишком узкой сцене ставит по центру |
| `clampX` / `clampBaseline` | `(value: number): number` | Ограничение координат границами сцены |
| `getMaxLift` | `(): number` | Потолок подъёма: минимум из `height - 96 - 8` и `baselineY - 96 - 8` |
| `chooseGoal` | `(now: number): void` | 12 попыток подобрать цель не ближе 40 px по X / 16 px по Y; ставит скорости 6–10 и 4–7 px/с; при цели сзади — разворот `turn` на 170 мс |
| `arriveAtGoal` | `(now: number): void` | Фиксирует позицию, включает idle-кадр и паузу 1.2–3 с |
| `step` | `(now: number, dt: number): void` | Один шаг rAF: ветки `walk`/`hop`/`falling`/`landing`; в `walk` — turning/idle/moving с покачиванием корпуса |
| `handlePointerDown` | `(event): void` | Захват указателя, `held`, отмена текущего движения, `setPointerCapture` в `try/catch` |
| `handlePointerMove` | `(event): void` | После 6 px — `lifted`; вверх — подъём, вниз — сначала гашение подъёма, затем сдвиг базовой линии |
| `finishPress` | `(event, cancelled: boolean): void` | Отпускание: падение (`fall`, длительность 240–640 мс) или тап (`onTap`, кроме cancel) |
| `handlePointerUp/Cancel/LostPointerCapture` | `(event): void` | Обёртки `finishPress` |
| `reactToPointer` | `(clientX: number): void` | Разворот к указателю; с вероятностью 0.5 подскок `hop` (16 px, 340 мс); не чаще раза в 8 с |

rAF-цикл запускается только при `animationsEnabled`; `dt` ограничен 0.05 с. На первом кадре геометрии питомец ставится в центр рабочей области, при ресайзе координаты клампятся.

#### `src/components/pet/PetStats.tsx`

Полоски здоровья и настроения (компонент временно не рендерится в UI, но сохранён).

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `StatBarProps` | interface (локальная) | `label: string; value: number; toneClass: string; animated: boolean` |
| `StatBar` | компонент (локальный) | `({ label, value, toneClass, animated }: StatBarProps)` — clamp 0..100, `role="progressbar"`, `aria-valuemin/max/now`, заливка с `transition-[width] duration-300` при анимациях |
| `PetStats` | компонент | `function PetStats()` — сетка 2 колонки: «Здоровье» (`bg-app-success`) и «Настроение» (`bg-app-accent`) |

#### `src/components/pet/PetOutfitSlot.tsx`

Слой надетых предметов вокруг питомца (эмодзи-бейджи) + пустой контейнер под будущие анимации.

| Символ | Вид | Сигнатура / значение |
|---|---|---|
| `SLOT_POSITIONS` | const (локальная) | 5 Tailwind-позиций по кругу (`left-[4%] top-[14%]`, …) |
| `PetOutfitSlot` | компонент | `function PetOutfitSlot()` |

Логика: `equippedItemIds` → поиск в `shopItems` → фильтрация undefined; бейдж `h-9 w-9` с эмодзи, `animate-pop` при включённых анимациях; пустой слой `data-slot="pet-animation-layer"` — точка интеграции будущих эффектов. Сейчас не рендерится из `PetHalf`.

#### `src/components/pet/PixelHeart.tsx`

Пиксельное сердце 5×5, нарисованное CSS-сеткой из палитровых цветов.

| Символ | Вид | Сигнатура / значение |
|---|---|---|
| `HeartTone` | type | `'danger' \| 'accent' \| 'yellow'` |
| `HEART_TONE_CLASS` | const (локальная) | danger → `bg-app-danger`, accent → `bg-app-accent`, yellow → `bg-app-yellow` |
| `PIXEL_HEART_MASK` | const | 25 чисел 0/1 — маска сердца |
| `HEART_CELL_PX` | const | `6` px (итого 30×30) |
| `PixelHeart` | компонент | `({ tone }: { tone: HeartTone })` — `grid 5×5`, закрашенные ячейки получают класс тона |

### 3.9. `src/features/` — вкладки нижней зоны

Каждая фича — самостоятельный модуль вкладки; фичи не импортируют друг друга и общаются только через сторы, типы и общие компоненты.

#### `src/features/menu/MenuView.tsx`

Главное меню: тёмная игровая панель с сытостью, запасом еды и CTA «На болото».

| Символ | Вид | Сигнатура |
|---|---|---|
| `MenuView` | компонент | `function MenuView()` |
| `satietyPercent` | локальная `const` | `Math.min(100, Math.max(0, Math.round(satiety)))` |
| `handleLesson` | локальная функция | `(): void` — `playSound('tap')`, `vibrate('light')`, `openTab('lesson')` |

Логика: селекторы `stats.satiety`, `food`, `openTab`. Вёрстка: строка с `PixelIcon heart`, подписью «Сытость», `role="progressbar"` (0..100) шириной 88% и плашкой еды `72×72` с `PixelIcon strawberry` и `x{food}`; ниже — `PixelButton tone="green"` высотой 72–132 px на всю ширину с иконкой книги и текстом «На болото». Панель занимает всю зону и не скроллится (`justify-between`).

#### `src/features/lesson/LessonView.tsx`

Переключатель содержимого вкладки «Урок».

| Символ | Вид | Сигнатура |
|---|---|---|
| `LessonView` | компонент | `function LessonView()` |

Логика: селектор находит `currentLesson` по `currentLessonId`; рендер `currentLesson === undefined ? <SwampMap/> : <LessonSession lesson={currentLesson}/>`.

#### `src/features/lesson/SwampMap.tsx`

Карта болота: змейка кувшинок по прогрессу, звёзды, замки, боковые награды, разделитель глав, автоскролл.

| Символ | Вид | Сигнатура / значение |
|---|---|---|
| `StarRow` | компонент (локальный) | `({ filled }: { filled: number })` — три звезды `star-yellow`/`star-gray` над узлом, `absolute -top-4`, `w-max -translate-x-[55%]` |
| `getNodeX` | функция (локальная) | `(index: number): 104 \| 144 \| 184` — X-координата центра в контейнере `w-72` (288 px): 3-й урок (index 2) по центру 144, остальные змейкой 104/184 |
| `getNodeOffsetClass` | функция (локальная) | `(index: number): string` — Tailwind-смещение: `translate-x-0` / `-translate-x-10` / `translate-x-10` |
| `SwampMap` | компонент | `function SwampMap()` |

Внутренняя логика компонента:

- `activeIndex` (`useMemo`): первый урок, которого нет в `completedLessonIds`; если все пройдены — `lessons.length` (активного узла нет);
- `pathD` (`useMemo`): `M/L x y` по всем урокам, где `y = 40 + index * 100 + (index > 3 ? 84 : 0)`, плюс боковая ветка `M 40 240 H 248` при `lessons.length > 2`; путь рисуется белым пунктиром `strokeWidth=4 strokeDasharray="6,6"`;
- `activeNodeRef` + `useEffect`: при монтировании `scrollIntoView({ behavior: 'auto', block: 'center' })`;
- оверлей: `fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#2f6b5c]` с повторяющимся фоном `swamp-bg.jpg`;
- шапка `sticky top-0 z-20`: кнопка «‹» (`pixel-frame-sm`, `bg-[#3f6b38]`) вызывает `useUiStore.getState().backToMenu()`, заголовок «Глава 1: Приветствия»;
- декорации `reeds.png` по краям; узлы в контейнере `w-72`, вертикальный ритм `gap-y-5` + `h-20` (центры через 100 px);
- статусы: `isCompleted` (index < activeIndex) — `lily-default` + 3 звезды; `isActive` — `lily-active` + лягушка `getFrogFrameStyle('idle', FROG_IDLE_FRAME, 3)` (`translate-y-2`); `isLocked` — `lily-locked` + `lock.png`; кликабельны только `index <= activeIndex`, клик — `startLesson(lesson.id)`;
- у 3-го урока (index 2) — боковые награды: слева `node-coins.png` с подписью «+МОНЕТЫ», справа `node-loot.png` с «+ЛУТ»;
- после 4-го урока (index 3) — разделитель «Глава 2: Путешествия» (`h-16`, пунктирные линии по бокам); визуальный сдвиг узлов после разделителя заложен в `pathD` (chapterOffset).

#### `src/features/lesson/LessonSession.tsx`

Экран прохождения урока в стиле Duolingo: реплика питомца → сборка перевода из чипов → проверка → обратная связь → следующее задание → итоговый экран.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `LessonStage` | компонент (локальный) | `({ children }: { children: ReactNode })` — `fixed inset-0 z-50 bg-[#263533]`, внутри `max-w-md` с фоном `less.png` на весь экран |
| `LessonExitButton` | компонент (локальный) | `({ onClick, hidden = false }: { onClick: () => void; hidden?: boolean })` — круглая кнопка «‹» `left-4 top-4`, при `hidden` — `pointer-events-none opacity-0` |
| `TASK_SEGMENT_TONE` | const (локальная) | `Record<LessonTaskStatus, string>`: pending → `bg-[#3B504C]`, correct → `bg-[#7ED957]`, wrong → `bg-[#E05A47]` |
| `LessonProgressBar` | компонент (локальный) | `({ taskStatuses, currentTaskIndex, animationsEnabled, isCompleted = false })` — сегментированная шкала; белый светящийся ползунок шириной `100/total %` и сдвигом `translateX(currentTaskIndex * 100%)`; на итоговом экране шкала растягивается на всю ширину (`left-4` вместо `left-[72px]`), все сегменты зелёные, ползунок скрыт, добавлено зелёное свечение |
| `ANSWER_LINE_PATTERN` | const (локальная) | SVG data-URI «· — · —» (штрих 8×2, точка 2×2, шаг 18 px) для двух линий ответа |
| `LessonSession` | компонент | `({ lesson }: { lesson: Lesson })` |

Логика компонента `LessonSession`:

- селекторы `lessonStore`: `selectedWordIds`, `status`, `attempts`, `currentTaskIndex`, `taskStatuses`, `selectWord`, `removeWordAt`, `clearAnswer`, `checkAnswer`, `nextTask`, `exitLesson`; `settingsStore.animationsEnabled`; `useUiFeedback`; `useWordChipFlip(selectedWordIds, animationsEnabled)`;
- обработчики: `handleSelectWord(wordId)` — `captureChipRects()` + звук + `selectWord`; `handleRemoveWord(index)` — `captureChipRects()` + вибрация + `removeWordAt`; `handleClear()` — звук + `clearAnswer`; `handleCheck()` — `checkAnswer()`, звук `correct`/`wrong`, вибрация `success`/`error`; `handleNext()` — звук + `nextTask`; `handleExit()` — звук + `exitLesson`;
- эффект победного отклика ровно один раз при переходе `status` в `'completed'` (сравнение через `previousStatusRef`);
- **итоговый экран** (`status === 'completed'`): `taskCount = lesson.tasks.length`; `errorCount = max(0, attempts - taskCount)`; `accuracy = round(taskCount / max(attempts, taskCount) * 100)`; `estimatedMinutes = max(1, round(taskCount * 0.4))`; три карточки статистики (Время/Ошибки/Точность), блок «Добыча» с тремя слотами (жёстко зашиты `+25 XP`, `+15` монет, «Сундук»), лягушка с облачком «Отлично! Урок пройден!» и кнопка «Дальше», вызывающая `exitLesson()`;
- **экран задания**: `task = lesson.tasks[currentTaskIndex] ?? lesson.tasks[0]`; `selectedWords` — выбранные слова в порядке id; `isAnswerLocked = status === 'correct' || 'wrong'`; эталон `expectedWords` — `task.translation.trim().split(/\s+/).map(lower + strip [.,!?;:])`; `rawExpectedWords` — с регистром и пунктуацией для ширины слотов; `missingWordCount = isWrong ? max(0, expectedWords.length - selectedWords.length) : 0`;
  - слой ответа (`min-h-[104px]`, две пунктирные линии на `top-[44px]` и `top-[96px]`): выбранные слова — кнопки, удаляются по клику; после проверки слова подсвечиваются зелёным/коралловым по позиционному совпадению с эталоном; недостающие слова — пунктирные слоты с «?»;
  - банк слов: все слова в исходном порядке; выбранные заменяются невидимой тенью того же размера, чтобы сетка не «прыгала»;
  - нижние кнопки: до проверки — «Очистить» + «Проверить» (неактивны при пустом ответе), после — одна кнопка «Дальше» (зелёная при верном ответе, коралловая при ошибке).

#### `src/features/lesson/useWordChipFlip.ts`

FLIP-анимация перелёта плашек слов между банком и строкой ответа.

| Символ | Вид | Сигнатура / логика |
|---|---|---|
| `useWordChipFlip` | хук | `(selectedWordIds: string[], animationsEnabled: boolean): { registerChip: (wordId: string) => (element: HTMLButtonElement \| null) => void; captureChipRects: () => void }` |

Внутренние refs: `chipElementsRef: Map<string, HTMLButtonElement>` (активная кнопка слова), `pendingRectsRef: Map<string, DOMRect>` (позиции до обновления). `registerChip(wordId)` — ref-колбэк, кладёт/удаляет элемент; `captureChipRects()` — сохраняет `getBoundingClientRect()` всех видимых плашек перед изменением состояния. `useLayoutEffect` по `[selectedWordIds, animationsEnabled]`: для каждой плашки со старым rect вычисляет `dx/dy`, мгновенно ставит `translate(dx,dy)`, форсирует reflow, затем через `requestAnimationFrame` включает `transform 290ms cubic-bezier(0.22, 1, 0.36, 1)` и возвращает в `translate(0,0)`; завершение — по `transitionend` или страховочному таймауту 320 мс; cleanup снимает слушатели и стили.

#### `src/features/shop/ShopView.tsx`

Витрина магазина: сетка мок-товаров; предметы «по умолчанию» можно надеть/снять, остальные — «Скоро».

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `CATEGORY_LABELS` | const (локальная) | `Record<ShopItem['category'], string>` = `{ outfit: 'Наряд', food: 'Еда', accessory: 'Аксессуар' }` |
| `ShopView` | компонент | `function ShopView()` |
| `handleToggleEquip` | локальная функция | `(item: ShopItem): void` — `equipItem`/`unequipItem` по наличию в `equippedItemIds`, затем звук и вибрация |

Карточка: `pixel-frame bg-app-card p-2.5`, эмодзи `text-3xl`, бейдж «Надето» (`pixel-chip`), название, описание (`line-clamp-3`), категория. Для `ownedByDefault` — активная кнопка «Надеть»/«Снять» (`min-h-[44px]`); иначе — disabled-кнопка с ценой `{price} 🪙` и подписью «Скоро». Покупки не списывают монеты.

#### `src/features/wardrobe/WardrobeView.tsx`

Гардероб: только наряды и аксессуары (`category !== 'food'`), надевание/снятие через `petStore`.

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `CATEGORY_LABELS` | const (локальная) | `{ outfit: 'Наряд', accessory: 'Аксессуар', food: 'Еда' }` |
| `wardrobeItems` | const (локальная) | `shopItems.filter((item) => item.category !== 'food')` |
| `WardrobeView` | компонент | `function WardrobeView()` |
| `handleToggleEquip` | локальная функция | `(item: ShopItem): void` — как в магазине |

Предмет доступен, если `ownedByDefault === true || isEquipped`; используется `PixelButton size="sm"` с тоном `green`/`cream`. Остальные — disabled «Скоро».

#### `src/features/settings/SettingsView.tsx`

Настройки: звук, вибрация, анимации, сброс данных, блок «О приложении». Подтверждение сброса — инлайн-диалог (без `alert`/`confirm`).

| Символ | Вид | Сигнатура / состав |
|---|---|---|
| `APP_VERSION` | const (локальная) | `'0.1.0'` |
| `ToggleRowProps` | interface (локальная) | `label: string; hint: string; emoji: string; checked: boolean; onChange: () => void; animated: boolean` |
| `ToggleRow` | компонент (локальный) | `({ label, hint, emoji, checked, onChange, animated }: ToggleRowProps)` — `role="switch"`, `aria-checked`, пиксельный тумблер `h-7 w-12` с квадратным бегунком (`translate-x-[20px]`) |
| `ResetTarget` | type (локальный) | `'pet' \| 'progress'` |
| `SettingsView` | компонент | `function SettingsView()` |

Внутренняя логика: state `resetTarget` (какой сброс подтверждается) и `notice` (уведомление, автоскрытие через 2600 мс); обработчики `handleToggleSound` (инвертирует + вибрация), `handleToggleHaptics` (инвертирует; при включении сразу даёт `haptic('light')` в обход старого значения настройки), `handleToggleAnimations` (инвертирует + звук + вибрация), `handleAskReset(target)`, `handleCancelReset()`, `handleConfirmReset()` — вызывает `resetPet()`/`resetProgress()`, ставит notice, звук, вибрацию `success`. Блок «О приложении» показывает `APP_VERSION`, краткое описание стека и статус «✅ Запущено внутри Telegram» / «🌐 Открыто в браузере» по `isTelegram`.

### 3.10. `src/assets/` — статические ресурсы

Все PNG/JPG импортируются через Vite (`import url from '@/assets/...'`). Пиксельная графика рендерится с `image-rendering: pixelated`.

#### `src/assets/` (корень)

| Файл | Назначение |
|---|---|
| `start-frog.png` | Лягушка-«устройство» стартового экрана (`StartScreen`) |

#### `src/assets/fonts/`

| Файл | Назначение |
|---|---|
| `mediocre-cartoon.ttf` | Основной TTF-шрифт интерфейса, weight 400 |
| `mediocre-cartoon-COPYRIGHT.txt` | Источник и лицензия Mediocre Cartoon |
| `pixelify-sans-cyrillic.woff2` | Фолбэк Pixelify Sans для кириллицы (weight 400–700, `unicode-range`) |
| `pixelify-sans-latin.woff2` | Фолбэк Pixelify Sans для латиницы и пунктуации |

#### `src/assets/icons/`

| Файл | Назначение |
|---|---|
| `book.png` | Вкладка «Урок», CTA «На болото» |
| `chest.png` | Вкладка «Магазин» |
| `coin.png` | Монеты в HUD |
| `compass.png` | Вкладка «Настройки» |
| `crown.png` | Вкладка «Гардероб» |
| `fire.png` | Серия ежедневных заходов (streak) в HUD |
| `heart.png` | Иконка сытости в меню |
| `less.png` | Фон экрана урока (`LessonSession`) |
| `lily.png` | Favicon приложения (`index.html`) |
| `lily-active.png` | Кувшинка текущего урока на карте |
| `lily-default.png` | Кувшинка пройденного урока |
| `lily-locked.png` | Кувшинка заблокированного урока |
| `lock.png` | Замок на заблокированном узле карты |
| `node-coins.png` | Боковая награда «+МОНЕТЫ» и слот «Добычи» |
| `node-loot.png` | Боковая награда «+ЛУТ» и слот «Добычи» |
| `reeds.png` | Болотные декорации по краям карты |
| `star-gray.png` | Пустая звезда в `StarRow` |
| `star-yellow.png` | Заполненная звезда и слот «Добычи» |
| `strawberry.png` | Запас еды в меню |
| `swamp-bg.jpg` | Фон карты болота |

#### `src/assets/pet/`

| Файл | Кадры | Статус |
|---|---|---|
| `idle.png` | 2×2, 4 кадра (кадр 1 — рабочий idle) | используется |
| `land.png` | 2×1, 2 кадра | используется |
| `jump.png` | 1×1, 1 кадр | используется |
| `fall.png` | 1×1, 1 кадр | используется |
| `turn.png` | 1×1, 1 кадр | используется |
| `death.png` | — | резерв, не подключён |
| `hurt.png` | — | резерв, не подключён |

## 4. Сторы состояния: поля и экшены

Состояние приложения — пять zustand-сторов в `src/store/`. Четыре из них персистятся в `localStorage` (`persist`), `uiStore` живёт только в памяти.

| Стор | Файл | Ключ в localStorage | Версия | Что персистится |
|---|---|---|---|---|
| `usePetStore` | `src/store/petStore.ts` | `tamang.pet` | 2 | всё, кроме `expression` (partialize) |
| `useLessonStore` | `src/store/lessonStore.ts` | `tamang.lesson-progress` | 1 | только `completedLessonIds` |
| `useSettingsStore` | `src/store/settingsStore.ts` | `tamang.settings` | 1 | все три флага |
| `useUiStore` | `src/store/uiStore.ts` | — | — | не персистится |

Все сторы создаются через `create<T>()(...)`, типы состояний экспортируются (`PetStoreState`, `LessonStoreState`, `UiStoreState`, `SettingsStoreState`). В `src/store/index.ts` — баррель-реэкспорт всех сторов.

### 4.1. `usePetStore` — питомец, экономика, прогресс

#### Поля состояния

| Поле | Тип | Начальное значение | Описание |
|---|---|---|---|
| `name` | `string` | `'Таманг'` | Имя питомца (до 24 символов) |
| `stats` | `PetStats` | `{ health: 100, mood: 100, satiety: 60 }` | Здоровье, настроение, сытость (0–100) |
| `expression` | `PetExpression` | `'idle'` | Текущая эмоция; в localStorage не пишется |
| `equippedItemIds` | `string[]` | `[]` | Надетые предметы (id из `shopItems`) |
| `totalXp` | `number` | `0` | Накопленный опыт |
| `lastInteractionAt` | `number \| null` | `null` | Время последнего тапа по питомцу (мс) |
| `coins` | `number` | `120` | Монеты |
| `food` | `number` | `2` | Запас еды |
| `streak` | `number` | `1` | Серия ежедневных заходов |
| `lastVisitDate` | `string \| null` | `null` | Дата последнего захода `YYYY-MM-DD` |

#### Экшены

| Экшен | Сигнатура | Логика |
|---|---|---|
| `addXp` | `(amount: number): void` | Игнорирует `NaN`/`Infinity`/значения ≤ 0; прибавляет `Math.round(amount)` к `totalXp` |
| `petClick` | `(): void` | `mood + 4`, `health + 1` с клампом 0–100; `expression = 'happy'`; обновляет `lastInteractionAt`; планирует сброс эмоции в `'idle'` через 1200 мс (модульный таймер, предыдущий очищается) |
| `applyStatDelta` | `(delta: Partial<PetStats>): void` | Прибавляет дельты, клампит каждую характеристику в 0–100 и округляет |
| `setExpression` | `(expression: PetExpression): void` | Устанавливает эмоцию и очищает таймер автосброса |
| `equipItem` | `(itemId: string): void` | Пустой id и дубликаты игнорируются; иначе добавляет в `equippedItemIds` |
| `unequipItem` | `(itemId: string): void` | Удаляет id из `equippedItemIds` (если есть) |
| `renamePet` | `(name: string): void` | `trim()`; пустая строка игнорируется; обрезает до `MAX_NAME_LENGTH = 24` |
| `registerVisit` | `(): void` | Считает локальную дату `YYYY-MM-DD`; повторный заход в тот же день — no-op; если `lastVisitDate` = вчера — `streak + 1`, иначе сбрасывает в `1`; сохраняет дату |
| `resetPet` | `(): void` | Возвращает начальное состояние питомца (DEFAULT_PERSISTED_STATE) |

#### Вспомогательные функции модуля

| Функция / константа | Сигнатура | Назначение |
|---|---|---|
| `MAX_NAME_LENGTH` | `const = 24` | Максимальная длина имени |
| `getLocalDateKey` | `(date: Date): string` | Локальная дата в формате `YYYY-MM-DD` (без UTC-сдвига) |
| `clampStat` | `(value: number): number` | Отбрасывает нечисловые значения (→ 0) и клампит в 0–100 |
| `normalizeStat` | `(value: unknown, fallback: number): number` | Безопасно приводит значение из хранилища к числу |
| `normalizeCount` | `(value: unknown, fallback: number): number` | Приводит счётчик (монеты, еда, XP, streak) к неотрицательному целому |
| `migratePersistedState` | `(persisted: unknown): Partial<PetStoreState>` | Миграция v1 → v2 и защита от повреждённых данных |
| `applyDelta` | `(stats: PetStats, delta: Partial<PetStats>): PetStats` | Чистая функция сложения и клампа характеристик |
| `scheduleIdleReset` / `clearReactionTimer` | `(): void` | Модульные таймеры автосброса эмоции |

`persist` настроен на `version: 2` с `migrate`, `partialize` исключает `expression`, чтобы после перезапуска питомец был в `idle`.

### 4.2. `useLessonStore` — прохождение урока

#### Поля состояния

| Поле | Тип | Начальное значение | Описание |
|---|---|---|---|
| `lessons` | `Lesson[]` | `lessonsData` | Каталог уроков (из `src/data/lessons.ts`) |
| `currentLessonId` | `string \| null` | `null` | Активный урок; `null` — показана карта |
| `selectedWordIds` | `string[]` | `[]` | Выбранные слова в порядке выбора |
| `status` | `LessonStatus` | `'idle'` | `'idle' \| 'assembling' \| 'correct' \| 'wrong' \| 'completed'` |
| `attempts` | `number` | `0` | Число проверок ответа (включая ошибочные) |
| `completedLessonIds` | `string[]` | `[]` | Пройденные уроки (единственное персистимое поле) |
| `currentTaskIndex` | `number` | `0` | Индекс текущего задания |
| `taskStatuses` | `LessonTaskStatus[]` | `[]` | Статусы заданий `'pending' \| 'correct' \| 'wrong'` |
| `isReviewRound` | `boolean` | `false` | Идёт раунд повторения ошибочных заданий |

#### Экшены

| Экшен | Сигнатура | Логика |
|---|---|---|
| `startLesson` | `(lessonId?: string): void` | Запускает переданный урок, иначе первый непройденный, иначе `lessonsData[0]`; сбрасывает сессию (`IDLE_SESSION`), `attempts = 0`, `taskStatuses` по числу заданий |
| `selectWord` | `(wordId: string): void` | Не работает при `status` = `correct`/`wrong`/`completed`, при отсутствии урока/задания, для чужого слова и для дубликата; иначе добавляет id и ставит `status = 'assembling'` |
| `removeWordAt` | `(index: number): void` | Только в `assembling` и в пределах массива; удаляет выбранное слово |
| `clearAnswer` | `(): void` | Очищает `selectedWordIds`; если ответ уже проверен — возвращает `status = 'assembling'` |
| `checkAnswer` | `(): boolean` | `false` без урока/задания, при `completed` и при неверном ответе; `true`, если ответ уже верный; увеличивает `attempts`; правильный ответ помечает задание `correct`, ставит `status = 'correct'`, возвращает `true`; неверный — `taskStatuses[current] = 'wrong'` (если не был `correct`), `status = 'wrong'`, возвращает `false` |
| `nextTask` | `(): void` | Только после `correct`/`wrong`. Сначала пытается перейти к следующему непройденному заданию; если таких нет — к первому ошибочному и включает `isReviewRound = true`; если ошибочных нет — к первому `pending`; если все задания решены — `status = 'completed'`, урок добавляется в `completedLessonIds` (при первом прохождении — `pet.addXp(lesson.xpReward)` и `pet.applyStatDelta({ mood: 4 })`), `currentTaskIndex` указывает на последнее задание |
| `nextLesson` | `(): void` | Ищет по кругу следующий непройденный урок после текущего; если не нашёл — `status = 'completed'` (карта) |
| `exitLesson` | `(): void` | Возвращает сторе в `IDLE_SESSION` (карта болота) |
| `resetProgress` | `(): void` | `IDLE_SESSION` + очистка `completedLessonIds` |

#### Вспомогательные функции модуля

| Функция / константа | Сигнатура | Назначение |
|---|---|---|
| `LESSON_CORRECT_MOOD_GAIN` | `const = 4` | Прибавка настроения за пройденный урок |
| `isAnswerCorrect` | `(selected: string[], expected: string[]): boolean` | Совпадение по количеству и порядку |
| `createTaskStatuses` | `(taskCount: number): LessonTaskStatus[]` | Массив `'pending'` нужной длины |
| `getCurrentTask` | `(lesson: Lesson, index: number): LessonTask \| undefined` | Безопасное получение задания |
| `isLessonSolved` | `(taskStatuses: LessonTaskStatus[]): boolean` | Все ли задания решены |
| `IDLE_SESSION` | `const` | Начальные значения сессии для сброса |

### 4.3. `useUiStore` — навигация

| Поле | Тип | Начальное значение | Описание |
|---|---|---|---|
| `screen` | `AppScreen` (`'start' \| 'main'`) | `'start'` | Стартовый экран или главный |
| `bottomTab` | `BottomTabId` | `'menu'` | Активная вкладка нижней зоны |

| Экшен | Сигнатура | Логика |
|---|---|---|
| `setScreen` | `(screen: AppScreen): void` | Прямая установка экрана |
| `start` | `(): void` | Переход на `'main'` и вкладку `'menu'` |
| `openTab` | `(tab: BottomTabId): void` | Переключение вкладки |
| `backToMenu` | `(): void` | Возврат на вкладку `'menu'` |

Стор не персистится: после перезагрузки приложение всегда начинается со стартового экрана.

### 4.4. `useSettingsStore` — настройки

| Поле | Тип | Начальное значение | Описание |
|---|---|---|---|
| `soundEnabled` | `boolean` | `true` | Звуковые эффекты |
| `hapticsEnabled` | `boolean` | `true` | Вибрация (работает только в Telegram) |
| `animationsEnabled` | `boolean` | `true` | Анимации интерфейса и питомца |

| Экшен | Сигнатура | Логика |
|---|---|---|
| `toggleSound` | `(): void` | Инвертирует `soundEnabled` |
| `toggleHaptics` | `(): void` | Инвертирует `hapticsEnabled` |
| `toggleAnimations` | `(): void` | Инвертирует `animationsEnabled` |
| `resetSettings` | `(): void` | Возвращает `DEFAULT_SETTINGS` (все `true`) |

### 4.5. Соглашения по работе со сторами

- **Селекторы, а не весь стор.** Компоненты подписываются на конкретные поля (`usePetStore((state) => state.stats)`), чтобы не перерисовываться на каждое изменение.
- **Экшены — единственный способ менять данные.** Прямая запись в поля стора из компонентов не используется.
- **Клампинг в сторе.** `petStore` сам ограничивает характеристики диапазоном 0–100, поэтому UI может прибавлять дельты без проверок.
- **Императивные вызовы вне React** — через `useUiStore.getState().backToMenu()` (например, в `SwampMap`).
- **Кросс-сторовые вызовы** — через `getState()` того же стора или импорт другого стора: `lessonStore` обращается к `usePetStore.getState()` для наград, `petStore` не знает о других сторах.
- **Таймеры** живут в модуле (`petStore`), а не в компонентах: эмоция сбрасывается в `idle` централизованно.

## 5. Проверка и публикация

### 5.1. Локальные команды

Все команды запускаются из каталога `tamang-app` через `run-pnpm.cmd`, лежащий на уровень выше.

| Задача | Команда (Windows) | Что делает |
|---|---|---|
| Установка зависимостей | `..\run-pnpm.cmd install` | Ставит `node_modules` по `pnpm-lock.yaml` |
| Dev-сервер | `..\run-pnpm.cmd dev` | Vite с `--host`, порт 5173, HMR |
| Проверка типов | `..\run-pnpm.cmd typecheck` | `tsc --noEmit` по `src/` |
| Сборка | `..\run-pnpm.cmd build` | `tsc --noEmit && vite build` → `dist/` |
| Предпросмотр сборки | `..\run-pnpm.cmd preview` | `vite preview --host` |

`run-pnpm.cmd` обходит системный `PATH`: он подставляет собственные пути к `node` и `pnpm`, затем выполняет переданную команду из `tamang-app` и возвращает её код выхода.

### 5.2. Критерии готовности

1. `..\run-pnpm.cmd typecheck` завершается с кодом 0 — TypeScript в strict-режиме не находит ошибок.
2. Markdown не содержит обрезанных блоков: каждый код-блок, таблица и список закрыты, заголовки не «висят» без содержимого.
3. Все файлы `src/` (48 исходников и 32 ассета) имеют описание в §3, а все сторы — поля и экшены в §4.
4. Изменения ограничены `README.md` — код приложения не меняется.

### 5.3. Публикация

```bash
git add README.md
git commit -m "docs: update README with full architecture and file-by-file reference"
git push
```

Push в `main` автоматически запускает GitHub Actions (`.github/workflows/deploy.yml`): `pnpm install --frozen-lockfile` → `pnpm build` → деплой `dist/` на GitHub Pages. Сборка включает `tsc --noEmit`, поэтому ошибка типов остановит публикацию.

## 6. Ограничения и планы

### 6.1. Текущие ограничения

**Данные и бэкенд**

- Бэкенда нет: всё состояние хранится в `localStorage` браузера, синхронизации между устройствами нет; очистка данных браузера стирает прогресс.
- Каталог уроков статичен: в `src/data/lessons.ts` только первая глава (4 урока), карта заканчивается после пятого узла, а разделитель «Глава 2: Путешествия» — декоративный.
- Все предметы магазина — мок-данные (`src/data/shop.ts`).

**Экономика и награды**

- Магазин не продаёт: кнопки покупки отключены с подписью «Скоро», монеты никогда не списываются.
- В гардеробе доступны только предметы с `ownedByDefault`; всё остальное — «Скоро».
- Награда на итоговом экране урока жёстко зашита в UI (`+25 XP`, `+15` монет, «Сундук») и не соответствует `lesson.xpReward` (10/15/20), который используется только сторами.
- Сытость и запас еды отображаются в меню, но механики кормления и снижения сытости нет.
- Звёзды на карте всегда три для пройденных уроков, независимо от ошибок.

**Звук, вибрация, анимации**

- `audioService` и `voiceService` — заглушки с `isSupported = false`; звуковых файлов нет.
- Вибрация работает только внутри Telegram (`haptic` из SDK); в браузере вызовы игнорируются.
- Режим урока `'voice'` зарезервирован в типах, но не реализован.
- Эмоции `'sad'` и `'sleeping'` объявлены в типах, но нигде не выставляются; используются только `'idle'` и `'happy'`.
- Спрайты `death.png` и `hurt.png` лежат в ассетах, но не подключены.
- `PetStats` и `PetOutfitSlot` написаны, но не рендерятся в `PetHalf`.

**Архитектура**

- Нет роутера, URL и deep links: навигация — два поля `uiStore`, после перезагрузки приложение всегда начинается со стартового экрана.
- Нет тестов, линтера и CI-проверок качества: только `tsc --noEmit` в сборке.
- Нет i18n: интерфейс на русском, учебный контент — английские слова с русским переводом; тексты захардкожены в компонентах.
- Ответ в уроке проверяется только по точному порядку слов; частичного зачёта, drag-and-drop и других типов заданий нет.

### 6.2. Возможные направления развития

1. **Контент и данные:** вынести главы в `src/data/chapters.ts`, добавить главы 2+ и типы упражнений (аудирование, выбор из вариантов, ввод текста).
2. **Прогресс:** звёзды по числу ошибок, повторение ошибочных слов (интервальные повторения), дневные цели и награды за серию.
3. **Экономика:** покупки за монеты, лутбоксы, расход еды и кормление, снижение сытости со временем.
4. **Звук и речь:** реальные SFX, TTS для английских слов, распознавание речи (`LessonMode 'voice'`).
5. **Платформа:** Telegram CloudStorage/бэкенд для синхронизации прогресса, шеринг результатов, аналитика.
6. **Качество:** Vitest + Testing Library для сторов и хуков, ESLint/Prettier, e2e-сценарии прохождения урока.

## Приложение A. Дизайн-токены

Все цвета, радиусы и тени объявлены в `src/index.css` как CSS-переменные `--app-*`; Tailwind обращается к ним через `theme.extend.colors.app.*`, поэтому смена темы — это только переопределение переменных.

### A.1. Палитра

| Токен | Tailwind-класс | Светлая тема | Тёмная тема |
|---|---|---|---|
| `--app-bg` | `bg-app-bg` | `#fff8e7` | `#171b21` |
| `--app-card` | `bg-app-card` | `#ffffff` | `#212830` |
| `--app-text` | `text-app-text` | `#18181b` | `#f4f4f5` |
| `--app-hint` | `text-app-hint` | `#6f6a5c` | `#9aa3ad` |
| `--app-border` | `border-app-border` | `#18181b` | `#4a5563` |
| `--app-ink` | `bg-app-ink` | `#18181b` | `#0b0e12` |
| `--app-ink-soft` | `text-app-ink-soft` | `#3f3f46` | `#a8b3bf` |
| `--app-accent` | `bg-app-accent` | `#58cc02` | `#58cc02` |
| `--app-accent-soft` | `bg-app-accent-soft` | `#e7f8d4` | `#14300a` |
| `--app-accent-contrast` | `text-app-accent-contrast` | `#0c2a00` | `#efffdf` |
| `--app-blue` | `bg-app-blue` | `#1cb0f6` | `#1cb0f6` |
| `--app-blue-soft` | `bg-app-blue-soft` | `#d7f0fe` | `#0d2b3c` |
| `--app-blue-contrast` | `text-app-blue-contrast` | `#04283b` | `#e6f7ff` |
| `--app-yellow` | `bg-app-yellow` | `#ffc800` | `#ffc800` |
| `--app-purple` | `bg-app-purple` | `#ce82ff` | `#ce82ff` |
| `--app-orange` | `bg-app-orange` | `#ff9600` | `#ff9600` |
| `--app-success` | `bg-app-success` | `#58cc02` | `#58cc02` |
| `--app-danger` | `bg-app-danger` | `#ff4b4b` | `#ff4b4b` |
| `--app-screen` | `bg-app-screen` | `#e8f5e9` | `#e8f5e9` |
| `--app-screen-deep` | `bg-app-screen-deep` | `#cfe9d3` | `#cfe9d3` |
| `--app-floor` | `bg-app-floor` | `#bfe0c4` | `#bfe0c4` |
| `--app-floor-line` | `border-app-floor-line` | `#8ecb9a` | `#8ecb9a` |
| `--app-room-glow` | — | `#e8f5e9` | `#22392b` |
| `--app-grid-line` | — | `rgba(24,24,27,0.045)` | `rgba(244,244,245,0.06)` |
| `--app-panel` | `bg-app-panel` | `#1d4241` | `#1d4241` |
| `--app-panel-deep` | `bg-app-panel-deep` | `#12312c` | `#12312c` |
| `--app-panel-text` | `text-app-panel-text` | `#e9f6e3` | `#e9f6e3` |
| `--app-panel-muted` | `text-app-panel-muted` | `#b9d6c4` | `#b9d6c4` |
| `--app-nav` | `bg-app-nav` | `#27421d` | `#27421d` |
| `--app-nav-active` | `bg-app-nav-active` | `#a8e06f` | `#a8e06f` |
| `--app-nav-active-text` | `text-app-nav-active-text` | `#16340f` | `#16340f` |
| `--app-nav-text` | `text-app-nav-text` | `#cfdcc4` | `#cfdcc4` |
| `--app-level-track` | `bg-app-level-track` | `#1f3f40` | `#1f3f40` |
| `--app-level-fill` | `bg-app-level-fill` | `#82e973` | `#82e973` |
| `--app-food-plate` | `bg-app-food-plate` | `#182827` | `#182827` |
| `--app-satiety-track` | `bg-app-satiety-track` | `#ccebd7` | `#ccebd7` |
| `--app-satiety-fill` | `bg-app-satiety-fill` | `#6f9677` | `#6f9677` |

### A.2. Тени, радиусы, safe-area

| Токен | Значение | Tailwind |
|---|---|---|
| `--app-shadow` | `4px 4px 0 0 var(--app-ink)` | `shadow-app` |
| `--app-shadow-sm` | `2px 2px 0 0 var(--app-ink)` | `shadow-pixel-sm` |
| `--app-shadow-lg` | `6px 6px 0 0 var(--app-ink)` | `shadow-pixel-lg` |
| `--app-shadow-pixel` | `4px 4px 0 0 var(--app-ink)` | `shadow-pixel` |
| `--app-radius` | `10px` | `rounded-app` |
| `--app-radius-sm` | `6px` | `rounded-app-sm` |
| `--app-safe-top` | `env(safe-area-inset-top, 0px)` | — |
| `--app-safe-bottom` | `env(safe-area-inset-bottom, 0px)` | — |

### A.3. Типографика

| Токен | Значение |
|---|---|
| `font-app` | `'Mediocre Cartoon', 'Pixelify Sans', ui-monospace, monospace` |
| `font-display` | `'Mediocre Cartoon', 'Pixelify Sans', monospace` |
| `text-xs` | 15 px / 20 px |
| `text-sm` | 17 px / 22 px |
| `text-base` | 19 px / 26 px |
| `text-lg` | 21 px / 26 px |
| `text-xl` | 24 px / 28 px |
| `text-2xl` | 28 px / 32 px |

### A.4. Утилиты и анимации

| Класс / кейфрейм | Назначение |
|---|---|
| `.pixel-frame` | Рамка 3 px + тень 4 px (карточки, кнопки) |
| `.pixel-frame-sm` | Рамка 3 px + тень 2 px |
| `.pixel-screen` | Внутренний LCD-экран с рамкой и свечением |
| `.pixel-screen-inner` | Вложенная область экрана |
| `.pixel-floor` | Пиксельный пол сцены |
| `.pixel-checker` | Шахматный фон |
| `.lcd-scanlines` | Горизонтальные скан-линии поверх сцены |
| `.pixel-grid-bg` | Пиксельная сетка фона |
| `.retro-room-bg` | Фон стартового экрана и комнаты |
| `.pixel-btn` / `.pixel-btn-sm` | Кнопки с «вдавливанием» при нажатии |
| `.pixel-chip` | Маленькие плашки-бейджи |
| `.pixel-plate` | Тёмные плашки HUD |
| `.sprite-frame` | Контейнер спрайт-листа |
| `.pixelated` | `image-rendering: pixelated` |
| `float` | Плавное покачивание 3.2 s |
| `pop` | Появление со ступенчатой анимацией 260 ms |
| `pixel-bob` | Покачивание стартовой лягушки |
| `pixel-pop` | Пиксельное появление |
| `pet-rise` | Подъём сердец |
| `hop-squash` | Сквош при приземлении |

При `prefers-reduced-motion: reduce` анимации и переходы отключаются, а `useFrogWalk` не запускает rAF-цикл.

---

Документация описывает актуальное состояние ветки `main` и покрывает **80 файлов** в `src/`: **48 исходных файлов** (TypeScript/TSX/CSS) и **32 статических ресурса** (PNG/JPG/TTF/WOFF2), а также конфигурацию корня проекта.




