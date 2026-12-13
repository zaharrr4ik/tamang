import { usePetStore } from '@/store';
import { art } from '@/data/art';
import { shopItems } from '@/data/shopItems';
import type { FrogSpriteState } from './FrogSprite';

// Crop-local anchors in source pixels: crown X/Y, eye X/Y, neckline X/Y.
function anchors({ sheet, frame }: FrogSpriteState) {
  switch (sheet) {
    case 'jump':
      return [9, 2, 6, 5, 9, 9];
    case 'turn':
      return [14, 4, 13, 7, 14, 11];
    case 'fall':
      return [11, 4, 8, 7, 12, 10];
    case 'land':
      return frame ? [10, 5, 7, 8, 11, 11] : [9, 7, 6, 10, 11, 12];
    default:
      return [11, 4, 8, 7, 12, 10];
  }
}
export function PetOutfitSlot({
  sprite,
  scale,
  outfit,
}: {
  sprite: FrogSpriteState;
  scale: number;
  outfit?: string[];
}) {
  const equipped = usePetStore((s) => s.equippedItemIds);
  const [hx, hy, ex, ey, nx, ny] = anchors(sprite);
  return (
    <>
      {shopItems
        .filter((item) => (outfit ?? equipped).includes(item.id))
        .map(({ id, slot }) => {
          const size =
            slot === 'eyes'
              ? [10, 4]
              : id === 'item-mushroom'
                ? [15, 9]
                : id === 'item-bow'
                  ? [10, 5]
                  : id === 'item-hat'
                    ? [13, 8]
                    : slot === 'head'
                      ? [13, 7]
                      : [16, 6];
          const [width, height] = size;
          const x =
            slot === 'head'
              ? hx - Math.floor(width / 2)
              : slot === 'eyes'
                ? ex - 3
                : nx - width / 2;
          const y = slot === 'head' ? hy - height + 1 : slot === 'eyes' ? ey - 1 : ny;
          return (
            <img
              key={id}
              alt=""
              data-item={id}
              className="pixelated absolute max-w-none"
              draggable={false}
              src={art(id.slice(5))}
              style={{
                left: x * scale,
                top: y * scale,
                width: width * scale,
                height: (slot === 'neck' ? Math.min(16 - y, height) : height) * scale,
              }}
            />
          );
        })}
    </>
  );
}
