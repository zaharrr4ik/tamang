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
    <div className="flex flex-1 flex-col justify-center">
      <div className="rounded-3xl border-[3px] border-[#141D1C] bg-[#EFE1C6] p-4 shadow-[0_4px_0_rgba(20,29,28,0.25)]">
        <div className="py-3 text-center">
          <span className="inline-flex items-center rounded-full bg-[#141D1C] px-3.5 py-1 font-app text-[11px] font-bold uppercase tracking-wider text-[#EFE1C6]">
            Новое выражение
          </span>
          <p className="mt-3 font-app text-2xl font-bold leading-tight text-[#141D1C]">
            {task.targetWord}
          </p>
          {task.hint !== undefined && (
            <p className="mt-1.5 font-app text-xs font-medium text-[#141D1C]/70">
              {task.hint}
            </p>
          )}
        </div>

        <div className="mt-3 flex flex-col gap-2.5">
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
              className={`flex min-h-[50px] w-full select-none items-center gap-3 rounded-2xl border-2 border-[#141D1C] px-4 py-2.5 text-left font-app text-base font-bold text-[#141D1C] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
                option.id,
                task.correctOptionId,
                selectedId,
                isLocked,
              )}`}
            >
              <span
                aria-hidden="true"
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[#141D1C] bg-[#EFE1C6]"
              >
                {isLocked &&
                  (option.id === task.correctOptionId || option.id === selectedId) && (
                    <span className="h-2.5 w-2.5 rounded-full bg-[#141D1C]" />
                  )}
              </span>
              {option.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
