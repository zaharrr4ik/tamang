import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";

import {
  getLessonDictionaryRevision,
  tokenizeTranslatableText,
} from "@/data/dictionary";
import type { TextToken } from "@/data/dictionary";

export interface TranslatableTextProps {
  text: string;
  className?: string;
  disabled?: boolean;
  onTokenTap?: (token: TextToken) => void;
}

interface ActiveToken {
  token: TextToken;
  anchor: HTMLElement;
  clickY: number;
}

interface PopoverCoords {
  left: number;
  bottom: number;
  arrow: number;
}

/**
 * Текст с нажимаемыми словами/фразами и плашкой перевода.
 * Визуально не отличается от обычного текста — без подсветки и подчёркиваний.
 */
export function TranslatableText({
  text,
  className,
  disabled = false,
  onTokenTap,
}: TranslatableTextProps) {
  const tokens = useMemo(
    () => tokenizeTranslatableText(text),
    // Версия словаря меняется при старте урока — пересобираем токены с новыми переводами.
    [text, getLessonDictionaryRevision()],
  );
  const [active, setActive] = useState<ActiveToken | null>(null);
  const [coords, setCoords] = useState<PopoverCoords | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const close = useCallback(() => {
    setActive(null);
    setCoords(null);
  }, []);

  const handleTokenClick = (token: TextToken, event: MouseEvent<HTMLSpanElement>) => {
    if (disabled || token.isSpace) return;

    onTokenTap?.(token);

    if (!token.translation) return;

    if (active && active.token.id === token.id) {
      close();
      return;
    }

    setActive({ token, anchor: event.currentTarget, clickY: event.clientY });
  };

  useLayoutEffect(() => {
    if (!active) {
      setCoords(null);
      return;
    }

    const popover = popoverRef.current;
    if (!popover) return;

    // Поповер ограничиваем рамкой телефона ([data-app-shell]), а не окном:
    // на широком экране рамка отцентрирована и уже вьюпорта.
    const shellRect = active.anchor.closest('[data-app-shell]')?.getBoundingClientRect();
    const boundsLeft = shellRect ? shellRect.left : 0;
    const boundsRight = shellRect ? shellRect.right : window.innerWidth;
    const availableWidth = boundsRight - boundsLeft;
    const maxWidth = Math.min(448, availableWidth - 24);
    popover.style.maxWidth = `${maxWidth}px`;

    const popoverWidth = Math.min(popover.getBoundingClientRect().width, maxWidth);
    const halfWidth = popoverWidth / 2;
    const rects = Array.from(active.anchor.getClientRects());
    const anchorRect =
      rects.find(
        (rect) => active.clickY >= rect.top - 4 && active.clickY <= rect.bottom + 4,
      ) ??
      rects[0] ??
      active.anchor.getBoundingClientRect();
    const desiredCenter = anchorRect.left + anchorRect.width / 2;

    const minCenter = boundsLeft + 12 + halfWidth;
    const maxCenter = Math.max(minCenter, boundsRight - 12 - halfWidth);
    const center = Math.min(Math.max(desiredCenter, minCenter), maxCenter);

    const arrowLimit = Math.max(0, halfWidth - 16);
    const arrow = Math.min(
      Math.max(desiredCenter - center, -arrowLimit),
      arrowLimit,
    );

    setCoords({
      left: center,
      bottom: window.innerHeight - anchorRect.top + 8,
      arrow,
    });
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (popoverRef.current && popoverRef.current.contains(target)) return;
      if (active.anchor.contains(target)) return;
      close();
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown, true);
    };
  }, [active, close]);

  useEffect(() => {
    if (!active) return;

    const handleDismiss = () => close();

    window.addEventListener("resize", handleDismiss);
    window.addEventListener("scroll", handleDismiss, true);
    window.addEventListener("translatable-dismiss", handleDismiss);
    document.addEventListener("translatable-dismiss", handleDismiss);

    return () => {
      window.removeEventListener("resize", handleDismiss);
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("translatable-dismiss", handleDismiss);
      document.removeEventListener("translatable-dismiss", handleDismiss);
    };
  }, [active, close]);

  return (
    <span className={className}>
      {tokens.map((token) => {
        if (token.isSpace) {
          return <span key={token.id}>{token.text}</span>;
        }

        const isSelected = active?.token.id === token.id;
        const isTranslatable = Boolean(token.translation);

        return (
          <span
            key={token.id}
            className={
              isTranslatable
                ? `cursor-pointer font-extrabold${
                    isSelected
                      ? " rounded-md bg-[#DCEBC7] px-[3px] -mx-[3px] py-[2px] box-decoration-clone"
                      : ""
                  }`
                : undefined
            }
            style={
              isTranslatable
                ? isSelected
                  ? {
                      outline: "1.5px dashed rgba(20, 29, 28, 0.75)",
                      outlineOffset: "0px",
                      // Вертикальный отступ задаёт py-[2px]: рамка не липнет к буквам.
                    }
                  : {
                      // Пунктир рисуем градиентом: не добавляет рамки и не влияет на размеры.
                      backgroundImage:
                        "repeating-linear-gradient(to right, rgba(20, 29, 28, 0.35) 0 3px, transparent 3px 7px)",
                      backgroundPosition: "0 100%",
                      backgroundSize: "100% 2px",
                      backgroundRepeat: "no-repeat",
                      paddingBottom: "2px",
                    }
                : undefined
            }
            onClick={(event) => handleTokenClick(token, event)}
          >
            {token.text}
          </span>
        );
      })}

      {active && active.token.translation
        ? createPortal(
            <div
              ref={popoverRef}
              role="tooltip"
              className="fixed z-[120] max-w-md rounded-2xl border-[3px] border-[#141D1C] bg-[#F7EEDB] px-3.5 py-2 font-app text-[17px] font-bold leading-snug text-[#141D1C] shadow-[0_4px_0_rgba(20,29,28,0.28)]"
              style={{
                left: coords ? coords.left : 0,
                bottom: coords ? coords.bottom : 0,
                maxWidth: "min(28rem, calc(100vw - 24px))",
                transform: "translateX(-50%)",
                visibility: coords ? "visible" : "hidden",
              }}
            >
              <span className="block whitespace-pre-wrap">{active.token.translation}</span>
              <span
                aria-hidden="true"
                className="absolute -bottom-1.5 h-3 w-3 border-b-[3px] border-r-[3px] border-[#141D1C] bg-[#F7EEDB]"
                style={{
                  left: `calc(50% + ${coords ? coords.arrow : 0}px)`,
                  transform: "translateX(-50%) rotate(45deg)",
                }}
              />
            </div>,
            document.body,
          )
        : null}
    </span>
  );
}

export default TranslatableText;
