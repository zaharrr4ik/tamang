import { TranslatableText } from '@/components/ui/TranslatableText';
import type { ContextChoiceTask, LessonStatus } from '@/types';

interface ContextChoiceBoardProps {
  task: ContextChoiceTask;
  selectedId: string | undefined;
  status: LessonStatus;
  onSelect: (id: string) => void;
  onTap?: () => void;
}

/** Тон кнопки варианта: обычный, выбранный, верный или ошибочный после проверки. */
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
 * Выбор реакции в диалоге: реплика собеседника и 3 варианта ответа.
 * После проверки правильный вариант подсвечивается зелёным, ошибочный — коралловым.
 */
export function ContextChoiceBoard({
  task,
  selectedId,
  status,
  onSelect,
  onTap,
}: ContextChoiceBoardProps) {
  const isLocked = status === 'correct' || status === 'wrong';

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[clamp(0.4rem,1.2cqh,0.75rem)]">
      {task.speakerLine !== undefined && (
        <div className="rounded-2xl border-2 border-[#141D1C] bg-[#F7EEDB] px-4 py-[clamp(0.5rem,1.3cqh,0.75rem)]">
          <p className="font-app text-[11px] font-semibold uppercase tracking-wide text-[#141D1C]/60">
            Собеседник:
          </p>
          <p className="mt-1 font-app text-[15px] font-bold leading-snug text-[#141D1C]">
            <TranslatableText text={task.speakerLine} />
          </p>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col justify-center gap-[clamp(0.375rem,1cqh,0.625rem)]">
        {task.options.map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={isLocked}
            aria-pressed={selectedId === option.id}
            onClick={() => {
              onTap?.();
              onSelect(option.id);
            }}
            className={`min-h-[clamp(42px,6cqh,52px)] w-full select-none rounded-2xl border-2 border-[#141D1C] px-4 py-[clamp(0.45rem,1.2cqh,0.75rem)] text-left font-app text-[15px] font-bold text-[#141D1C] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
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
    </div>
  );
}
