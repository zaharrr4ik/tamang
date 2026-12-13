import songSheet from '@/assets/pet/song.png';
import danceSheet from '@/assets/pet/dance.png';
import sleepSheet from '@/assets/pet/sleep.png';
import thinkSheet from '@/assets/pet/think.png';
import shockSheet from '@/assets/pet/shock.png';
import loveSheet from '@/assets/pet/love.png';
import type { CSSProperties } from 'react';
import idleSheetUrl from '@/assets/pet/idle.png';
import jumpSheetUrl from '@/assets/pet/jump.png';
import fallSheetUrl from '@/assets/pet/fall.png';
import landSheetUrl from '@/assets/pet/land.png';
import turnSheetUrl from '@/assets/pet/turn.png';

/** Единый размер кадра во всех спрайт-листах питомца, исходных пикселей. */
export const SPRITE_FRAME_SIZE = 64;

/** Имена спрайт-листов питомца. */
export type FrogSheetName = Emotion | 'jump' | 'fall' | 'land' | 'turn';

interface FrogSheet {
  /** URL спрайт-листа (импорт Vite). */
  url: string;
  /** Ширина одного кадра, исходных пикселей. */
  frameWidth: number;
  /** Высота одного кадра, исходных пикселей. */
  frameHeight: number;
  /** Кадров в строке. */
  columns: number;
  /** Строк в листе. */
  rows: number;
  /** Всего кадров (кадры идут row-major). */
  frameCount: number;
}

function strip(url: string): FrogSheet {
  return { url, frameWidth: 64, frameHeight: 64, columns: 4, rows: 1, frameCount: 4 };
}
export const FROG_SHEETS: Record<FrogSheetName, FrogSheet> = {
  song: strip(songSheet),
  dance: strip(danceSheet),
  sleep: strip(sleepSheet),
  think: strip(thinkSheet),
  shock: strip(shockSheet),
  love: strip(loveSheet),
  idle: {
    url: idleSheetUrl,
    frameWidth: SPRITE_FRAME_SIZE,
    frameHeight: SPRITE_FRAME_SIZE,
    columns: 2,
    rows: 2,
    frameCount: 4,
  },
  jump: {
    url: jumpSheetUrl,
    frameWidth: SPRITE_FRAME_SIZE,
    frameHeight: SPRITE_FRAME_SIZE,
    columns: 1,
    rows: 1,
    frameCount: 1,
  },
  fall: {
    url: fallSheetUrl,
    frameWidth: SPRITE_FRAME_SIZE,
    frameHeight: SPRITE_FRAME_SIZE,
    columns: 1,
    rows: 1,
    frameCount: 1,
  },
  land: {
    url: landSheetUrl,
    frameWidth: SPRITE_FRAME_SIZE,
    frameHeight: SPRITE_FRAME_SIZE,
    columns: 2,
    rows: 1,
    frameCount: 2,
  },
  turn: {
    url: turnSheetUrl,
    frameWidth: SPRITE_FRAME_SIZE,
    frameHeight: SPRITE_FRAME_SIZE,
    columns: 1,
    rows: 1,
    frameCount: 1,
  },
};

/**
 * Обрезка прозрачных полей кадра.
 *
 * Все кадры лягушки укладываются в область x=18..46, y=24..40 исходного кадра
 * (idle/jump/fall/turn/land). Нижняя граница обрезки (y=40) — линия лап, поэтому
 * низ DOM-элемента спрайта всегда совпадает с верхней кромкой пола.
 */
export const FROG_CROP = {
  x: 18,
  y: 24,
  width: 28,
  height: 16,
} as const;

/**
 * Фиксированный idle-кадр: надутый живот без «дыхания».
 *
 * В листе idle кадры 1/2/3 попиксельно одинаковы (надутый живот), кадр 0 — сдутый.
 * Любое переключение между ними — это мигание корпуса на 5 fps, поэтому везде,
 * где раньше крутился idle-цикл (idle/walk/turning/held), показываем только кадр 1.
 */
export const FROG_IDLE_FRAME = 1;

/** Масштаб спрайта: целое число, чтобы пиксели остались жёсткими. */
export const FROG_SCALE = 6;

/** Размер DOM-элемента спрайта на экране (168×96 при масштабе 6). */
export const FROG_DISPLAY_WIDTH = FROG_CROP.width * FROG_SCALE;
export const FROG_DISPLAY_HEIGHT = FROG_CROP.height * FROG_SCALE;

/**
 * CSS одного кадра: лист масштабируется целиком через background-size,
 * а background-position сдвигает его так, чтобы в элементе оказалась
 * обрезка нужного кадра (все кадры во всех листах — 64×64 исходных пикселя).
 */
export function getFrogFrameStyle(
  sheetName: FrogSheetName,
  frame: number,
  scale: number = FROG_SCALE,
): CSSProperties {
  const sheet = FROG_SHEETS[sheetName];
  const lastFrame = sheet.frameCount - 1;
  const safeFrame = Number.isFinite(frame)
    ? Math.min(lastFrame, Math.max(0, Math.round(frame)))
    : 0;
  const column = safeFrame % sheet.columns;
  const row = Math.floor(safeFrame / sheet.columns);
  const offsetX = (column * sheet.frameWidth + FROG_CROP.x) * scale;
  const offsetY = (row * sheet.frameHeight + FROG_CROP.y) * scale;

  return {
    width: `${FROG_CROP.width * scale}px`,
    height: `${FROG_CROP.height * scale}px`,
    backgroundImage: `url("${sheet.url}")`,
    backgroundSize: `${sheet.frameWidth * sheet.columns * scale}px ${
      sheet.frameHeight * sheet.rows * scale
    }px`,
    backgroundPosition: `-${offsetX}px -${offsetY}px`,
  };
}

export const emotions = {
  idle: { title: 'Покой', effect: '', speed: 0 },
  song: { title: 'Песенка', effect: 'note', speed: 820 },
  shock: { title: 'Ой!', effect: 'drop', speed: 900 },
  think: { title: 'Любопытство', effect: 'question', speed: 2100 },
  love: { title: 'Смущение', effect: 'heart', speed: 1350 },
  sleep: { title: 'Зевок', effect: 'sleep', speed: 2800 },
  dance: { title: 'Победа', effect: 'star', speed: 640 },
} as const;
export type Emotion = keyof typeof emotions;
export const movement = {
  none: ['', 'Без движения'],
  bob: ['animate-pixel-bob', 'Дыхание'],
  hop: ['animate-scene-hop', 'Прыжки'],
  float: ['animate-scene-float', 'Парение'],
  wiggle: ['animate-scene-wiggle', 'Наклоны'],
} as const;
