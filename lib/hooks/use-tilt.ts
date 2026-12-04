"use client";

import { useCallback, useRef, type PointerEvent } from "react";

const MAX_DEG = 7;

export function useTilt<T extends HTMLElement>() {
  const rect = useRef<DOMRect | null>(null);
  const frame = useRef<number | null>(null);
  const active = useRef(false);

  const onPointerEnter = useCallback((e: PointerEvent<T>) => {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    active.current = true;
    rect.current = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setAttribute("data-tilting", "");
  }, []);

  const onPointerMove = useCallback((e: PointerEvent<T>) => {
    if (!active.current || !rect.current) return;
    const el = e.currentTarget;
    const r = rect.current;
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--ry", `${((x - 0.5) * 2 * MAX_DEG).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${((0.5 - y) * 2 * MAX_DEG).toFixed(2)}deg`);
      el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    });
  }, []);

  const onPointerLeave = useCallback((e: PointerEvent<T>) => {
    if (!active.current) return;
    active.current = false;
    rect.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    const el = e.currentTarget;
    el.removeAttribute("data-tilting");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }, []);

  return { onPointerEnter, onPointerMove, onPointerLeave };
}
