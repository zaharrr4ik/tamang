/**
 * Контракт типов приложения (заморожен Lead-ом).
 *
 * Правила:
 *  - Этот файл — единый источник доменных типов. Изменения только через Lead.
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

/** Статус отдельного задания внутри урока (для шкалы прогресса и круга исправления). */
export type LessonTaskStatus = 'pending' | 'correct' | 'wrong';

/**
 * Одно задание внутри урока: реплика питомца и банк слов для сборки перевода.
 * Отдельный интерфейс — чтобы уроки можно было импортировать из JSON/админки.
 */
export interface LessonTask {
  id: string;
  /** Фраза, которую «говорит» питомец. */
  petPhrase: string;
  /** Правильный перевод (показывается после верной/неверной сборки). */
  translation: string;
  /** Перемешанный банк слов (включая дистракторы). */
  words: WordToken[];
  /** Правильный порядок id слов. */
  correctWordIds: string[];
}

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

/** Товар магазина (мок). */
export interface ShopItem {
  id: string;
  title: string;
  description: string;
  emoji: string;
  price: number;
  category: 'outfit' | 'accessory';
  /** Выдан игроку изначально. */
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
