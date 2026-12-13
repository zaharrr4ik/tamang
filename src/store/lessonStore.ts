import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  BonusLessonStatus,
  Lesson,
  LessonReward,
  LessonStars,
  LessonStatus,
  LessonTask,
  LessonTaskStatus,
  TaskScene,
} from '@/types';
import { LESSON_CORRECT_MOOD_GAIN, bonusLessons, mainLessons } from '@/data/lessons';
import { registerLessonDictionary } from '@/data/dictionary';
import { usePetStore } from './petStore';

/** Ключ persist-хранилища прогресса уроков. */
export const LESSON_STORE_KEY = 'tamang.lesson-progress';

/** Ключ localStorage с пользовательскими JSON-уроками. */
export const CUSTOM_LESSONS_STORAGE_KEY = 'tamang_custom_lessons_v1';

/** Базовая награда за урок по количеству звёзд. */
const LESSON_REWARDS: Record<LessonStars, { xp: number; coins: number; keys: number }> = {
  3: { keys: 2, coins: 3, xp: 15 },
  2: { keys: 1, coins: 2, xp: 12 },
  1: { keys: 0, coins: 1, xp: 10 },
};

/** Похож ли объект на урок: минимальная проверка для данных из localStorage. */
function isLessonLike(value: unknown): value is Lesson {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Partial<Lesson>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    Array.isArray(candidate.tasks)
  );
}

/** Читает пользовательские уроки из localStorage; при любой ошибке — пустой список. */
function loadCustomLessons(): Lesson[] {
  if (typeof localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = localStorage.getItem(CUSTOM_LESSONS_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isLessonLike);
  } catch {
    return [];
  }
}

/** Сохраняет пользовательские уроки в localStorage под стабильным ключом. */
function saveCustomLessons(lessons: Lesson[]): boolean {
  try {
    localStorage.setItem(CUSTOM_LESSONS_STORAGE_KEY, JSON.stringify(lessons));
    return true;
  } catch {
    return false;
  }
}

// Editing a bonus branch must never insert it into the main path.
function isBonus(lesson: Lesson) {
  return bonusLessons.some((b) => b.id === lesson.id);
}
function mergeBonus(custom: Lesson[]) {
  return bonusLessons.map((b) => custom.find((c) => c.id === b.id) ?? b);
}

/** Сортировка по order: уроки с явным order идут первыми по возрастанию. */
function sortLessonsByOrder(lessons: Lesson[]): Lesson[] {
  const ordered: Lesson[] = [];
  const rest: Lesson[] = [];
  lessons.forEach((lesson) => {
    if (typeof lesson.order === 'number') {
      ordered.push(lesson);
    } else {
      rest.push(lesson);
    }
  });
  ordered.sort((a, b) => (a.order as number) - (b.order as number));
  return [...ordered, ...rest];
}

/**
 * Объединяет встроенные основные уроки с пользовательскими: урок с тем же id
 * заменяет встроенный, новые добавляются в конец (и сортируются по order).
 * Уроки с `afterLessonId` вставляются сразу после указанного урока
 * (`__start__` — в начало, ненайденный id — в конец).
 */
function mergeLessons(customLessons: Lesson[]): Lesson[] {
  const byId = new Map<string, Lesson>();
  mainLessons.forEach((lesson) => byId.set(lesson.id, lesson));
  customLessons.filter((l) => !isBonus(l)).forEach((lesson) => byId.set(lesson.id, lesson));

  const all = [...byId.values()];
  const anchored: Lesson[] = [];
  const base: Lesson[] = [];
  all.forEach((lesson) => {
    if (typeof lesson.afterLessonId === 'string') {
      anchored.push(lesson);
    } else {
      base.push(lesson);
    }
  });

  const result = sortLessonsByOrder(base);
  anchored.forEach((lesson) => {
    if (lesson.afterLessonId === '__start__') {
      result.unshift(lesson);
      return;
    }
    const targetIndex = result.findIndex((item) => item.id === lesson.afterLessonId);
    if (targetIndex === -1) {
      result.push(lesson);
      return;
    }
    result.splice(targetIndex + 1, 0, lesson);
  });
  return result;
}

/** Ищет урок по id среди основных (включая custom) и бонусных. */
function findLessonById(
  state: Pick<LessonStoreState, 'lessons' | 'bonusLessons'>,
  lessonId: string | null,
): Lesson | undefined {
  if (!lessonId) {
    return undefined;
  }
  return (
    state.lessons.find((lesson) => lesson.id === lessonId) ??
    state.bonusLessons.find((lesson) => lesson.id === lessonId)
  );
}

/**
 * Состояние модуля уроков: текущая сессия (задание + статусы) и прогресс прохождения.
 * Уроки — статический импорт из src/data/lessons.ts, в localStorage хранится только прогресс.
 */
export interface LessonStoreState {
  /** Основные уроки — кувшинки на тропе карты (источник данных, не меняется). */
  lessons: Lesson[];
  /** Бонусные уроки — ответвления от основных кувшинок (источник данных, не меняется). */
  bonusLessons: Lesson[];
  /** Пользовательские уроки, загруженные из JSON (персистятся в localStorage). */
  customLessons: Lesson[];
  sceneSaveFailed: boolean;
  /** id текущего урока; null — сессия не открыта. */
  currentLessonId: string | null;
  /** Выбранные слова в порядке сборки ответа. */
  selectedWordIds: string[];
  /** Статус текущей сессии. */
  status: LessonStatus;
  /** Количество проверок ответа в текущей сессии. */
  attempts: number;
  /** id завершённых основных уроков (персистится). */
  completedLessonIds: string[];
  /** Лучший результат по каждому основному уроку: 1–3 звезды (персистится). */
  lessonStars: Record<string, LessonStars>;
  /** id разблокированных бонусных уроков (персистится). */
  unlockedBonusIds: string[];
  /** Итог прохождения бонусных уроков: passed / failed (персистится). */
  bonusLessonStatus: Record<string, BonusLessonStatus>;
  /** Индекс текущего задания в lesson.tasks. */
  answerRun: number;
  currentTaskIndex: number;
  /** Статусы всех заданий урока: pending / correct / wrong. */
  taskStatuses: LessonTaskStatus[];
  /** Идёт круг исправления ошибок (возврат на красные задания). */
  isReviewRound: boolean;
  /** Timestamp старта сессии (мс) для реального таймера урока. */
  startedAt: number | null;
  /** Длительность завершённого прохождения, секунд. */
  elapsedSeconds: number;
  /** Награда, фактически выданная за текущее прохождение. */
  lastReward: LessonReward | null;
  /** Без id — первый незавершённый урок, иначе первый урок. */
  startLesson(lessonId?: string): void;
  /** Добавить слово в ответ; повторный клик по уже выбранному игнорируется. */
  selectWord(wordId: string): void;
  /**
   * Выбрать один вариант в задании-выборе (word_intro, context_choice, fix_error,
   * swipe_check). Вариант сразу становится ответом, готовым к проверке.
   */
  selectChoice(choiceId: string): void;
  /** Удалить слово из ответа по позиции. */
  removeWordAt(index: number): void;
  /** Очистить ответ и вернуть сессию в состояние сборки. */
  clearAnswer(): void;
  /** Проверить ответ текущего задания; отмечает задание correct/wrong. */
  checkAnswer(): boolean;
  /**
   * Перейти к следующему заданию: сначала линейный проход, затем круг исправления
   * ошибок; когда все задания верны — урок засчитывается и начисляются награды.
   */
  nextTask(): void;
  /** Перейти к следующему незавершённому уроку; если таких нет — status='completed'. */
  nextLesson(): void;
  /** Закрыть урок: сбросить сессию. */
  exitLesson(): void;
  /**
   * Разблокировать бонусный урок за keyCost ключиков.
   * Списывает ключики через `usePetStore.spendKeys`, при успехе добавляет id в
   * `unlockedBonusIds`. Уже разблокированный урок повторно ключики не списывает
   * и возвращает true.
   */
  unlockBonusLesson(lessonId: string, keyCost: number): boolean;
  /** Полный сброс прогресса уроков. */
  resetProgress(): void;
  /** Импорт JSON-уроков: обновляет существующие по id и добавляет новые. */
  importCustomLessons(lessons: Lesson[]): void;
  /**
   * Детерминированно переместить урок на позицию `targetIndex` (индекс в
   * итоговом списке `lessons`, 0 — начало). Всем урокам проставляется явный
   * `order`, поле `afterLessonId` снимается.
   */
  moveLessonToIndex(lessonId: string, targetIndex: number): void;
  /** Удалить пользовательский урок по id (встроенный вернётся в исходном виде). */
  removeCustomLesson(lessonId: string): void;
  /**
   * Обновить размещение урока на карте: горизонтальную координату `mapX`
   * и/или позицию на тропе `afterLessonId` (пустая строка удаляет поле).
   */
  updateLessonPlacement(lessonId: string, patch: { mapX?: number; afterLessonId?: string }): void;
  /**
   * Сохранить визуальную сцену задания (лягушки-актёры и декорации).
   * Пустая сцена удаляет поле `scene` у задания. Урок попадает в `customLessons`.
   */
  updateTaskScene(lessonId: string, taskId: string, scene: TaskScene | undefined): void;
}

/** Что сохраняется в localStorage: прогресс основных и бонусных уроков. */
type LessonPersistedState = Pick<
  LessonStoreState,
  'completedLessonIds' | 'lessonStars' | 'unlockedBonusIds' | 'bonusLessonStatus'
>;

/** Правильный ли порядок слов выбран ответ. */
function isAnswerCorrect(
  selectedWordIds: readonly string[],
  correctWordIds: readonly string[],
): boolean {
  if (selectedWordIds.length !== correctWordIds.length) {
    return false;
  }
  return selectedWordIds.every((wordId, index) => wordId === correctWordIds[index]);
}

/**
 * Правильный ли ответ на задание с учётом его типа: сборка слов сравнивает
 * последовательность слов, задания-выборы — единственный выбранный вариант.
 */
export function isTaskAnswerCorrect(task: LessonTask, selectedWordIds: readonly string[]): boolean {
  if (!task.type || task.type === 'chunk_builder') {
    return isAnswerCorrect(selectedWordIds, task.correctWordIds);
  }
  if (task.type === 'swipe_check') {
    return selectedWordIds[0] === task.correctSide;
  }
  if (task.type === 'word_intro' || task.type === 'context_choice' || task.type === 'fix_error') {
    return selectedWordIds[0] === task.correctOptionId;
  }
  return false;
}

/** Начальные статусы заданий урока: все ещё не пройдены. */
function createTaskStatuses(lesson: Lesson): LessonTaskStatus[] {
  return lesson.tasks.map(() => 'pending');
}

/** Текущее задание урока по индексу (undefined, если данных нет). */
function getCurrentTask(lesson: Lesson, taskIndex: number): LessonTask | undefined {
  return lesson.tasks[taskIndex];
}

/** Загружен ли урок целиком: ни одного wrong и ни одного pending. */
function isLessonSolved(taskStatuses: readonly LessonTaskStatus[]): boolean {
  return !taskStatuses.some((status) => status === 'wrong' || status === 'pending');
}

/** Точность прохождения в процентах по числу проверок ответа. */
function getAccuracy(taskCount: number, attempts: number): number {
  return taskCount > 0 ? Math.round((taskCount / Math.max(attempts, taskCount)) * 100) : 100;
}

/** Звёзды за точность: 90%+ — 3, 75%+ — 2, иначе 1. */
function getStarsForAccuracy(accuracy: number): LessonStars {
  if (accuracy >= 90) {
    return 3;
  }
  if (accuracy >= 75) {
    return 2;
  }
  return 1;
}

/** Длительность сессии в секундах от startedAt до сейчас. */
function getElapsedSeconds(startedAt: number | null): number {
  if (startedAt === null) {
    return 0;
  }
  return Math.max(0, Math.round((Date.now() - startedAt) / 1000));
}

/** Сброс сессии урока в «не начат». */
const IDLE_SESSION = {
  currentLessonId: null,
  selectedWordIds: [] as string[],
  status: 'idle' as LessonStatus,
  attempts: 0,
  answerRun: 0,
  currentTaskIndex: 0,
  taskStatuses: [] as LessonTaskStatus[],
  isReviewRound: false,
  startedAt: null as number | null,
  elapsedSeconds: 0,
  lastReward: null as LessonReward | null,
};

/**
 * Миграция сохранений до версии 3: в сейвах v1/v2 нет рекордов звёзд и прогресса
 * бонусных уроков. Уже пройденным основным урокам без звёзд ставим 1 звезду,
 * чтобы игрок мог перепройти на 3; бонусные поля инициализируем пустыми.
 */
function migratePersistedState(persisted: unknown): LessonPersistedState {
  const raw = (persisted ?? {}) as {
    completedLessonIds?: unknown;
    lessonStars?: unknown;
    unlockedBonusIds?: unknown;
    bonusLessonStatus?: unknown;
  };

  const completedLessonIds = Array.isArray(raw.completedLessonIds)
    ? raw.completedLessonIds.filter((id): id is string => typeof id === 'string')
    : [];

  const lessonStars: Record<string, LessonStars> = {};
  if (raw.lessonStars && typeof raw.lessonStars === 'object') {
    for (const [lessonId, stars] of Object.entries(raw.lessonStars)) {
      if (stars === 1 || stars === 2 || stars === 3) {
        lessonStars[lessonId] = stars;
      }
    }
  }
  for (const lessonId of completedLessonIds) {
    if (lessonStars[lessonId] === undefined) {
      lessonStars[lessonId] = 1;
    }
  }

  const unlockedBonusIds = Array.isArray(raw.unlockedBonusIds)
    ? [...new Set(raw.unlockedBonusIds.filter((id): id is string => typeof id === 'string'))]
    : [];

  const bonusLessonStatus: Record<string, BonusLessonStatus> = {};
  if (raw.bonusLessonStatus && typeof raw.bonusLessonStatus === 'object') {
    for (const [lessonId, status] of Object.entries(raw.bonusLessonStatus)) {
      if (status === 'passed' || status === 'failed') {
        bonusLessonStatus[lessonId] = status;
      }
    }
  }

  return { completedLessonIds, lessonStars, unlockedBonusIds, bonusLessonStatus };
}

const initialCustomLessons = loadCustomLessons();

export const useLessonStore = create<LessonStoreState>()(
  persist(
    (set, get) => ({
      lessons: mergeLessons(initialCustomLessons),
      bonusLessons: mergeBonus(initialCustomLessons),
      sceneSaveFailed: false,
      customLessons: initialCustomLessons,
      ...IDLE_SESSION,
      completedLessonIds: [],
      lessonStars: {},
      unlockedBonusIds: [],
      bonusLessonStatus: {},

      startLesson: (lessonId) => {
        const state = get();
        const { completedLessonIds, lessons } = state;
        const requested = lessonId ? findLessonById(state, lessonId) : undefined;
        const fallback =
          lessons.find((lesson) => !completedLessonIds.includes(lesson.id)) ?? lessons[0];
        const target = requested ?? fallback;

        if (!target) {
          registerLessonDictionary(undefined);
          set({ ...IDLE_SESSION });
          return;
        }

        // Словарь урока сразу активен: все его слова переводятся при тапе.
        registerLessonDictionary(target.dictionary);

        set({
          currentLessonId: target.id,
          selectedWordIds: [],
          status: 'assembling',
          attempts: 0,
          answerRun: 0,
          currentTaskIndex: 0,
          taskStatuses: createTaskStatuses(target),
          isReviewRound: false,
          startedAt: Date.now(),
          elapsedSeconds: 0,
          lastReward: null,
        });
      },

      selectWord: (wordId) => {
        const { currentLessonId, status, selectedWordIds, currentTaskIndex } = get();
        if (!currentLessonId) {
          return;
        }
        // После проверки ответ фиксирован: сначала нужно нажать «Дальше»/«Исправить».
        if (status === 'correct' || status === 'wrong' || status === 'completed') {
          return;
        }
        const lesson = findLessonById(get(), currentLessonId);
        const task = lesson ? getCurrentTask(lesson, currentTaskIndex) : undefined;
        // Сборка слов доступна только заданиям-конструкторам; у заданий-выборов
        // нет words, и их ответ задаётся через selectChoice.
        if (!task || (task.type !== undefined && task.type !== 'chunk_builder')) {
          return;
        }
        if (!task.words.some((word) => word.id === wordId)) {
          return;
        }
        if (selectedWordIds.includes(wordId)) {
          return;
        }
        set({
          selectedWordIds: [...selectedWordIds, wordId],
          status: 'assembling',
        });
      },

      selectChoice: (choiceId) => {
        const { currentLessonId, status, currentTaskIndex } = get();
        if (!currentLessonId) {
          return;
        }
        // После проверки ответ фиксирован: сначала нужно нажать «Дальше»/«Исправить».
        if (status === 'correct' || status === 'wrong' || status === 'completed') {
          return;
        }
        const lesson = findLessonById(get(), currentLessonId);
        const task = lesson ? getCurrentTask(lesson, currentTaskIndex) : undefined;
        if (!task) {
          return;
        }
        if (
          task.type !== 'word_intro' &&
          task.type !== 'context_choice' &&
          task.type !== 'fix_error' &&
          task.type !== 'swipe_check'
        ) {
          return;
        }
        set({ selectedWordIds: [choiceId], status: 'assembling' });
      },

      removeWordAt: (index) => {
        const { currentLessonId, status, selectedWordIds } = get();
        if (!currentLessonId || status !== 'assembling') {
          return;
        }
        if (index < 0 || index >= selectedWordIds.length) {
          return;
        }
        set({ selectedWordIds: selectedWordIds.filter((_, position) => position !== index) });
      },

      clearAnswer: () => {
        const { currentLessonId, status } = get();
        if (!currentLessonId) {
          return;
        }
        set({
          selectedWordIds: [],
          status: status === 'correct' || status === 'wrong' ? 'assembling' : status,
        });
      },

      checkAnswer: () => {
        const state = get();
        const lesson = findLessonById(state, state.currentLessonId);
        const task = lesson ? getCurrentTask(lesson, state.currentTaskIndex) : undefined;
        if (!lesson || !task) {
          return false;
        }
        // Повторная проверка уже верного ответа не меняет статусы.
        if (state.status === 'correct') {
          return true;
        }
        if (state.status === 'completed') {
          return false;
        }

        const attempts = state.attempts + 1;
        const correct = isTaskAnswerCorrect(task, state.selectedWordIds);
        const taskStatuses: LessonTaskStatus[] = [...state.taskStatuses];

        if (!correct) {
          // Задание, уже отмеченное верным, повторной ошибкой не портим.
          if (taskStatuses[state.currentTaskIndex] !== 'correct') {
            taskStatuses[state.currentTaskIndex] = 'wrong';
          }
          set({ status: 'wrong', attempts, taskStatuses, answerRun: 0 });
          return false;
        }

        taskStatuses[state.currentTaskIndex] = 'correct';
        set({ status: 'correct', attempts, taskStatuses, answerRun: state.answerRun + 1 });
        return true;
      },

      nextTask: () => {
        const state = get();
        if (state.status === 'completed' || state.status === 'idle') {
          return;
        }
        // «Дальше» имеет смысл только после проверки ответа.
        if (state.status !== 'correct' && state.status !== 'wrong') {
          return;
        }

        const lesson = findLessonById(state, state.currentLessonId);
        if (!lesson) {
          return;
        }

        // Первый проход: просто идём по заданиям вперёд, ошибки остаются красными.
        if (!state.isReviewRound && state.currentTaskIndex + 1 < lesson.tasks.length) {
          set({
            currentTaskIndex: state.currentTaskIndex + 1,
            selectedWordIds: [],
            status: 'assembling',
          });
          return;
        }

        // Круг исправления: возвращаемся на первое ошибочное задание.
        const firstWrongIndex = state.taskStatuses.findIndex((status) => status === 'wrong');
        if (firstWrongIndex !== -1) {
          set({
            isReviewRound: true,
            currentTaskIndex: firstWrongIndex,
            selectedWordIds: [],
            status: 'assembling',
          });
          return;
        }

        // Страховка: нерешённые (pending) задания нельзя оставить позади.
        const firstPendingIndex = state.taskStatuses.findIndex((status) => status === 'pending');
        if (firstPendingIndex !== -1) {
          set({
            currentTaskIndex: firstPendingIndex,
            selectedWordIds: [],
            status: 'assembling',
          });
          return;
        }

        // Все задания верны — урок пройден. Итог считается ровно один раз:
        // дальше status уже 'completed', и nextTask выходит в начале.
        if (!isLessonSolved(state.taskStatuses)) {
          return;
        }

        const taskCount = lesson.tasks.length;
        const accuracy = getAccuracy(taskCount, state.attempts);
        const lessonKind = lesson.kind ?? 'main';
        const isBonusLesson = lessonKind === 'coins' || lessonKind === 'loot';

        let lastReward: LessonReward;
        let lessonStars = state.lessonStars;
        let completedLessonIds = state.completedLessonIds;
        let bonusLessonStatus = state.bonusLessonStatus;
        // Настроение питомца растёт только за первое прохождение основного урока.
        let isFirstMainCompletion = false;

        if (isBonusLesson) {
          // Бонусные уроки не дают звёзд: порог прохождения — точность 70%,
          // награда выдаётся один раз и только за первый успех.
          const previousStatus = state.bonusLessonStatus[lesson.id];
          const passed = accuracy >= 70;

          if (passed && previousStatus !== 'passed') {
            const bonusReward =
              lessonKind === 'coins' ? { xp: 0, coins: 5, keys: 0 } : { xp: 30, coins: 0, keys: 0 };
            const grant = usePetStore.getState().grantLessonRewards(bonusReward);
            lastReward = {
              stars: 0,
              xp: bonusReward.xp,
              coins: bonusReward.coins,
              keys: bonusReward.keys,
              bonusCoinsFromKeys: grant.bonusCoinsFromKeys,
            };
            bonusLessonStatus = { ...state.bonusLessonStatus, [lesson.id]: 'passed' };
          } else {
            lastReward = {
              stars: 0,
              xp: 0,
              coins: 0,
              keys: 0,
              bonusCoinsFromKeys: 0,
            };
            // Неудачную попытку фиксируем, но уже взятый 'passed' не понижаем.
            if (!passed && previousStatus !== 'passed') {
              bonusLessonStatus = { ...state.bonusLessonStatus, [lesson.id]: 'failed' };
            }
          }
        } else {
          const newStars = getStarsForAccuracy(accuracy);
          // Record по id не знает про отсутствующий ключ — приводим к undefined явно.
          const prevStars: LessonStars | 0 =
            (state.lessonStars[lesson.id] as LessonStars | undefined) ?? 0;
          const fullReward = LESSON_REWARDS[newStars];
          const prevReward: { xp: number; coins: number; keys: number } =
            prevStars === 0 ? { xp: 0, coins: 0, keys: 0 } : LESSON_REWARDS[prevStars];

          // Награда выдаётся только за улучшение рекорда звёзд и только как разница
          // между новой и предыдущей наградой — защита от фарма перепрохождений.
          const earnedReward = {
            xp: Math.max(0, fullReward.xp - prevReward.xp),
            coins: Math.max(0, fullReward.coins - prevReward.coins),
            keys: Math.max(0, fullReward.keys - prevReward.keys),
          };

          if (newStars > prevStars) {
            const grant = usePetStore.getState().grantLessonRewards(earnedReward);
            lastReward = {
              stars: newStars,
              xp: earnedReward.xp,
              coins: earnedReward.coins,
              keys: earnedReward.keys,
              bonusCoinsFromKeys: grant.bonusCoinsFromKeys,
            };
            lessonStars = { ...state.lessonStars, [lesson.id]: newStars };
          } else {
            // Рекорд не улучшен: фактической награды нет.
            lastReward = {
              stars: newStars,
              xp: 0,
              coins: 0,
              keys: 0,
              bonusCoinsFromKeys: 0,
            };
          }

          isFirstMainCompletion = !state.completedLessonIds.includes(lesson.id);
          completedLessonIds = isFirstMainCompletion
            ? [...state.completedLessonIds, lesson.id]
            : state.completedLessonIds;
        }

        set({
          status: 'completed',
          isReviewRound: false,
          // Ползунок шкалы доезжает до конца — все слоты зелёные.
          currentTaskIndex: lesson.tasks.length - 1,
          completedLessonIds,
          lessonStars,
          bonusLessonStatus,
          elapsedSeconds: getElapsedSeconds(state.startedAt),
          lastReward,
        });

        if (isFirstMainCompletion) {
          usePetStore.getState().applyStatDelta({ mood: LESSON_CORRECT_MOOD_GAIN });
        }
      },

      nextLesson: () => {
        const state = get();
        const lessons = state.lessons;
        const currentIndex = state.currentLessonId
          ? lessons.findIndex((lesson) => lesson.id === state.currentLessonId)
          : -1;
        // Ищем после текущего урока, затем по кругу — чтобы не потерять незавершённые ранее.
        const ordered =
          currentIndex >= 0
            ? [...lessons.slice(currentIndex + 1), ...lessons.slice(0, currentIndex)]
            : lessons;
        const next = ordered.find((lesson) => !state.completedLessonIds.includes(lesson.id));

        if (!next) {
          set({ status: 'completed' });
          return;
        }

        set({
          currentLessonId: next.id,
          selectedWordIds: [],
          status: 'assembling',
          attempts: 0,
          answerRun: 0,
          currentTaskIndex: 0,
          taskStatuses: createTaskStatuses(next),
          isReviewRound: false,
          startedAt: Date.now(),
          elapsedSeconds: 0,
          lastReward: null,
        });
        registerLessonDictionary(next.dictionary);
      },

      exitLesson: () => {
        registerLessonDictionary(undefined);
        set({ ...IDLE_SESSION });
      },

      unlockBonusLesson: (lessonId, keyCost) => {
        const { unlockedBonusIds } = get();
        // Повторная разблокировка не должна списывать ключики ещё раз.
        if (unlockedBonusIds.includes(lessonId)) {
          return true;
        }
        if (!usePetStore.getState().spendKeys(keyCost)) {
          return false;
        }
        set({ unlockedBonusIds: [...unlockedBonusIds, lessonId] });
        return true;
      },

      resetProgress: () => {
        registerLessonDictionary(undefined);
        set({
          ...IDLE_SESSION,
          completedLessonIds: [],
          lessonStars: {},
          unlockedBonusIds: [],
          bonusLessonStatus: {},
        });
      },

      importCustomLessons: (incomingLessons) => {
        if (incomingLessons.length === 0) {
          return;
        }
        // Новые уроки без order/afterLessonId получают явный order сразу за
        // последним известным — так они встают в конец и не ломают порядок
        // уже расставленных уроков (иначе sortLessonsByOrder отправил бы их
        // в «хвост» без гарантии стабильности между импортами).
        let nextOrder =
          get().lessons.reduce(
            (max, lesson) => (typeof lesson.order === 'number' ? Math.max(max, lesson.order) : max),
            -1,
          ) + 1;
        const normalizedIncoming = incomingLessons.map((lesson) => {
          if (typeof lesson.order === 'number' || typeof lesson.afterLessonId === 'string') {
            return lesson;
          }
          const next: Lesson = { ...lesson, order: nextOrder };
          nextOrder += 1;
          return next;
        });
        const byId = new Map<string, Lesson>(
          get().customLessons.map((lesson) => [lesson.id, lesson]),
        );
        normalizedIncoming.forEach((lesson) => byId.set(lesson.id, lesson));
        const customLessons = [...byId.values()];
        const lessons = mergeLessons(customLessons);
        const sceneSaveFailed = !saveCustomLessons(customLessons);

        // Вставка урока в середину не должна закрывать уже пройденную тропу:
        // если после импортированного урока есть пройденный, засчитываем и его.
        const completed = get().completedLessonIds;
        const completedSet = new Set(completed);
        normalizedIncoming.forEach((lesson) => {
          const index = lessons.findIndex((item) => item.id === lesson.id);
          if (index === -1) {
            return;
          }
          const hasCompletedAfter = lessons
            .slice(index + 1)
            .some((item) => completedSet.has(item.id));
          if (hasCompletedAfter) {
            completedSet.add(lesson.id);
          }
        });
        const completedLessonIds = [...completedSet];

        set({
          sceneSaveFailed,
          bonusLessons: mergeBonus(customLessons),
          customLessons,
          lessons,
          completedLessonIds,
        });
      },

      removeCustomLesson: (lessonId) => {
        const customLessons = get().customLessons.filter((lesson) => lesson.id !== lessonId);
        const sceneSaveFailed = !saveCustomLessons(customLessons);
        set({
          sceneSaveFailed,
          bonusLessons: mergeBonus(customLessons),
          customLessons,
          lessons: mergeLessons(customLessons),
        });
      },

      updateLessonPlacement: (lessonId, patch) => {
        const state = get();
        const current =
          state.customLessons.find((lesson) => lesson.id === lessonId) ??
          state.lessons.find((lesson) => lesson.id === lessonId);
        if (!current) {
          return;
        }

        const next: Lesson = { ...current };
        if (patch.mapX !== undefined) {
          const clamped = Math.min(268, Math.max(20, Math.round(patch.mapX)));
          next.mapX = clamped;
        }
        if (patch.afterLessonId !== undefined) {
          if (patch.afterLessonId === '') {
            delete next.afterLessonId;
          } else {
            next.afterLessonId = patch.afterLessonId;
          }
        }

        const byId = new Map<string, Lesson>(
          state.customLessons.map((lesson) => [lesson.id, lesson]),
        );
        byId.set(lessonId, next);
        const customLessons = [...byId.values()];
        const sceneSaveFailed = !saveCustomLessons(customLessons);
        set({
          sceneSaveFailed,
          bonusLessons: mergeBonus(customLessons),
          customLessons,
          lessons: mergeLessons(customLessons),
        });
      },

      updateTaskScene: (lessonId, taskId, scene) => {
        const state = get();
        const current =
          state.customLessons.find((lesson) => lesson.id === lessonId) ??
          findLessonById(state, lessonId);
        if (!current) {
          return;
        }

        let isTaskFound = false;
        const tasks = current.tasks.map((task): LessonTask => {
          if (task.id !== taskId) {
            return task;
          }
          isTaskFound = true;
          const nextTask: LessonTask = { ...task };
          // Пустая сцена (без лягушек и декораций) — это отсутствие поля scene.
          if (!scene || ((scene.frogs?.length ?? 0) === 0 && (scene.props?.length ?? 0) === 0)) {
            delete nextTask.scene;
          } else {
            nextTask.scene = scene;
          }
          return nextTask;
        });
        if (!isTaskFound) {
          return;
        }

        const next: Lesson = { ...current, tasks };
        const byId = new Map<string, Lesson>(
          state.customLessons.map((lesson) => [lesson.id, lesson]),
        );
        byId.set(lessonId, next);
        const customLessons = [...byId.values()];
        const sceneSaveFailed = !saveCustomLessons(customLessons);
        set({
          sceneSaveFailed,
          bonusLessons: mergeBonus(customLessons),
          customLessons,
          lessons: mergeLessons(customLessons),
        });
      },

      moveLessonToIndex: (lessonId, targetIndex) => {
        const state = get();
        const fromIndex = state.lessons.findIndex((lesson) => lesson.id === lessonId);
        if (fromIndex === -1) {
          return;
        }

        const safeTarget = Number.isFinite(targetIndex) ? Math.trunc(targetIndex) : fromIndex;
        const clampedTarget = Math.max(0, Math.min(state.lessons.length - 1, safeTarget));
        if (fromIndex === clampedTarget) {
          return;
        }

        const reordered = [...state.lessons];
        const [moved] = reordered.splice(fromIndex, 1);
        if (!moved) {
          return;
        }
        reordered.splice(clampedTarget, 0, moved);

        // Явный order вместо afterLessonId: порядок больше не зависит от того,
        // в каком порядке мержатся встроенные и пользовательские уроки.
        const customById = new Map<string, Lesson>(
          state.customLessons.map((lesson) => [lesson.id, lesson]),
        );
        const customLessons = reordered.map((lesson, index) => {
          const next: Lesson = { ...(customById.get(lesson.id) ?? lesson) };
          delete next.afterLessonId;
          next.order = index;
          return next;
        });

        customLessons.push(...state.customLessons.filter(isBonus));
        const sceneSaveFailed = !saveCustomLessons(customLessons);
        set({
          sceneSaveFailed,
          bonusLessons: mergeBonus(customLessons),
          customLessons,
          lessons: mergeLessons(customLessons),
        });
      },
    }),
    {
      name: LESSON_STORE_KEY,
      version: 3,
      migrate: (persisted) => migratePersistedState(persisted),
      partialize: (state): LessonPersistedState => ({
        completedLessonIds: state.completedLessonIds,
        lessonStars: state.lessonStars,
        unlockedBonusIds: state.unlockedBonusIds,
        bonusLessonStatus: state.bonusLessonStatus,
      }),
    },
  ),
);
