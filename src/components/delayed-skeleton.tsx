"use client";

import { useEffect, useState } from "react";

const DELAY_MS = 300;

export function DelayedSkeleton({ label }: { label: string }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status">
      {isVisible && (
        <div className="panel message">
          <div className="skeleton w-full" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p>{label}</p>
        </div>
      )}
    </div>
  );
}
