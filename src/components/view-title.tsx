"use client";

import { useEffect, useRef } from "react";

let hasShownFirstView = false;

export const markFirstViewShown = () => {
  hasShownFirstView = true;
};

export const focusViewTitle = () => document.querySelector<HTMLElement>("main h1")?.focus();

export function ViewTitle({ children, className = "view-title" }: { children: React.ReactNode; className?: string }) {
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (hasShownFirstView) title.current?.focus({ preventScroll: true });
  }, []);

  return (
    <h1 className={`display ${className}`} ref={title} tabIndex={-1}>
      {children}
    </h1>
  );
}
