import type { FixErrorTask, LessonStatus } from '@/types';

interface FixErrorBoardProps {
  task: FixErrorTask;
  isErrorWordTapped: boolean;
  selectedId: string | undefined;
  status: LessonStatus;
  onSelect: (optionId: string) => void;
  onTap?: () => void;
}

/** Тон кнопки замены: обычный, выбранный, верный или ошибочный после проверки. */
function optionTone(
  optionId: string,
  correctOptionId: string,
  selectedId: string | undefined,
  isLocked: boolean,
): string {
  if (isLocked) {
    if (optionId === correctOptionId) {
      return 'bg-[#B4E391]';
    }
    if (optionId === selectedId) {
      return 'bg-[#F29E93]';
    }
    return 'bg-[#F7EEDB]';
  }

  return optionId === selectedId
    ? 'bg-[#EFE1C6] ring-2 ring-inset ring-[#141D1C]'
    : 'bg-[#F7EEDB]';
}

/**
 * Нижняя панель «Поправь косяк лягушки»: пока игрок не тапнул ошибочное слово,
 * показывает подсказку; после тапа — 2–3 кнопки замены с подсветкой ответа.
 */
export function FixErrorBoard({
  task,
  isErrorWordTapped,
  selectedId,
  status,
  onSelect,
  onTap,
}: FixErrorBoardProps) {
  const isLocked = status === 'correct' || status === 'wrong';
  const showCorrections = isErrorWordTapped || isLocked;

  if (!showCorrections) {
    return (
      <div className="flex flex-1 items-center justify-center px-2">
        <p className="rounded-2xl border-2 border-dashed border-[#141D1C]/50 bg-[#F7EEDB] px-5 py-4 text-center font-app text-base font-bold leading-snug text-[#141D1C]">
          Нажми на слово с ошибкой в облачке лягушки!
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-wrap content-center gap-2">
      {task.correctionOptions.map((option) => (
        <button
          key={option.id}
          type="button"
          disabled={isLocked}
          aria-pressed={selectedId === option.id}
          onClick={() => {
            onTap?.();
            onSelect(option.id);
          }}
          className={`min-h-[52px] flex-1 basis-[calc(33.333%-0.5rem)] select-none whitespace-normal break-words rounded-2xl border-2 border-[#141D1C] px-4 py-3 font-app text-base font-bold text-[#141D1C] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
            option.id,
            task.correctOptionId,
            selectedId,
            isLocked,
          )}`}
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}
