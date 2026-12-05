import type { FixErrorTask, LessonStatus } from '@/types';

interface FixErrorBoardProps {
  task: FixErrorTask;
  isErrorWordTapped: boolean;
  selectedId: string | undefined;
  status: LessonStatus;
  onSelect: (optionId: string) => void;
  onTapErrorWord: () => void;
  onWrongWordTap: () => void;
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

  return optionId === selectedId ? 'bg-[#EFE1C6]' : 'bg-[#F7EEDB]';
}

/**
 * Две ровные линии ответа из чередующихся чёрточек и точек (· — · —).
 * Тот же SVG-паттерн, что и в LessonSession.tsx: чёрточка 8×2, пробел 4px,
 * точка 2×2, пробел 4px; линии остаются пиксельными при любом тексте.
 */
const ANSWER_LINE_PATTERN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='2' viewBox='0 0 18 2'%3E%3Crect width='8' height='2' fill='%23263533' fill-opacity='0.35'/%3E%3Crect x='12' width='2' height='2' fill='%23263533' fill-opacity='0.35'/%3E%3C/svg%3E\")";

/** Плашка исправленного слова в «твоём» сообщении. */
function correctedWordTone(isLocked: boolean, isCorrect: boolean): string {
  if (!isLocked) {
    return 'bg-[#EFE1C6]';
  }
  return isCorrect ? 'bg-[#B4E391]' : 'bg-[#F29E93]';
}

/**
 * Переписка «Поправь косяк лягушки» в стиле мессенджера: сообщение собеседника
 * с фразой и тапом по ошибочному слову, ответ игрока на пунктирных строчках и
 * кнопки замены, которые появляются только после тапа по ошибке.
 */
export function FixErrorBoard({
  task,
  isErrorWordTapped,
  selectedId,
  status,
  onSelect,
  onTapErrorWord,
  onWrongWordTap,
  onTap,
}: FixErrorBoardProps) {
  const isLocked = status === 'correct' || status === 'wrong';
  const isCorrect = status === 'correct';
  const showCorrections = isErrorWordTapped || isLocked;

  const selectedOption = task.correctionOptions.find((option) => option.id === selectedId);
  const showCorrectedPhrase = selectedOption !== undefined;

  return (
    <div className="flex flex-1 flex-col">
      {/* Сообщение 1 — реплика собеседника: слева бейдж «ДРУГ», справа окно. */}
      <div className="flex items-start gap-2 pr-6">
        <span className="shrink-0 rounded-xl border-2 border-[#141D1C] bg-[#B4E391] px-2 py-1.5 font-app text-[11px] font-bold uppercase leading-none text-[#141D1C] shadow-[0_2px_0_rgba(20,29,28,0.3)]">
          Друг
        </span>

        <div className="min-w-0 flex-1 rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] px-3.5 py-2.5 text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.25)]">
          {/* Фраза идёт сплошным текстом: до тапа ошибочное слово не выделено
              ни отступами, ни рамкой — обычные пробелы между словами. */}
          <p className="inline font-app text-[16px] font-semibold leading-relaxed">
            {task.sentenceWords.map((word, index) => {
              const isErrorWord = index === task.errorWordIndex;
              const isRevealed = isErrorWord && showCorrections;

              return (
                <span key={`${task.id}-sentence-${index}`}>
                  <button
                    type="button"
                    disabled={isLocked}
                    aria-label={
                      isErrorWord ? `Слово с ошибкой: ${word}` : `Слово «${word}»`
                    }
                    onClick={() => {
                      if (isErrorWord) {
                        onTapErrorWord();
                        return;
                      }
                      onWrongWordTap();
                    }}
                    className={`inline rounded-md border font-app text-[16px] font-semibold leading-relaxed text-[#141D1C] align-baseline ${
                      isRevealed
                        ? `border-[#141D1C] px-1 py-0.5 ${
                            isLocked
                              ? isCorrect
                                ? 'bg-[#B4E391]'
                                : 'bg-[#F29E93]'
                              : 'bg-[#F7EEDB]'
                          }`
                        : 'border-0 p-0'
                    }`}
                  >
                    {word}
                  </button>
                  {index < task.sentenceWords.length - 1 ? ' ' : ''}
                </span>
              );
            })}
          </p>

          {isLocked && (
            <div className="mt-2 border-t-2 border-[#141D1C]/15 pt-1.5">
              <p className="font-app text-xs font-medium leading-snug text-[#141D1C]/80">
                {task.ruleHint}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Сообщение 2 — твой ответ: окно с пунктирными строчками, справа бейдж «ТЫ». */}
      <div className="mt-2.5 flex items-start justify-end gap-2 pl-6">
        <div className="min-w-0 flex-1 rounded-2xl border-[3px] border-[#141D1C] bg-[#F7EEDB] px-3.5 py-2 text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.25)]">
          <div className="relative min-h-[68px]">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-0">
              <span
                className="absolute inset-x-0 top-[28px] h-[2px]"
                style={{
                  backgroundImage: ANSWER_LINE_PATTERN,
                  backgroundRepeat: 'repeat-x',
                  backgroundSize: '18px 2px',
                }}
              />
              <span
                className="absolute inset-x-0 top-[60px] h-[2px]"
                style={{
                  backgroundImage: ANSWER_LINE_PATTERN,
                  backgroundRepeat: 'repeat-x',
                  backgroundSize: '18px 2px',
                }}
              />
            </div>

            {showCorrectedPhrase ? (
              <p className="relative z-10 pt-[10px] font-app text-[16px] font-semibold leading-relaxed">
                {task.sentenceWords.map((word, index) => {
                  const isErrorWord = index === task.errorWordIndex;

                  return (
                    <span key={`${task.id}-answer-${index}`}>
                      {isErrorWord ? (
                        <span
                          className={`inline-block rounded-lg border-2 border-[#141D1C] px-2 py-0.5 font-bold leading-none ${correctedWordTone(
                            isLocked,
                            isCorrect,
                          )}`}
                        >
                          {selectedOption.text}
                        </span>
                      ) : (
                        word
                      )}
                      {index < task.sentenceWords.length - 1 ? ' ' : ''}
                    </span>
                  );
                })}
              </p>
            ) : (
              <p className="relative z-10 pt-[18px] font-app text-xs font-semibold text-[#141D1C]/55">
                {showCorrections
                  ? 'Выбери исправление ниже'
                  : 'Тапни по слову с ошибкой выше'}
              </p>
            )}
          </div>
        </div>

        <span className="shrink-0 rounded-xl border-2 border-[#141D1C] bg-[#EFE1C6] px-2.5 py-1.5 font-app text-[11px] font-bold uppercase leading-none text-[#141D1C] shadow-[0_2px_0_rgba(20,29,28,0.3)]">
          Ты
        </span>
      </div>

      {/* Варианты замены — только после тапа по ошибочному слову. */}
      {showCorrections && (
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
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
              className={`min-h-[46px] flex-1 basis-[calc(33.333%-0.5rem)] select-none whitespace-normal break-words rounded-2xl border-2 border-[#141D1C] px-3 py-2 font-app text-[15px] font-bold text-[#141D1C] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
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
      )}
    </div>
  );
}
