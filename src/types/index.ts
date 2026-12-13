import type { Emotion } from '@/components/pet/petSprites';
/**
 * Контракт типов приложения.
 *
 * Правила:
 *  - Здесь НЕТ реализации: только типы и константы.
 *  - Импорт из любого места: `import type { Lesson } from '@/types'`.
 */

/** Экран приложения: запуск (яйцо) и главный. */
export type AppScreen = 'start' | 'main';

/**
 * Идентификаторы вкладок динамической нижней зоны.
 * Чтобы добавить новую вкладку: расширь этот union, добавь модуль и запись в реестр вкладок.
 */
export type BottomTabId = 'menu' | 'lesson' | 'shop' | 'wardrobe' | 'settings';

/** Состояние сессии урока. */
export type LessonStatus = 'idle' | 'assembling' | 'correct' | 'wrong' | 'completed';

/**
 * Режим урока. `choice` — текущий режим (кнопки-слова).
 * `voice` — зарезервировано под будущий голосовой ввод (фундамент уже заложен).
 */
export type LessonMode = 'choice' | 'voice';

/** Выражение питомца для отрисовки эмоции. */
export type PetExpression = 'idle' | 'happy' | 'sad' | 'sleeping';

/** Базовые статы питомца, шкала 0..100. */
export interface PetStats {
  health: number;
  mood: number;
}

/** Публичное состояние питомца (то, что хранится и персистится). */
export interface PetState {
  /** Имя питомца, задаётся пользователем (по умолчанию «Таманг»). */
  name: string;
  stats: PetStats;
  expression: PetExpression;
  /** Надетые предметы (задел под переодевание). */
  equippedItemIds: string[];
  ownedItemIds: string[];
  /** Накопленный опыт. */
  totalXp: number;
  /** Timestamp последнего взаимодействия (мс). */
  lastInteractionAt: number | null;
  /** Монеты игрока. */
  coins: number;
  /** Ключики игрока: награда за уроки, лимит и автообмен задаёт PET_CONFIG. */
  keys: number;
  /** Серия заходов подряд: сколько дней подряд игрок заходил. */
  streak: number;
  /** Дата последнего захода в формате YYYY-MM-DD (локальная), для серии. */
  lastVisitDate: string | null;
}

/** Слово-токен в банке слов урока. */
export interface WordToken {
  id: string;
  text: string;
}

/** Медиа-слой задания: задел под визуальный редактор PNG-картинок и анимаций. */
export interface TaskMedia {
  imageUrl?: string;
  animation?: string;
  x?: number;
  y?: number;
  scale?: number;
}

/** Циклическая анимация лягушки на сцене задания. */
export type SceneAnimation = 'none' | 'bob' | 'hop' | 'float' | 'wiggle';

/** Реакция лягушки на клик/тап по ней на сцене задания. */
export type SceneTapReaction = 'none' | 'hop' | 'hearts' | 'phrase' | 'emotion';

/** Лягушка-актёр сцены задания: позиция и вид задаются режиссёром сцены. */
export interface SceneFrogActor {
  emotion?: Emotion;
  tapEmotion?: Emotion;
  wearOutfit?: boolean;
  id: string;
  /** Процент от ширины сцены (0..100). */
  x: number;
  /** Процент от высоты сцены (0..100). */
  y: number;
  /** Масштаб спрайта, например 2..8. */
  scale: number;
  flipX: boolean;
  /** Поворот оттенка, 0..360 градусов. */
  hueRotate: number;
  animation: SceneAnimation;
  /** Необязательное облачко речи рядом с доп. лягушкой. */
  phrase?: string;
  tapReaction?: SceneTapReaction;
  /** Фраза, которая всплывает при клике/тапе на лягушку. */
  tapPhrase?: string;
}

/** PNG-декорация сцены задания. */
export interface ScenePropItem {
  id: string;
  src: string;
  label?: string;
  x: number;
  y: number;
  widthPx: number;
  flipX: boolean;
  layer: 'back' | 'front';
  animation?: SceneAnimation;
  tapPhrase?: string;
}

/** Визуальная сцена задания: актёры и декорации поверх верхней сцены мостика. */
export interface TaskScene {
  frogs?: SceneFrogActor[];
  props?: ScenePropItem[];
}

/** Словарь конкретного урока: фразы и отдельные слова (ключи — как в тексте). */
export interface LessonDictionary {
  phrases?: Record<string, string>;
  words?: Record<string, string>;
}

/** Статус отдельного задания внутри урока (для шкалы прогресса и круга исправления). */
export type LessonTaskStatus = 'pending' | 'correct' | 'wrong';

/** Тип игрового экрана внутри урока. По умолчанию — 'chunk_builder'. */
export type LessonTaskType =
  | 'word_intro'
  | 'chunk_builder'
  | 'context_choice'
  | 'fix_error'
  | 'swipe_check';

/** Вариант ответа в карточках выбора (`word_intro`, `context_choice`). */
export interface ChoiceOption {
  id: string;
  text: string;
}

/** Общие поля для любого задания внутри урока. */
interface BaseLessonTask {
  id: string;
  /** Фраза в баббле питомца. */
  petPhrase: string;
  /** Правильный перевод или пояснение (показывается при ошибке/проверке). */
  translation: string;
  /** Опциональная эмоция лягушки на экране задания. */
  petExpression?: PetExpression;
  /** Медиа задания: картинка/анимация и её позиция (визуальный редактор — позже). */
  media?: TaskMedia;
  /** Визуальная сцена задания: лягушки-актёры и декорации (режиссёр сцены). */
  scene?: TaskScene;
}

/** 1. Знакомство / карточка-разогрев: новое слово/фраза + 2–3 кнопки перевода. */
export interface WordIntroTask extends BaseLessonTask {
  type: 'word_intro';
  /** Изучаемое слово или короткая фраза (крупно в баббле). */
  targetWord: string;
  /** Подсказка-контекст или транскрипция (опционально). */
  hint?: string;
  options: ChoiceOption[];
  correctOptionId: string;
}

/** 2. Сборка из блоков/связок (текущая основная механика, `type` опционален). */
export interface ChunkBuilderTask extends BaseLessonTask {
  type?: 'chunk_builder';
  /** Перемешанный банк слов или связок (включая дистракторы). */
  words: WordToken[];
  /** Правильный порядок id токенов. */
  correctWordIds: string[];
}

/** 3. Выбор реакции / смысла в диалоге (реплика собеседника + 3 кнопки). */
export interface ContextChoiceTask extends BaseLessonTask {
  type: 'context_choice';
  /** Реплика собеседника в чате/диалоге (если отличается от баббла лягушки). */
  speakerLine?: string;
  options: ChoiceOption[];
  correctOptionId: string;
}

/** Сообщение в чате задания `fix_error`. */
export interface ChatMessage {
  sender: 'friend' | 'user';
  /** Имя отправителя в шапке пузыря (для friend, например «Квакша»). */
  senderName?: string;
  /** Статус/тег справа в шапке пузыря (опционально, например «Болото»). */
  senderTag?: string;
  /** Текст сообщения (если это сообщение не содержит ошибку). */
  text?: string;
  /** Слова сообщения, если именно в нём спрятана ошибка. */
  words?: string[];
  /** Время отправки в правом нижнем углу пузыря (например, «19:13»). */
  time: string;
}

/** 4. Поправь косяк лягушки: тап по ошибочному слову в баббле -> выбор замены -> микро-правило. */
export interface FixErrorTask extends BaseLessonTask {
  type: 'fix_error';
  /** Слова фразы лягушки в порядке отображения в баббле. */
  sentenceWords: string[];
  /** Индекс слова с ошибкой в `sentenceWords` (0-based). */
  errorWordIndex: number;
  /** Переписка из 3 сообщений (опционально, старые задания без неё). */
  messages?: ChatMessage[];
  /** Индекс сообщения в `messages`, в котором находится `errorWordIndex`. */
  errorMessageIndex?: number;
  /** 2–3 варианта замены ошибочного слова. */
  correctionOptions: ChoiceOption[];
  /** ID правильного варианта из `correctionOptions`. */
  correctOptionId: string;
  /** Короткое микро-правило на 1 строчку, которое выдаёт лягушка после исправления. */
  ruleHint: string;
}

/** Карточка блица для механики `swipe_check`. */
export interface SwipeCardItem {
  id: string;
  text: string;
  correctSide: 'left' | 'right';
  /** Короткое пояснение, если игрок ошибся на этой карточке. */
  explanation?: string;
}

/** 5. Быстрый свайп-фильтр (карточка + влево/вправо). */
export interface SwipeCheckTask extends BaseLessonTask {
  type: 'swipe_check';
  /**
   * Серия карточек блица. Если задано — внутри одного задания прогоняется
   * несколько карточек подряд; если нет — работает одиночная `cardText`.
   */
  cards?: SwipeCardItem[];
  /** Текст на карточке по центру (одиночный режим). */
  cardText?: string;
  /** Подпись левой стороны (например, «Отказ / Неверно»). */
  leftLabel: string;
  /** Подпись правой стороны (например, «Согласие / Верно»). */
  rightLabel: string;
  /** Верное направление свайпа/тапа (одиночный режим и итог блица). */
  correctSide: 'left' | 'right';
}

/** Одно задание внутри урока (поддерживает все 5 механик). */
export type LessonTask =
  | WordIntroTask
  | ChunkBuilderTask
  | ContextChoiceTask
  | FixErrorTask
  | SwipeCheckTask;

/** Тип урока: основная кувшинка на тропе или бонусная ответвлённая. */
export type LessonKind = 'main' | 'coins' | 'loot';

/** Мок-урок: тема и последовательность заданий. */
export interface Lesson {
  id: string;
  title: string;
  /** Общая инструкция к заданиям урока. */
  instruction: string;
  /** Последовательность заданий (4–5 штук). */
  tasks: LessonTask[];
  xpReward: number;
  mode?: LessonMode;
  /** Тип урока; по умолчанию 'main' (основная кувшинка тропы). */
  kind?: LessonKind;
  /**
   * ID основной кувшинки на тропе, от которой идёт ответвление.
   * Пока этот основной урок не пройден, бонусную кувшинку открывать нельзя.
   */
  anchorLessonId?: string;
  /** Стоимость разблокировки бонусного урока в ключиках. */
  keyCost?: number;
  /** Словарь урока: сразу активен при старте (поверх базового словаря). */
  dictionary?: LessonDictionary;
  /** Позиция урока на карте/в списке; если не задана — порядок по умолчанию. */
  order?: number;
  /** ID урока на карте, сразу после которого нужно поставить этот урок. */
  afterLessonId?: string;
  /** Горизонтальная координата центра кувшинки на тропе (px внутри контейнера 288px). */
  mapX?: number;
}

/**
 * Формат корневого JSON-файла урока: одиночный урок, массив уроков
 * либо обёртка `{ lesson }` / `{ lessons }`.
 */
export interface LessonJsonFile {
  version?: number;
  lesson?: Lesson;
  lessons?: Lesson[];
}

/** Количество звёзд за урок: 1 — базовая, 3 — максимальная. */
export type LessonStars = 1 | 2 | 3;

/** Итог прохождения бонусного урока, который сохраняется в прогрессе. */
export type BonusLessonStatus = 'passed' | 'failed';

/** Фактически выданная награда за завершённое прохождение урока. */
export interface LessonReward {
  /** Звёзды: 0 — для бонусных уроков, где звёзды не начисляются. */
  stars: LessonStars | 0;
  xp: number;
  coins: number;
  keys: number;
  /** Монеты, дополнительно полученные автообменом лишних ключиков. */
  bonusCoinsFromKeys: number;
}

/** Текущая сессия урока. */
export interface LessonSession {
  lessonId: string;
  selectedWordIds: string[];
  status: LessonStatus;
  attempts: number;
  /** Timestamp старта сессии (мс) для реального таймера урока. */
  startedAt: number | null;
  /** Длительность завершённого прохождения, секунд. */
  elapsedSeconds: number;
  /** Награда, фактически выданная за текущее прохождение. */
  lastReward: LessonReward | null;
}

/** Товар магазина. */
export interface ShopItem {
  id: string;
  title: string;
  description: string;
  price: number;
  slot: 'head'|'eyes'|'neck';
  ownedByDefault?: boolean;
}

/** Пользователь Telegram (минимальный срез нужных полей). */
export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

/** Результат подписки/отписки от событий сервиса. */
export type Unsubscribe = () => void;

/** Звуковые события приложения. */
export type SoundId = 'tap' | 'correct' | 'wrong' | 'level-up' | 'purchase';

/**
 * Сервис аудио. Сейчас — no-op заглушка; интерфейс зафиксирован,
 * чтобы позже заменить реализацию без правок вызывающего кода.
 */
export interface AudioService {
  isSupported: boolean;
  setEnabled(enabled: boolean): void;
  play(sound: SoundId): void;
  /** Озвучивание фразы (TTS/аудиофайл) — задел на будущее. */
  playPhrase(text: string, lang?: string): Promise<boolean>;
  stopAll(): void;
}

/**
 * Сервис голосового ввода. Сейчас — заглушка, которая сообщает `isSupported = false`;
 * интерфейс зафиксирован под будущую реализацию (Web Speech API / нативный мост).
 */
export interface VoiceInputService {
  isSupported: boolean;
  isListening: boolean;
  start(): Promise<boolean>;
  stop(): void;
  onResult(callback: (text: string) => void): Unsubscribe;
}

/** Модуль нижней панели: метаданные вкладки + компонент контента. */
export interface BottomTabModule {
  id: BottomTabId;
  title: string;
  /** Эмодзи-иконка (пока без сторонних иконочных библиотек). */
  emoji: string;
  order: number;
  /**
   * Показывать ли вкладку в полосе нижней навигации.
   * `false` — экран доступен только программно (например, урок открывается кнопкой «На болото»).
   */
  inNav?: boolean;
}
