import React from 'react';

export interface KitchenIconProps {
  className?: string;
  strokeWidth?: number;
}

const baseProps = (className: string, strokeWidth: number) => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  className,
  'aria-hidden': true as const,
});

/* ── Proteins & Animal Silhouettes ───────────────────────────────────────── */

export const PigIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M5 13c0-3.3 2.7-6 6.5-6h3c2.5 0 4.5 1.7 5 4H21a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-1.3c-.4 1.1-1.2 2-2.2 2.5V20h-2v-2H9v2H7v-2.7C5.8 16.4 5 14.8 5 13Z" />
    <path d="M16 7l1.5-2.5L19 7" />
    <path d="M5 12c-1.4-.2-2.5-.9-2.5-2 0-.8.6-1.3 1.2-1.3.7 0 1 .6.8 1.2" />
    <circle cx="17.5" cy="11.2" r="0.55" fill="currentColor" stroke="none" />
  </svg>
);

export const ChickenIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M15 6.5a2.5 2.5 0 0 1 4.5 1.5l1.5 1-1.5 1c-.2 2.8-1.5 5-4 6.2V20h-2v-3h-2v3H9.5v-3.2C6.8 16.2 5 14 5 11.2c0-1.5.5-2.8 1.4-3.7l1.6 2c1.6-1 3.8-1.5 5.6-1.5.5-.8 1-1.2 1.4-1.5Z" />
    <path d="M15.8 5.2c0-1 .7-1.7 1.4-1.7.5 0 .9.3 1.1.7.5-.2 1.1.2 1.1.8" />
    <circle cx="17.4" cy="8.3" r="0.5" fill="currentColor" stroke="none" />
  </svg>
);

export const CowIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M5 10.5C5 8.6 6.6 7 8.5 7H15l1.8-1.8c.4-.4 1-.6 1.6-.4l2.1.7c.6.2 1 .8 1 1.4v2.6c0 1.4-1.1 2.5-2.5 2.5h-1v8h-2v-4.5h-6.5V20h-2v-5.2C6.1 14.3 5 12.6 5 10.5Z" />
    <path d="M16.5 5.3c-.3-1.1-.1-2 .7-2.6" />
    <path d="M5 10c-1.1.5-1.8 1.7-1.8 3.2 0 .8.2 1.5.5 2" />
    <path d="M11 15.5c.3 1.2 1 1.8 2 1.8s1.6-.6 1.9-1.8" />
    <circle cx="18.5" cy="8.2" r="0.5" fill="currentColor" stroke="none" />
  </svg>
);

export const FishIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M6.5 12c2.5-4 6.5-5.5 11.5-4 1.5.5 2.8 1.8 3.5 4-.7 2.2-2 3.5-3.5 4-5 1.5-9 0-11.5-4Z" />
    <path d="M6.5 12 2.5 8.5v7L6.5 12Z" />
    <path d="M15.5 8.5c-.8 2.2-.8 4.8 0 7" />
    <circle cx="18" cy="11.2" r="0.55" fill="currentColor" stroke="none" />
  </svg>
);

export const ShellfishIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 19c-4.8 0-8.5-3.4-8.5-7.8C3.5 7 7.3 4.5 12 4.5S20.5 7 20.5 11.2C20.5 15.6 16.8 19 12 19Z" />
    <path d="M9.5 19h5" />
    <path d="M12 4.5V19" />
    <path d="M7.5 6.3 12 19" />
    <path d="M16.5 6.3 12 19" />
  </svg>
);

export const EggsIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M9.5 19.5c-2.6 0-4.5-2-4.5-5 0-3.8 2.2-8.5 4.5-8.5s4.5 4.7 4.5 8.5c0 3-1.9 5-4.5 5Z" />
    <path d="M14 9c.8-1.8 1.9-3 3-3 2 0 3.8 3.9 3.8 7 0 2.6-1.5 4.2-3.8 4.2-.8 0-1.5-.2-2.1-.6" />
  </svg>
);

/* ── Dairy ───────────────────────────────────────────────────────────────── */

export const CheeseIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M3 10.5 14.5 4.5C18 6 20.5 8 21 10.5v7a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-7Z" />
    <path d="M3 10.5h18" />
    <circle cx="8.5" cy="14.5" r="1.4" />
    <circle cx="14.5" cy="15.8" r="1" />
    <circle cx="17.2" cy="13.2" r="0.75" />
  </svg>
);

export const MilkIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M9 3h6" />
    <path d="M10 3v3.5L7.5 10v9.5A1.5 1.5 0 0 0 9 21h6a1.5 1.5 0 0 0 1.5-1.5V10L14 6.5V3" />
    <path d="M7.5 13.5c1.5-.7 3-.7 4.5 0s3 .7 4.5 0" />
  </svg>
);

export const ButterIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M2.5 17.5h19" />
    <path d="M4.5 17.5l1 2h13l1-2" />
    <path d="M5 17.5v-5.5L8.5 9.5h8.5l2 2.5v5.5" />
    <path d="M5 12h14" />
    <path d="M13 12v5.5" />
    <path d="M15.5 9.5 13 12" />
  </svg>
);

/* ── Produce, Fruits & Aromatics ─────────────────────────────────────────── */

export const TomatoIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 7.5c-4.5 0-7.5 2.7-7.5 6.5 0 3.5 3.1 6.2 7.5 6.2s7.5-2.7 7.5-6.2c0-3.8-3-6.5-7.5-6.5Z" />
    <path d="M12 7.5V4.5" />
    <path d="M12 7.5c-1.3-1.4-3-1.7-4.2-1.2 1.2 1.1 2.2 1.7 4.2 1.2Z" />
    <path d="M12 7.5c1.3-1.4 3-1.7 4.2-1.2-1.2 1.1-2.2 1.7-4.2 1.2Z" />
  </svg>
);

export const OnionIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 4.5v2.5c3.5 1.2 6.5 4.2 6.5 7.7 0 3.1-2.9 5.3-6.5 5.3s-6.5-2.2-6.5-5.3c0-3.5 3-6.5 6.5-7.7" />
    <path d="M12 7c-2.2 1.8-3.3 4.5-3.3 7.5 0 2.3 1.2 4.4 3.3 5.5" />
    <path d="M12 7c2.2 1.8 3.3 4.5 3.3 7.5 0 2.3-1.2 4.4-3.3 5.5" />
    <path d="M10.5 3.5 12 4.8l1.5-1.3" />
  </svg>
);

export const GarlicIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 4v3.2c2.8 1.2 6 3.5 6 7.3 0 2.8-2.4 4.8-6 4.8s-6-2-6-4.8c0-3.8 3.2-6.1 6-7.3" />
    <path d="M12 7.2c-1.5 2-2.2 4.6-2.2 7.3 0 2 .8 3.7 2.2 4.8" />
    <path d="M12 7.2c1.5 2 2.2 4.6 2.2 7.3 0 2-.8 3.7-2.2 4.8" />
    <path d="M10.5 20.5h3" />
  </svg>
);

export const PotatoIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M5.2 15.5c-1.5-2.6-.7-6.4 2.4-8.4 3.1-2 7.8-2.3 10.6-.2 2.4 1.8 2.6 5.5.4 8.2-2.2 2.7-6.6 3.8-10.2 2.8-1.4-.4-2.5-1.2-3.2-2.4Z" />
    <circle cx="9.5" cy="11" r="0.55" fill="currentColor" stroke="none" />
    <circle cx="14.5" cy="10" r="0.55" fill="currentColor" stroke="none" />
    <circle cx="12.5" cy="14" r="0.55" fill="currentColor" stroke="none" />
  </svg>
);

export const CarrotIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M14.5 9.5c2.2 2.2 1.2 4.8-1.5 7.5L5.5 20l3-7.5c2.7-2.7 5.3-3.7 6-3Z" />
    <path d="M14.5 9.5 19 5" />
    <path d="M15.5 8.5c-.5-1.8 0-3.3 1.2-4.5" />
    <path d="M15.5 8.5c1.8.5 3.3 0 4.5-1.2" />
    <path d="m10 13 2 2" />
    <path d="m8 15.8 1.6 1.6" />
  </svg>
);

export const CeleryIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M9.5 20V9.5c0-1.5-.8-2.8-2-3.5" />
    <path d="M12 20V8" />
    <path d="M14.5 20V9.5c0-1.5.8-2.8 2-3.5" />
    <path d="M9.5 20h5" />
    <path d="M12 8c-1.5-.5-2.5-1.7-2.5-3.2 1.6 0 2.5 1 2.5 3.2Z" />
    <path d="M12 8c1.5-.5 2.5-1.7 2.5-3.2-1.6 0-2.5 1-2.5 3.2Z" />
  </svg>
);

export const CornIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 4c2.4 0 3.8 2.8 3.8 7.5 0 2.5-.5 4.8-1.3 6.5h-5c-.8-1.7-1.3-4-1.3-6.5C8.2 6.8 9.6 4 12 4Z" />
    <path d="M8.5 18c-2-1.5-3.3-4.2-3.5-7.5 1.7.8 3 2.5 3.5 4.5" />
    <path d="M15.5 18c2-1.5 3.3-4.2 3.5-7.5-1.7.8-3 2.5-3.5 4.5" />
    <path d="M9 9h6" />
    <path d="M8.8 12.5h6.4" />
  </svg>
);

export const GreensIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M5 19c2-7 6-12 14-14-1.5 8-6.5 13-14 14Z" />
    <path d="M5 19 15 9" />
    <path d="M11 13V9.5" />
    <path d="M11 13h3.5" />
  </svg>
);

export const MushroomIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M4.5 12.5C4.5 8 7.8 5 12 5s7.5 3 7.5 7.5h-15Z" />
    <path d="M9.5 12.5v4.5a2.5 2.5 0 0 0 5 0v-4.5" />
  </svg>
);

export const PepperIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 7.5c-1.8-1-4.5-.5-5.5 1.8-1 2.2-.5 6.8 1.5 9.2 1.2 1.4 3 1.2 4 .5 1 .7 2.8.9 4-.5 2-2.4 2.5-7 1.5-9.2-1-2.3-3.7-2.8-5.5-1.8Z" />
    <path d="M12 7.5c0-1.8.8-3 2-3.5" />
  </svg>
);

export const LemonIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M5.5 18.5c-1.8-1.8-1.2-6 2.5-9.8s8-4.3 9.8-2.5l1.2-1.2c.4.8.4 1.6 0 2.4 1.8 1.8 1.2 6-2.5 9.8s-8 4.3-9.8 2.5l-1.2 1.2c-.4-.8-.4-1.6 0-2.4Z" />
    <path d="M10 10.5c1.5-1 3.3-1.3 4.5-.8" />
  </svg>
);

export const AppleIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 7.5c-2.2-1.5-6-.6-6.8 2.8-.9 3.6 1 8.5 4 9.5 1.2.4 2 .1 2.8-.4.8.5 1.6.8 2.8.4 3-1 4.9-5.9 4-9.5-.8-3.4-4.6-4.3-6.8-2.8Z" />
    <path d="M12 7.5c0-1.8.8-3 2-3.5" />
    <path d="M12 6.8c-1.4-1.5-3-1.8-4.2-1.3.8 1.3 2.2 1.8 4.2 1.3Z" />
  </svg>
);

export const BerryIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <circle cx="8.5" cy="15.5" r="3.5" />
    <circle cx="15.5" cy="15.5" r="3.5" />
    <path d="M9.2 12.2C9.8 8.8 11.4 6 14 4.5" />
    <path d="M15.2 12C14.8 9 14.5 6.8 14 4.5" />
    <path d="M14 4.5c2 0 3.8 1 4.5 2.5-1.8.5-3.4-.2-4.5-2.5Z" />
  </svg>
);

export const HerbIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 20V7" />
    <path d="M12 7c0-2.5 2.5-4 5-4 0 2.5-1.5 4-5 4Z" />
    <path d="M12 11c0-2.5-2.8-4-5.5-4 0 2.6 1.8 4 5.5 4Z" />
    <path d="M12 15c0-2.4 2.6-3.8 5.2-3.8 0 2.5-1.6 3.8-5.2 3.8Z" />
  </svg>
);

/* ── Pantry, Grains, Sweets & Liquids ────────────────────────────────────── */

export const FlourIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M8.5 6.5 7 3.5h10l-1.5 3" />
    <path d="M8.5 6.5h7l2.5 4.2V18.5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7.8l2.5-4.2Z" />
    <path d="M12 11v5.5" />
    <path d="M10 12.5 12 14l2-1.5" />
    <path d="M10 15 12 16.5 14 15" />
  </svg>
);

export const BreadIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M3.5 14.5c0-4.2 3.8-7.5 8.5-7.5s8.5 3.3 8.5 7.5v2a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-2Z" />
    <path d="m8.5 9 1.5 3" />
    <path d="m12 8.2 1.5 3.3" />
    <path d="m15.5 9 1.2 2.8" />
  </svg>
);

export const RiceBowlIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M4 13h16a8 8 0 0 1-16 0Z" />
    <path d="M8.5 21h7" />
    <path d="M6.5 13c.8-2.8 3-4.5 5.5-4.5s4.7 1.7 5.5 4.5" />
    <circle cx="10" cy="11" r="0.45" fill="currentColor" stroke="none" />
    <circle cx="14" cy="11" r="0.45" fill="currentColor" stroke="none" />
    <circle cx="12" cy="10" r="0.45" fill="currentColor" stroke="none" />
  </svg>
);

export const BeansIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M9.5 15.5c-2.8 0-4.5-2-4.5-4.6 0-3.2 2.7-6.4 5.5-6.4 1.6 0 2.6 1 2.4 2.4-.2 1.5-1.7 1.8-1.7 3.1 0 1.2 1.5 1.7 1.5 3.1 0 1.5-1.3 2.4-3.2 2.4Z" />
    <path d="M15.5 19.5c-2.6 0-4.2-1.8-4.2-4.1 0-2.9 2.4-5.9 5-5.9 1.5 0 2.4.9 2.2 2.2-.2 1.4-1.5 1.6-1.5 2.8 0 1.1 1.4 1.5 1.4 2.8 0 1.4-1.2 2.2-2.9 2.2Z" />
  </svg>
);

export const SugarIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <rect x="4.5" y="11" width="7" height="7" rx="1.2" />
    <rect x="12.5" y="11" width="7" height="7" rx="1.2" />
    <rect x="8.5" y="4.5" width="7" height="6.5" rx="1.2" />
  </svg>
);

export const OilIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M10.5 3h3v3.5l3 4.5v7.5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2V11l3-4.5V3Z" />
    <path d="M12 13c1.2 1.5 1.8 2.6 1.8 3.5a1.8 1.8 0 0 1-3.6 0c0-.9.6-2 1.8-3.5Z" />
  </svg>
);

export const WineIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M8 3.5h8l-.8 5.5a3.3 3.3 0 0 1-6.4 0L8 3.5Z" />
    <path d="M12 12.2V20" />
    <path d="M8.5 20h7" />
    <path d="M8.6 7.5h6.8" />
  </svg>
);

export const SaltIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M8.5 7.5a3.5 3.5 0 0 1 7 0" />
    <path d="M8 7.5h8l1.2 11a1.5 1.5 0 0 1-1.5 1.5H8.3a1.5 1.5 0 0 1-1.5-1.5L8 7.5Z" />
    <path d="M8.5 11.5h7" />
    <circle cx="10.5" cy="5.5" r="0.4" fill="currentColor" stroke="none" />
    <circle cx="13.5" cy="5.5" r="0.4" fill="currentColor" stroke="none" />
  </svg>
);

export const WaterDropIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 3.5C9 8 6 11 6 14.5a6 6 0 0 0 12 0C18 11 15 8 12 3.5Z" />
    <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
  </svg>
);

/* ── Cooking Method & Step Action Icons ──────────────────────────────────── */

export const PrepKnifeIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M4 19 15.5 7.5c1.6-1.6 3.5-2 4.5-1-1 3.5-3.5 6.5-6.5 9.5l-2-2" />
    <path d="m7.5 15.5 2 2" />
    <path d="M3.5 20.5h17" />
  </svg>
);

export const MixBowlIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M4 12h16a8 8 0 0 1-16 0Z" />
    <path d="M8.5 20h7" />
    <path d="m14.5 12 4.5-7" />
  </svg>
);

export const SimmerPotIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-7Z" />
    <path d="M2.5 12H4" />
    <path d="M20 12h1.5" />
    <path d="M9 6.5c0-1 .8-1.5.8-2.5" />
    <path d="M12 6.5c0-1 .8-1.5.8-2.5" />
    <path d="M15 6.5c0-1 .8-1.5.8-2.5" />
  </svg>
);

export const FrySkilletIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M3.5 13h12.5v2a3 3 0 0 1-3 3H6.5a3 3 0 0 1-3-3v-2Z" />
    <path d="M16 14h5.5" />
    <path d="M7.5 9.5c0-1 .7-1.4.7-2.2" />
    <path d="M11.5 9.5c0-1 .7-1.4.7-2.2" />
  </svg>
);

export const OvenBakeIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <rect x="3.5" y="4" width="17" height="16" rx="2" />
    <path d="M3.5 8.5h17" />
    <rect x="6.5" y="11" width="11" height="6" rx="1" />
    <circle cx="7.5" cy="6.25" r="0.55" fill="currentColor" stroke="none" />
    <circle cx="12" cy="6.25" r="0.55" fill="currentColor" stroke="none" />
    <circle cx="16.5" cy="6.25" r="0.55" fill="currentColor" stroke="none" />
  </svg>
);

export const ChillIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M12 3v18" />
    <path d="M3 12h18" />
    <path d="m5.6 5.6 12.8 12.8" />
    <path d="m18.4 5.6-12.8 12.8" />
    <path d="m10 5 2 2 2-2" />
    <path d="m10 19 2-2 2 2" />
    <path d="m5 10 2 2-2 2" />
    <path d="m19 10-2 2 2 2" />
  </svg>
);

export const ServePlateIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M3 16.5h18" />
    <path d="M5 16.5a7 7 0 0 1 14 0" />
    <path d="M12 9.5V8" />
    <circle cx="12" cy="7.2" r="0.9" />
    <path d="M5.5 19h13" />
  </svg>
);

export const ThermometerSafeIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    <path d="M14 14.8V5.5a2 2 0 1 0-4 0v9.3a3.5 3.5 0 1 0 4 0Z" />
    <circle cx="12" cy="17.5" r="1.2" fill="currentColor" stroke="none" />
    <path d="M12 16.3v-5.8" />
  </svg>
);

export const SousVideIcon: React.FC<KitchenIconProps> = ({
  className = 'w-6 h-6',
  strokeWidth = 1.25,
}) => (
  <svg {...baseProps(className, strokeWidth)}>
    {/* Water bath vessel / container */}
    <path d="M3.5 10.5h1V18a2.5 2.5 0 0 0 2.5 2.5h10a2.5 2.5 0 0 0 2.5-2.5v-7.5h1" />
    {/* Immersion circulator control head clipped above rim */}
    <rect x="7" y="2.5" width="4.4" height="6.4" rx="1.5" />
    {/* Digital temp display indicator on head */}
    <path d="M8.4 5h1.6" />
    {/* Side clamp gripping vessel rim */}
    <path d="M4.5 10.5H7" />
    {/* Submerged cylindrical circulator wand */}
    <path d="M7.8 8.9v8.4a1.4 1.4 0 0 0 2.8 0V8.9" />
    {/* Water surface & gentle circulating waves */}
    <path d="M4.5 13.4h3.3" />
    <path d="M10.6 13.4c1.3-.9 2.6.9 4 0 1.3-.9 2.7.9 4.9 0" />
    <path d="M12.2 16.7c1.1-.7 2.2.7 3.4 0 .8-.5 1.5.2 2.2 0" />
  </svg>
);

