import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { LessonStatus, SwipeCardItem, SwipeCheckTask } from '@/types';

interface SwipeCheckBoardProps {
  task: SwipeCheckTask;
  selectedId: string | undefined;
  status: LessonStatus;
  onSelect: (id: 'left' | 'right') => void;
  onTap?: () => void;
}

/** Порог свайпа в пикселях: меньше — карточка возвращается на место. */
const SWIPE_THRESHOLD = 50;
/** Предельный сдвиг карточки, чтобы она не улетала за пределы рабочей зоны. */
const MAX_DRAG = 120;
/** Длительность анимации вылета карточки, мс. */
const EXIT_MS = 160;

type SwipeSide = 'left' | 'right';

/** Результат ответа на одну карточку блица. */
interface SwipeResult {
  card: SwipeCardItem;
  chosenSide: SwipeSide;
  isCorrect: boolean;
}

/**
 * Быстрый свайп-фильтр: одну или несколько карточек подряд можно тянуть
 * влево/вправо или выбирать сторону крупными кнопками. При сдвиге карточка
 * поворачивается, а края экрана подсвечиваются красным/зелёным. После ответа
 * карточка улетает, и открывается следующая. Когда блиц пройден — onSelect
 * получает итог всего задания, а на экране остаётся сводка по карточкам.
 */
export function SwipeCheckBoard({
  task,
  selectedId,
  status,
  onSelect,
  onTap,
}: SwipeCheckBoardProps) {
  const isLocked = status === 'correct' || status === 'wrong';
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [results, setResults] = useState<SwipeResult[]>([]);
  const [exitSide, setExitSide] = useState<SwipeSide | null>(null);
  const startXRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);

  const cards = task.cards ?? [];
  const isBlitz = cards.length > 0;
  const totalCards = isBlitz ? cards.length : 1;
  const safeCardIndex = Math.min(cardIndex, totalCards - 1);
  const activeCard = isBlitz ? cards[safeCardIndex] : undefined;
  const activeText = activeCard?.text ?? task.cardText ?? '';
  const activeCorrectSide: SwipeSide = activeCard?.correctSide ?? task.correctSide;

  // Новое задание — новая серия: сбрасываем индекс, результаты и жест.
  useEffect(() => {
    setCardIndex(0);
    setResults([]);
    setExitSide(null);
    setDragOffset(0);
    setIsDragging(false);
  }, [task.id]);

  // Не оставляем таймер вылета жить после размонтирования.
  useEffect(
    () => () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    },
    [],
  );

  const chooseSide = (side: SwipeSide): void => {
    if (isLocked || exitSide !== null) {
      return;
    }
    onTap?.();

    // Одиночная карточка: отдаём ответ сразу, проверяет LessonSession.
    if (!isBlitz) {
      onSelect(side);
      return;
    }

    const card = cards[safeCardIndex];
    if (!card) {
      return;
    }
    const isCorrect = side === activeCorrectSide;
    const nextResults = [...results, { card, chosenSide: side, isCorrect }];

    setResults(nextResults);
    setExitSide(side);
    setDragOffset(0);
    setIsDragging(false);

    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      setExitSide(null);
      if (safeCardIndex + 1 < cards.length) {
        setCardIndex(safeCardIndex + 1);
      } else {
        // Итог всего блица: correct, если верны все карточки, иначе wrong.
        const allCorrect = nextResults.every((result) => result.isCorrect);
        onSelect(
          allCorrect ? task.correctSide : task.correctSide === 'left' ? 'right' : 'left',
        );
      }
    }, EXIT_MS);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (isLocked || exitSide !== null) {
      return;
    }
    startXRef.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    setDragOffset(0);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (startXRef.current === null) {
      return;
    }
    const rawOffset = event.clientX - startXRef.current;
    setDragOffset(Math.max(-MAX_DRAG, Math.min(MAX_DRAG, rawOffset)));
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const startX = startXRef.current;
    if (startX === null) {
      return;
    }
    const offset = event.clientX - startX;
    startXRef.current = null;
    setIsDragging(false);
    setDragOffset(0);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (offset <= -SWIPE_THRESHOLD) {
      chooseSide('left');
    } else if (offset >= SWIPE_THRESHOLD) {
      chooseSide('right');
    }
  };

  /** Отмена жеста (например, системный скролл) — карточка возвращается без выбора. */
  const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>): void => {
    startXRef.current = null;
    setIsDragging(false);
    setDragOffset(0);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const rotation = dragOffset / 18;
  const transform = exitSide
    ? `translateX(${exitSide === 'left' ? -560 : 560}px) rotate(${
        exitSide === 'left' ? -28 : 28
      }deg)`
    : `translateX(${dragOffset}px) rotate(${rotation}deg)`;

  // Мягкое свечение у края экрана в сторону тяги.
  const edgeGlow =
    dragOffset < -10
      ? {
          background:
            'linear-gradient(90deg, rgba(224,90,71,0.42) 0%, transparent 32%)',
          opacity: Math.min(1, Math.abs(dragOffset) / SWIPE_THRESHOLD),
        }
      : dragOffset > 10
        ? {
            background:
              'linear-gradient(270deg, rgba(126,217,87,0.42) 0%, transparent 32%)',
            opacity: Math.min(1, Math.abs(dragOffset) / SWIPE_THRESHOLD),
          }
        : { opacity: 0 };

  const sideLabel = (side: SwipeSide): string =>
    side === 'left' ? task.leftLabel : task.rightLabel;

  const answeredCount = results.length;

  return (
    <div className="flex flex-1 flex-col">
      {/* Декоративная подсветка краёв при перетаскивании. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40 transition-opacity duration-150"
        style={edgeGlow}
      />

      {/* Мини-индикатор прогресса блица. */}
      {isBlitz && (
        <div className="mb-4 flex shrink-0 items-center gap-2.5">
          <div className="flex flex-1 gap-1.5">
            {cards.map((card, index) => {
              const result = results[index];
              const tone = result
                ? result.isCorrect
                  ? 'bg-[#7ED957]'
                  : 'bg-[#E05A47]'
                : index === safeCardIndex && !isLocked
                  ? 'bg-[#EFE1C6]'
                  : 'bg-[#141D1C]/20';
              return (
                <span
                  key={card.id}
                  aria-hidden="true"
                  className={`h-2.5 flex-1 rounded-full border border-[#141D1C]/40 ${tone}`}
                />
              );
            })}
          </div>
          <span className="font-app text-xs font-bold tabular-nums text-[#141D1C]">
            {isLocked ? answeredCount : safeCardIndex + 1} / {totalCards}
          </span>
        </div>
      )}

      {isLocked ? (
        <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto pb-1">
          {isBlitz && (
            <p className="shrink-0 font-app text-sm font-bold text-[#141D1C]">
              Блиц:{' '}
              {results.filter((result) => result.isCorrect).length} из {totalCards}
            </p>
          )}

          {isBlitz ? (
            results.map((result) => (
              <div
                key={result.card.id}
                className={`rounded-2xl border-[3px] border-[#141D1C] p-3 ${
                  result.isCorrect ? 'bg-[#B4E391]/60' : 'bg-[#F29E93]/60'
                }`}
              >
                <div className="flex items-start gap-2">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 shrink-0 font-app text-base font-extrabold ${
                      result.isCorrect ? 'text-[#3F6B38]' : 'text-[#8C2D27]'
                    }`}
                  >
                    {result.isCorrect ? '✓' : '✕'}
                  </span>
                  <p className="min-w-0 font-app text-[13px] font-bold leading-snug text-[#141D1C]">
                    {result.card.text}
                  </p>
                </div>
                <p className="mt-1 pl-6 font-app text-[11px] font-semibold text-[#141D1C]/75">
                  Правильно: {sideLabel(result.card.correctSide)}
                  {result.isCorrect ? '' : ` · Твой ответ: ${sideLabel(result.chosenSide)}`}
                </p>
                {result.card.explanation && (
                  <p className="mt-1 pl-6 font-app text-[11px] font-medium leading-snug text-[#141D1C]/85">
                    {result.card.explanation}
                  </p>
                )}
              </div>
            ))
          ) : (
            <div
              className={`rounded-2xl border-[3px] border-[#141D1C] p-4 ${
                selectedId === task.correctSide ? 'bg-[#B4E391]/60' : 'bg-[#F29E93]/60'
              }`}
            >
              <p className="font-app text-base font-bold leading-snug text-[#141D1C]">
                {activeText}
              </p>
              <p className="mt-1.5 font-app text-xs font-semibold text-[#141D1C]/75">
                Правильно: {sideLabel(task.correctSide)}
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Сама карточка — крупно, по центру рабочей зоны. */}
          <div className="my-auto flex w-full items-center justify-center">
            <div
              role="group"
              aria-label="Карточку можно свайпнуть влево или вправо"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerCancel}
              className={`flex min-h-[150px] w-full touch-none select-none items-center justify-center rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] p-6 text-center shadow-[0_5px_0_rgba(20,29,28,0.28)] ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{
                transform,
                opacity: exitSide ? 0 : 1,
                transition:
                  exitSide !== null
                    ? `transform ${EXIT_MS}ms ease-out, opacity ${EXIT_MS}ms ease-out`
                    : isDragging
                      ? 'none'
                      : 'transform 200ms ease-out',
              }}
            >
              <p className="font-app text-lg font-bold leading-snug text-[#141D1C]">
                {activeText}
              </p>
            </div>
          </div>

          {/* Кнопки — в самом низу рабочей зоны. */}
          <div className="mt-auto flex gap-3 pt-3">
            <button
              type="button"
              disabled={exitSide !== null}
              onClick={() => chooseSide('left')}
              className="flex min-h-[56px] flex-1 select-none items-center justify-center rounded-2xl border-[3px] border-[#141D1C] bg-[#F7EEDB] px-3 font-app text-[17px] font-bold text-[#141D1C] transition-colors hover:bg-[#F29E93]/40 active:translate-y-[1px] disabled:opacity-70"
            >
              {`← ${task.leftLabel}`}
            </button>
            <button
              type="button"
              disabled={exitSide !== null}
              onClick={() => chooseSide('right')}
              className="flex min-h-[56px] flex-1 select-none items-center justify-center rounded-2xl border-[3px] border-[#141D1C] bg-[#F7EEDB] px-3 font-app text-[17px] font-bold text-[#141D1C] transition-colors hover:bg-[#B4E391]/40 active:translate-y-[1px] disabled:opacity-70"
            >
              {`${task.rightLabel} →`}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
