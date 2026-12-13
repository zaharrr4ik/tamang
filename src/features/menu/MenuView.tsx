import { useUiFeedback } from '@/components/hooks/useUiFeedback';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelIcon } from '@/components/ui/PixelIcon';
import { getPetRank } from '@/data/petConfig';
import { usePetStore, useUiStore } from '@/store';

/**
 * Главное меню нижней зоны: тёмная игровая панель по макету primer.png.
 * Сверху — текущий ранг лягушки по XP и запас ключиков,
 * снизу — большая CTA «На болото», открывающая урок.
 * Панель занимает всю зону и не скроллится.
 */
export function MenuView() {
  const totalXp = usePetStore((state) => state.totalXp);
  const keys = usePetStore((state) => state.keys);
  const openTab = useUiStore((state) => state.openTab);
  const { playSound, vibrate } = useUiFeedback();

  const rank = getPetRank(totalXp);

  const handleLesson = (): void => {
    playSound('tap');
    vibrate('light');
    openTab('lesson');
  };

  return (
    <div className="flex menu-panel shrink-0 grow flex-col justify-around gap-2 bg-app-panel p-3">
      <div className="flex items-center gap-2">
        <PixelIcon name="crown" className="h-9 w-9 shrink-0" />

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-display text-[14px] uppercase leading-none text-app-panel-text">
            Ранг
          </span>
          <span className="font-display text-[clamp(14px,4.5cqw,19px)] uppercase leading-none text-app-panel-text">
            {rank}
          </span>
        </div>

        <div
          role="img"
          aria-label={`Ключики: ${keys}`}
          className="pixel-plate flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center gap-0.5 bg-app-panel-deep p-1"
        >
          <PixelIcon name="key" className="h-8 w-12 self-center" />
          <span className="font-display text-[15px] leading-none text-app-panel-text">
            x{keys}
          </span>
        </div>
      </div>

      <PixelButton
        tone="green"
        onClick={handleLesson}
        className="max-h-[132px] min-h-[58px] w-full flex-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-app-panel-text"
      >
        <PixelIcon name="book" className="h-10 w-10" />
        <span className="font-display text-[clamp(18px,6cqw,24px)] uppercase tracking-wide">На болото</span>
      </PixelButton>
    </div>
  );
}
