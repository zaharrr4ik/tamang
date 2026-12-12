import { useMemo } from 'react';

import { TranslatableText } from '@/components/ui/TranslatableText';
import { tokenizeWordArray } from '@/data/dictionary';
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

/** Время в формате HH:MM с ведущим нулём. */
function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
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

  // Время живое: первое сообщение — минуту назад, остальные — «сейчас».
  // Считаем один раз на входе в задание, чтобы время не «прыгало» при ре-рендерах.
  const messages = useMemo(() => {
    const source: ChatMessage[] =
      task.messages && task.messages.length > 0
        ? task.messages
        : [
            {
              sender: 'friend',
              senderName: 'Квакша',
              senderTag: 'Друг',
              words: task.sentenceWords,
              time: '',
            },
          ];

    const now = new Date();
    const currentLabel = formatTime(now);
    const previous = new Date(now);
    previous.setMinutes(previous.getMinutes() - 1);
    const previousLabel = formatTime(previous);

    return source.map((message, index) => ({
      ...message,
      time: source.length >= 2 && index === 0 ? previousLabel : currentLabel,
    }));
  }, [task.id, task.messages, task.sentenceWords]);

  const errorMessageIndex = task.errorMessageIndex ?? 0;

  const selectedOption = task.correctionOptions.find((option) => option.id === selectedId);

  // Исправленная фраза для плашки правила: ошибочное слово заменяем верным вариантом.
  const correctOption = task.correctionOptions.find(
    (option) => option.id === task.correctOptionId,
  );
  const correctedWords = task.sentenceWords.map((word, index) =>
    index === task.errorWordIndex && correctOption ? correctOption.text : word,
  );

  const timeLabel = (message: ChatMessage, isOwn: boolean) => (
    <span
      className={`ml-2 inline-flex items-center gap-0.5 align-bottom font-app text-[11px] font-semibold ${
        isOwn ? 'text-[#2F6B5C]' : 'text-[#141D1C]/55'
      }`}
    >
      {message.time}
      {isOwn && <span className="font-black tracking-tighter text-[#2F6B5C]">✓✓</span>}
    </span>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {isLocked ? (
        /* После проверки чат и варианты скрываются: вместо них — крупная
           структурированная плашка правила на всю рабочую зону. */
        <div className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] p-[clamp(0.75rem,1.8cqh,1rem)] text-[#141D1C] shadow-[0_4px_0_rgba(20,29,28,0.28)]">
          <div>
            <span
              className={`inline-flex w-fit items-center gap-2 rounded-xl border-2 border-[#141D1C] px-3 py-1 font-app text-sm font-extrabold uppercase ${
                isCorrect ? 'bg-[#B4E391]' : 'bg-[#F29E93]'
              }`}
            >
              {isCorrect ? 'Верно!' : 'Есть ошибка'}
            </span>
          </div>

          <div className="rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] px-3.5 py-2.5">
            <div className="text-[11px] font-bold uppercase text-[#141D1C]/60">
              Правильный вариант
            </div>
            <p className="mt-1 font-app text-[17px] font-bold text-[#141D1C]">
              {correctedWords.map((word, index) => (
                <span key={`${task.id}-corrected-${index}`}>
                  {index === task.errorWordIndex ? (
                    <span className="rounded-md bg-[#B4E391] px-1.5 py-0.5">
                      <TranslatableText text={word} />
                    </span>
                  ) : (
                    <TranslatableText text={word} />
                  )}
                  {index < correctedWords.length - 1 ? ' ' : ''}
                </span>
              ))}
            </p>
          </div>

          <div className="rounded-xl border-2 border-[#141D1C]/20 bg-[#F7EEDB]/70 px-3.5 py-2.5">
            <div className="text-[11px] font-bold uppercase text-[#3F6B38]">Правило</div>
            <p className="mt-1 font-app text-[15px] font-semibold leading-snug text-[#141D1C]">
              {task.ruleHint}
            </p>
          </div>
        </div>
      ) : (
        <>
      <div className="my-auto flex flex-col gap-3">
        {messages.map((message, messageIndex) => {
          const isOwn = message.sender === 'user';
          const isErrorMessage = messageIndex === errorMessageIndex;
          const words = message.words ?? task.sentenceWords;
          const tokens = isErrorMessage ? tokenizeWordArray(words) : [];

          const body = isErrorMessage ? (
            <p className="font-app text-[19px] font-semibold leading-snug text-[#141D1C]">
              {tokens.map((token, tokenIndex) => {
                const containsError =
                  token.wordStartIndex !== undefined &&
                  token.wordEndIndex !== undefined &&
                  token.wordStartIndex <= task.errorWordIndex &&
                  task.errorWordIndex <= token.wordEndIndex;
                const isRevealed = containsError && showCorrections;

                return (
                  <span key={`${task.id}-msg-${messageIndex}-${token.id}`}>
                    {isRevealed ? (
                      <button
                        type="button"
                        disabled={isLocked}
                        aria-label={`Слово с ошибкой: ${token.text}`}
                        onClick={onTapErrorWord}
                        className={`inline rounded-md font-inherit ${correctedWordTone(
                          isLocked,
                          isCorrect,
                        )}`}
                        style={{
                          // Контур рисуем поверх текста — он не влияет на ширину кнопки и пузыря.
                          outline: isLocked
                            ? '2px solid #141D1C'
                            : '1.5px dashed rgba(20, 29, 28, 0.8)',
                          // Внешний outline не влияет на метрики текста: пузырь не расширяется.
                          outlineOffset: '2px',
                        }}
                      >
                        {selectedOption ? selectedOption.text : token.text}
                      </button>
                    ) : (
                      <TranslatableText
                        text={token.text}
                        onTokenTap={containsError ? onTapErrorWord : onWrongWordTap}
                      />
                    )}
                    {tokenIndex < tokens.length - 1 ? ' ' : ''}
                  </span>
                );
              })}
              {timeLabel(message, false)}
            </p>
          ) : (
            <p className="font-app text-[19px] font-semibold leading-snug text-[#141D1C]">
              <TranslatableText text={message.text ?? ''} onTokenTap={() => onWrongWordTap()} />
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
                className={`min-w-0 max-w-[85%] rounded-2xl border-[3px] border-[#141D1C] px-4 py-2.5 text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.25)] ${
                  isOwn ? 'rounded-br-sm bg-[#DCEEC8]' : 'rounded-bl-sm bg-[#EFE1C6]'
                }`}
              >
                {!isOwn && message.senderName && (
                  <div className="mb-0.5 flex items-center justify-between gap-2">
                    <span className="font-app text-xs font-extrabold text-[#2F6B5C]">
                      {message.senderName}
                    </span>
                  </div>
                )}

                {body}

              </div>
            </div>
          );
        })}
      </div>

      {/* Нижний слот фиксированной высоты: место под кнопки замены зарезервировано
          всегда, чтобы пузыри сообщений не подпрыгивали после тапа по слову. */}
      {showCorrections ? (
        <div className="mt-auto flex min-h-[clamp(52px,8cqh,68px)] shrink-0 flex-wrap gap-2.5 pt-3">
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
              className={`min-h-[clamp(44px,6.5cqh,58px)] flex-1 basis-[calc(33.333%-0.5rem)] select-none whitespace-normal break-words rounded-2xl border-[3px] border-[#141D1C] px-4 py-2 font-app text-[18px] font-bold text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.25)] transition-colors active:translate-y-[1px] disabled:active:translate-y-0 ${optionTone(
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
      ) : (
        <div aria-hidden="true" className="mt-auto min-h-[clamp(52px,8cqh,68px)] shrink-0 pt-3" />
      )}
        </>
      )}
    </div>
  );
}
