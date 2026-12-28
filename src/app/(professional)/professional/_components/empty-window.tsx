export function EmptyWindow() {
  return (
    <svg className="message-art" viewBox="0 0 120 90" aria-hidden="true">
      <path
        d="M20 86V44a18 18 0 0 1 36 0v42zM64 86V44a18 18 0 0 1 36 0v42z"
        fill="var(--scene-window-dark)"
        stroke="var(--scene-window-frame)"
        strokeWidth="3"
      />
      <path
        d="M38 26v60M82 26v60M20 56h36M64 56h36M12 87h96"
        fill="none"
        stroke="var(--scene-window-frame)"
        strokeWidth="3"
      />
    </svg>
  );
}
