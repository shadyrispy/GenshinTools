import { cn } from "@/lib/utils";
import { CHIP_COLORS, type ChipColor } from "./colors";

interface FilterChipProps {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  color?: ChipColor;
}

export function FilterChip({
  active,
  onClick,
  children,
  color,
}: FilterChipProps) {
  const scheme = color ? CHIP_COLORS[color] : null;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        // Chips collapse to icon-only below `sm` (labels are `hidden sm:inline`),
        // so a 44x44 minimum keeps them tappable without eating extra rows.
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs leading-none font-medium transition-all border max-sm:min-h-11 max-sm:min-w-11 max-sm:px-3 max-sm:justify-center",
        scheme
          ? active
            ? scheme.active
            : scheme.inactive
          : active
            ? "bg-card/50 border-border/50 text-foreground"
            : "border-border text-muted-foreground hover:text-foreground/80"
      )}
    >
      {children}
    </button>
  );
}
