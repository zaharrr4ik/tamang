import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { FrogSprite, type FrogSpriteState } from '@/components/pet/FrogSprite';
import { movement } from '@/components/pet/petSprites';
import { art } from '@/data/art';
import { useSettingsStore } from '@/store';
import type { SceneFrogActor, ScenePropItem } from '@/types';

export type Actor = SceneFrogActor | ScenePropItem;
export const limit = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));
interface Props {
  actor: Actor;
  primary: boolean;
  edit: boolean;
  selected: boolean;
  grid: boolean;
  onPick: () => void;
  save: (next: Actor) => void;
}
type Drag = {
  pointer: number;
  left: number;
  top: number;
  width: number;
  height: number;
  x: number;
  y: number;
};
export function StageObject({ actor, primary, edit, selected, grid, onPick, save }: Props) {
  const motion = useSettingsStore((s) => s.animationsEnabled);
  const [tap, setTap] = useState(0);
  const [pose, setPose] = useState<FrogSpriteState['sheet']>('idle');
  const drag = useRef<Drag>();
  const [draft, setDraft] = useState<{ x: number; y: number }>();
  const { x, y } = draft ?? actor;
  const prop = 'src' in actor;
  const reaction = prop ? (actor.tapPhrase ? 'phrase' : 'none') : (actor.tapReaction ?? 'none');
  const interactive = edit || reaction !== 'none';
  const active = !edit && tap > 0;
  const phrase = (active && reaction === 'phrase' && actor.tapPhrase) || (!prop && actor.phrase);
  const back = prop && actor.layer === 'back';
  useEffect(() => {
    if (!tap) return;
    const t = setTimeout(() => setTap(0), reaction === 'phrase' ? 1950 : 1250);
    return () => clearTimeout(t);
  }, [tap, reaction]);
  useEffect(() => {
    if (
      !active ||
      reaction !== 'hop' ||
      !motion ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    setPose('jump');
    const timers = [
      setTimeout(() => setPose('fall'), 160),
      setTimeout(() => setPose('land'), 315),
      setTimeout(() => setPose('idle'), 425),
    ];
    return () => timers.forEach(clearTimeout);
  }, [active, tap, reaction, motion]);
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (!edit || !e.isPrimary || e.button !== 0) return;
    const rect = e.currentTarget.closest('.scene-canvas')?.getBoundingClientRect();
    if (!rect?.width || !rect.height) return;
    onPick();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointer: e.pointerId,
      left: e.clientX,
      top: e.clientY,
      width: rect.width,
      height: rect.height,
      x,
      y,
    };
  }
  function move(e: PointerEvent<HTMLButtonElement>, finish = false) {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const step = grid && !e.altKey ? 5 : 0.1;
    const snap = (n: number) => limit(Number((Math.round(n / step) * step).toFixed(1)));
    const next = {
      x: snap(d.x + (100 * (e.clientX - d.left)) / d.width),
      y: snap(d.y + (100 * (e.clientY - d.top)) / d.height),
    };
    if (!finish) {
      setDraft(next);
      return;
    }
    drag.current = undefined;
    setDraft(undefined);
    if (Math.hypot(e.clientX - d.left, e.clientY - d.top) > 2) save({ ...actor, ...next });
  }
  const loop = motion && !draft && !edit ? movement[actor.animation ?? 'none']?.[0] : '';
  return (
    <div
      className="scene-layer"
      style={{
        zIndex: selected ? 6 : back ? 1 : prop ? 4 : 3,
        clipPath: back && !edit ? 'inset(0 0 33% 0)' : undefined,
      }}
    >
      <button
        type="button"
        aria-label={prop ? actor.label || 'Декорация' : 'Лягушка'}
        disabled={!interactive}
        className={`stage-object ${selected ? 'picked' : ''}`}
        style={{
          left: `${x}%`,
          top: `${y}%`,
          pointerEvents: interactive ? 'auto' : 'none',
          touchAction: edit ? 'none' : 'manipulation',
          opacity: edit && back ? 0.8 : 1,
        }}
        onPointerDown={start}
        onPointerMove={(e) => move(e)}
        onPointerUp={(e) => move(e, true)}
        onLostPointerCapture={() => {
          drag.current = undefined;
          setDraft(undefined);
        }}
        onClick={() => (edit ? onPick() : setTap((n) => n + 1))}
        onKeyDown={(e) => {
          if (!edit || !e.key.startsWith('Arrow')) return;
          e.preventDefault();
          const delta = e.shiftKey ? 5 : 1;
          save({
            ...actor,
            x: limit(x + delta * (Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'))),
            y: limit(y + delta * (Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'))),
          });
        }}
      >
        <span className={`block origin-bottom ${loop}`}>
          <span key={tap} className={active && motion ? 'block scene-bounce' : 'block'}>
            {prop ? (
              <img
                alt=""
                draggable={false}
                className="pixelated max-w-none"
                src={art(actor.src)}
                style={{ width: actor.widthPx, transform: actor.flipX ? 'scaleX(-1)' : undefined }}
              />
            ) : (
              <span
                className="block"
                style={{
                  filter: actor.hueRotate ? `hue-rotate(${actor.hueRotate}deg)` : undefined,
                }}
              >
                <FrogSprite
                  sprite={{
                    sheet: active && motion && reaction === 'hop' ? pose : 'idle',
                    frame: 1,
                    facing: actor.flipX ? 'right' : 'left',
                  }}
                  scale={actor.scale}
                  outfit={(actor.wearOutfit ?? primary) ? undefined : []}
                  emotion={
                    active && reaction === 'hearts'
                      ? 'love'
                      : active && reaction === 'emotion'
                        ? (actor.tapEmotion ?? 'dance')
                        : actor.emotion
                  }
                />
              </span>
            )}
          </span>
        </span>
        {phrase && (
          <span
            className="actor-line"
            style={{
              left: `clamp(calc(62px - ${x}cqw + 50%),50%,calc(${100 - x}cqw - 62px + 50%))`,
            }}
          >
            {phrase}
          </span>
        )}
      </button>
    </div>
  );
}
