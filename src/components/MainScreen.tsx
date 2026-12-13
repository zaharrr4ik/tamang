import { useUiStore } from '@/store';
import { getBottomTab } from '@/modules/registry';
import { PetHalf } from './pet/PetHalf';
import { BottomHalf } from './BottomHalf';
import { BottomNav } from './BottomNav';

export function MainScreen() {
  const tab = useUiStore((s) => s.bottomTab);
  const { Component } = getBottomTab(tab);
  const market = tab === 'shop' || tab === 'wardrobe';
  return (
    <div className="flex h-full flex-col overflow-hidden bg-app-bg text-app-text">
      {market ? (
        <>
          <Component />
          <BottomNav />
        </>
      ) : (
        <>
          {tab === 'menu' && <PetHalf />}
          <BottomHalf />
        </>
      )}
    </div>
  );
}
