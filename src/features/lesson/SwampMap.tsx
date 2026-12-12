import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, PointerEvent as ReactPointerEvent } from 'react';
import { FROG_IDLE_FRAME, getFrogFrameStyle } from '@/components/pet/petSprites';
import bookUrl from '@/assets/icons/book.png';
import chestUrl from '@/assets/icons/chest.png';
import coinUrl from '@/assets/icons/coin.png';
import keyUrl from '@/assets/icons/key.png';
import lilyActiveUrl from '@/assets/icons/lily-active.png';
import lilyDefaultUrl from '@/assets/icons/lily-default.png';
import lilyLockedUrl from '@/assets/icons/lily-locked.png';
import lockUrl from '@/assets/icons/lock.png';
import nodeCoinsUrl from '@/assets/icons/node-coins.png';
import nodeLootUrl from '@/assets/icons/node-loot.png';
import reedsUrl from '@/assets/icons/reeds.png';
import starGrayUrl from '@/assets/icons/star-gray.png';
import starYellowUrl from '@/assets/icons/star-yellow.png';
import swampBgUrl from '@/assets/icons/fn2.png';
import { useLessonStore, usePetStore, useSettingsStore, useUiStore } from '@/store';
import { useTelegram } from '@/lib/telegram/useTelegram';
import { parseLessonsFromJson } from '@/data/lessonJson';
import type { BonusLessonStatus, Lesson, LessonStars } from '@/types';

/** Три звезды над пройденным узлом: заполненные жёлтые и пустые серые. */
function StarRow({ filled }: { filled: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-3 left-1/2 z-10 flex w-max -translate-x-[48%] items-end gap-1"
    >
      {[0, 1, 2].map((index) => (
        <img
          key={index}
          src={index < filled ? starYellowUrl : starGrayUrl}
          alt=""
          className={`h-5 w-5 shrink-0 object-contain ${
            index === 1 ? 'translate-y-0' : 'translate-y-[2.5px]'
          }`}
        />
      ))}
    </div>
  );
}

/** Куда прибить мини-окошко по горизонтали внутри контейнера w-72. */
type NodeAnchorX = 'left' | 'center' | 'right';

/** Выбранный узел карты: данные урока и привязка окошка к кувшинке. */
interface SelectedNode {
  lesson: Lesson;
  anchorX: NodeAnchorX;
  /** Бонусная кувшинка ещё не открыта, пока не пройдена развилка. */
  isPathLocked: boolean;
}

/**
 * Элемент единого вертикального маршрута карты: кувшинка урока или плашка главы.
 * Плашка главы вставляется в общий список, чтобы шаг пути был равномерным.
 */
type RouteItem =
  | { type: 'lesson'; lesson: Lesson; lessonIndex: number }
  | { type: 'chapter'; id: string; title: string };

/** Заголовки глав маршрута: первая — по умолчанию, вторая — перед пятым уроком. */
const CHAPTER_1_TITLE = 'Глава 1: Приветствия';
const CHAPTER_2_TITLE = 'Глава 2: Путешествия';

/** Горизонтальное выравнивание окошка: к левому краю, по центру или к правому. */
const NODE_ANCHOR_CLASS: Record<NodeAnchorX, string> = {
  left: 'left-0',
  center: 'left-1/2 -translate-x-1/2',
  right: 'right-0',
};

/** Плашка награды в мини-окошке — в стиле карточек «Добыча» из LessonSession. */
function PreviewReward({
  icon,
  value,
  iconClassName = 'h-5 w-5',
}: {
  icon: string;
  value: string;
  iconClassName?: string;
}) {
  return (
    <span className="flex items-center gap-1 rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] px-2 py-1.5 font-app text-sm font-bold leading-none">
      <img src={icon} alt="" className={`object-contain ${iconClassName}`} />
      {value}
    </span>
  );
}

/**
 * Мини-окошко-превью урока в стиле карточек LessonSession.
 * Рендерится внутри строки кувшинки (relative z-30) и прибито к её границам,
 * поэтому не обрезается по краям контейнера w-72 и экрана.
 */
function LessonPreviewPopover({
  node,
  isBottomRow,
  stars,
  bonusStatus,
  isUnlocked,
  keys,
  onClose,
  onStart,
}: {
  node: SelectedNode;
  isBottomRow: boolean;
  stars: LessonStars | undefined;
  bonusStatus: BonusLessonStatus | undefined;
  isUnlocked: boolean;
  keys: number;
  onClose: () => void;
  onStart: () => void;
}) {
  const { lesson, anchorX, isPathLocked } = node;
  const kind = lesson.kind ?? 'main';
  const isBonus = kind === 'coins' || kind === 'loot';
  const keyCost = lesson.keyCost ?? 0;
  const needsUnlock = isBonus && !isUnlocked;
  const isRewardReceived = bonusStatus === 'passed';
  // Цена за вход — только у бонусного урока, который ещё не разблокирован.
  const showPrice = keyCost > 0 && !isUnlocked;
  const isStartBlockedByPath = isBonus && isPathLocked;
  const isStartBlockedByKeys = needsUnlock && keys < keyCost;
  const isStartDisabled = isStartBlockedByPath || isStartBlockedByKeys;

  const eyebrow =
    kind === 'coins' ? 'Бонус · Монеты' : kind === 'loot' ? 'Бонус · Сундук' : 'Урок';

  return (
    <div
      role="dialog"
      aria-label={`${lesson.title}: превью урока`}
      className={`absolute z-30 w-64 max-w-[calc(100%-1rem)] ${
        NODE_ANCHOR_CLASS[anchorX]
      } ${
        isBottomRow ? 'bottom-full mb-2' : 'top-full mt-2'
      } rounded-2xl border-4 border-[#141D1C] bg-[#EFE1C6] p-3.5 text-[#141D1C] shadow-[0_6px_0_rgba(20,29,28,0.45)]`}
    >
      <button
        type="button"
        aria-label="Закрыть превью"
        onClick={onClose}
        className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] font-display text-lg font-black leading-none active:translate-y-[1px]"
      >
        ✕
      </button>

      <div className="pr-11">
        <p className="text-[11px] font-semibold uppercase text-[#141D1C]/60">{eyebrow}</p>
        <h3 className="font-app text-base font-bold leading-snug text-[#141D1C]">{lesson.title}</h3>
      </div>

      {/* Награды: за 3 звезды у основного урока либо фиксированные у бонусных. */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {kind === 'main' ? (
          stars === 3 ? (
            <span className="rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] px-2 py-1.5 font-app text-xs font-semibold leading-none text-[#141D1C]/70">
              Все награды собраны
            </span>
          ) : (
            <>
              <PreviewReward icon={bookUrl} value="+15 XP" />
              <PreviewReward icon={coinUrl} value="+3" />
              <PreviewReward icon={keyUrl} value="+2" iconClassName="pixelated h-5 w-7" />
            </>
          )
        ) : isRewardReceived ? (
          <span className="rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] px-2 py-1.5 font-app text-xs font-semibold leading-none text-[#141D1C]/70">
            Награда получена
          </span>
        ) : kind === 'coins' ? (
          <PreviewReward icon={coinUrl} value="+5 монет" />
        ) : (
          <PreviewReward icon={chestUrl} value="+30 XP" />
        )}
      </div>

      {showPrice && (
        <div className="mt-2 flex items-center gap-1.5 rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] px-2 py-1.5 font-app text-sm font-bold leading-none">
          <span>Вход:</span>
          <img src={keyUrl} alt="" className="pixelated h-5 w-7 object-contain" />
          <span>{keyCost}</span>
          <span className="ml-auto text-[11px] font-medium text-[#141D1C]/60">
            у тебя: {keys}
          </span>
        </div>
      )}

      <button
        type="button"
        disabled={isStartDisabled}
        onClick={isStartDisabled ? undefined : onStart}
        className={`mt-2.5 w-full rounded-xl border-2 py-2.5 font-app text-base font-bold transition-transform ${
          isStartDisabled
            ? 'border-[#6E7D78] bg-[#D6D2C4] text-[#57635F]'
            : 'border-[#141D1C] bg-[#8ED462] text-[#141D1C] active:translate-y-[1px]'
        }`}
      >
        {isStartBlockedByPath ? 'Пройди развилку' : isStartBlockedByKeys ? 'Мало ключей' : 'Начать'}
      </button>
    </div>
  );
}

/**
 * X-координата центра узла в контейнере w-72 (288px).
 * Урок-развилка (index === 3) стоит ровно по центру, остальные чередуются змейкой:
 * 104 (влево) — 184 (вправо) — 104 (влево) — 144 (центр) — 104 — 184 — 104 ...
 */
function getNodeX(index: number): 104 | 144 | 184 {
  if (index === 3) {
    return 144;
  }
  const isLeft = index < 3 ? index % 2 === 0 : index % 2 === 0;
  return isLeft ? 104 : 184;
}

/** Ширина контейнера маршрута: w-72 = 288px. */
const MAP_WIDTH_PX = 288;

/**
 * Боковой вынос бонусных кувшинок к краям контейнера (-left-3 / -right-3).
 * Колонка бонуса имеет фиксированную ширину 80px, поэтому её центр смещается
 * на BONUS_EDGE_SHIFT_PX наружу, а подпись остаётся в поле px-4 родителя и
 * не обрезается на мобильной ширине.
 */
const BONUS_EDGE_SHIFT_PX = 12;
const BONUS_LILY_SIZE_PX = 80;
/** Центр левой бонусной кувшинки в координатах контейнера: -12 + 80 / 2 = 28. */
const BONUS_LEFT_CENTER_X = BONUS_LILY_SIZE_PX / 2 - BONUS_EDGE_SHIFT_PX;
/** Центр правой бонусной кувшинки: 288 + 12 - 80 / 2 = 260. */
const BONUS_RIGHT_CENTER_X =
  MAP_WIDTH_PX + BONUS_EDGE_SHIFT_PX - BONUS_LILY_SIZE_PX / 2;

/** Tailwind-смещение узла больше не нужно: позиция задаётся через `left: nodeX`. */
function getNodeAnchorX(nodeX: number): NodeAnchorX {
  if (nodeX < 120) {
    return 'left';
  }
  if (nodeX > 168) {
    return 'right';
  }
  return 'center';
}

/** Telegram ID модераторов: им доступны импорт JSON и режим правки карты. */
const MODERATOR_IDS: readonly number[] = [5122809561];

/**
 * Карта болота: единый вертикальный ритм кувшинок и плашки главы.
 * Все узлы маршрута лежат в плоском списке routeItems и позиционируются
 * абсолютно по накопительным centerY (stepY, у плашки главы — chapterGapY),
 * а путь-<svg> проходит через те же центры.
 */
export function SwampMap() {
  const { user } = useTelegram();
  // Инструменты правки — только модератору; в dev-сборке они доступны всегда.
  const isModerator =
    import.meta.env.DEV || (user !== null && MODERATOR_IDS.includes(user.id));
  const lessons = useLessonStore((state) => state.lessons);
  const completedLessonIds = useLessonStore((state) => state.completedLessonIds);
  const lessonStars = useLessonStore((state) => state.lessonStars);
  const startLesson = useLessonStore((state) => state.startLesson);
  const bonusLessons = useLessonStore((state) => state.bonusLessons);
  const unlockedBonusIds = useLessonStore((state) => state.unlockedBonusIds);
  const bonusLessonStatus = useLessonStore((state) => state.bonusLessonStatus);
  const unlockBonusLesson = useLessonStore((state) => state.unlockBonusLesson);
  const importCustomLessons = useLessonStore((state) => state.importCustomLessons);
  const updateLessonPlacement = useLessonStore((state) => state.updateLessonPlacement);
  const moveLessonToIndex = useLessonStore((state) => state.moveLessonToIndex);
  const removeCustomLesson = useLessonStore((state) => state.removeCustomLesson);
  const customLessons = useLessonStore((state) => state.customLessons);
  const keys = usePetStore((state) => state.keys);
  const animationsEnabled = useSettingsStore((state) => state.animationsEnabled);
  // Узел, для которого открыто мини-окошко-превью; null — окошко закрыто.
  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(null);
  // Режим правки карты: перетаскивание кувшинок по X и настройка позиции на тропе.
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  // Кувшинка, которую сейчас тащат: для неё рисуем подсветку и подпись названия.
  const [draggingLessonId, setDraggingLessonId] = useState<string | null>(null);
  // Правка карты доступна только модератору и только в режиме редактирования.
  const canEdit = isModerator && isEditMode;
  // Активное перетаскивание кувшинки: отличаем drag (> 5px) от тапа.
  const dragRef = useRef<{
    lessonId: string;
    lessonIndex: number;
    startClientX: number;
    startClientY: number;
    startMapX: number;
    moved: boolean;
    pointerId: number;
  } | null>(null);
  // Импорт JSON-уроков: скрытый input, уведомление об успехе и список ошибок.
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  // Контейнер маршрута: по нему считаем Y указателя при вертикальном перетаскивании.
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  // Доступная под шапкой высота карты; из неё считается равномерный шаг по Y.
  const [availableHeight, setAvailableHeight] = useState(600);

  // Первый непройденный урок — текущий. Если все уроки пройдены, findIndex вернёт -1,
  // и activeIndex становится lessons.length: активного узла нет, все узлы пройдены.
  const activeIndex = useMemo(() => {
    const found = lessons.findIndex((lesson) => !completedLessonIds.includes(lesson.id));
    return found === -1 ? lessons.length : found;
  }, [lessons, completedLessonIds]);

  // Название главы в шапке: по умолчанию — глава активного урока.
  const [chapterTitle, setChapterTitle] = useState(() =>
    activeIndex >= 5 ? CHAPTER_2_TITLE : CHAPTER_1_TITLE,
  );
  // Слоты плашек глав: по их позиции относительно шапки понимаем, какая глава на экране.
  const chapterSlotsRef = useRef<Record<string, HTMLDivElement | null>>({});

  // Измеряем доступную высоту области под шапкой карты.
  useLayoutEffect(() => {
    const measure = (): void => {
      const scrollEl = scrollRef.current;
      if (!scrollEl) {
        return;
      }
      const headerHeight = headerRef.current?.getBoundingClientRect().height ?? 0;
      // pt-10 (40px) + pb-8 (32px) у контейнера карты.
      const verticalPadding = 40 + 32;
      setAvailableHeight(Math.max(240, scrollEl.clientHeight - headerHeight - verticalPadding));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (scrollRef.current) {
      observer.observe(scrollRef.current);
    }
    if (headerRef.current) {
      observer.observe(headerRef.current);
    }
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Единый плоский список маршрута: уроки + плашка главы перед lesson-airport (index === 5).
  const routeItems = useMemo<RouteItem[]>(() => {
    const items: RouteItem[] = [];
    lessons.forEach((lesson, lessonIndex) => {
      if (lessonIndex === 5) {
        items.push({ type: 'chapter', id: 'chapter-2', title: CHAPTER_2_TITLE });
      }
      items.push({ type: 'lesson', lesson, lessonIndex });
    });
    return items;
  }, [lessons]);

  // Равномерный шаг по вертикали из доступной высоты карты.
  const rawStep =
    routeItems.length > 1 ? availableHeight / (routeItems.length - 1) : 120;
  const stepY = Math.round(Math.min(220, Math.max(100, rawStep)));
  // Сегменты, прилегающие к плашке главы, короче обычного шага на 28%.
  const chapterGapY = Math.round(stepY * 0.72);

  // Y-координаты центров слотов считаем накопительно: если текущий или предыдущий
  // элемент — плашка главы, прибавляем укороченный chapterGapY, иначе обычный stepY.
  // Эти же значения используем для позиционирования строк, пути и высоты контейнера.
  const nodeCenters = useMemo(() => {
    let y = 40;
    return routeItems.map((item, slotIndex) => {
      if (slotIndex > 0) {
        const prevItem = routeItems[slotIndex - 1];
        const gap =
          item.type === 'chapter' || prevItem.type === 'chapter' ? chapterGapY : stepY;
        y += gap;
      }
      return y;
    });
  }, [routeItems, stepY, chapterGapY]);

  const lastCenterY = nodeCenters[nodeCenters.length - 1] ?? 40;
  // Снизу оставляем такой же запас, как сверху до центра первой кувшинки.
  const totalHeight = lastCenterY + 40;

  // Непрерывный путь через центры всех узлов (кувшинки и плашка главы) + ветки наград.
  const pathD = useMemo(() => {
    const nodes = routeItems
      .map((item, slotIndex) => {
        const x =
          item.type === 'lesson'
            ? typeof item.lesson.mapX === 'number'
              ? item.lesson.mapX
              : getNodeX(item.lessonIndex)
            : 144;
        const y = nodeCenters[slotIndex];
        return `${slotIndex === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');

    const sideBranches: string[] = [];
    routeItems.forEach((item, slotIndex) => {
      if (item.type !== 'lesson') {
        return;
      }
      const hasAttachedBonus = bonusLessons.some(
        (bonus) => bonus.anchorLessonId === item.lesson.id,
      );
      if (hasAttachedBonus) {
        const y = nodeCenters[slotIndex];
        sideBranches.push(`M ${BONUS_LEFT_CENTER_X} ${y} H ${BONUS_RIGHT_CENTER_X}`);
      }
    });

    return sideBranches.length > 0 ? `${nodes} ${sideBranches.join(' ')}` : nodes;
  }, [routeItems, nodeCenters, bonusLessons]);

  const activeNodeRef = useRef<HTMLButtonElement | null>(null);
  // Автоскролл к активной кувшинке выполняется один раз при открытии карты.
  const didAutoScrollRef = useRef(false);

  // Название главы в шапке жёстко привязано к разделителю «Глава 2: Путешествия»:
  // как только его верх доходит до нижней границы шапки (top <= 88) — вторая глава,
  // при прокрутке выше — снова первая.
  const updateChapterTitle = useCallback((): void => {
    const chapterSlot = chapterSlotsRef.current['chapter-2'];
    if (!chapterSlot || lessons.length <= 5) {
      setChapterTitle(activeIndex >= 5 ? CHAPTER_2_TITLE : CHAPTER_1_TITLE);
      return;
    }
    const chapterTop = chapterSlot.getBoundingClientRect().top;
    // На ПК рамка телефона отцентрирована и имеет отступ сверху, поэтому
    // порог шапки считаем от верхней границы самого контейнера карты.
    const containerTop = scrollRef.current?.getBoundingClientRect().top ?? 0;
    setChapterTitle(chapterTop - containerTop <= 88 ? CHAPTER_2_TITLE : CHAPTER_1_TITLE);
  }, [activeIndex, lessons.length]);

  // При открытии карты сразу показываем текущий урок и синхронизируем шапку с разделителем.
  useEffect(() => {
    if (!didAutoScrollRef.current) {
      didAutoScrollRef.current = true;
      activeNodeRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' });
    }
    updateChapterTitle();
  }, [updateChapterTitle]);

  // Смена названия главы при скролле контейнера карты.
  useEffect(() => {
    updateChapterTitle();
    const scrollEl = scrollRef.current;
    scrollEl?.addEventListener('scroll', updateChapterTitle, { passive: true });
    window.addEventListener('resize', updateChapterTitle);
    return () => {
      scrollEl?.removeEventListener('scroll', updateChapterTitle);
      window.removeEventListener('resize', updateChapterTitle);
    };
  }, [updateChapterTitle]);

  /** Запуск урока из мини-окошка: при необходимости сначала докупаем бонусную кувшинку. */
  const handleStartSelected = (): void => {
    if (!selectedNode) {
      return;
    }
    const { lesson, isPathLocked } = selectedNode;
    const kind = lesson.kind ?? 'main';
    const keyCost = lesson.keyCost ?? 0;
    const needsUnlock = kind !== 'main' && !unlockedBonusIds.includes(lesson.id);

    if (isPathLocked) {
      return;
    }
    if (needsUnlock) {
      if (keys < keyCost || !unlockBonusLesson(lesson.id, keyCost)) {
        return;
      }
    }
    setSelectedNode(null);
    startLesson(lesson.id);
  };

  // Успешное уведомление само скрывается, чтобы не заслонять карту.
  useEffect(() => {
    if (importNotice === null) {
      return;
    }
    const timer = window.setTimeout(() => setImportNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [importNotice]);

  /** Читает выбранный JSON-файл: валидирует уроки и сохраняет их в store. */
  const handleFileImport = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    // Сбрасываем input, чтобы повторный выбор того же файла снова срабатывал.
    event.target.value = '';
    if (!file) {
      return;
    }

    try {
      const rawJson = await file.text();
      const result = parseLessonsFromJson(rawJson);
      if (!result.ok) {
        setImportNotice(null);
        setImportErrors(result.errors);
        return;
      }
      importCustomLessons(result.lessons);
      setImportErrors([]);
      setImportNotice(`Загружено уроков: ${result.lessons.length}`);
    } catch {
      setImportNotice(null);
      setImportErrors(['Не удалось прочитать файл. Попробуй выбрать JSON ещё раз.']);
    }
  };

  /** Урок, для которого открыто окошко настройки позиции в режиме правки карты. */
  const editLesson =
    editingLessonId !== null
      ? (lessons.find((lesson) => lesson.id === editingLessonId) ?? null)
      : null;
  const editLessonIndex =
    editLesson !== null ? lessons.findIndex((lesson) => lesson.id === editLesson.id) : -1;
  const editLessonX =
    editLesson !== null
      ? typeof editLesson.mapX === 'number'
        ? editLesson.mapX
        : getNodeX(editLessonIndex)
      : 0;

  /** Скачивает актуальный урок (со всеми полями, включая mapX/afterLessonId) как JSON. */
  const handleDownloadLessonJson = (): void => {
    if (editLesson === null) {
      return;
    }
    const payload = { version: 1, lesson: editLesson };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${editLesson.id}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  /**
   * Порядок на тропе меняет стор `moveLessonToIndex` из useLessonStore:
   * он раскладывает явные `order` для всех уроков, поэтому перестановка
   * детерминирована и не зависит от `afterLessonId`/порядка мержа.
   */

  /** Начало перетаскивания кувшинки: запоминаем стартовую точку и место на тропе. */
  const handleNodePointerDown = (
    event: ReactPointerEvent<HTMLButtonElement>,
    lesson: Lesson,
    nodeX: number,
  ): void => {
    if (!canEdit) {
      return;
    }
    dragRef.current = {
      lessonId: lesson.id,
      lessonIndex: lessons.findIndex((item) => item.id === lesson.id),
      startClientX: event.clientX,
      startClientY: event.clientY,
      startMapX: nodeX,
      moved: false,
      pointerId: event.pointerId,
    };
    setDraggingLessonId(lesson.id);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  /** 2D-drag: по X двигаем кувшинку, по Y — меняем её место на тропе. */
  const handleNodePointerMove = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (!canEdit) {
      return;
    }
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    const deltaX = event.clientX - drag.startClientX;
    const deltaY = event.clientY - drag.startClientY;
    if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
      drag.moved = true;
    }
    if (!drag.moved) {
      return;
    }

    // Горизонталь: mapX пересчитывается с шагом 4px в пределах 36..252.
    const nextX = Math.min(252, Math.max(36, Math.round((drag.startMapX + deltaX) / 4) * 4));
    updateLessonPlacement(drag.lessonId, { mapX: nextX });

    // Вертикаль: ближайший слот урока по Y становится новой позицией на тропе.
    const container = mapContainerRef.current;
    if (!container) {
      return;
    }
    const pointerY = event.clientY - container.getBoundingClientRect().top;
    let targetLessonIndex = drag.lessonIndex;
    let nearestDistance = Number.POSITIVE_INFINITY;
    routeItems.forEach((item, slotIndex) => {
      if (item.type !== 'lesson') {
        return;
      }
      const distance = Math.abs(nodeCenters[slotIndex] - pointerY);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        targetLessonIndex = item.lessonIndex;
      }
    });
    if (targetLessonIndex !== drag.lessonIndex) {
      moveLessonToIndex(drag.lessonId, targetLessonIndex);
      drag.lessonIndex = targetLessonIndex;
    }
  };

  /** Конец drag: обычный тап (сдвиг <= 5px) открывает настройку позиции урока. */
  const handleNodePointerUp = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    setDraggingLessonId(null);
    if (!canEdit) {
      return;
    }
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const wasDrag = drag.moved;
    dragRef.current = null;
    if (!wasDrag) {
      setEditingLessonId(drag.lessonId);
    }
  };

  return (
    <div
      ref={scrollRef}
      className="absolute inset-0 z-50 overflow-y-auto overscroll-contain bg-[#2f6b5c]"
      aria-label="Карта главы"
    >
      <div
        className="relative min-h-full w-full bg-[length:100%_auto] bg-top bg-repeat-y pb-10"
        style={{ backgroundImage: `url(${swampBgUrl})` }}
      >
        {/* Прозрачный оверлей на весь экран: клик по фону закрывает мини-окошко.
            Выбранная строка и окошко лежат выше (z-30). */}
        {selectedNode !== null && (
          <div
            aria-hidden="true"
            className="absolute inset-0 z-20"
            onClick={() => setSelectedNode(null)}
          />
        )}

        {/* Шапка: назад + название главы в пиксельной рамке */}
        <header
          ref={headerRef}
          className="sticky top-0 z-20 flex items-center gap-2 px-3 pb-2 pt-3"
        >
          <button
            type="button"
            aria-label="Назад"
            onClick={() => useUiStore.getState().backToMenu()}
            className="flex h-11 w-11 shrink-0 select-none items-center justify-center rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] pb-1 font-display text-2xl leading-none text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.35)] active:translate-y-[1px]"
          >
            ‹
          </button>
          <h1 className="min-w-0 flex-1 rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] px-3 py-2.5 text-center font-app text-lg font-bold leading-none text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.35)]">
            {chapterTitle}
          </h1>
          {isModerator && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Импортировать уроки из JSON"
                className="flex h-11 shrink-0 select-none items-center justify-center rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] px-3 font-app text-sm font-bold leading-none text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.35)] active:translate-y-[1px]"
              >
                + JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEditMode((value) => !value);
                  setSelectedNode(null);
                  setEditingLessonId(null);
                }}
                aria-pressed={isEditMode}
                aria-label="Режим редактирования карты"
                className={`flex h-11 w-11 shrink-0 select-none items-center justify-center rounded-2xl border-[3px] border-[#141D1C] pb-1 font-display text-xl leading-none text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.35)] active:translate-y-[1px] ${
                  isEditMode ? 'bg-[#8ED462]' : 'bg-[#EFE1C6]'
                }`}
              >
                ✎
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(event) => {
                  void handleFileImport(event);
                }}
              />
            </>
          )}

          {/* Плашки импорта и панели правки — абсолютный слой под шапкой:
              они всплывают поверх карты и не сдвигают кувшинки вниз. */}
          <div className="pointer-events-none absolute inset-x-3 top-full z-30 flex flex-col gap-2 pt-1">
            {importNotice !== null && (
              <div
                role="status"
                className="pointer-events-auto flex items-center gap-2 rounded-2xl border-[3px] border-[#141D1C] bg-[#C8E6A0] px-3 py-2 font-app text-sm font-bold text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.35)]"
              >
                <span aria-hidden="true">✓</span>
                <span className="min-w-0 flex-1">{importNotice}</span>
                <button
                  type="button"
                  aria-label="Скрыть уведомление"
                  onClick={() => setImportNotice(null)}
                  className="shrink-0 font-display text-base leading-none"
                >
                  ✕
                </button>
              </div>
            )}

            {importErrors.length > 0 && (
              <div
                role="alert"
                className="pointer-events-auto rounded-2xl border-[3px] border-[#141D1C] bg-[#F7D9D2] px-3 py-2 font-app text-[13px] font-semibold leading-snug text-[#8C2D27] shadow-[0_3px_0_rgba(20,29,28,0.35)]"
              >
                <div className="flex items-start gap-2">
                  <span className="min-w-0 flex-1 font-bold">
                    JSON не загружен: исправь ошибки и попробуй снова.
                  </span>
                  <button
                    type="button"
                    aria-label="Закрыть список ошибок"
                    onClick={() => setImportErrors([])}
                    className="shrink-0 font-display text-base leading-none text-[#141D1C]"
                  >
                    ✕
                  </button>
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  {importErrors.map((error, index) => (
                    <li key={`${index}-${error}`}>{error}</li>
                  ))}
                </ul>
              </div>
            )}

            {isModerator && editLesson !== null && (
              <div className="pointer-events-auto rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] px-3 py-2.5 font-app text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.35)]">
                <div className="flex items-center gap-2">
                  <h2 className="min-w-0 flex-1 truncate text-sm font-bold">{editLesson.title}</h2>
                  <button
                    type="button"
                    aria-label="Закрыть настройку урока"
                    onClick={() => setEditingLessonId(null)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] font-display text-base leading-none active:translate-y-[1px]"
                  >
                    ✕
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase leading-none text-[#141D1C]/60">
                    Позиция на тропе
                  </span>
                  {/* Перемещение по тропе на одну позицию: те же правила afterLessonId, что и у drag. */}
                  <button
                    type="button"
                    disabled={editLessonIndex <= 0}
                    onClick={() => moveLessonToIndex(editLesson.id, editLessonIndex - 1)}
                    className={`rounded-xl border-2 border-[#141D1C] px-2.5 py-1.5 font-app text-xs font-bold leading-none active:translate-y-[1px] ${
                      editLessonIndex <= 0
                        ? 'bg-[#D6D2C4] text-[#57635F]'
                        : 'bg-[#8ED462] text-[#141D1C]'
                    }`}
                  >
                    ▲ Выше
                  </button>
                  <button
                    type="button"
                    disabled={editLessonIndex >= lessons.length - 1}
                    onClick={() => moveLessonToIndex(editLesson.id, editLessonIndex + 1)}
                    className={`rounded-xl border-2 border-[#141D1C] px-2.5 py-1.5 font-app text-xs font-bold leading-none active:translate-y-[1px] ${
                      editLessonIndex >= lessons.length - 1
                        ? 'bg-[#D6D2C4] text-[#57635F]'
                        : 'bg-[#8ED462] text-[#141D1C]'
                    }`}
                  >
                    ▼ Ниже
                  </button>
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <span className="rounded-xl border-2 border-[#141D1C] bg-[#F7EEDB] px-2 py-1.5 font-app text-xs font-bold leading-none">
                    X: {editLessonX}px
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadLessonJson}
                    className="ml-auto rounded-xl border-2 border-[#141D1C] bg-[#8ED462] px-3 py-1.5 font-app text-sm font-bold leading-none text-[#141D1C] active:translate-y-[1px]"
                  >
                    Скачать JSON
                  </button>
                  {customLessons.some((item) => item.id === editLesson.id) && (
                    <button
                      type="button"
                      onClick={() => {
                        removeCustomLesson(editLesson.id);
                        setEditingLessonId(null);
                      }}
                      className="rounded-xl border-2 border-[#141D1C] bg-[#F29E93] px-3 py-1.5 font-app text-sm font-bold leading-none text-[#141D1C] active:translate-y-[1px]"
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Карта: узлы в контейнере фиксированной ширины, чтобы путь не разъезжался на экранах */}
        <div className="relative mx-auto w-full max-w-[420px] px-4 pb-8 pt-10">
          {/* Болотные декорации по краям карты */}
          <img
            src={reedsUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 left-0 z-0 h-28 w-auto opacity-90"
          />
          <img
            src={reedsUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 right-0 z-0 h-24 w-auto -scale-x-100 opacity-90"
          />

          <div
            ref={mapContainerRef}
            className="relative mx-auto w-72"
            style={{ height: totalHeight }}
          >
            {/* Белая пунктирная змейка через центры всех узлов + ветка наград у 3-го урока */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full"
            >
              <path
                d={pathD}
                fill="none"
                stroke="#141D1C"
                strokeWidth="4"
                strokeDasharray="6,6"
                strokeLinecap="round"
              />
            </svg>

            {routeItems.map((item, slotIndex) => {
              // Плашка главы: горизонтальный чёрный пунктир по всей ширине контейнера,
              // непрозрачная плашка в стиле карточек урока перекрывает и вертикальный путь.
              if (item.type === 'chapter') {
                return (
                  <div
                    key={item.id}
                    ref={(el) => {
                      chapterSlotsRef.current[item.id] = el;
                    }}
                    className="absolute inset-x-0 z-10 flex h-20 w-full items-center"
                    style={{ top: nodeCenters[slotIndex] - 40 }}
                  >
                    <div className="h-0.5 flex-1 border-t-2 border-dashed border-[#141D1C]/60" />
                    <span className="relative z-10 whitespace-nowrap rounded-2xl border-[3px] border-[#141D1C] bg-[#EFE1C6] px-4 py-2 font-app text-sm font-bold leading-none text-[#141D1C] shadow-[0_3px_0_rgba(20,29,28,0.35)]">
                      {item.title}
                    </span>
                    <div className="h-0.5 flex-1 border-t-2 border-dashed border-[#141D1C]/60" />
                  </div>
                );
              }

              const { lesson, lessonIndex } = item;
              // X-координата центра кувшинки: сохранённая mapX либо змейка по умолчанию.
              const nodeX =
                typeof lesson.mapX === 'number' ? lesson.mapX : getNodeX(lessonIndex);
              const isCompleted = lessonIndex < activeIndex;
              const isActive = lessonIndex === activeIndex;
              const isLocked = lessonIndex > activeIndex;
              // В режиме правки доступны все кувшинки, включая заблокированные.
              const isClickable = canEdit || lessonIndex <= activeIndex;
              // Подсветка узла, который тащат или настраивают: чтобы не терять его среди соседей.
              const isDraggingLesson = draggingLessonId === lesson.id;
              const isEditingLesson = editingLessonId === lesson.id;
              const attachedBonuses = bonusLessons.filter(
                (bonus) => bonus.anchorLessonId === lesson.id,
              );
              // Мини-окошко открыто для этого урока или одной из его бонусных кувшинок.
              const isSelectedHere =
                selectedNode !== null &&
                (selectedNode.lesson.id === lesson.id ||
                  attachedBonuses.some((bonus) => bonus.id === selectedNode.lesson.id));

              return (
                <div
                  key={lesson.id}
                  className={`absolute inset-x-0 flex h-20 items-center justify-center ${
                    isSelectedHere || isDraggingLesson || isEditingLesson ? 'z-30' : 'z-10'
                  }`}
                  style={{ top: nodeCenters[slotIndex] - 40 }}
                >
                  {/* Боковые бонусные кувшинки, привязанные к этому уроку:
                      монеты — слева, лут — справа. */}
                  {attachedBonuses.map((bonus) => {
                    const isCoins = bonus.kind === 'coins';
                    const isBranchCleared = completedLessonIds.includes(lesson.id);
                    const isBonusPassed = bonusLessonStatus[bonus.id] === 'passed';

                    return (
                      <div
                        key={bonus.id}
                        className={`absolute top-1/2 z-10 flex w-20 -translate-y-1/2 flex-col items-center ${
                          isCoins ? '-left-3' : '-right-3'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedNode({
                              lesson: bonus,
                              anchorX: isCoins ? 'left' : 'right',
                              isPathLocked: !isBranchCleared,
                            })
                          }
                          aria-label={`${bonus.title}: открыть превью урока`}
                          className={`relative flex flex-col items-center ${
                            !isBranchCleared ? 'opacity-60' : ''
                          }`}
                        >
                          {/* Бейдж результата: ✕ провалено. У пройденной бонусной
                              кувшинки над спрайтом висит стандартная строка звёзд. */}
                          {bonusLessonStatus[bonus.id] === 'failed' && (
                            <span className="pointer-events-none absolute -top-4 left-1/2 z-20 flex h-9 min-w-9 -translate-x-1/2 items-center justify-center rounded-md border-2 border-[#141D1C] bg-[#F29E93] px-1 font-display text-lg font-black leading-none text-[#8C2D27]">
                              ✕
                            </span>
                          )}

                          <span className="relative block h-20 w-20">
                            {/* Пройденный бонус: стандартная строка звёзд над кувшинкой,
                                как у пройденных основных уроков. */}
                            {isBonusPassed && <StarRow filled={3} />}
                            <img
                              src={
                                isBonusPassed
                                  ? lilyDefaultUrl
                                  : isCoins
                                    ? nodeCoinsUrl
                                    : nodeLootUrl
                              }
                              alt=""
                              aria-hidden="true"
                              className={
                                isBonusPassed
                                  ? 'pixelated h-24 w-24 max-w-none -translate-x-2 -translate-y-2 object-contain'
                                  : 'h-20 w-20 object-contain'
                              }
                            />
                            {!isBranchCleared && (
                              <img
                                src={lockUrl}
                                alt=""
                                className="absolute left-1/2 top-1/2 h-10 w-auto -translate-x-1/2 -translate-y-1/2"
                              />
                            )}
                          </span>

                          {/* Подпись под кувшинкой — компактная плашка крем-брюле в стиле урока.
                              Плашка видна всегда, в том числе после прохождения бонуса. */}
                          <span className="relative z-10 -mt-1.5 whitespace-nowrap rounded-lg border-2 border-[#141D1C] bg-[#EFE1C6] px-2 py-0.5 font-app text-[11px] font-bold leading-none text-[#141D1C] shadow-[0_2px_0_rgba(20,29,28,0.3)]">
                            {isCoins ? '+МОНЕТЫ' : '+ЛУТ'}
                          </span>
                        </button>
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    ref={
                      isActive ||
                      (activeIndex === lessons.length && lessonIndex === lessons.length - 1)
                        ? activeNodeRef
                        : undefined
                    }
                    disabled={!isClickable}
                    onPointerDown={
                      canEdit
                        ? (event) => handleNodePointerDown(event, lesson, nodeX)
                        : undefined
                    }
                    onPointerMove={canEdit ? handleNodePointerMove : undefined}
                    onPointerUp={canEdit ? handleNodePointerUp : undefined}
                    onPointerCancel={canEdit ? handleNodePointerUp : undefined}
                    onClick={
                      isClickable && !canEdit
                        ? () =>
                            setSelectedNode({
                              lesson,
                              anchorX: getNodeAnchorX(nodeX),
                              isPathLocked: false,
                            })
                        : undefined
                    }
                    aria-label={
                      isCompleted
                        ? `${lesson.title}: пройден`
                        : isActive
                          ? `${lesson.title}: текущий урок`
                          : `${lesson.title}: урок заблокирован`
                    }
                    style={{ left: nodeX, touchAction: canEdit ? 'none' : undefined }}
                    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 shrink-0 ${
                      isActive ? 'h-24 w-24' : 'h-20 w-20'
                    } ${isClickable ? 'cursor-pointer' : ''} ${
                      isDraggingLesson || isEditingLesson
                        ? 'rounded-full ring-4 ring-[#8ED462]'
                        : ''
                    }`}
                  >
                    {/* Пройденный урок: кувшинка и столько звёзд, сколько заработано. */}
                    {isCompleted && (
                      <>
                        <StarRow filled={lessonStars[lesson.id] ?? 0} />
                        <img
                          src={lilyDefaultUrl}
                          alt=""
                          className="pixelated relative z-0 h-24 w-24 max-w-none -translate-x-2 -translate-y-2 object-contain"
                        />
                      </>
                    )}

                    {/* Текущий урок: активная кувшинка, лягушка строго по центру */}
                    {isActive && (
                      <>
                        <img
                          src={lilyActiveUrl}
                          alt=""
                          className="h-24 w-24 object-contain"
                        />
                        {/* Лягушка — готовый спрайт питомца: масштаб 3.5 (98×56 px).
                            На увеличенной активной кувшинке сидит выше и покачивается
                            при включённых анимациях. */}
                        <div className="pointer-events-none absolute inset-0 flex -translate-y-6 items-center justify-center">
                          <div
                            aria-hidden="true"
                            className={`sprite-frame pixelated ${
                              animationsEnabled ? 'animate-pixel-bob' : ''
                            }`}
                            style={getFrogFrameStyle('idle', FROG_IDLE_FRAME, 3.5)}
                          />
                        </div>
                      </>
                    )}

                    {/* Заблокированный урок: закрытая кувшинка и замок по центру */}
                    {isLocked && (
                      <>
                        <img src={lilyLockedUrl} alt="" className="h-20 w-20 object-contain" />
                        <img
                          src={lockUrl}
                          alt=""
                          className="absolute left-1/2 top-1/2 h-12 w-auto -translate-x-1/2 -translate-y-1/2"
                        />
                      </>
                    )}

                    {/* Порядковый номер урока — виден на всех состояниях кувшинки. */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 left-1/2 z-20 min-w-[28px] -translate-x-1/2 whitespace-nowrap rounded-[10px] border-2 border-[#141D1C] bg-[#EFE1C6] px-2.5 py-[3px] text-center font-app text-xs font-extrabold leading-none text-[#141D1C] shadow-[0_2px_0_rgba(20,29,28,0.3)]"
                    >
                      {lessonIndex + 1}
                    </span>

                    {/* В режиме правки под номером видно название: при перетаскивании
                        кувшинки не сливаются и понятно, какой урок куда встал. */}
                    {canEdit && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-full left-1/2 z-20 mt-0.5 max-w-[120px] -translate-x-1/2 truncate rounded-md border border-[#141D1C] bg-[#F7EEDB]/95 px-1.5 py-0.5 font-app text-[10px] font-bold leading-none text-[#141D1C]"
                      >
                        {lesson.title}
                      </span>
                    )}
                  </button>

                  {/* Мини-окошко-превью: открывается по клику на основную кувшинку
                      или на одну из её боковых (coins / loot). */}
                  {isSelectedHere && selectedNode !== null && (
                    <LessonPreviewPopover
                      node={selectedNode}
                      isBottomRow={slotIndex >= routeItems.length - 2}
                      stars={lessonStars[selectedNode.lesson.id]}
                      bonusStatus={bonusLessonStatus[selectedNode.lesson.id]}
                      isUnlocked={unlockedBonusIds.includes(selectedNode.lesson.id)}
                      keys={keys}
                      onClose={() => setSelectedNode(null)}
                      onStart={handleStartSelected}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
