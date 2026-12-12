import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { FROG_IDLE_FRAME, getFrogFrameStyle } from '@/components/pet/petSprites';
import type {
  Lesson,
  SceneAnimation,
  SceneFrogActor,
  SceneTapReaction,
  TaskScene,
} from '@/types';

/** CSS-класс циклической анимации лягушки сцены. */
const SCENE_ANIMATION_CLASS: Record<SceneAnimation, string> = {
  none: '',
  bob: 'animate-pixel-bob',
  hop: 'animate-scene-hop',
  float: 'animate-scene-float',
  wiggle: 'animate-scene-wiggle',
};

/** Подписи селектора анимации (порядок — как в ТЗ). */
const ANIMATION_OPTIONS: ReadonlyArray<{ value: SceneAnimation; label: string }> = [
  { value: 'none', label: 'Без' },
  { value: 'bob', label: 'Дыхание' },
  { value: 'hop', label: 'Прыжки' },
  { value: 'float', label: 'Парение' },
  { value: 'wiggle', label: 'Наклоны' },
];

/** Подписи селектора реакции на клик. */
const TAP_REACTION_OPTIONS: ReadonlyArray<{ value: SceneTapReaction; label: string }> = [
  { value: 'none', label: 'Ничего' },
  { value: 'hop', label: 'Прыжок' },
  { value: 'hearts', label: 'Сердечки' },
  { value: 'phrase', label: 'Фраза' },
];

/** Ограничение координаты процентом сцены. */
function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(100, Math.max(0, value));
}

/** Новая лягушка для кнопки «+ Лягушка». */
function createFrog(index: number): SceneFrogActor {
  return {
    id: `frog-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    x: clampPercent(30 + ((index * 17) % 40)),
    y: 78,
    scale: 6,
    flipX: false,
    hueRotate: 0,
    animation: 'bob',
    tapReaction: 'hop',
  };
}

/** Активное перетаскивание лягушки: смещение курсора от якоря и текущая позиция. */
interface FrogDragState {
  id: string;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  x: number;
  y: number;
}

/** Всплывающие сердечки над лягушкой. */
interface HeartBurst {
  id: number;
  frogId: string;
}

interface TaskSceneOverlayProps {
  /** Сцена текущего задания (лягушки-актёры и декорации). */
  scene: TaskScene | undefined;
  /** Режим режиссёра: перетаскивание лягушек и панель настроек. */
  isEditMode: boolean;
  /** Урок целиком — нужен для кнопки «Скачать JSON». */
  lesson: Lesson;
  /** Сохранить сцену задания (undefined — сбросить сцену к стандартной). */
  onChangeScene: (scene: TaskScene | undefined) => void;
}

/**
 * Сцена задания поверх верхней сцены мостика (`h-[39.5cqh]`).
 *
 * Игровой режим: рендерит лягушек по процентам `x`/`y`, проигрывает их
 * циклические анимации и реагирует на тап (прыжок, сердечки, фраза).
 * Режим режиссёра: лягушек можно таскать пальцем/мышью, а снизу выезжает
 * компактная панель с настройками размера, цвета, отражения, анимации и реплик.
 */
export function TaskSceneOverlay({
  scene,
  isEditMode,
  lesson,
  onChangeScene,
}: TaskSceneOverlayProps) {
  const frogs = scene?.frogs ?? [];

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<FrogDragState | null>(null);
  const timeoutsRef = useRef<number[]>([]);
  const heartSeqRef = useRef(0);

  const [selectedFrogId, setSelectedFrogId] = useState<string | null>(null);
  const [dragPosition, setDragPosition] = useState<{ id: string; x: number; y: number } | null>(
    null,
  );
  const [hoppingFrogId, setHoppingFrogId] = useState<string | null>(null);
  const [tapPhrase, setTapPhrase] = useState<{ frogId: string; text: string } | null>(null);
  const [heartBursts, setHeartBursts] = useState<HeartBurst[]>([]);

  // Выбранная лягушка: если id устарел (лягушку удалили), берём первую.
  const selectedFrog =
    frogs.find((frog) => frog.id === selectedFrogId) ?? frogs[0] ?? null;

  const schedule = (callback: () => void, delay: number): void => {
    const timeoutId = window.setTimeout(callback, delay);
    timeoutsRef.current.push(timeoutId);
  };

  // Таймеры не должны пережить компонент (переход к следующему заданию).
  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      timeouts.forEach((timeoutId) => window.clearTimeout(timeoutId));
    };
  }, []);

  /** Сохраняет список лягушек, сохраняя декорации Этапа 2. */
  const commitFrogs = (nextFrogs: SceneFrogActor[]): void => {
    const props = scene?.props;
    if (nextFrogs.length === 0 && (!props || props.length === 0)) {
      onChangeScene(undefined);
      return;
    }
    const nextScene: TaskScene = { ...scene, frogs: nextFrogs };
    if (!props || props.length === 0) {
      delete nextScene.props;
    }
    onChangeScene(nextScene);
  };

  const updateFrog = (frogId: string, patch: Partial<SceneFrogActor>): void => {
    commitFrogs(frogs.map((frog) => (frog.id === frogId ? { ...frog, ...patch } : frog)));
  };

  const triggerHop = (frogId: string): void => {
    setHoppingFrogId(frogId);
    schedule(() => {
      setHoppingFrogId((current) => (current === frogId ? null : current));
    }, 320);
  };

  /** Игровой тап по лягушке: реакция из `tapReaction`. */
  const handleFrogTap = (frog: SceneFrogActor): void => {
    if (isEditMode) {
      return;
    }
    const reaction = frog.tapReaction ?? 'none';
    if (reaction === 'none') {
      return;
    }

    if (reaction === 'hop') {
      triggerHop(frog.id);
      return;
    }

    if (reaction === 'hearts') {
      const burstId = heartSeqRef.current + 1;
      heartSeqRef.current = burstId;
      setHeartBursts((current) => [...current, { id: burstId, frogId: frog.id }]);
      schedule(() => {
        setHeartBursts((current) => current.filter((burst) => burst.id !== burstId));
      }, 1000);
      triggerHop(frog.id);
      return;
    }

    // 'phrase': на 2.5 секунды показываем облачко с фразой и лёгкий подпрыг.
    const text = (frog.tapPhrase ?? frog.phrase ?? '').trim();
    if (!text) {
      triggerHop(frog.id);
      return;
    }
    setTapPhrase({ frogId: frog.id, text });
    schedule(() => {
      setTapPhrase((current) =>
        current && current.frogId === frog.id && current.text === text ? null : current,
      );
    }, 2500);
    triggerHop(frog.id);
  };

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
    frog: SceneFrogActor,
  ): void => {
    const container = containerRef.current;
    if (!isEditMode || !container) {
      return;
    }
    event.preventDefault();
    setSelectedFrogId(frog.id);
    event.currentTarget.setPointerCapture(event.pointerId);

    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const anchorX = rect.left + (frog.x / 100) * rect.width;
    const anchorY = rect.top + (frog.y / 100) * rect.height;
    dragRef.current = {
      id: frog.id,
      pointerId: event.pointerId,
      offsetX: event.clientX - anchorX,
      offsetY: event.clientY - anchorY,
      x: frog.x,
      y: frog.y,
    };
    setDragPosition({ id: frog.id, x: frog.x, y: frog.y });
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;
    const container = containerRef.current;
    if (!isEditMode || !drag || !container || drag.pointerId !== event.pointerId) {
      return;
    }
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }
    const x = clampPercent(
      ((event.clientX - drag.offsetX - rect.left) / rect.width) * 100,
    );
    const y = clampPercent(
      ((event.clientY - drag.offsetY - rect.top) / rect.height) * 100,
    );
    dragRef.current = { ...drag, x, y };
    setDragPosition({ id: drag.id, x, y });
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Захват уже снят браузером — не мешаем отпусканию.
    }
    dragRef.current = null;
    setDragPosition(null);
    updateFrog(drag.id, { x: drag.x, y: drag.y });
  };

  const handleAddFrog = (): void => {
    const frog = createFrog(frogs.length);
    commitFrogs([...frogs, frog]);
    setSelectedFrogId(frog.id);
  };

  const handleRemoveFrog = (): void => {
    if (!selectedFrog) {
      return;
    }
    commitFrogs(frogs.filter((frog) => frog.id !== selectedFrog.id));
    setSelectedFrogId(null);
  };

  const handleResetScene = (): void => {
    setSelectedFrogId(null);
    onChangeScene(undefined);
  };

  /** Скачивает актуальный урок со всеми настроенными сценами в формате { version, lesson }. */
  const handleDownloadJson = (): void => {
    const payload = JSON.stringify({ version: 1, lesson }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `lesson-${lesson.id}-scenes.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      ref={containerRef}
      className={`absolute inset-x-0 top-0 z-30 h-[39.5cqh] ${
        isEditMode ? 'touch-none' : 'pointer-events-none'
      }`}
    >
      {frogs.map((frog) => {
        const isDragging = dragPosition?.id === frog.id;
        const x = isDragging && dragPosition ? dragPosition.x : frog.x;
        const y = isDragging && dragPosition ? dragPosition.y : frog.y;
        const isSelected = isEditMode && selectedFrog?.id === frog.id;
        const isHopping = hoppingFrogId === frog.id;
        const permanentPhrase = (frog.phrase ?? '').trim();
        const tapText =
          tapPhrase && tapPhrase.frogId === frog.id ? tapPhrase.text : null;
        // Постоянная реплика и фраза при клике не дублируются на экране.
        const visiblePhrase = tapText ?? permanentPhrase;

        return (
          <div
            key={frog.id}
            role={isEditMode ? 'button' : undefined}
            tabIndex={isEditMode ? 0 : undefined}
            aria-label={isEditMode ? 'Переместить лягушку' : undefined}
            className={`pointer-events-auto absolute select-none ${
              isEditMode
                ? 'cursor-grab touch-none active:cursor-grabbing'
                : 'cursor-pointer'
            } ${isSelected ? 'rounded-xl ring-2 ring-[#8ED462]' : ''}`}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              transform: 'translate(-50%, -100%)',
            }}
            onPointerDown={(event) => handlePointerDown(event, frog)}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onClick={() => handleFrogTap(frog)}
          >
            {/* Циклическая анимация лягушки. */}
            <div
              className={`relative ${SCENE_ANIMATION_CLASS[frog.animation] ?? ''}`}
              style={{ transformOrigin: '50% 100%' }}
            >
              {/* Разовый подпрыг при тапе — отдельный слой, чтобы не спорить с циклом. */}
              <div
                className={isHopping ? 'animate-hop-squash' : ''}
                style={{ transformOrigin: '50% 100%' }}
              >
                <div
                  style={{
                    transform: frog.flipX ? 'scaleX(-1)' : undefined,
                    filter: frog.hueRotate ? `hue-rotate(${frog.hueRotate}deg)` : undefined,
                  }}
                >
                  <div
                    className="sprite-frame pixelated"
                    style={getFrogFrameStyle('idle', FROG_IDLE_FRAME, frog.scale)}
                  />
                </div>
              </div>

              {/* Облачко речи: постоянная реплика или фраза при клике. */}
              {visiblePhrase !== '' && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-[#141D1C] bg-[#EFE1C6] px-2.5 py-1 text-xs font-bold text-[#141D1C]">
                  {visiblePhrase}
                </div>
              )}

              {/* Пиксельные сердечки при реакции 'hearts'. */}
              {heartBursts
                .filter((burst) => burst.frogId === frog.id)
                .map((burst) => (
                  <span
                    key={burst.id}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-full h-0"
                  >
                    {[0, 1, 2].map((index) => (
                      <span
                        key={index}
                        className="animate-pet-rise absolute text-sm"
                        style={{
                          left: `${34 + index * 18}%`,
                          animationDelay: `${index * 90}ms`,
                        }}
                      >
                        💚
                      </span>
                    ))}
                  </span>
                ))}
            </div>
          </div>
        );
      })}

      {/* Панель режиссёра: выезжает снизу внутри LessonStage. */}
      {isEditMode && (
        <div className="pointer-events-auto fixed inset-x-0 bottom-0 z-50 max-h-[58cqh] overflow-y-auto border-t-[3px] border-[#141D1C] bg-[#EFE1C6] px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 font-app text-[#141D1C]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wide">
              Режиссёр сцены
            </span>
            <span className="text-[10px] font-semibold text-[#141D1C]/60">
              перетаскивай лягушек
            </span>
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={handleAddFrog}
              className="min-h-[30px] select-none rounded-lg border-2 border-[#141D1C] bg-[#B4E391] px-2 py-1 text-[11px] font-bold transition-transform active:translate-y-[1px]"
            >
              + Лягушка
            </button>
            {frogs.length > 0 && (
              <button
                type="button"
                onClick={handleRemoveFrog}
                className="min-h-[30px] select-none rounded-lg border-2 border-[#141D1C] bg-[#F29E93] px-2 py-1 text-[11px] font-bold transition-transform active:translate-y-[1px]"
              >
                Удалить
              </button>
            )}
            <button
              type="button"
              onClick={handleResetScene}
              className="min-h-[30px] select-none rounded-lg border-2 border-[#141D1C] bg-[#C8D3C5] px-2 py-1 text-[11px] font-bold transition-transform active:translate-y-[1px]"
            >
              Сброс
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="min-h-[30px] select-none rounded-lg border-2 border-[#141D1C] bg-[#FFFDF7] px-2 py-1 text-[11px] font-bold transition-transform active:translate-y-[1px]"
            >
              Скачать JSON
            </button>
          </div>

          {selectedFrog ? (
            <div className="mt-2 flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-0.5 text-[10px] font-bold uppercase text-[#141D1C]/70">
                  <span>Размер {selectedFrog.scale.toFixed(1)}</span>
                  <input
                    type="range"
                    min={2}
                    max={8}
                    step={0.5}
                    value={selectedFrog.scale}
                    onChange={(event) =>
                      updateFrog(selectedFrog.id, { scale: Number(event.target.value) })
                    }
                    className="h-6 w-full accent-[#3F6B38]"
                  />
                </label>
                <label className="flex flex-col gap-0.5 text-[10px] font-bold uppercase text-[#141D1C]/70">
                  <span>Цвет {selectedFrog.hueRotate}°</span>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={15}
                    value={selectedFrog.hueRotate}
                    onChange={(event) =>
                      updateFrog(selectedFrog.id, { hueRotate: Number(event.target.value) })
                    }
                    className="h-6 w-full accent-[#3F6B38]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateFrog(selectedFrog.id, { flipX: !selectedFrog.flipX })}
                  className={`min-h-[30px] select-none rounded-lg border-2 border-[#141D1C] px-2 py-1 text-[11px] font-bold transition-transform active:translate-y-[1px] ${
                    selectedFrog.flipX ? 'bg-[#8ED462]' : 'bg-[#FFFDF7]'
                  }`}
                >
                  Отразить
                </button>
                <label className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#141D1C]/70">
                  <span>Анимация</span>
                  <select
                    value={selectedFrog.animation}
                    onChange={(event) =>
                      updateFrog(selectedFrog.id, {
                        animation: event.target.value as SceneAnimation,
                      })
                    }
                    className="rounded-lg border-2 border-[#141D1C] bg-[#FFFDF7] px-1.5 py-1 text-[11px] font-bold normal-case text-[#141D1C]"
                  >
                    {ANIMATION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-1 text-[10px] font-bold uppercase text-[#141D1C]/70">
                  <span>При клике</span>
                  <select
                    value={selectedFrog.tapReaction ?? 'none'}
                    onChange={(event) =>
                      updateFrog(selectedFrog.id, {
                        tapReaction: event.target.value as SceneTapReaction,
                      })
                    }
                    className="rounded-lg border-2 border-[#141D1C] bg-[#FFFDF7] px-1.5 py-1 text-[11px] font-bold normal-case text-[#141D1C]"
                  >
                    {TAP_REACTION_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={selectedFrog.phrase ?? ''}
                  onChange={(event) =>
                    updateFrog(selectedFrog.id, { phrase: event.target.value })
                  }
                  placeholder="Реплика над лягушкой"
                  className="min-w-0 rounded-lg border-2 border-[#141D1C] bg-[#FFFDF7] px-2 py-1 text-[11px] font-semibold placeholder:text-[#141D1C]/40"
                />
                <input
                  type="text"
                  value={selectedFrog.tapPhrase ?? ''}
                  onChange={(event) =>
                    updateFrog(selectedFrog.id, { tapPhrase: event.target.value })
                  }
                  placeholder="Фраза при клике"
                  className="min-w-0 rounded-lg border-2 border-[#141D1C] bg-[#FFFDF7] px-2 py-1 text-[11px] font-semibold placeholder:text-[#141D1C]/40"
                />
              </div>
            </div>
          ) : (
            <p className="mt-2 text-[11px] font-semibold text-[#141D1C]/65">
              Добавь лягушку кнопкой «+ Лягушка» и перетащи её по сцене.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
