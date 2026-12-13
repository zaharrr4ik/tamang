import { useEffect, useRef, useState } from 'react';
import { emotions, movement, type Emotion } from '@/components/pet/petSprites';
import { stickers } from '@/data/art';
import { useLessonStore } from '@/store';
import type { Lesson, SceneAnimation, SceneTapReaction } from '@/types';
import { limit, type Actor } from './StageObject';
import { exportLesson, loadPng } from './sceneFiles';

interface Props {
  lesson: Lesson;
  index: number;
  seek: (n: number) => void;
  preview: () => void;
  actors: Actor[];
  current?: Actor;
  add: (a: Actor) => void;
  save: (a: Actor) => void;
  grid: boolean;
  setGrid: (v: boolean) => void;
  pick: (n: number) => void;
  remove: () => void;
  reset: () => void;
  undo?: () => void;
}
const reactions: Record<SceneTapReaction, string> = {
  none: 'Без реакции',
  hop: 'Прыжок',
  hearts: 'Сердечки',
  phrase: 'Фраза',
  emotion: 'Сменить эмоцию',
};
const faces = Object.entries(emotions).map(([v, e]) => (
  <option key={v} value={v}>
    {e.title}
  </option>
));
function id() {
  return `actor-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function NumberField({
  label,
  n,
  change,
  max = 100,
  min = 0,
  step = 0.1,
}: {
  label: string;
  n: number;
  change: (n: number) => void;
  max?: number;
  min?: number;
  step?: number;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={n}
        onChange={(e) => change(limit(Number(e.target.value), min, max))}
      />
    </label>
  );
}
export function SceneInspector({
  lesson,
  index,
  seek,
  preview,
  actors,
  current: a,
  add,
  save,
  grid,
  setGrid,
  pick,
  remove,
  reset,
  undo,
}: Props) {
  const [error, warn] = useState('');
  const [busy, setBusy] = useState(false);
  const failed = useLessonStore((s) => s.sceneSaveFailed);
  // Resolve uploads against the most recent state, even during simultaneous edits.
  const latest = useRef(prop);
  latest.current = prop;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  function prop(src: string, label: string) {
    add({
      id: id(),
      src,
      label,
      x: 49,
      y: 55,
      widthPx: 48,
      flipX: false,
      layer: 'front',
      animation: 'none',
    });
  }
  async function upload(file: File) {
    warn('');
    setBusy(true);
    try {
      const src = await loadPng(file);
      if (mounted.current) latest.current(src, file.name);
    } catch (reason) {
      warn(reason instanceof Error ? reason.message : 'Ошибка PNG');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label="Режиссёр сцены" className="inspector">
      <div className="director-bar">
        <select aria-label="Шаг" value={index} onChange={(e) => seek(+e.target.value)}>
          {lesson.tasks.map((t, i) => (
            <option key={t.id} value={i}>
              {i + 1}. {t.petPhrase}
            </option>
          ))}
        </select>
        <button className="go" onClick={preview}>
          Проверить как игрок
        </button>
      </div>
      {failed && <p role="alert">Память заполнена. Изменения только в сессии — скачай JSON!</p>}
      <div className="tools">
        <button
          className="go"
          onClick={() =>
            add({
              id: id(),
              x: 52,
              y: 77,
              scale: 3,
              flipX: false,
              hueRotate: 65,
              emotion: 'idle',
              animation: 'bob',
              tapReaction: 'hop',
              wearOutfit: false,
            })
          }
        >
          + Лягушка
        </button>
        <label className="upload">
          + PNG
          <input
            className="sr-only"
            type="file"
            accept="image/png"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void upload(f);
            }}
          />
        </label>
        <button aria-pressed={grid} onClick={() => setGrid(!grid)}>
          Сетка 5%
        </button>
        <button onClick={() => exportLesson(lesson)}>Скачать JSON</button>
        <button disabled={!undo} className="disabled:opacity-50" onClick={undo}>
          Отменить
        </button>
        <button onClick={reset}>Сброс к авто</button>
        <small>
          {lesson.tasks[index].scene ? 'Ручная' : 'Авто'} · {failed ? 'в памяти' : 'локально'}
        </small>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="palette" aria-label="Добавить стикер">
        {Object.entries(stickers).map(([key, url]) => (
          <button key={key} title={key} aria-label={`+ ${key}`} onClick={() => prop(key, key)}>
            <img className="pixelated" alt="" src={url} />
          </button>
        ))}
      </div>
      {a && (
        <div className="fields">
          <div className="tools wide">
            <select
              aria-label="Объект"
              value={actors.indexOf(a)}
              onChange={(e) => pick(+e.target.value)}
            >
              {actors.map((o, i) => (
                <option key={i} value={i}>
                  {i + 1}. {'src' in o ? o.label || 'PNG' : 'Лягушка'}
                </option>
              ))}
            </select>
            <button onClick={() => add({ ...a, id: id(), x: a.x > 80 ? a.x - 15 : a.x + 15 })}>
              Копия
            </button>
            <button className="danger" onClick={remove}>
              Удалить
            </button>
          </div>
          <NumberField label="X %" n={a.x} change={(x) => save({ ...a, x })} />
          <NumberField label="Y %" n={a.y} change={(y) => save({ ...a, y })} />
          <label>
            Движение
            <select
              value={a.animation ?? 'none'}
              onChange={(e) => save({ ...a, animation: e.target.value as SceneAnimation })}
            >
              {Object.entries(movement).map(([v, [, label]]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button aria-pressed={a.flipX} onClick={() => save({ ...a, flipX: !a.flipX })}>
            Отразить
          </button>
          {'src' in a ? (
            <>
              <NumberField
                label="Ширина, px"
                n={a.widthPx}
                min={8}
                max={320}
                step={1}
                change={(widthPx) => save({ ...a, widthPx })}
              />
              <label>
                Слой
                <select
                  value={a.layer}
                  onChange={(e) =>
                    save({ ...a, layer: e.target.value === 'back' ? 'back' : 'front' })
                  }
                >
                  <option value="front">Передний</option>
                  <option value="back">За мостом</option>
                </select>
              </label>
            </>
          ) : (
            <>
              <label>
                Масштаб · {a.scale}
                <input
                  type="range"
                  min="1"
                  max="8"
                  step="0.5"
                  value={a.scale}
                  onChange={(e) => save({ ...a, scale: +e.target.value })}
                />
              </label>
              <label>
                Оттенок · {a.hueRotate}°
                <input
                  type="range"
                  min="0"
                  max="360"
                  value={a.hueRotate}
                  onChange={(e) => save({ ...a, hueRotate: +e.target.value })}
                />
              </label>
              <label>
                Эмоция
                <select
                  value={a.emotion ?? 'idle'}
                  onChange={(e) => save({ ...a, emotion: e.target.value as Emotion })}
                >
                  {faces}
                </select>
              </label>
              <button
                aria-pressed={a.wearOutfit ?? actors[0] === a}
                onClick={() => save({ ...a, wearOutfit: !(a.wearOutfit ?? actors[0] === a) })}
              >
                Мой наряд
              </button>
              <label className="wide">
                Реплика
                <input
                  value={a.phrase ?? ''}
                  maxLength={64}
                  onChange={(e) => save({ ...a, phrase: e.target.value })}
                />
              </label>
              <label>
                При клике
                <select
                  value={a.tapReaction ?? 'none'}
                  onChange={(e) => save({ ...a, tapReaction: e.target.value as SceneTapReaction })}
                >
                  {Object.entries(reactions).map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              {a.tapReaction === 'emotion' && (
                <label>
                  Реакция
                  <select
                    value={a.tapEmotion ?? 'dance'}
                    onChange={(e) => save({ ...a, tapEmotion: e.target.value as Emotion })}
                  >
                    {faces}
                  </select>
                </label>
              )}
            </>
          )}
          {('src' in a || a.tapReaction === 'phrase') && (
            <label className="wide">
              Фраза при клике
              <input
                value={a.tapPhrase ?? ''}
                maxLength={64}
                onChange={(e) => save({ ...a, tapPhrase: e.target.value })}
              />
            </label>
          )}
        </div>
      )}
      <small>
        Стрелки: шаг 1% · Shift: 5% · Alt при перетаскивании: без сетки. Коралловая линия — край
        моста.
      </small>
    </section>
  );
}
