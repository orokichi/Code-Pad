"use client";

/**
 * CodePad logo — hand-authored SVG geometry, no raster/AI generated assets.
 *
 * Mark: a rounded "pad" with a caret + bracket notch, drawn on a 32 grid.
 * The accent stroke uses currentColor so the logo inherits the app accent.
 */

export function Logo({
  size = 26,
  variant = "mark",
  className = "",
}: {
  size?: number;
  variant?: "mark" | "mono";
  className?: string;
}) {
  const mono = variant === "mono";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="cp-bg" x1="4" y1="2" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor={mono ? "#3f3f46" : "#0f2e25"} />
          <stop offset="1" stopColor={mono ? "#18181b" : "#052e22"} />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="8.5" fill="url(#cp-bg)" />
      <rect
        x="2.6"
        y="2.6"
        width="26.8"
        height="26.8"
        rx="8"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
      {/* bracket < */}
      <path
        d="M12.6 11.4 8.8 16l3.8 4.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* bracket > */}
      <path
        d="M19.4 11.4 23.2 16l-3.8 4.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.55"
      />
      {/* caret / slash */}
      <path d="M16.9 10.4 15.1 21.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="16" cy="24.1" r="1.25" fill="currentColor" />
    </svg>
  );
}

type IconProps = { size?: number; className?: string; strokeWidth?: number };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const IconPlay = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M7 4.6v14.8a.7.7 0 0 0 1.06.6l12-7.4a.7.7 0 0 0 0-1.2l-12-7.4A.7.7 0 0 0 7 4.6Z" fill="currentColor" stroke="none" />
  </svg>
);

export const IconRefresh = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M20 11a8 8 0 1 0-2.4 5.7" />
    <path d="M20 4.8V11h-6.2" />
  </svg>
);

export const IconSettings = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <circle cx="12" cy="12" r="3.1" />
    <path d="M19.4 14.4a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.88 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.56-1.1 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.88.34H9a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.88V9a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1.4Z" />
  </svg>
);

export const IconSparkles = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M12 3.2 13.7 8 18.5 9.7 13.7 11.4 12 16.2 10.3 11.4 5.5 9.7 10.3 8 12 3.2Z" />
    <path d="M18.6 15.2l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9.9-2.4Z" />
    <path d="M5.4 3.6l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5L3.3 5.7l1.5-.6.6-1.5Z" />
  </svg>
);

export const IconGhost = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M4.8 20.4V10.2a7.2 7.2 0 1 1 14.4 0v10.2l-2.4-1.7-2.4 1.7-2.4-1.7-2.4 1.7-2.4-1.7-2.4 1.7Z" />
    <path d="M9.6 10h.01M14.4 10h.01" strokeWidth={2.4} />
  </svg>
);

export const IconSend = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M21 3 10.6 13.4" />
    <path d="M21 3l-6.6 18-3.8-7.6L3 9.6 21 3Z" />
  </svg>
);

export const IconStop = ({ size = 16, className }: IconProps) => (
  <svg {...base(size)} className={className}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none" />
  </svg>
);

export const IconCopy = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <rect x="9" y="9" width="11.5" height="11.5" rx="2.4" />
    <path d="M6.5 15H5a1.8 1.8 0 0 1-1.8-1.8V5A1.8 1.8 0 0 1 5 3.2h8.2A1.8 1.8 0 0 1 15 5v1.5" />
  </svg>
);

export const IconCheck = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="m4.8 12.4 4.7 4.7L19.2 7.4" />
  </svg>
);

export const IconX = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const IconChevron = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="m6 9.5 6 6 6-6" />
  </svg>
);

export const IconPlus = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const IconTrash = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M4.5 6.8h15M9.6 6.8V4.9A1.3 1.3 0 0 1 10.9 3.6h2.2a1.3 1.3 0 0 1 1.3 1.3v1.9" />
    <path d="M6.4 6.8l.8 12.1a1.8 1.8 0 0 0 1.8 1.7h6a1.8 1.8 0 0 0 1.8-1.7l.8-12.1" />
    <path d="M10.5 10.6v6M13.5 10.6v6" />
  </svg>
);

export const IconCode = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="m8.4 7.6-4.6 4.4 4.6 4.4M15.6 7.6l4.6 4.4-4.6 4.4" />
  </svg>
);

export const IconSun = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <circle cx="12" cy="12" r="4.1" />
    <path d="M12 2.4v2.2M12 19.4v2.2M4.3 4.3l1.6 1.6M18.1 18.1l1.6 1.6M2.4 12h2.2M19.4 12h2.2M4.3 19.7l1.6-1.6M18.1 5.9l1.6-1.6" />
  </svg>
);

export const IconMoon = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M20.4 14.2A8.6 8.6 0 0 1 9.8 3.6a8.6 8.6 0 1 0 10.6 10.6Z" />
  </svg>
);

export const IconAuto = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M12 3.4v17.2a8.6 8.6 0 0 0 0-17.2Z" fill="currentColor" stroke="none" />
  </svg>
);

export const IconShare = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M12 15.6V3.6M8.2 7.2 12 3.4l3.8 3.8" />
    <path d="M4.6 14.2v4.6a1.8 1.8 0 0 0 1.8 1.8h11.2a1.8 1.8 0 0 0 1.8-1.8v-4.6" />
  </svg>
);

export const IconDownload = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M12 3.6v11.4M8.2 11.4 12 15.2l3.8-3.8" />
    <path d="M4.6 17v2.4a1.4 1.4 0 0 0 1.4 1.4h12a1.4 1.4 0 0 0 1.4-1.4V17" />
  </svg>
);

export const IconSave = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M5.4 3.6h10.3l3.9 3.9v11.1a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8V5.4a1.8 1.8 0 0 1 1.8-1.8Z" />
    <path d="M7.6 3.6v5.2h7.6V3.6M7.6 20.4v-5.6h8.8v5.6" />
  </svg>
);

export const IconFolder = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M3.4 7.4a1.8 1.8 0 0 1 1.8-1.8h4l2 2.4h7.6a1.8 1.8 0 0 1 1.8 1.8v8.4a1.8 1.8 0 0 1-1.8 1.8H5.2a1.8 1.8 0 0 1-1.8-1.8V7.4Z" />
  </svg>
);

export const IconKeyboard = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <rect x="2.6" y="6.4" width="18.8" height="11.2" rx="2.2" />
    <path d="M6.4 10h.01M9.6 10h.01M12.8 10h.01M16 10h.01M6.4 13.4h.01M9.6 13.4h.01M12.8 13.4h.01M16 13.4h.01M8 16.4h8" />
  </svg>
);

export const IconLayers = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="m12 3 8.4 4.4L12 11.8 3.6 7.4 12 3Z" />
    <path d="m4.2 12 7.8 4.1 7.8-4.1M4.2 16.4 12 20.5l7.8-4.1" />
  </svg>
);

export const IconHistory = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M3.6 12a8.4 8.4 0 1 0 2.6-6.1L3.6 8.5" />
    <path d="M3.6 3.9v4.6h4.6M12 7.8V12l3 1.8" />
  </svg>
);

export const IconEye = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M2.6 12S6 5.8 12 5.8 21.4 12 21.4 12S18 18.2 12 18.2 2.6 12 2.6 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export const IconTerminal = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <rect x="2.6" y="4.4" width="18.8" height="15.2" rx="2.4" />
    <path d="m7 9.4 3 2.8-3 2.8M12.8 15.4h4.2" />
  </svg>
);

export const IconMic = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <rect x="9" y="2.6" width="6" height="10.8" rx="3" />
    <path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0M12 17.8v3.6" />
  </svg>
);

export const IconWand = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M4.2 19.8 15 9M17.4 3v3.6M15.6 4.8h3.6M19.8 8.4v2.4M18.6 9.6h2.4M8.4 3v2.4M7.2 4.2h2.4" />
  </svg>
);

export const IconArrowRight = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M4.8 12h14.4M13.2 6l6 6-6 6" />
  </svg>
);

export const IconInfo = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <circle cx="12" cy="12" r="8.6" />
    <path d="M12 11v5.4M12 7.8h.01" strokeWidth={2} />
  </svg>
);

export const IconAlert = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M10.4 4.2 2.9 17.2a1.8 1.8 0 0 0 1.5 2.7h15.2a1.8 1.8 0 0 0 1.5-2.7L13.6 4.2a1.8 1.8 0 0 0-3.2 0Z" />
    <path d="M12 9.4v4M12 16.4h.01" strokeWidth={2} />
  </svg>
);

export const IconPanelLeft = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <rect x="2.6" y="3.6" width="18.8" height="16.8" rx="2.4" />
    <path d="M9.4 3.6v16.8" />
  </svg>
);

export const IconColumns = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <rect x="2.6" y="3.6" width="18.8" height="16.8" rx="2.4" />
    <path d="M12 3.6v16.8" />
  </svg>
);

export const IconExpand = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M8.4 3.6H3.6v4.8M15.6 3.6h4.8v4.8M20.4 15.6v4.8h-4.8M3.6 15.6v4.8h4.8" />
  </svg>
);

export const IconSearch = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <circle cx="10.8" cy="10.8" r="6.6" />
    <path d="m15.8 15.8 4 4" />
  </svg>
);

export const IconExternal = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <path d="M13.6 4.4h6v6" />
    <path d="M19.6 4.4 10.8 13.2" />
    <path d="M18.4 13.6v4.6a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8V7a1.8 1.8 0 0 1 1.8-1.8H10" />
  </svg>
);

export const IconKey = ({ size = 16, className, strokeWidth }: IconProps) => (
  <svg {...base(size)} strokeWidth={strokeWidth} className={className}>
    <circle cx="8" cy="15.6" r="4.2" />
    <path d="m11.2 12.6 8-8M16.4 7.4l2.2 2.2M19.2 4.6l2.2 2.2" />
  </svg>
);
