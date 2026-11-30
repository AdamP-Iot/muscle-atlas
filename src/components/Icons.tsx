type P = { size?: number };
const base = (size = 18) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.65,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
});

export const SunIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" />
  </svg>
);
export const MoonIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M20.5 13a8.5 8.5 0 0 1-9.4-9.5 9 9 0 1 0 9.4 9.5Z" />
  </svg>
);
export const SearchIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m20 20-4.2-4.2" />
  </svg>
);
export const CloseIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const ArrowIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M5 12h14m-5-5 5 5-5 5" />
  </svg>
);
export const BackIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M19 12H5m5 5-5-5 5-5" />
  </svg>
);
export const PlayIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <rect x="2.5" y="5" width="19" height="14" rx="3" />
    <path d="m10 9 5 3-5 3Z" fill="currentColor" />
  </svg>
);
export const ChartIcon = ({ size }: P) => (
  <svg {...base(size)}>
    <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />
  </svg>
);
