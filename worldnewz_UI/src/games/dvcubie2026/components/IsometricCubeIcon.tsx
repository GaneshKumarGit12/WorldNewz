import React from "react";

interface IsometricCubeIconProps {
  color: string;
  label?: string | number;
  labelColor?: string;
  size?: number;
}

function shadeHex(hexColor: string, factor: number): string {
  let hex = hexColor.replace("#", "");
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  const r = Math.max(0, Math.min(255, Math.floor(parseInt(hex.substring(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.floor(parseInt(hex.substring(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.floor(parseInt(hex.substring(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export const IsometricCubeIcon: React.FC<IsometricCubeIconProps> = ({
  color,
  label,
  labelColor = "#ffffff",
  size = 42,
}) => {
  const top = shadeHex(color, 1.18);
  const left = shadeHex(color, 0.92);
  const right = shadeHex(color, 0.66);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: "block", flexShrink: 0, filter: "drop-shadow(0 5px 8px rgba(0, 0, 0, 0.45))" }}
      aria-hidden="true"
    >
      {/* Ground Shadow */}
      <ellipse cx="32" cy="56" rx="19" ry="6" fill="rgba(0,0,0,0.38)" />
      {/* Top Face */}
      <polygon points="32,8 54,20 32,32 10,20" fill={top} stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
      {/* Left Face */}
      <polygon points="10,20 32,32 32,54 10,42" fill={left} stroke="rgba(0,0,0,0.28)" strokeWidth="1" />
      {/* Right Face */}
      <polygon points="54,20 32,32 32,54 54,42" fill={right} stroke="rgba(0,0,0,0.35)" strokeWidth="1" />
      {/* Center Label */}
      {label !== undefined && (
        <text
          x="32"
          y="21.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill={labelColor}
          fontFamily='"Outfit", "Inter", sans-serif'
          fontWeight="900"
          fontSize={String(label).length > 2 ? "11" : "14"}
        >
          {label}
        </text>
      )}
    </svg>
  );
};
