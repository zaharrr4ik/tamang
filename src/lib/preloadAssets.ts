/**
 * Фоновая предзагрузка всех растровых ассетов игры.
 *
 * Vite собирает сюда URL каждой картинки из `src/assets` на этапе сборки,
 * поэтому на стартовом экране можно заранее скачать и декодировать их все —
 * карта болота и урок открываются мгновенно с первого раза, без мигания
 * незагруженных текстур.
 */
const assetUrls = import.meta.glob<string>('@/assets/**/*.{png,jpg}', {
  eager: true,
  import: 'default',
});

let preloaded = false;

/**
 * Запускает предзагрузку один раз за сессию.
 * Для каждой картинки создаётся `Image`, которая кэширует байты, а `decode()`
 * заранее готовит текстуру к отрисовке в памяти браузера.
 */
export function preloadGameAssets(): void {
  if (preloaded) {
    return;
  }
  preloaded = true;

  for (const url of Object.values(assetUrls)) {
    const img = new Image();
    img.src = url;
    img.decode().catch(() => {});
  }
}
