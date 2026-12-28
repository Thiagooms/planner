const ICONS = {
  arch: <path d="M5 21V11a7 7 0 0 1 14 0v10zM12 4v17M5 13h14"/>,
  book: <path d="M6 3h12v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.5 3v18M12 8h3"/>,
  today: (
    <>
      <circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>
    </>
  ),
  week: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11M15 9v11"/>
    </>
  ),
  month: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7.500 13h1M11.500 13h1M15.500 13h1M7.500 16.500h1M11.500 16.500h1"/>
    </>
  ),
  study: <path d="M12 6.500C10 5 7.500 4.500 4 4.500v13.500c3.500 0 6 .500 8 2 2-1.500 4.500-2 8-2V4.500c-3.500 0-6 .500-8 2zM12 6.500V20"/>,
  people: (
    <>
      <circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.6 2.6-6 6-6s6 2.4 6 6M15.5 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14.6c2.1.8 3.5 2.8 3.5 5.4"/>
    </>
  ),
  courses: <path d="M5 4h4v16H5zM9 4h4v16H9zM13.500 5l3.800-1 3.700 15-3.800 1z"/>,
  exam: <path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h6M9 16h4"/>,
  tomorrow: <path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v5M9 7l3-3 3 3"/>,
  todo: <path d="m4 7 1.6 1.6L8.5 5.500M4 16.500l1.600 1.600 2.900-3.100M12 7h8M12 16.500h8"/>,
  note: <path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8.500 8.500h7M8.500 12h4"/>,
  push: <path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  more: <path d="M4 7h16M4 12h16M4 17h10"/>,
  collapse: <path d="m12 6-6 6 6 6M19 6l-6 6 6 6"/>,
  repeat: <path d="M5 11V9.500A3.500 3.500 0 0 1 8.500 6H19M16 3l3 3-3 3M19 13v1.500a3.500 3.500 0 0 1-3.500 3.500H5M8 21l-3-3 3-3"/>,
  single: (
    <>
      <circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/>
    </>
  ),
  check: <path d="m5 12.500 4.500 4.500L19 7.500"/>,
  absent: (
    <>
      <circle cx="10" cy="8" r="3.500"/><path d="M4 20c0-3.600 2.600-6 6-6 1.200 0 2.300.300 3.200.800M16 15l5 5M21 15l-5 5"/>
    </>
  ),
  cancel: (
    <>
      <circle cx="12" cy="12" r="8.500"/><path d="M6 6l12 12"/>
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>
    </>
  ),
  undo: <path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H9"/>,
  warning: <path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.300v.100"/>,
  settings: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>
    </>
  ),
};

export type IconName = keyof typeof ICONS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}
