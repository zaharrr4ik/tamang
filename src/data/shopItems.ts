import type { ShopItem } from '@/types';

export const shopItems: ShopItem[] = [
  {
    id: 'item-mushroom',
    title: 'Мухомор',
    description: 'Под дождём не размокает!',
    price: 35,
    slot: 'head',
  },
  {
    id: 'item-glasses',
    title: 'Очки',
    description: 'Вижу даже мелкий шрифт.',
    price: 80,
    slot: 'eyes',
  },
  { id: 'item-bow', title: 'Бант', description: 'К балу у старой ивы.', price: 18, slot: 'neck' },
  {
    id: 'item-crown',
    title: 'Корона',
    description: 'Владыке семи прудов!',
    price: 120,
    slot: 'head',
  },
  {
    id: 'item-sweater',
    title: 'Свитер',
    description: 'Из мягкого речного мха.',
    price: 90,
    slot: 'neck',
  },
  {
    id: 'item-hat',
    title: 'Цилиндр',
    description: 'Тут прячется луна.',
    price: 30,
    slot: 'head',
    ownedByDefault: true,
  },
  {
    id: 'item-scarf',
    title: 'Шарфик',
    description: 'На случай тумана.',
    price: 40,
    slot: 'neck',
    ownedByDefault: true,
  },
];
export const starterIds = shopItems.filter((i) => i.ownedByDefault).map((i) => i.id);
export function findItem(id: string) {
  return shopItems.find((i) => i.id === id);
}
export function tryOn(ids: string[], id: string): string[] {
  const item = findItem(id);
  return item ? [...ids.filter((other) => findItem(other)?.slot !== item.slot), id] : ids;
}
