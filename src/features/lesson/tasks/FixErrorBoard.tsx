import type { ChatMessage, FixErrorTask, LessonStatus } from '@/types';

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

/** Плашка исправленного слова: до проверки — нейтральная, после — зелёная/красная. */
function correctedWordTone(isLocked: boolean, isCorrect: boolean): string {
  if (!isLocked) {
    return 'bg-[#F7EEDB]';
  }
  return isCorrect ? 'bg-[#B4E391]' : 'bg-[#F29E93]';
}

/** Время по умолчанию для fallback-переписки старых заданий. */
const FALLBACK_TIME = '19:13';

/** Переписка из задания либо fallback из `sentenceWords` для старых заданий. */
function getMessages(task: FixErrorTask): ChatMessage[] {
  if (task.messages && task.messages.length > 0) {
    return task.messages;
  }

  return [
    {
      sender: 'friend',
      senderName: 'Квакша',
      senderTag: 'Друг',
      words: task.sentenceWords,
      time: FALLBACK_TIME,
    },
  ];
}

/**
 * Переписка «Поправь косяк лягушки» в стиле Telegram-чата: живые сообщения
 * собеседника и игрока, тап по ошибочному слову прямо в пузыре и кнопки
 * замены, которые появляются только после этого тапа.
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

  const messages = getMessages(task);
  const errorMessageIndex = task.errorMessageIndex ?? 0;

  const selectedOption = task.correctionOptions.find((option) => option.id === selectedId);

  const timeLabel = (message: ChatMessage, isOwn: boolean) => (
    <span
      className={`ml-2 inline-block align-bottom font-app text-[11px] font-semibold ${
        isOwn ? 'text-[#2F6B5C]' : 'text-[#141D1C]/55'
      }`}
    >
      {message.time}
      {isOwn ? ' ✓✓' : ''}
    </span>
  );

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-col gap-2">
        {messages.map((message, messageIndex) => {
          const isOwn = message.sender === 'user';
          const isErrorMessage = messageIndex === errorMessageIndex;
          const words = message.words ?? task.sentenceWords;

          const body = isErrorMessage ? (
            <p className="font-app text-[17px] font-semibold leading-snug text-[#141D1C]">
              {words.map((word, wordIndex) => {
                const isErrorWord = wordIndex === task.errorWordIndex;
                const isRevealed = isErrorWord && showCorrections;

                return (
                  <span key={`${task.id}-msg-${messageIndex}-${wordIndex}`}>
                    {isErrorWord ? (
                      <button
                        type="button"
                        disabled={isLocked}
                        aria-label={`Слово с ошибкой: ${word}`}
                        onClick={onTapErrorWord}
                        className={
                          isRevealed
                            ? `inline rounded-lg border-2 border-[#141D1C] px-1.5 py-0.5 font-bold ${correctedWordTone(
                                isLocked,
                                isCorrect,
                              )}`
                            : 'border-0 p-0'
                        }
                      >
                        {isRevealed && selectedOption ? selectedOption.text : word}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isLocked}
                        aria-label={`Слово «${word}»`}
                        onClick={onWrongWordTap}
                        className="border-0 p-0"
                      >
                        {word}
                      </button>
                    )}
                    {wordIndex < words.length - 1 ? ' ' : ''}
                  </span>
                );
              })}
              {timeLabel(message, false)}
            </p>
          ) : (
            <p className="font-app text-[17px] font-semibold leading-snug text-[#141D1C]">
              {message.text}
              {timeLabel(message, isOwn)}
            </p>
          );

          return (
            <div
              key={`${task.id}-msg-${messageIndex}`}
              className={
                isOwn
                  ? 'flex items-end justify-end pl-7'
                  : 'flex items-end gap-2 pr-5'
              }
            >
              {!isOwn && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#141D1C] bg-[#8ED462] font-app text-sm font-extrabold text-[#141D1C] shadow-[0_2px_0_rgba(20,29,28,0.3)]">
                  {(message.senderName ?? 'К').charAt(0)}
                </div>
              )}

              <div
                className={`min-w-0 max-w-[85%] rounded-2xl border-[3px] border-[#141D1C] px-3.5 py-2 text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.25)] ${
                  isOwn ? 'rounded-br-sm bg-[#DCEEC8]' : 'rounded-bl-sm bg-[#EFE1C6]'
                }`}
              >
                {!isOwn && (message.senderName || message.senderTag) && (
                  <div className="mb-0.5 flex items-center justify-between gap-2">
                    <span className="font-app text-xs font-extrabold text-[#2F6B5C]">
                      {message.senderName}
                    </span>
                    <span className="font-app text-[11px] font-bold text-[#3F6B38]">
                      {message.senderTag}
                    </span>
                  </div>
                )}

                {body}

                {isErrorMessage && isLocked && (
                  <div className="mt-1.5 border-t-2 border-[#141D1C]/15 pt-1.5">
                    <p className="font-app text-xs font-semibold text-[#141D1C]/80">
                      {task.ruleHint}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Варианты замены — только после тапа по ошибочному слову. */}
      {showCorrections && (
        <div className="mt-auto flex flex-wrap gap-2.5 pt-2">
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
              className={`min-h-[56px] flex-1 basis-[calc(33.333%-0.5rem)] select-none whitespace-normal break-words rounded-2xl border-[3px] border-[#141D1C] px-4 py-3 font-app text-[18px] font-bold text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.25)] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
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
