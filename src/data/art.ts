// Stable names in saved lessons, never Vite's build-specific URLs.
const assets = import.meta.glob<string>(
  [
    '../assets/swamp/*.png',
    '../assets/icons/*.png',
    '!../assets/icons/less.png',
    '!../assets/icons/fn2.png',
  ],
  { eager: true, import: 'default' },
);
export const stickers = Object.fromEntries(
  Object.entries(assets).map(([path, url]) => [path.split('/').pop()!.slice(0, -4), url]),
);
export function art(src: string): string {
  return Object.prototype.hasOwnProperty.call(stickers, src) ? stickers[src] : src;
}
