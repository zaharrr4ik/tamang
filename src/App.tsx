import { TelegramProvider } from '@/lib/telegram';
import { RootScreen } from '@/components/RootScreen';

/**
 * Корень приложения.
 * TelegramProvider поднимает Telegram-окружение и тему, RootScreen
 * переключает экраны (старт с яйцом -> главный экран с питомцем).
 */
export default function App() {
  return (
    <TelegramProvider>
      <div className="flex h-full w-full items-center justify-center overflow-hidden bg-[#141D1C] sm:p-4">
        <div
          data-app-shell
          className="app-viewport relative h-full w-full overflow-hidden bg-app-bg text-app-text sm:h-[min(860px,calc(100dvh-2rem))] sm:w-[412px] sm:rounded-[32px] sm:border-[4px] sm:border-[#2F6B5C] sm:shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        >
          <RootScreen />
        </div>
      </div>
    </TelegramProvider>
  );
}
