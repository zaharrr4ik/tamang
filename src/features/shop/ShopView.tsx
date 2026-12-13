import { useState } from 'react';
import { usePetStore, useSettingsStore } from '@/store';
import { useUiFeedback } from '@/components/hooks/useUiFeedback';
import { FrogSprite } from '@/components/pet/FrogSprite';
import { art } from '@/data/art';
import { shopItems, tryOn } from '@/data/shopItems';
import './shop.css';

export function ShopView() {
  return <NightMarket />;
}
export function NightMarket({ wardrobe = false }: { wardrobe?: boolean }) {
  const {
    coins,
    ownedItemIds: owned,
    equippedItemIds: worn,
    buyItem,
    equipItem,
    unequipItem,
  } = usePetStore();
  const motion = useSettingsStore((s) => s.animationsEnabled);
  const { playSound, vibrate } = useUiFeedback();
  const items = shopItems.filter((i) => !wardrobe || owned.includes(i.id));
  const [pick, select] = useState<string>();
  const [reply, say] = useState('');
  const [sale, setSale] = useState(0);
  const item = items.find((i) => i.id === pick);
  const have = item && owned.includes(item.id);
  const on = item && worn.includes(item.id);
  const short = item && !have ? item.price - coins : 0;
  function act() {
    if (!item) return;
    if (!have) {
      if (!buyItem(item.id)) return;
      say('По лапам! Вещь в гардеробе.');
      setSale((n) => n + 1);
      playSound('purchase');
      vibrate('success');
      return;
    }
    if (on) {
      unequipItem(item.id);
      select(undefined);
      say('Спрячу до следующей луны.');
    } else {
      equipItem(item.id);
      say('Тебе к лицу, ква!');
    }
    playSound('tap');
    vibrate('light');
  }
  return (
    <section className={`market ${motion ? 'lit' : ''}`}>
      <header>
        <h1>{wardrobe ? 'Гардероб' : 'Лавка у топи'}</h1>
        <strong>
          <img className="pixelated" src={art('coin')} alt="Монеты" width="25" />
          {coins}
        </strong>
      </header>
      <div className="counter">
        <img key={sale} className="vendor pixelated" src={art('merchant')} alt="Жаба-торговец" />
        <div className="speech" aria-live="polite">
          {reply ||
            item?.description ||
            (wardrobe ? 'Что наденем сегодня?' : 'Примеряй! Монеты беру только за покупку.')}
        </div>
        <div className="mirror">
          <FrogSprite
            key={`${pick}-${reply}`}
            scale={4}
            outfit={item ? tryOn(worn, item.id) : worn}
            emotion={reply ? (on ? 'love' : 'dance') : item ? 'think' : 'idle'}
          />
        </div>
        <img src={art('lantern')} className="lamp pixelated" alt="" />
      </div>
      <div className="shelves">
        {items.map((i) => (
          <button
            key={i.id}
            aria-pressed={pick === i.id}
            onClick={() => {
              select(pick === i.id ? undefined : i.id);
              say('');
              playSound('tap');
            }}
          >
            <img className="pixelated" alt="" src={art(i.id.slice(5))} />
            <span>{i.title}</span>
            <small>
              {worn.includes(i.id) ? 'Надето' : owned.includes(i.id) ? 'Моё' : `${i.price} мон.`}
            </small>
          </button>
        ))}
      </div>
      <footer>
        {item ? (
          <>
            <button
              onClick={() => {
                select(undefined);
                say('');
              }}
              className="pixel-btn-sm bg-app-card"
            >
              Отмена
            </button>
            <button
              className="pixel-btn-sm grow bg-app-accent disabled:bg-[#F29E93]"
              onClick={act}
              disabled={short > 0}
            >
              {on
                ? 'Снять'
                : have
                  ? 'Надеть'
                  : short > 0
                    ? `Не хватает ${short}`
                    : `Купить за ${item.price}`}
            </button>
          </>
        ) : (
          <span>{wardrobe ? `Надето ${worn.length} из 3` : 'Выбери вещь для примерки'}</span>
        )}
      </footer>
    </section>
  );
}
