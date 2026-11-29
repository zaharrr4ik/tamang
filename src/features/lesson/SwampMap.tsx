import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { FROG_IDLE_FRAME, getFrogFrameStyle } from '@/components/pet/petSprites';
import keyUrl from '@/assets/icons/key.png';
import lilyActiveUrl from '@/assets/icons/lily-active.png';
import lilyDefaultUrl from '@/assets/icons/lily-default.png';
import lilyLockedUrl from '@/assets/icons/lily-locked.png';
import lockUrl from '@/assets/icons/lock.png';
import nodeCoinsUrl from '@/assets/icons/node-coins.png';
import nodeLootUrl from '@/assets/icons/node-loot.png';
import reedsUrl from '@/assets/icons/reeds.png';
import starGrayUrl from '@/assets/icons/star-gray.png';
import starYellowUrl from '@/assets/icons/star-yellow.png';
import swampBgUrl from '@/assets/icons/swamp-bg.jpg';
import { useLessonStore, usePetStore, useUiStore } from '@/store';

/** Три звезды над пройденным узлом: заполненные жёлтые и пустые серые. */
function StarRow({ filled }: { filled: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-4 left-1/2 flex w-max -translate-x-[55%] items-end gap-1"
    >
      {[0, 1, 2].map((index) => (
        <img
          key={index}
          src={index < filled ? starYellowUrl : starGrayUrl}
          alt=""
          className="h-5 w-5 shrink-0 object-contain"
        />
      ))}
    </div>
  );
}

/**
 * X-координата центра узла в контейнере w-72 (288px).
 * 3-й урок (index === 2) стоит ровно по центру, остальные чередуются змейкой:
 * 104 (влево) — 184 (вправо) — 144 (центр) — 104 (влево) — 184 (вправо) ...
 */
function getNodeX(index: number): 104 | 144 | 184 {
  if (index === 2) {
    return 144;
  }
  const isLeft = index < 2 ? index % 2 === 0 : index % 2 === 1;
  return isLeft ? 104 : 184;
}

/** Tailwind-смещение узла, совпадающее с его X-координатой из getNodeX. */
function getNodeOffsetClass(index: number): string {
  const x = getNodeX(index);
  if (x === 144) {
    return 'translate-x-0';
  }
  return x === 104 ? '-translate-x-10' : 'translate-x-10';
}

/** Карта болота: змейка узлов по прогрессу + боковые награды у 3-го урока. */
export function SwampMap() {
  const lessons = useLessonStore((state) => state.lessons);
  const completedLessonIds = useLessonStore((state) => state.completedLessonIds);
  const lessonStars = useLessonStore((state) => state.lessonStars);
  const startLesson = useLessonStore((state) => state.startLesson);
  const bonusLessons = useLessonStore((state) => state.bonusLessons);
  const unlockedBonusIds = useLessonStore((state) => state.unlockedBonusIds);
  const bonusLessonStatus = useLessonStore((state) => state.bonusLessonStatus);
  const unlockBonusLesson = useLessonStore((state) => state.unlockBonusLesson);
  const keys = usePetStore((state) => state.keys);
  const [bonusHint, setBonusHint] = useState<{ lessonId: string; text: string } | null>(null);

  // Первый непройденный урок — текущий. Если все уроки пройдены, findIndex вернёт -1,
  // и activeIndex становится lessons.length: активного узла нет, все узлы пройдены.
  const activeIndex = useMemo(() => {
    const found = lessons.findIndex((lesson) => !completedLessonIds.includes(lesson.id));
    return found === -1 ? lessons.length : found;
  }, [lessons, completedLessonIds]);

  // Зигзаг: центры кувшинок по вертикали — 40 + index * 100 (h-20 + gap-y-5),
  // по горизонтали — getNodeX. Для каждого урока с привязанными бонусными
  // кувшинками рисуем горизонтальную ветку от левой (x = 40) до правой (x = 248).
  const pathD = useMemo(() => {
    const nodes = lessons
      .map((_, index) => {
        const x = getNodeX(index);
        const chapterOffset = index > 3 ? 84 : 0;
        const y = 40 + index * 100 + chapterOffset;
        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
    const sideBranches = lessons
      .map((lesson, index) => ({ lesson, index }))
      .filter(({ lesson }) =>
        bonusLessons.some((bonus) => bonus.anchorLessonId === lesson.id),
      )
      .map(({ index }) => {
        const chapterOffset = index > 3 ? 84 : 0;
        const y = 40 + index * 100 + chapterOffset;
        return `M 40 ${y} H 248`;
      })
      .join(' ');
    return sideBranches ? `${nodes} ${sideBranches}` : nodes;
  }, [lessons, bonusLessons]);

  const activeNodeRef = useRef<HTMLButtonElement | null>(null);

  // При открытии карты сразу показываем текущий урок, не дожидаясь скролла пользователя.
  useEffect(() => {
    activeNodeRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' });
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#2f6b5c]"
      aria-label="Карта главы"
    >
      <div
        className="relative min-h-full w-full bg-cover bg-center bg-repeat-y pb-10"
        style={{ backgroundImage: `url(${swampBgUrl})` }}
      >
        {/* Шапка: назад + название главы в пиксельной рамке */}
        <header className="sticky top-0 z-20 flex items-center gap-2 px-3 pb-2 pt-3">
          <button
            type="button"
            aria-label="Назад"
            onClick={() => useUiStore.getState().backToMenu()}
            className="pixel-frame-sm flex h-11 w-11 shrink-0 select-none items-center justify-center bg-[#3f6b38] pb-1 font-display text-2xl leading-none text-[#f2edb4]"
          >
            ‹
          </button>
          <h1 className="pixel-frame min-w-0 flex-1 bg-[#3f6b38] px-3 py-2.5 text-center font-display text-[13px] uppercase leading-none tracking-wide text-[#f2edb4]">
            Глава 1: Приветствия
          </h1>
        </header>

        {/* Карта: узлы в контейнере фиксированной ширины, чтобы путь не разъезжался на экранах */}
        <div className="relative mx-auto w-full max-w-[420px] px-4 pb-8 pt-10">
          {/* Болотные декорации по краям карты */}
          <img
            src={reedsUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 left-0 z-0 h-28 w-auto opacity-90"
          />
          <img
            src={reedsUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 right-0 z-0 h-24 w-auto -scale-x-100 opacity-90"
          />

          <div className="relative mx-auto w-72">
            {/* Белая пунктирная змейка по центрам кувшинок + ветка наград у 3-го урока */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full"
            >
              <path
                d={pathD}
                fill="none"
                stroke="white"
                strokeWidth="4"
                strokeDasharray="6,6"
                strokeLinecap="round"
              />
            </svg>

            <div className="relative flex flex-col items-center gap-y-5">
              {lessons.map((lesson, index) => {
                const isCompleted = index < activeIndex;
                const isActive = index === activeIndex;
                const isLocked = index > activeIndex;
                const isClickable = index <= activeIndex;
                const attachedBonuses = bonusLessons.filter(
                  (bonus) => bonus.anchorLessonId === lesson.id,
                );

                return (
                  <Fragment key={lesson.id}>
                    <div className="relative z-10 flex h-20 w-full items-center justify-center">
                      {/* Боковые бонусные кувшинки, привязанные к этому уроку:
                          монеты — слева, лут — справа. */}
                      {attachedBonuses.map((bonus) => {
                        const isCoins = bonus.kind === 'coins';
                        const isBranchCleared = completedLessonIds.includes(lesson.id);
                        const isUnlocked = unlockedBonusIds.includes(bonus.id);
                        const keyCost = bonus.keyCost ?? 0;

                        const handleBonusClick = (): void => {
                          if (!isBranchCleared) {
                            setBonusHint({ lessonId: bonus.id, text: 'Пройди развилку' });
                            return;
                          }
                          if (!isUnlocked) {
                            if (keys >= keyCost) {
                              const ok = unlockBonusLesson(bonus.id, keyCost);
                              if (ok) {
                                startLesson(bonus.id);
                              }
                            } else {
                              setBonusHint({
                                lessonId: bonus.id,
                                text: `Нужно ${keyCost} кл. (у тебя ${keys})`,
                              });
                            }
                            return;
                          }
                          startLesson(bonus.id);
                        };

                        return (
                          <div
                            key={bonus.id}
                            className={`absolute top-1/2 z-10 flex -translate-y-1/2 flex-col items-center ${
                              isCoins ? 'left-0' : 'right-0'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={handleBonusClick}
                              aria-label={
                                !isBranchCleared
                                  ? `${bonus.title}: сначала пройди развилку`
                                  : !isUnlocked
                                    ? `${bonus.title}: открыть за ${keyCost} ключиков`
                                    : `${bonus.title}: начать бонусный урок`
                              }
                              className={`relative flex flex-col items-center ${
                                !isBranchCleared ? 'opacity-60' : ''
                              }`}
                            >
                              {/* Бейдж результата вместо звёзд: ✓ пройдено / ✕ провалено. */}
                              {bonusLessonStatus[bonus.id] === 'passed' && (
                                <span className="pointer-events-none absolute -top-4 left-1/2 z-20 flex h-6 min-w-6 -translate-x-1/2 items-center justify-center rounded-md border-2 border-[#141D1C] bg-[#B4E391] px-1 font-display text-sm font-black leading-none text-[#3F6B38]">
                                  ✓
                                </span>
                              )}
                              {bonusLessonStatus[bonus.id] === 'failed' && (
                                <span className="pointer-events-none absolute -top-4 left-1/2 z-20 flex h-6 min-w-6 -translate-x-1/2 items-center justify-center rounded-md border-2 border-[#141D1C] bg-[#F29E93] px-1 font-display text-sm font-black leading-none text-[#8C2D27]">
                                  ✕
                                </span>
                              )}

                              <span className="relative block h-20 w-20">
                                <img
                                  src={isCoins ? nodeCoinsUrl : nodeLootUrl}
                                  alt=""
                                  aria-hidden="true"
                                  className="h-20 w-20 object-contain"
                                />
                                {!isBranchCleared && (
                                  <img
                                    src={lockUrl}
                                    alt=""
                                    className="absolute left-1/2 top-1/2 h-10 w-auto -translate-x-1/2 -translate-y-1/2"
                                  />
                                )}
                              </span>

                              {!isBranchCleared && (
                                <span className="mt-1 whitespace-nowrap font-display text-[11px] leading-none text-[#f2edb4]">
                                  {isCoins ? '+МОНЕТЫ' : '+ЛУТ'}
                                </span>
                              )}
                              {isBranchCleared && !isUnlocked && (
                                <span className="mt-1 flex items-center gap-0.5 whitespace-nowrap font-display text-[11px] leading-none text-[#f2edb4]">
                                  <img
                                    src={keyUrl}
                                    alt=""
                                    className="pixelated h-4 w-6 object-contain"
                                  />
                                  <span>{keyCost}</span>
                                </span>
                              )}
                              {isUnlocked && (
                                <span
                                  className={`mt-1 whitespace-nowrap font-display text-[11px] leading-none ${
                                    isCoins ? 'text-[#ffe08a]' : 'text-[#ff9d6e]'
                                  }`}
                                >
                                  {isCoins ? '+МОНЕТЫ' : '+ЛУТ'}
                                </span>
                              )}
                            </button>

                            {/* Компактная пиксельная плашка-подсказка под нажатой кувшинкой. */}
                            {bonusHint?.lessonId === bonus.id && (
                              <span
                                className={`absolute top-full z-30 mt-2 w-max max-w-[150px] rounded-md border-2 border-[#141D1C] bg-[#EFE1C6] px-1.5 py-1 text-center font-display text-[9px] font-bold leading-tight text-[#141D1C] ${
                                  isCoins ? 'left-0' : 'right-0'
                                }`}
                              >
                                {bonusHint.text}
                              </span>
                            )}
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        ref={isActive ? activeNodeRef : undefined}
                        disabled={!isClickable}
                        onClick={isClickable ? () => startLesson(lesson.id) : undefined}
                        aria-label={
                          isCompleted
                            ? `${lesson.title}: пройден`
                            : isActive
                              ? `${lesson.title}: текущий урок`
                              : `${lesson.title}: урок заблокирован`
                        }
                        className={`relative h-20 w-20 shrink-0 ${getNodeOffsetClass(index)} ${
                          isClickable ? 'cursor-pointer' : ''
                        }`}
                      >
                        {/* Пройденный урок: кувшинка и столько звёзд, сколько заработано. */}
                        {isCompleted && (
                          <>
                            <StarRow filled={lessonStars[lesson.id] ?? 0} />
                            <img
                              src={lilyDefaultUrl}
                              alt=""
                              className="h-20 w-20 object-contain"
                            />
                          </>
                        )}

                        {/* Текущий урок: активная кувшинка, лягушка строго по центру */}
                        {isActive && (
                          <>
                            <img
                              src={lilyActiveUrl}
                              alt=""
                              className="h-20 w-20 object-contain"
                            />
                            {/* Лягушка — готовый спрайт питомца: масштаб 3 (84×48 px). */}
                            <div className="pointer-events-none absolute inset-0 flex -translate-y-2 items-center justify-center">
                              <div
                                aria-hidden="true"
                                className="sprite-frame pixelated"
                                style={getFrogFrameStyle('idle', FROG_IDLE_FRAME, 3)}
                              />
                            </div>
                          </>
                        )}

                        {/* Заблокированный урок: закрытая кувшинка и замок по центру */}
                        {isLocked && (
                          <>
                            <img src={lilyLockedUrl} alt="" className="h-20 w-20 object-contain" />
                            <img
                              src={lockUrl}
                              alt=""
                              className="absolute left-1/2 top-1/2 h-12 w-auto -translate-x-1/2 -translate-y-1/2"
                            />
                          </>
                        )}
                      </button>
                    </div>

                    {index === 3 && (
                      <div className="relative z-10 flex h-16 w-full items-center justify-center gap-2">
                        <div className="h-0.5 flex-1 border-t-2 border-dashed border-white/40" />
                        <span className="pixel-chip bg-app-panel px-2 py-1.5 font-display text-[11px] uppercase text-app-panel-text">
                          Глава 2: Путешествия
                        </span>
                        <div className="h-0.5 flex-1 border-t-2 border-dashed border-white/40" />
                      </div>
                    )}
                  </Fragment>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
