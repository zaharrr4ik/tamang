import { TranslatableText } from '@/components/ui/TranslatableText';
import type { LessonStatus, WordIntroTask } from '@/types';

interface WordIntroBoardProps {
  task: WordIntroTask;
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
 * Карточка-разогрев: крупное новое слово/фраза и 2–3 кнопки перевода.
 * Слово и варианты лежат в одной общей карточке крем-брюле.
 * После проверки правильный вариант подсвечивается зелёным, ошибочный — коралловым.
 */
export function WordIntroBoard({
  task,
  selectedId,
  status,
  onSelect,
  onTap,
}: WordIntroBoardProps) {
  const isLocked = status === 'correct' || status === 'wrong';

  return (
    <div className="flex flex-1 flex-col justify-start pt-1">
      <div className="rounded-3xl border-[3px] border-[#141D1C] bg-[#EFE1C6] p-[clamp(0.625rem,1.6cqh,0.875rem)] shadow-[0_4px_0_rgba(20,29,28,0.25)]">
        <div className="py-[clamp(0.125rem,0.6cqh,0.375rem)] text-center">
          <span className="inline-flex items-center rounded-full bg-[#141D1C] px-3.5 py-1 font-app text-[11px] font-bold uppercase tracking-wider text-[#EFE1C6]">
            Новое выражение
          </span>
          <p className="mt-2 font-app text-2xl font-bold leading-tight text-[#141D1C]">
            <TranslatableText text={task.targetWord} />
          </p>
          {task.hint !== undefined && (
            <p className="mt-1 font-app text-xs font-medium text-[#141D1C]/70">{task.hint}</p>
          )}
        </div>

        <div className="mt-[clamp(0.375rem,1.1cqh,0.625rem)] flex flex-col gap-[clamp(0.35rem,0.9cqh,0.5rem)]">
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
              className={`flex min-h-[clamp(38px,5.4cqh,46px)] w-full select-none items-center justify-center rounded-2xl border-2 border-[#141D1C] px-4 py-1.5 text-center font-app text-base font-bold text-[#141D1C] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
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
    </div>
  );
}
