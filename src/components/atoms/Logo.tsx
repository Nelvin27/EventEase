import React from "react";

interface LogoProps {
  className?: string;
  iconOnly?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
}

export const Logo: React.FC<LogoProps> = ({
  className = "",
  iconOnly = false,
  size = "md",
}) => {
  // Determine dimensions based on simple preset sizes or custom classes
  const sizeMap = {
    sm: { icon: "w-6 h-6", text: "text-sm" },
    md: { icon: "w-8 h-8", text: "text-lg" },
    lg: { icon: "w-12 h-12", text: "text-2xl" },
    xl: { icon: "w-16 h-16", text: "text-4xl" },
  };

  const currentSize = sizeMap[size];

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* EventEase Pixel-Perfect Vector Logo Mark */}
      <svg
        className={`${currentSize.icon} shrink-0`}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Top Binder Tabs / Rings of Calendar */}
        <rect
          x="34"
          y="15"
          width="11"
          height="18"
          rx="5.5"
          fill="#5EA8DE"
        />
        <rect
          x="75"
          y="15"
          width="11"
          height="18"
          rx="5.5"
          fill="#5EA8DE"
        />

        {/* Calendar Solid Body Sheet */}
        <rect
          x="20"
          y="25"
          width="80"
          height="72"
          rx="18"
          fill="#5EA8DE"
        />

        {/* Inner white display sheet cut-out */}
        <rect
          x="27"
          y="37"
          width="66"
          height="49"
          rx="11"
          fill="#FFFFFF"
        />

        {/* Date Matrix Squares inside calendar cutout */}
        {/* Row 1 */}
        <rect
          x="33"
          y="44"
          width="14"
          height="11"
          rx="3"
          fill="#EAF2FA"
        />
        <rect
          x="53"
          y="44"
          width="14"
          height="11"
          rx="3"
          fill="#EAF2FA"
        />
        <rect
          x="73"
          y="44"
          width="14"
          height="11"
          rx="3"
          fill="#EAF2FA"
        />

        {/* Row 2 */}
        <rect
          x="33"
          y="61"
          width="14"
          height="11"
          rx="3"
          fill="#EAF2FA"
        />
        <rect
          x="53"
          y="61"
          width="14"
          height="11"
          rx="3"
          fill="#EAF2FA"
        />
        <rect
          x="73"
          y="61"
          width="14"
          height="11"
          rx="3"
          fill="#EAF2FA"
        />

        {/* Beautiful swooping light mint green checkmark overlapping body */}
        <path
          d="M51.5 68.5C53.8 66.2 56.5 67.0 59.0 71.0C61.3 74.8 64.1 79.5 67.5 83.0C69.0 84.5 71.5 83.5 72.8 81.2C78.2 72.0 85.5 59.8 96.5 45.0C98.8 42.0 102.5 43.5 101.0 47.5C92.0 70.0 76.5 91.5 71.0 92.5C65.5 93.5 62.5 88.0 57.5 81.5C54.0 77.0 48.0 72.5 51.5 68.5Z"
          fill="#8ED4A2"
        />
      </svg>

      {/* Brand Text styled to perfectly match the Logo font and color */}
      {!iconOnly && (
        <span
          className={`font-sans font-bold tracking-tight text-[#5EA8DE] dark:text-[#6dbef7] ${currentSize.text}`}
          style={{ letterSpacing: "-0.03em" }}
        >
          EventEase
        </span>
      )}
    </div>
  );
};
