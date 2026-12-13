import { PetOutfitSlot } from './PetOutfitSlot';
import type { CSSProperties } from 'react';
import { useSettingsStore } from '@/store';
import { art } from '@/data/art';
import {
  emotions,
  FROG_SCALE,
  FROG_CROP,
  FROG_SHEETS,
  getFrogFrameStyle,
  type Emotion,
  type FrogSheetName,
} from './petSprites';
import './frog.css';

export interface FrogSpriteState {
  sheet: FrogSheetName;
  frame: number;
  facing: 'left' | 'right';
}
interface FrogSpriteProps {
  sprite?: FrogSpriteState;
  emotion?: Emotion;
  scale?: number;
  outfit?: string[];
}
export function FrogSprite({
  sprite = { sheet: 'idle', frame: 1, facing: 'left' },
  emotion = 'idle',
  scale = FROG_SCALE,
  outfit,
}: FrogSpriteProps) {
  const enabled = useSettingsStore((s) => s.animationsEnabled);
  // Movement frames always take precedence, including the two land poses.
  const active =
    sprite.sheet === 'idle' && Object.prototype.hasOwnProperty.call(emotions, emotion)
      ? emotion
      : 'idle';
  const sheet = FROG_SHEETS[active];
  const { speed, effect } = emotions[active];
  const play = enabled && speed > 0;
  const frame = getFrogFrameStyle(
    speed ? active : sprite.sheet,
    speed ? (play ? 0 : 2) : sprite.frame,
    scale,
  );
  const style: CSSProperties & { '--end': string } = {
    ...frame,
    '--end': `${-(FROG_CROP.x + sheet.columns * sheet.frameWidth) * scale}px`,
    animationDuration: `${speed}ms`,
  };
  return (
    <span aria-hidden className="frog" style={{ width: frame.width, height: frame.height }}>
      <span className={enabled ? `frog-body ${active}` : 'frog-body'}>
        <span
          className="frog-facing"
          style={{ transform: sprite.facing === 'right' ? 'scaleX(-1)' : undefined }}
        >
          <span className={`sprite-frame block ${play ? 'frog-strip' : ''}`} style={style} />
          <PetOutfitSlot sprite={sprite} scale={scale} outfit={outfit} />
        </span>
      </span>
      {play &&
        effect &&
        [effect, active === 'dance' ? 'spark' : effect].map((name, i) => (
          <img
            key={i}
            className="frog-fx pixelated"
            style={{
              width: Math.max(12, 4 * scale),
              left: i ? '84%' : '4%',
              animationDelay: `${i * 0.52}s`,
            }}
            alt=""
            src={art(name)}
          />
        ))}
    </span>
  );
}
