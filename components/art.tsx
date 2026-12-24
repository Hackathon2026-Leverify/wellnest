import type { Category } from "@/lib/types";

/** Small drawn emblems, one per category. Used on cards, stamps and memory cards. */
const SHAPES: Record<string, React.ReactNode> = {
  physical: <><path d="M10 44c10-2 14-10 14-20" stroke="#17402f" strokeWidth="3" fill="none" strokeLinecap="round" /><path d="M24 24c-9-1-13-7-12-15 9 0 14 5 12 15ZM24 28c7 1 13-2 15-9-8-3-14 1-15 9ZM20 38c6 3 12 2 16-4-6-5-13-3-16 4Z" fill="#2f7d4f" /></>,
  mental: <><path d="M6 33c6-5 10-5 16 0s10 5 20 0" stroke="#5b93c9" strokeWidth="3.5" fill="none" strokeLinecap="round" /><path d="M10 41c5-4 9-4 14 0s9 4 15 0" stroke="#2f5f8c" strokeWidth="3.5" fill="none" strokeLinecap="round" /><circle cx="24" cy="16" r="8" fill="#e3b778" /></>,
  brain: <><path d="M24 8c9 0 14 6 14 14H10c0-8 5-14 14-14Z" fill="#a8613a" /><path d="M13 24h22c0 9-5 17-11 17S13 33 13 24Z" fill="#e3b778" /><path d="M24 8V4" stroke="#17402f" strokeWidth="3" strokeLinecap="round" /><path d="M16 17h16M19 12.500h10" stroke="#7d4425" strokeWidth="2" strokeLinecap="round" /></>,
  nature: <><path d="M24 5 36 22h-6l8 12H10l8-12h-6Z" fill="#2f7d4f" /><path d="M24 34v9" stroke="#7d4425" strokeWidth="4" strokeLinecap="round" /></>,
  connection: <><path d="M8 26c0-7 4-11 8-11s8 4 8 11v11H8Z" fill="#5b93c9" /><path d="M24 28c0-6 4-10 8-10s8 4 8 10v9H24Z" fill="#e3b778" /><circle cx="16" cy="10" r="5" fill="#2f5f8c" /><circle cx="32" cy="13" r="4.500" fill="#a8613a" /></>,
  development: <><path d="M24 14c-5-4-11-5-17-4v27c6-1 12 0 17 4 5-4 11-5 17-4V10c-6-1-12 0-17 4Z" fill="#fff" stroke="#17402f" strokeWidth="2.500" strokeLinejoin="round" /><path d="M24 14v27" stroke="#17402f" strokeWidth="2.500" /><path d="M30 20c4-1 6 1 6 5-4 1-6-1-6-5Z" fill="#2f7d4f" /></>,
  digital: <><rect x="13" y="6" width="22" height="36" rx="5" fill="#2f5f8c" /><path d="M29 17a7 7 0 1 0 0 12 6 6 0 0 1 0-12Z" fill="#f3dfc3" /></>,
  acorn: <><path d="M12 20h24c0 11-6 21-12 21S12 31 12 20Z" fill="#e3b778" /><path d="M9 20c0-7 7-11 15-11s15 4 15 11Z" fill="#7d4425" /></>,
  mushroom: <><path d="M6 25C6 14 14 8 24 8s18 6 18 17Z" fill="#a8613a" /><path d="M19 25h10l2 15H17Z" fill="#f3dfc3" stroke="#7d4425" strokeWidth="1.500" /><circle cx="17" cy="17" r="2.500" fill="#fff" /><circle cx="28" cy="14" r="3" fill="#fff" /></>,
  bird: <><path d="M8 27c0-9 7-15 16-14 8 1 11 6 11 11 0 8-7 13-15 13-7 0-12-4-12-10Z" fill="#5b93c9" /><path d="m35 21 8 3-8 3ZM8 27l-4 9 9-3Z" fill="#17402f" /><circle cx="29" cy="20" r="2" fill="#17402f" /></>,
  sun: <><circle cx="24" cy="24" r="9" fill="#e3b778" /><path d="M24 5v5M24 38v5M5 24h5M38 24h5M11 11l3 3M34 34l3 3M37 11l-3 3M14 34l-3 3" stroke="#a8613a" strokeWidth="3" strokeLinecap="round" /></>,
  rain: <><path d="M13 28a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1 0 13Z" fill="#5b93c9" /><path d="m16 34-2 6M25 34l-2 6M34 34l-2 6" stroke="#2f5f8c" strokeWidth="3" strokeLinecap="round" /></>,
  snail: <><path d="M6 38h30c5 0 6-5 6-12" stroke="#a8613a" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="22" cy="24" r="12" fill="#e3b778" /><path d="M22 24a4 4 0 1 1-4 4M22 18a8 8 0 0 0-8 8" stroke="#7d4425" strokeWidth="2.500" fill="none" strokeLinecap="round" /></>,
};
export const ART_KEYS = Object.keys(SHAPES);

export const Art = ({ name, size = 48 }: { name: Category | string; size?: number }) => (
  <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className="shrink-0">{SHAPES[name] ?? SHAPES.nature}</svg>
);

/** Layered hills used as a scene, not a gradient. */
export const Hills = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 800 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" className={className}>
    <rect width="800" height="220" fill="#dfeaf3" />
    <circle cx="640" cy="66" r="34" fill="#f3dfc3" />
    <path d="M0 130c90-50 170-52 260-14s170 34 270-8 190-30 270 4v108H0Z" fill="#a9c6da" />
    <path d="M0 164c110-46 190-30 290-2s220 10 310-18 150-12 200 0v76H0Z" fill="#8fb98b" />
    <path d="M0 192c140-34 260-14 400-4s280-18 400-6v38H0Z" fill="#2f7d4f" />
    {[70, 104, 560, 700, 736].map((x, i) => (
      <g key={x} transform={`translate(${x} ${i < 2 ? 142 : 138}) scale(${i % 2 ? 0.8 : 1.1})`}>
        <path d="M0-36 13-12H7l9 18h-32l9-18h-6Z" fill="#17402f" /><path d="M0 6v10" stroke="#7d4425" strokeWidth="4" />
      </g>
    ))}
  </svg>
);
