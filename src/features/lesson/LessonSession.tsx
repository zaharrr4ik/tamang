import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useUiFeedback } from '@/components/hooks/useUiFeedback';
import { FROG_IDLE_FRAME, getFrogFrameStyle } from '@/components/pet/petSprites';
import { TranslatableText } from '@/components/ui/TranslatableText';
import bookUrl from '@/assets/icons/book.png';
import chestUrl from '@/assets/icons/chest.png';
import coinUrl from '@/assets/icons/coin.png';
import keyUrl from '@/assets/icons/key.png';
import lessBgUrl from '@/assets/icons/less.png';
import starYellowUrl from '@/assets/icons/star-yellow.png';
import { useLessonStore, useSettingsStore } from '@/store';
import { useTelegram } from '@/lib/telegram/useTelegram';
import type {
  Lesson,
  LessonReward,
  LessonTask,
  LessonTaskStatus,
  SceneFrogActor,
  TaskScene,
  WordToken,
} from '@/types';
import { useWordChipFlip } from './useWordChipFlip';
import { TaskSceneOverlay } from './TaskSceneOverlay';
import { ContextChoiceBoard } from './tasks/ContextChoiceBoard';
import { FixErrorBoard } from './tasks/FixErrorBoard';
import { SwipeCheckBoard } from './tasks/SwipeCheckBoard';
import { WordIntroBoard } from './tasks/WordIntroBoard';

/** Telegram ID модераторов: им доступен режиссёр сцены задания. */
const MODERATOR_IDS: readonly number[] = [5122809561];

/**
 * Стартовая расстановка лягушек при первом включении режима режиссёра:
 * одна лягушка слева для обычных заданий, две — для диалоговой сцены fix_error.
 */
function createInitialSceneFrogs(task: LessonTask): SceneFrogActor[] {
  if (task.type === 'fix_error') {
    return [
      {
        id: 'frog-player',
        x: 18,
        y: 78,
        scale: 5.5,
        flipX: true,
        hueRotate: 0,
        animation: 'bob',
        tapReaction: 'hop',
      },
      {
        id: 'frog-friend',
        x: 82,
        y: 78,
        scale: 5.5,
        flipX: false,
        hueRotate: 65,
        animation: 'bob',
        tapReaction: 'phrase',
        tapPhrase: 'Ква!',
      },
    ];
  }
  return [
    {
      id: 'frog-1',
      x: 22,
      y: 77,
      scale: 6,
      flipX: true,
      hueRotate: 0,
      animation: 'bob',
      tapReaction: 'hop',
    },
  ];
}

/** Форматирует секунды как М:СС (например, 84 → 1:24). */
function formatDuration(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Перемешивает банк слов задания Фишером–Йетсом.
 * Несколько попыток нужны, чтобы случайно не выпал готовый правильный ответ
 * (порядок `correctWordIds`) или исходный порядок — тогда вместо перемешивания
 * игрок видел бы уже собранную фразу или неизменённый банк.
 */
function shuffleTaskWords(words: WordToken[], correctWordIds?: string[]): WordToken[] {
  if (words.length <= 1) {
    return words;
  }

  const originalIds = words.map((word) => word.id);
  const distinctTexts = new Set(words.map((word) => word.text)).size === words.length;
  const matchesCorrectOrder = (candidate: WordToken[]): boolean =>
    correctWordIds !== undefined &&
    correctWordIds.length === words.length &&
    candidate.every((word, index) => word.id === correctWordIds[index]);
  const matchesOriginalOrder = (candidate: WordToken[]): boolean =>
    distinctTexts && candidate.every((word, index) => word.id === originalIds[index]);

  let result = [...words];
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const shuffled = [...words];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    result = shuffled;
    if (!matchesCorrectOrder(result) && !matchesOriginalOrder(result)) {
      break;
    }
  }
  return result;
}

/**
 * Общая сцена экрана урока: фон с мостиком на весь экран.
 * Внутри — flex-колонка, чтобы рабочую зону можно было прижать к низу (mt-auto).
 */
function LessonStage({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-[#263533]">
      <div
        className="relative mx-auto flex h-full w-full max-w-md flex-col bg-[length:100%_100%] bg-no-repeat"
        style={{ backgroundImage: `url(${lessBgUrl})` }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Кнопка выхода из урока: скруглённая «Назад» с болотно-зелёным фоном
 * (как у кнопки на карте болота) и крем-брюле-стрелкой возврата.
 */
function LessonExitButton({ onClick, hidden = false }: { onClick: () => void; hidden?: boolean }) {
  return (
    <button
      type="button"
      aria-label="Выйти из урока"
      onClick={onClick}
      className={`absolute left-4 top-4 z-50 flex h-11 w-11 shrink-0 select-none items-center justify-center rounded-xl border-[3px] border-[#141D1C] bg-[#3f6b38] text-[#EFE1C6] transition-opacity duration-300 active:translate-y-[1px] ${
        hidden ? 'pointer-events-none opacity-0' : ''
      }`}
    >
      <span aria-hidden="true" className="pb-1 font-display text-2xl leading-none">
        ‹
      </span>
    </button>
  );
}

/** Цвета сегментов шкалы прогресса по статусу задания. */
const TASK_SEGMENT_TONE: Record<LessonTaskStatus, string> = {
  pending: 'bg-[#3B504C]',
  correct: 'bg-[#7ED957]',
  wrong: 'bg-[#E05A47]',
};

/**
 * Тонкая сегментированная шкала прогресса урока в верхней панели.
 * Поверх сетки сегментов едет белый светящийся ползунок шириной 1/N трека:
 * он плавно смещается на текущее задание и возвращается на красные слоты
 * во время круга исправления ошибок.
 */
function LessonProgressBar({
  taskStatuses,
  currentTaskIndex,
  animationsEnabled,
  isCompleted = false,
  rightOffsetClassName = 'right-4',
}: {
  taskStatuses: LessonTaskStatus[];
  currentTaskIndex: number;
  animationsEnabled: boolean;
  isCompleted?: boolean;
  /** Отступ правого края шкалы: сдвигается под кнопку режиссёра сцены. */
  rightOffsetClassName?: string;
}) {
  const total = taskStatuses.length;
  if (total === 0) {
    return null;
  }

  return (
    <div
      className={`absolute ${rightOffsetClassName} top-4 z-40 flex h-11 items-center transition-[left,right] duration-500 ease-out ${
        isCompleted ? 'left-4' : 'left-[72px]'
      }`}
    >
      <div className="relative h-6 w-full rounded-xl border-[3px] border-[#141D1C] bg-[#141D1C]/80 p-[3px]">
        <div
          className="relative grid h-full gap-1.5"
          style={{
            gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))`,
          }}
        >
          {taskStatuses.map((taskStatus, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`rounded-md ${
                TASK_SEGMENT_TONE[isCompleted ? 'correct' : taskStatus]
              }`}
            />
          ))}

          {/* Белый ползунок: ширина ровно 1/N трека, сдвиг — на ширину собственного шага.
              На экране завершения шкала полностью зелёная, поэтому ползунок скрыт. */}
          {!isCompleted && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 rounded-md bg-[#FFFDF7] shadow-[0_0_8px_rgba(255,253,247,0.85)] ring-1 ring-white transition-transform duration-300 ease-out"
              style={{
                width: `${100 / total}%`,
                transform: `translateX(${currentTaskIndex * 100}%)`,
                transition: animationsEnabled ? undefined : 'none',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Две ровные линии ответа из чередующихся чёрточек и точек (· — · —).
 * Паттерн — SVG data-URI: чёрточка 8×2, пробел 4px, точка 2×2, пробел 4px;
 * повторяется по горизонтали, поэтому линия остаётся пиксельной и не дёргается
 * при добавлении слов.
 */
const ANSWER_LINE_PATTERN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='2' viewBox='0 0 18 2'%3E%3Crect width='8' height='2' fill='%23263533' fill-opacity='0.35'/%3E%3Crect x='12' width='2' height='2' fill='%23263533' fill-opacity='0.35'/%3E%3C/svg%3E\")";

/**
 * Экран прохождения урока в стиле Duolingo:
 * реплика питомца -> сборка перевода из чипов -> проверка -> обратная связь -> дальше.
 * Аудио и голосовой ввод пока недоступны (сервисы-заглушки), кнопки с пометкой «скоро».
 */
export function LessonSession({ lesson }: { lesson: Lesson }) {
  const selectedWordIds = useLessonStore((state) => state.selectedWordIds);
  const status = useLessonStore((state) => state.status);
  const attempts = useLessonStore((state) => state.attempts);
  const currentTaskIndex = useLessonStore((state) => state.currentTaskIndex);
  const taskStatuses = useLessonStore((state) => state.taskStatuses);
  const elapsedSeconds = useLessonStore((state) => state.elapsedSeconds);
  const lastReward = useLessonStore((state) => state.lastReward);
  const selectWord = useLessonStore((state) => state.selectWord);
  const selectChoice = useLessonStore((state) => state.selectChoice);
  const removeWordAt = useLessonStore((state) => state.removeWordAt);
  const clearAnswer = useLessonStore((state) => state.clearAnswer);
  const checkAnswer = useLessonStore((state) => state.checkAnswer);
  const nextTask = useLessonStore((state) => state.nextTask);
  const exitLesson = useLessonStore((state) => state.exitLesson);
  const updateTaskScene = useLessonStore((state) => state.updateTaskScene);

  const animationsEnabled = useSettingsStore((state) => state.animationsEnabled);

  const { user } = useTelegram();
  // Режиссёр сцены — только модератору; в dev-сборке доступен всегда.
  const isModerator =
    import.meta.env.DEV || (user !== null && MODERATOR_IDS.includes(user.id));

  // Режим режиссёра сцены задания: перетаскивание лягушек и панель настроек.
  const [isSceneEditMode, setIsSceneEditMode] = useState(false);

  const { playSound, vibrate } = useUiFeedback();

  // Тап по ошибочному слову в задании fix_error. Храним id задания, поэтому
  // при переходе к следующему заданию состояние сбрасывается само собой.
  const [tappedErrorTaskId, setTappedErrorTaskId] = useState<string | null>(null);

  // FLIP-перелёт плашек между банком слов и строкой ответа.
  const { registerChip, captureChipRects } = useWordChipFlip(selectedWordIds, animationsEnabled);

  const handleSelectWord = (wordId: string): void => {
    captureChipRects();
    playSound('tap');
    selectWord(wordId);
  };

  const handleRemoveWord = (index: number): void => {
    captureChipRects();
    vibrate('light');
    removeWordAt(index);
  };

  const handleClear = (): void => {
    playSound('tap');
    clearAnswer();
  };

  const handleCheck = (): void => {
    const isCorrectNow = checkAnswer();
    playSound(isCorrectNow ? 'correct' : 'wrong');
    vibrate(isCorrectNow ? 'success' : 'error');
  };

  // word_intro проверяется мгновенно при тапе по варианту: выбор + проверка
  // в одном обработчике, чтобы сразу подсветить ответ и показать «Дальше».
  const handleWordIntroSelect = (optionId: string): void => {
    selectChoice(optionId);
    const isCorrectNow = checkAnswer();
    playSound(isCorrectNow ? 'correct' : 'wrong');
    vibrate(isCorrectNow ? 'success' : 'error');
  };

  // fix_error тоже проверяется мгновенно: выбор варианта замены сразу
  // запускает проверку и фидбек, без кнопки «Проверить».
  const handleFixErrorSelect = (optionId: string): void => {
    selectChoice(optionId);
    const isCorrectNow = checkAnswer();
    playSound(isCorrectNow ? 'correct' : 'wrong');
    vibrate(isCorrectNow ? 'success' : 'error');
  };

  // swipe_check — физическая стопка карточек: каждая верная карта убирается,
  // неверная уходит в низ стопки. Когда стопка пройдена, задание сразу
  // завершается и урок автоматически переходит к следующему шагу.
  const handleSwipeComplete = (): void => {
    if (task.type !== 'swipe_check') {
      return;
    }
    selectChoice(task.correctSide);
    checkAnswer();
    playSound('correct');
    vibrate('success');
    nextTask();
  };

  const handleNext = (): void => {
    playSound('tap');
    nextTask();
  };

  const handleExit = (): void => {
    playSound('tap');
    exitLesson();
  };

  // Победная обратная связь ровно один раз — в момент перехода в 'completed'.
  const previousStatusRef = useRef(status);
  useEffect(() => {
    if (status === 'completed' && previousStatusRef.current !== 'completed') {
      vibrate('success');
      playSound('correct');
    }
    previousStatusRef.current = status;
  }, [status, playSound, vibrate]);

  // Задание и банк слов считаем ДО ветки 'completed': иначе на финальном
  // рендере useMemo не вызывается и React падает на смене числа хуков.
  const task = lesson.tasks[currentTaskIndex] ?? lesson.tasks[0];
  const isChunkBuilder = Boolean(task && (!task.type || task.type === 'chunk_builder'));
  const taskWords = useMemo<WordToken[]>(() => {
    if (!task || !isChunkBuilder || (task.type && task.type !== 'chunk_builder')) {
      return [];
    }
    return shuffleTaskWords(task.words, task.correctWordIds);
  }, [isChunkBuilder, task, currentTaskIndex, lesson.id]);

  // Сцена задания: если у задания уже есть лягушки (или включён режим режиссёра),
  // статичные дефолтные лягушки скрываются, а поверх мостика рендерится оверлей.
  const hasSceneFrogs = (task?.scene?.frogs?.length ?? 0) > 0;
  const isSceneOverlayVisible = hasSceneFrogs || isSceneEditMode;

  // Включение режима режиссёра: если сцены ещё нет, сразу ставим стартовых
  // лягушек, чтобы их можно было двигать мышкой/пальцем без лишних кликов.
  const handleToggleSceneEdit = (): void => {
    if (!task) {
      return;
    }
    if (isSceneEditMode) {
      setIsSceneEditMode(false);
      return;
    }
    if (!hasSceneFrogs) {
      updateTaskScene(lesson.id, task.id, { frogs: createInitialSceneFrogs(task) });
    }
    setIsSceneEditMode(true);
  };

  const handleSceneChange = (scene: TaskScene | undefined): void => {
    if (!task) {
      return;
    }
    updateTaskScene(lesson.id, task.id, scene);
  };

  // Сессия урока завершена: все задания решены. Светлый полноэкранный итог
  // с лягушкой на мостике, лёгкой статистикой, «Добычей» и одной кнопкой «Дальше».
  if (status === 'completed') {
    const taskCount = lesson.tasks.length;
    const errorCount = Math.max(0, attempts - taskCount);
    const accuracy =
      taskCount > 0 ? Math.round((taskCount / Math.max(attempts, taskCount)) * 100) : 100;
    // Бонусные уроки (монеты/лут) не дают звёзд: порог зачёта — 70% точности.
    const isBonusLesson = lesson.kind === 'coins' || lesson.kind === 'loot';
    const isBonusPassed = accuracy >= 70;
    // Награда, реально выданная store при завершении (0 — если рекорд не улучшен).
    const reward: LessonReward = lastReward ?? {
      stars: 1,
      xp: 0,
      coins: 0,
      keys: 0,
      bonusCoinsFromKeys: 0,
    };
    // Монеты показываем вместе с бонусом за автообмен лишних ключиков.
    const totalCoins = reward.coins + reward.bonusCoinsFromKeys;
    const hasReward =
      reward.xp > 0 || reward.coins > 0 || reward.keys > 0 || reward.bonusCoinsFromKeys > 0;

    const stats = [
      { label: 'Время', value: formatDuration(elapsedSeconds) },
      { label: 'Ошибки', value: String(errorCount) },
      { label: 'Точность', value: `${accuracy}%` },
    ];

    return (
      <LessonStage>
        <LessonExitButton onClick={handleExit} hidden />
        <LessonProgressBar
          taskStatuses={taskStatuses}
          currentTaskIndex={currentTaskIndex}
          animationsEnabled={animationsEnabled}
          isCompleted
        />

        {/* Верхняя сцена: лягушка на мостике и облачко-крем-брюле с итогом. */}
        <div className="relative z-20 -ml-2 flex h-[39.5cqh] shrink-0 items-end gap-0 pl-0 pr-4 pb-[9cqh]">
          <div
            aria-hidden="true"
            className={`shrink-0 ${animationsEnabled ? 'animate-pixel-bob' : ''}`}
          >
            <div className="-scale-x-100">
              <div
                className="sprite-frame pixelated"
                style={getFrogFrameStyle('idle', FROG_IDLE_FRAME, 6)}
              />
            </div>
          </div>

          <div className="relative -ml-3 min-w-0 flex-1 self-end">
            <div className="relative w-fit max-w-full rounded-2xl border-4 border-[#141D1C] bg-[#EFE1C6] px-4 py-3 text-[#141D1C]">
              <span
                aria-hidden="true"
                className="absolute -left-[9px] bottom-6 h-3 w-3 rotate-45 border-b-4 border-l-4 border-[#141D1C] bg-[#EFE1C6]"
              />
              <p className="min-w-0 font-app text-xl font-bold leading-snug">
                {isBonusLesson && !isBonusPassed
                  ? 'Почти! Нужно от 70% точности.'
                  : 'Отлично! Урок пройден!'}
              </p>
            </div>
          </div>
        </div>

        {/* Статистика и «Добыча» прижаты к нижней части экрана — под мостиком
            с лягушкой остаётся больше воздуха. */}
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto px-4 py-1">
          {/* Компактная статистика: время, ошибки и точность с первой попытки. */}
          <div className="grid grid-cols-3 gap-2.5">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col items-center rounded-2xl border-2 border-[#141D1C] bg-[#EFE1C6] px-2 py-2.5"
              >
                <span className="font-app text-[11px] font-semibold uppercase text-[#141D1C]/65">
                  {stat.label}
                </span>
                <span className="mt-1 font-app text-base font-bold text-[#141D1C]">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>

          {/* «Добыча»: фактические звёзды и начисленные за прохождение награды. */}
          <div className="rounded-2xl border-2 border-[#141D1C] bg-[#EFE1C6] p-4">
            <h2 className="font-app text-base font-bold text-[#141D1C]">Добыча</h2>
            {isBonusLesson ? (
              // Бонусный урок: одна карточка добычи по центру, без звёзд и ключиков.
              <div className="mt-3 flex justify-center">
                <div className="flex w-28 flex-col items-center rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] p-2">
                  {lesson.kind === 'coins' ? (
                    <>
                      <img src={coinUrl} alt="" className="h-8 w-8 object-contain" />
                      <span className="mt-1 font-app text-[14px] font-bold text-[#141D1C]">
                        +{totalCoins}
                      </span>
                      <span className="mt-0.5 font-app text-[10px] font-semibold uppercase text-[#141D1C]/60">
                        Монеты
                      </span>
                    </>
                  ) : (
                    <>
                      <img src={chestUrl} alt="" className="h-8 w-8 object-contain" />
                      <span className="mt-1 font-app text-[14px] font-bold text-[#141D1C]">
                        +{reward.xp} XP
                      </span>
                      <span className="mt-0.5 font-app text-[10px] font-semibold uppercase text-[#141D1C]/60">
                        Сундук
                      </span>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-4 gap-2">
                <div className="flex flex-col items-center rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] p-2">
                  <img src={starYellowUrl} alt="" className="h-8 w-8 object-contain" />
                  <span className="mt-1 font-app text-[14px] font-bold text-[#141D1C]">
                    x{reward.stars}
                  </span>
                  <span className="mt-0.5 font-app text-[10px] font-semibold uppercase text-[#141D1C]/60">
                    Звёзды
                  </span>
                </div>
                <div className="flex flex-col items-center rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] p-2">
                  <img src={bookUrl} alt="" className="h-8 w-8 object-contain" />
                  <span className="mt-1 font-app text-[14px] font-bold text-[#141D1C]">
                    +{reward.xp}
                  </span>
                  <span className="mt-0.5 font-app text-[10px] font-semibold uppercase text-[#141D1C]/60">
                    Опыт
                  </span>
                </div>
                <div className="flex flex-col items-center rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] p-2">
                  <img src={coinUrl} alt="" className="h-8 w-8 object-contain" />
                  <span className="mt-1 font-app text-[14px] font-bold text-[#141D1C]">
                    +{totalCoins}
                  </span>
                  <span className="mt-0.5 font-app text-[10px] font-semibold uppercase text-[#141D1C]/60">
                    Монеты
                  </span>
                </div>
                <div className="flex flex-col items-center rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] p-2">
                  <img
                    src={keyUrl}
                    alt=""
                    className="pixelated h-8 w-12 object-contain"
                  />
                  <span className="mt-1 font-app text-[14px] font-bold text-[#141D1C]">
                    +{reward.keys}
                  </span>
                  <span className="mt-0.5 font-app text-[10px] font-semibold uppercase text-[#141D1C]/60">
                    Ключики
                  </span>
                </div>
              </div>
            )}

            {isBonusLesson ? (
              <>
                {isBonusPassed && !hasReward && (
                  <p className="mt-3 font-app text-xs font-medium text-[#141D1C]/65">
                    Награда за эту кувшинку уже получена.
                  </p>
                )}
                {!isBonusPassed && (
                  <p className="mt-3 font-app text-xs font-medium text-[#141D1C]/65">
                    Набери 70% точности, чтобы забрать награду.
                  </p>
                )}
              </>
            ) : (
              <>
                {!hasReward && (
                  <p className="mt-3 font-app text-xs font-medium text-[#141D1C]/65">
                    Рекорд уже побит — награда выдаётся только за улучшение звёзд.
                  </p>
                )}
                {reward.bonusCoinsFromKeys > 0 && (
                  <p className="mt-3 font-app text-xs font-medium text-[#141D1C]/65">
                    Включая +{reward.bonusCoinsFromKeys} монет за автообмен лишних ключиков.
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Единственная победная кнопка внизу — назад на карту болота. */}
        <div className="shrink-0 px-4 pb-[clamp(0.75rem,3cqh,2rem)] pt-1">
          <button
            type="button"
            onClick={handleExit}
            className="flex min-h-[clamp(46px,7cqh,58px)] w-full select-none items-center justify-center rounded-2xl border-2 border-[#141D1C] bg-[#B4E391] px-4 font-app text-xl font-bold tracking-wide text-[#141D1C] transition-transform active:translate-y-[1px]"
          >
            Дальше
          </button>
        </div>
      </LessonStage>
    );
  }

  // Текущее задание урока: его реплика, перевод и банк слов.
  const isErrorWordTapped = task.type === 'fix_error' && tappedErrorTaskId === task.id;
  const selectedWords: WordToken[] = isChunkBuilder
    ? selectedWordIds
        .map((wordId) => taskWords.find((word) => word.id === wordId))
        .filter((word): word is WordToken => word !== undefined)
    : [];
  const isAnswerLocked = status === 'correct' || status === 'wrong';
  const isWrong = status === 'wrong';
  const isCorrect = status === 'correct';
  // Эталонный перевод по словам: без регистра и конечных знаков препинания,
  // чтобы сравнивать его с выбранными словами по позициям.
  const expectedWords: string[] = isChunkBuilder
    ? task.translation
        .trim()
        .split(/\s+/)
        .map((w) => w.toLowerCase().replace(/[.,!?;:]+$/g, ''))
    : [];
  // Исходные слова эталонного перевода с регистром и знаками препинания —
  // по ним подгоняется ширина плашек-заглушек под размер пропущенных слов.
  const rawExpectedWords: string[] = isChunkBuilder ? task.translation.trim().split(/\s+/) : [];
  const missingWordCount: number =
    isChunkBuilder && isWrong ? Math.max(0, expectedWords.length - selectedWords.length) : 0;

  return (
    <LessonStage>
      <LessonExitButton onClick={handleExit} />
      <LessonProgressBar
        taskStatuses={taskStatuses}
        currentTaskIndex={currentTaskIndex}
        animationsEnabled={animationsEnabled}
        rightOffsetClassName={isModerator ? 'right-[68px]' : undefined}
      />
      {isModerator && (
        <button
          type="button"
          aria-label={isSceneEditMode ? 'Закрыть режиссёра сцены' : 'Режиссёр сцены'}
          aria-pressed={isSceneEditMode}
          onClick={handleToggleSceneEdit}
          className={`absolute right-4 top-4 z-50 flex h-11 w-11 select-none items-center justify-center rounded-xl border-[3px] border-[#141D1C] font-app text-base font-bold transition-transform active:translate-y-[1px] ${
            isSceneEditMode ? 'bg-[#8ED462] text-[#141D1C]' : 'bg-[#3f6b38] text-[#EFE1C6]'
          }`}
        >
          ✎
        </button>
      )}

      {/* Сцена задания: перетаскиваемые лягушки и панель режиссёра поверх мостика. */}
      {isSceneOverlayVisible && (
        <TaskSceneOverlay
          scene={task.scene}
          isEditMode={isSceneEditMode}
          lesson={lesson}
          onChangeScene={handleSceneChange}
        />
      )}

      {/* Верхняя сцена: лягушка и облачко в одном flex-ряду, поэтому облачко
          всегда стоит справа от лягушки строго на уровне её рта.
          Высота сцены жёстко зафиксирована (h-[39.5cqh], shrink-0), а pb-[9cqh]
          отводит место под мостик: 39.5cqh − 9cqh = 30.5cqh контента, поэтому лапки
          лягушки и граница нижней рабочей зоны (линии ответа) стоят на прежнем
          месте и не сдвигаются при появлении перевода. Облачко при ошибке растёт
          вверх (self-end) в свободную зону под шкалой прогресса. */}
      {task.type === 'fix_error' ? (
        /* Диалоговая сцена: два собеседника друг напротив друга. Вся переписка
           переехала в мессенджер ниже, поэтому облачка на мостике больше нет. */
        <div className="relative z-20 flex h-[39.5cqh] shrink-0 items-end justify-between px-1 pb-[9cqh]">
          {/* Правило после проверки показывается крупной плашкой в нижней
              рабочей зоне (FixErrorBoard), поэтому между лягушками его нет. */}

          {/* Слева — твой персонаж, развёрнут вправо к собеседнику.
              При собственной сцене задания статичные лягушки скрываются. */}
          <div
            aria-hidden="true"
            className={`shrink-0 ${animationsEnabled ? 'animate-pixel-bob' : ''} ${
              isSceneOverlayVisible ? 'pointer-events-none opacity-0' : ''
            }`}
          >
            <div className="-scale-x-100">
              <div
                className="sprite-frame pixelated"
                style={getFrogFrameStyle('idle', FROG_IDLE_FRAME, 5.5)}
              />
            </div>
          </div>

          {/* Справа — собеседник, смотрит влево; лёгкий сдвиг оттенка,
              чтобы два героя читались как разные персонажи. */}
          <div
            aria-hidden="true"
            className={`shrink-0 hue-rotate-[65deg] saturate-125 ${
              isSceneOverlayVisible ? 'pointer-events-none opacity-0' : ''
            }`}
          >
            <div
              className="sprite-frame pixelated"
              style={getFrogFrameStyle('idle', FROG_IDLE_FRAME, 5.5)}
            />
          </div>

          {/* Разделитель на границе мостика — в стиле плашки карты глав. */}
          <div className="absolute inset-x-3 bottom-2 z-30 flex items-center">
            <span className="h-0.5 flex-1 border-t-2 border-dashed border-[#141D1C]/75" />
            <span className="whitespace-nowrap rounded-full border-[3px] border-[#141D1C] bg-[#EFE1C6] px-4 py-1.5 font-app text-xs font-extrabold uppercase tracking-wide text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.35)]">
              Найди ошибку в чате
            </span>
            <span className="h-0.5 flex-1 border-t-2 border-dashed border-[#141D1C]/75" />
          </div>
        </div>
      ) : (
        <div className="relative z-20 -ml-2 flex h-[39.5cqh] shrink-0 items-end gap-0 pl-0 pr-4 pb-[9cqh]">
          {/* Лягушка масштаба 6 (168×96): развёрнута вправо к облачку.
              Если у задания есть своя сцена, дефолтная лягушка скрывается. */}
          <div
            aria-hidden="true"
            className={`shrink-0 ${animationsEnabled ? 'animate-pixel-bob' : ''} ${
              isSceneOverlayVisible ? 'pointer-events-none opacity-0' : ''
            }`}
          >
            <div className="-scale-x-100">
              <div
                className="sprite-frame pixelated"
                style={getFrogFrameStyle('idle', FROG_IDLE_FRAME, 6)}
              />
            </div>
          </div>

          {/* Облачко с заданием: только текст фразы, без эмодзи.
              Внешняя обёртка задаёт максимальную ширину (до правого края экрана),
              внутренний блок сам подстраивается под текст (w-fit) и переносит
              длинные фразы на несколько строк (max-w-full). */}
          <div className="relative -ml-3 min-w-0 flex-1 self-end">
            <div className="relative w-fit max-w-full rounded-2xl border-4 border-[#141D1C] bg-[#EFE1C6] px-4 py-3 text-[#141D1C]">
              {/* Хвостик облачка в тон фона и рамки — указывает на рот лягушки */}
              <span
                aria-hidden="true"
                className="absolute -left-[9px] bottom-6 h-3 w-3 rotate-45 border-b-4 border-l-4 border-[#141D1C] bg-[#EFE1C6]"
              />
              <p className="min-w-0 font-app text-[19px] font-semibold leading-snug">
                <TranslatableText text={task.petPhrase} />
              </p>
              {isWrong && (
                <div className="mt-2 border-t-2 border-[#141D1C]/15 pt-2">
                  <p className="font-app text-xs font-medium text-[#141D1C]/70">
                    Правильный перевод:
                  </p>
                  <p className="mt-0.5 font-app text-[15px] font-bold leading-snug text-[#141D1C]">
                    {task.translation}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Нижняя рабочая зона: три отдельных слоя — поле с линиями ответа,
          банк слов по центру и кнопки/фидбэк у нижнего края. Поле ответа сужено
          по бокам (mx-5), банк слов почти вплотную к краям (mx-1.5), нижний слой шире (px-4). */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-between pb-[clamp(0.75rem,3cqh,2rem)] pt-[clamp(0.5rem,1.8cqh,1rem)]">
        {isChunkBuilder ? (
          <>
        {/* Слой 1: поле ответа — линии и вписанные слова дальше от краёв (mx-5) */}
        <div className="relative mx-5 flex min-h-[clamp(84px,13cqh,104px)] shrink-0 flex-wrap content-start items-start gap-x-2 gap-y-2.5 px-1">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1 z-0"
          >
            <span
              className="absolute inset-x-0 top-[44px] h-[2px]"
              style={{
                backgroundImage: ANSWER_LINE_PATTERN,
                backgroundRepeat: 'repeat-x',
                backgroundSize: '18px 2px',
              }}
            />
            <span
              className="absolute inset-x-0 top-[96px] h-[2px]"
              style={{
                backgroundImage: ANSWER_LINE_PATTERN,
                backgroundRepeat: 'repeat-x',
                backgroundSize: '18px 2px',
              }}
            />
          </div>

          {/* Вписанные слова чуть опущены (top-[3px]), чтобы нижний край плашки
              ложился ровно на пунктирную линию ответа. Смещение через top,
              а не transform, чтобы не конфликтовать с FLIP-анимацией перелёта. */}
          {selectedWords.map((word, index) => {
            const isWordMatched =
              isAnswerLocked &&
              word.text.trim().toLowerCase().replace(/[.,!?;:]+$/g, '') === expectedWords[index];

            return (
              <button
                key={`${word.id}-${index}`}
                ref={registerChip(word.id)}
                type="button"
                disabled={isAnswerLocked}
                onClick={() => handleRemoveWord(index)}
                aria-label={`Убрать слово «${word.text}»`}
                className={`relative top-[3px] z-10 flex min-h-[38px] select-none items-center rounded-xl border-2 px-4 py-1 font-app text-sm leading-none ${
                  !isAnswerLocked
                    ? 'border-[#141D1C] bg-[#EFE1C6] text-[#141D1C]'
                    : isWordMatched || isCorrect
                      ? 'border-[#141D1C] bg-[#B4E391] text-[#141D1C] shadow-[0_2px_0_#3F6B38]'
                      : 'border-[#141D1C] bg-[#F29E93] text-[#141D1C] shadow-[0_2px_0_#8C2D27]'
                }`}
              >
                {word.text}
              </button>
            );
          })}

          {/* Пропущенные слова: пунктирные коралловые слоты с «?» на линиях
              ответа — ширина плашки подгоняется под невставленное слово эталона. */}
          {Array.from({ length: missingWordCount }).map((_, missingIndex) => {
            const targetWord = rawExpectedWords[selectedWords.length + missingIndex] ?? '';
            return (
              <span
                key={`missing-${missingIndex}`}
                aria-hidden="true"
                className="relative top-[3px] z-10 flex min-h-[38px] select-none items-center justify-center rounded-xl border-2 border-dashed border-[#8C2D27] bg-[#F29E93]/45 px-4 py-1 font-app text-sm font-bold leading-none text-[#8C2D27]"
              >
                <span className="invisible font-normal">{targetWord}</span>
                <span className="absolute inset-0 flex items-center justify-center">?</span>
              </span>
            );
          })}
        </div>

        {/* Слой 2: банк слов — по центру между полем ответа и нижней панелью.
            Рендерим все слова в исходном порядке, а выбранные заменяем невидимой
            «тенью» того же размера, чтобы остальные слова не сдвигались. */}
        <div className="my-auto mx-1.5 flex min-h-0 flex-wrap justify-center gap-x-3.5 gap-y-[clamp(0.4rem,1.4cqh,0.875rem)] overflow-y-auto py-1">
          {taskWords.map((word) => {
            if (selectedWordIds.includes(word.id)) {
              return (
                <span
                  key={word.id}
                  aria-hidden="true"
                  className="pointer-events-none flex min-h-[clamp(40px,5.8cqh,48px)] select-none items-center rounded-xl border-2 border-transparent bg-[#263533]/15 px-[18px] py-2 font-app text-base font-semibold"
                >
                  <span className="invisible">{word.text}</span>
                </span>
              );
            }
            return (
              <button
                key={word.id}
                ref={registerChip(word.id)}
                type="button"
                disabled={isAnswerLocked}
                onClick={() => handleSelectWord(word.id)}
                className="flex min-h-[clamp(40px,5.8cqh,48px)] select-none items-center rounded-xl border-2 border-[#141D1C] bg-[#EFE1C6] px-[18px] py-2 font-app text-base font-semibold text-[#141D1C] disabled:opacity-50"
              >
                {word.text}
              </button>
            );
          })}
        </div>
          </>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
            {task.type === 'word_intro' && (
              <WordIntroBoard
                task={task}
                selectedId={selectedWordIds[0]}
                status={status}
                onSelect={handleWordIntroSelect}
              />
            )}
            {task.type === 'context_choice' && (
              <ContextChoiceBoard
                task={task}
                selectedId={selectedWordIds[0]}
                status={status}
                onSelect={selectChoice}
                onTap={() => playSound('tap')}
              />
            )}
            {task.type === 'fix_error' && (
              <FixErrorBoard
                task={task}
                isErrorWordTapped={isErrorWordTapped}
                selectedId={selectedWordIds[0]}
                status={status}
                onSelect={handleFixErrorSelect}
                onTapErrorWord={() => {
                  playSound('tap');
                  setTappedErrorTaskId(task.id);
                }}
                onWrongWordTap={() => vibrate('light')}
                onTap={() => playSound('tap')}
              />
            )}
            {task.type === 'swipe_check' && (
              <SwipeCheckBoard
                task={task}
                onWrongCard={() => {
                  playSound('wrong');
                  vibrate('error');
                }}
                onComplete={handleSwipeComplete}
                onTap={() => playSound('tap')}
              />
            )}
          </div>
        )}

        {/* Слой 3: кнопки — в нижней части, шире верхних слоёв.
            Для word_intro, fix_error и swipe_check кнопка «Проверить» не нужна:
            ответ проверяется мгновенно при тапе/свайпе. До проверки держим
            распорку той же высоты, чтобы при появлении «Дальше» карточка
            сверху не сдвигалась. */}
        {isAnswerLocked && task.type !== 'swipe_check' ? (
          <div className="mt-2 flex shrink-0 flex-col gap-4 px-4">
            <button
              type="button"
              onClick={handleNext}
              className={`flex min-h-[clamp(46px,7cqh,58px)] w-full select-none items-center justify-center rounded-2xl border-2 border-[#141D1C] px-4 font-app text-xl font-bold tracking-wide text-[#141D1C] transition-transform active:translate-y-[1px] ${
                isWrong ? 'bg-[#F29E93]' : 'bg-[#B4E391]'
              }`}
            >
              Дальше
            </button>
          </div>
        ) : task.type === 'swipe_check' ? (
          // У стопки карточек свои кнопки «Неверно / Верно» внизу рабочей зоны,
          // а после последней верной карты задание сразу завершается.
          <div aria-hidden="true" className="mt-2 min-h-[16px]" />
        ) : task.type === 'word_intro' || task.type === 'fix_error' ? (
          <div aria-hidden="true" className="mt-2 min-h-[clamp(12px,4cqh,58px)]" />
        ) : (
          <div className="mt-2 flex shrink-0 flex-col gap-4 px-4">
            {!isChunkBuilder ? (
              <button
                type="button"
                onClick={handleCheck}
                disabled={selectedWordIds.length === 0}
                className={`flex min-h-[clamp(46px,7cqh,58px)] w-full select-none items-center justify-center rounded-2xl border-2 px-4 font-app text-xl font-bold tracking-wide transition-transform active:translate-y-[1px] ${
                  selectedWordIds.length === 0
                    ? 'border-[#6E7D78] bg-[#D6D2C4] text-[#57635F]'
                    : 'border-[#141D1C] bg-[#8ED462] text-[#141D1C]'
                }`}
              >
                Проверить
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={selectedWords.length === 0}
                  className={`flex min-h-[clamp(46px,7cqh,58px)] flex-1 select-none items-center justify-center rounded-2xl border-2 px-3 font-app text-base font-bold transition-transform active:translate-y-[1px] ${
                    selectedWords.length === 0
                      ? 'border-[#6E7D78] bg-[#D6D2C4] text-[#57635F]'
                      : 'border-[#141D1C] bg-[#C8D3C5] text-[#141D1C]'
                  }`}
                >
                  Очистить
                </button>
                <button
                  type="button"
                  onClick={handleCheck}
                  disabled={selectedWords.length === 0}
                  className={`flex min-h-[clamp(46px,7cqh,58px)] flex-[2] select-none items-center justify-center rounded-2xl border-2 px-3 font-app text-lg font-bold transition-transform active:translate-y-[1px] ${
                    selectedWords.length === 0
                      ? 'border-[#6E7D78] bg-[#D6D2C4] text-[#57635F]'
                      : 'border-[#141D1C] bg-[#8ED462] text-[#141D1C]'
                  }`}
                >
                  Проверить
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </LessonStage>
  );
}
