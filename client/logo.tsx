import type { PluginIconProps } from "@getpaseo/plugin";

// Keep the gaps transparent so the cards stay distinct on any sidebar theme.
export function SessionDeckLogo({ size, color }: PluginIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 86"
      fill={color}
      aria-hidden="true"
    >
      <path d="M24 9 L7 15 Q-1 18 2 27 L18 72 Q21 81 30 78 L35 76 Q24 73 24 60 Z" />
      <path d="M29 60 L29 12 Q29 2 39 2 L64 2 Q70 2 72 8 L66 6 Q54 3 50 16 L36 63 Q35 66 35 69 Q29 67 29 60 Z" />
      <path d="M55 18 Q58 8 68 12 L91 19 Q101 22 98 32 L84 77 Q81 87 71 84 L47 77 Q37 74 40 64 Z" />
    </svg>
  );
}
