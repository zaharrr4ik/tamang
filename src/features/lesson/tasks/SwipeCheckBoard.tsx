import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { LessonStatus, SwipeCheckTask } from '@/types';

interface SwipeCheckBoardProps {
  task: SwipeCheckTask;
  selectedId: string | undefined;
  status: LessonStatus;
  onSelect: (id: string) => void;
  onTap?: () => void;
}

/** Порог свайпа в пикселях: меньше — карточка возвращается на место. */
const SWIPE_THRESHOLD = 50;
/** Предельный сдвиг карточки, чтобы она не улетала за пределы рабочей зоны. */
const MAX_DRAG = 120;

type SwipeSide = 'left' | 'right';

/** Тон кнопки стороны: обычный, выбранный, верный или ошибочный после проверки. */
function optionTone(
  side: SwipeSide,
  correctSide: SwipeSide,
  selectedId: string | undefined,
  isLocked: boolean,
): string {
  if (isLocked) {
    if (side === correctSide) {
      return 'bg-[#B4E391]';
    }
    if (side === selectedId) {
      return 'bg-[#F29E93]';
    }
    return 'bg-[#F7EEDB]';
  }

  return side === selectedId
    ? 'bg-[#EFE1C6] ring-2 ring-inset ring-[#141D1C]'
    : 'bg-[#F7EEDB]';
}

/**
 * Быстрый свайп-фильтр: карточку можно тянуть влево/вправо или выбрать сторону
 * крупной кнопкой. При сдвиге карточка плавно поворачивается и возвращается назад,
 * если порог свайпа не пройден.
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
  const startXRef = useRef<number | null>(null);

  const handleSelect = (side: SwipeSide): void => {
    if (isLocked) {
      return;
    }
    onTap?.();
    onSelect(side);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (isLocked) {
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
      handleSelect('left');
    } else if (offset >= SWIPE_THRESHOLD) {
      handleSelect('right');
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

  return (
    <div className="flex flex-1 flex-col justify-center gap-5">
      <div
        role="group"
        aria-label="Карточку можно свайпнуть влево или вправо"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerCancel}
        className={`touch-none select-none rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] p-5 text-center shadow-[0_4px_0_rgba(20,29,28,0.25)] ${
          isLocked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
        }`}
        style={{
          transform: `translateX(${dragOffset}px) rotate(${rotation}deg)`,
          transition: isDragging ? 'none' : 'transform 200ms ease-out',
        }}
      >
        <p className="font-app text-base font-bold leading-snug text-[#141D1C]">
          {task.cardText}
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          disabled={isLocked}
          aria-pressed={selectedId === 'left'}
          onClick={() => handleSelect('left')}
          className={`min-h-[52px] flex-1 select-none rounded-2xl border-2 border-[#141D1C] px-3 py-3 font-app text-base font-bold text-[#141D1C] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
            'left',
            task.correctSide,
            selectedId,
            isLocked,
          )}`}
        >
          {`← ${task.leftLabel}`}
        </button>
        <button
          type="button"
          disabled={isLocked}
          aria-pressed={selectedId === 'right'}
          onClick={() => handleSelect('right')}
          className={`min-h-[52px] flex-1 select-none rounded-2xl border-2 border-[#141D1C] px-3 py-3 font-app text-base font-bold text-[#141D1C] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
            'right',
            task.correctSide,
            selectedId,
            isLocked,
          )}`}
        >
          {`${task.rightLabel} →`}
        </button>
      </div>
    </div>
  );
}
