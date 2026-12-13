import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { TranslatableText } from '@/components/ui/TranslatableText';
import type { SwipeCardItem, SwipeCheckTask } from '@/types';

interface SwipeCheckBoardProps {
  task: SwipeCheckTask;
  onTap?: () => void;
  /** Неверный ответ: звук ошибки и вибро. */
  onCard?: (text: string) => void;
  onResult?: (correct: boolean) => void;
  onWrongCard?: () => void;
  /** Все карточки стопки пройдены верно — задание завершено. */
  onComplete?: () => void;
}

/** Порог свайпа в пикселях: меньше — карточка возвращается на место. */
const SWIPE_THRESHOLD = 50;
/** Предельный сдвиг карточки при перетаскивании. */
const MAX_DRAG = 120;
/** Длительность анимации вылета карточки, мс. */
const EXIT_MS = 180;

type SwipeSide = 'left' | 'right';

/** Колода из карточек задания; одиночная `cardText` превращается в одну карту. */
function buildDeck(task: SwipeCheckTask): SwipeCardItem[] {
  if (task.cards && task.cards.length > 0) {
    return task.cards;
  }
  return [
    {
      id: `${task.id}-single`,
      text: task.cardText ?? '',
      correctSide: task.correctSide,
    },
  ];
}

/**
 * Физическая стопка карточек: верхнюю карту можно тянуть пальцем влево/вправо
 * или отвечать крупными кнопками. При верном ответе карта улетает и уступает
 * место следующей, при неверном — уходит в самый низ стопки. Когда все карты
 * пройдены верно, задание сразу завершается (без экрана результатов).
 */
export function SwipeCheckBoard({
  task,
  onTap,
  onWrongCard,
  onComplete,
  onCard,
  onResult,
}: SwipeCheckBoardProps) {
  const [deck, setDeck] = useState<SwipeCardItem[]>(() => buildDeck(task));
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitSide, setExitSide] = useState<SwipeSide | null>(null);
  const startXRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const dragStartedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => onCard?.(deck[0]?.text ?? ''), [deck, onCard]);

  // Новое задание — новая стопка и сброс жеста.
  useEffect(() => {
    setDeck(buildDeck(task));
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
    if (exitSide !== null || deck.length === 0) {
      return;
    }
    const currentCard = deck[0];
    const isCorrect = side === currentCard.correctSide;

    onTap?.();
    onResult?.(isCorrect);
    if (!isCorrect) {
      onWrongCard?.();
    }

    setExitSide(side);
    setDragOffset(0);
    setIsDragging(false);

    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      setExitSide(null);

      if (isCorrect) {
        const rest = deck.slice(1);
        if (rest.length === 0) {
          // Последняя карта пройдена — сразу переходим к следующему заданию.
          onComplete?.();
          return;
        }
        setDeck(rest);
      } else {
        // Ошибочную карту возвращаем в самый низ стопки.
        setDeck([...deck.slice(1), currentCard]);
      }
    }, EXIT_MS);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (exitSide !== null || deck.length === 0) {
      return;
    }
    // Захват указателя ставим только после начала перетаскивания,
    // иначе браузер перехватит клик и тап по слову не сработает.
    startXRef.current = event.clientX;
    pointerIdRef.current = event.pointerId;
    dragStartedRef.current = false;
    setDragOffset(0);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (startXRef.current === null || pointerIdRef.current !== event.pointerId) {
      return;
    }
    const rawOffset = event.clientX - startXRef.current;

    if (!dragStartedRef.current) {
      if (Math.abs(rawOffset) < 6) {
        return;
      }
      dragStartedRef.current = true;
      setIsDragging(true);
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
      window.dispatchEvent(new Event('translatable-dismiss'));
    }

    setDragOffset(Math.max(-MAX_DRAG, Math.min(MAX_DRAG, rawOffset)));
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const startX = startXRef.current;
    if (startX === null) {
      return;
    }
    const offset = event.clientX - startX;
    startXRef.current = null;
    pointerIdRef.current = null;
    dragStartedRef.current = false;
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
    pointerIdRef.current = null;
    dragStartedRef.current = false;
    setIsDragging(false);
    setDragOffset(0);

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const rotation = dragOffset / 18;
  const topTransform = exitSide
    ? `translateX(${exitSide === 'left' ? -420 : 420}px) rotate(${
        exitSide === 'left' ? -18 : 18
      }deg)`
    : `translateX(${dragOffset}px) rotate(${rotation}deg)`;

  // Боковые плашки выезжают из-за краёв экрана тем сильнее, чем дальше тяга.
  const leftTabOffset = dragOffset < 0 ? Math.min(24, Math.abs(dragOffset) * 0.35) : null;
  const rightTabOffset = dragOffset > 0 ? Math.min(24, Math.abs(dragOffset) * 0.35) : null;

  // До трёх верхних карт, от глубокой к верхней.
  const stack = deck.slice(0, 3).reverse();

  return (
    <div className="flex flex-1 flex-col">
      {/* Боковые индикаторы: чёткие прямоугольники вместо градиента. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-[104px] left-0 top-[39.5cqh] z-40 w-7 rounded-r-2xl border-[3px] border-l-0 border-[#141D1C] bg-[#E05A47] transition-transform duration-100 ${
          leftTabOffset === null ? '-translate-x-full' : ''
        }`}
        style={
          leftTabOffset === null
            ? undefined
            : { transform: `translateX(calc(-100% + ${leftTabOffset}px))` }
        }
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-[104px] right-0 top-[39.5cqh] z-40 w-7 rounded-l-2xl border-[3px] border-r-0 border-[#141D1C] bg-[#7ED957] transition-transform duration-100 ${
          rightTabOffset === null ? 'translate-x-full' : ''
        }`}
        style={
          rightTabOffset === null
            ? undefined
            : { transform: `translateX(calc(100% - ${rightTabOffset}px))` }
        }
      />

      {/* Физическая стопка по центру рабочей зоны. */}
      <div className="relative my-auto w-full">
        {stack.map((card, index) => {
          const depth = stack.length - 1 - index;
          const isTop = depth === 0;

          const depthClasses =
            depth === 2
              ? 'translate-y-4 scale-[0.92] bg-[#DFCFAE]'
              : depth === 1
                ? 'translate-y-2 scale-[0.96] bg-[#E7D8BA]'
                : 'translate-y-0 scale-100 bg-[#EFE1C6]';

          const cardClasses = `min-h-[clamp(124px,19cqh,168px)] w-full rounded-2xl border-[3px] border-[#141D1C] p-[clamp(1rem,2.5cqh,1.5rem)] font-app text-lg font-bold leading-snug text-[#141D1C] shadow-[0_4px_0_rgba(20,29,28,0.25)] ${depthClasses}`;

          if (!isTop) {
            return (
              <div
                key={card.id}
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center text-center ${cardClasses}`}
              >
                {card.text}
              </div>
            );
          }

          return (
            <div
              key={card.id}
              role="group"
              aria-label="Карточку можно свайпнуть влево или вправо"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerCancel}
              className={`relative flex touch-none select-none items-center justify-center text-center ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              } ${cardClasses}`}
              style={{
                transform: topTransform,
                transition:
                  exitSide !== null
                    ? `transform ${EXIT_MS}ms ease-out`
                    : isDragging
                      ? 'none'
                      : 'transform 200ms ease-out',
              }}
            >
              <TranslatableText text={card.text} disabled={isDragging || exitSide !== null} />
            </div>
          );
        })}
      </div>

      {/* Кнопки — в самом низу рабочей зоны. */}
      <div className="mt-auto flex shrink-0 gap-3 pt-3">
        <button
          type="button"
          disabled={exitSide !== null || deck.length === 0}
          onClick={() => chooseSide('left')}
          className="flex min-h-[clamp(44px,6.5cqh,56px)] flex-1 select-none items-center justify-center rounded-2xl border-[3px] border-[#141D1C] bg-[#F7EEDB] px-3 font-app text-[17px] font-bold text-[#141D1C] transition-colors hover:bg-[#F29E93]/40 active:translate-y-[1px] disabled:opacity-70"
        >
          {`← ${task.leftLabel}`}
        </button>
        <button
          type="button"
          disabled={exitSide !== null || deck.length === 0}
          onClick={() => chooseSide('right')}
          className="flex min-h-[clamp(44px,6.5cqh,56px)] flex-1 select-none items-center justify-center rounded-2xl border-[3px] border-[#141D1C] bg-[#F7EEDB] px-3 font-app text-[17px] font-bold text-[#141D1C] transition-colors hover:bg-[#B4E391]/40 active:translate-y-[1px] disabled:opacity-70"
        >
          {`${task.rightLabel} →`}
        </button>
      </div>
    </div>
  );
}
