import type { CSSProperties } from 'react';
import bookUrl from '@/assets/icons/book.png';
import chestUrl from '@/assets/icons/chest.png';
import coinUrl from '@/assets/icons/coin.png';
import compassUrl from '@/assets/icons/compass.png';
import crownUrl from '@/assets/icons/crown.png';
import fireUrl from '@/assets/icons/fire.png';
import heartUrl from '@/assets/icons/heart.png';
import keyUrl from '@/assets/icons/key.png';
import lilyUrl from '@/assets/icons/lily.png';

/** Доступные пиксельные иконки (прозрачные PNG в src/assets/icons). */
export type PixelIconName =
  | 'lily'
  | 'chest'
  | 'crown'
  | 'compass'
  | 'heart'
  | 'coin'
  | 'fire'
  | 'book'
  | 'key';

const ICON_SOURCES: Record<PixelIconName, string> = {
  lily: lilyUrl,
  chest: chestUrl,
  crown: crownUrl,
  compass: compassUrl,
  heart: heartUrl,
  coin: coinUrl,
  fire: fireUrl,
  book: bookUrl,
  key: keyUrl,
};

interface PixelIconProps {
  name: PixelIconName;
  /** Размер и отступы задаются классами: `h-6 w-6`, `mt-0.5` и т.п. */
  className?: string;
  style?: CSSProperties;
}

/**
 * Одна пиксельная иконка из набора игры.
 * Декоративная: скрыта от скринридеров, смысл должен быть в тексте рядом.
 */
export function PixelIcon({ name, className, style }: PixelIconProps) {
  return (
    <img
      src={ICON_SOURCES[name]}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`pixelated shrink-0 select-none object-contain ${className ?? ''}`}
      style={style}
    />
  );
}
