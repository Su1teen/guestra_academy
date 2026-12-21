import { useState } from "react";
import { cx } from "@/ui/primitives";
import { brandById, groupById, type GroupId } from "@/data/hotels";

/*
 * Brand and group logos on a white plate, so they read the same on the light and the dark theme.
 * A brand without an open-licence logo is set as a wordmark in the group's colour.
 */

export function Plate({ logo, name, color, className, size = "md" }: { logo?: string; name: string; color: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const h = size === "sm" ? "h-10" : size === "lg" ? "h-20" : "h-14";
  const [failed, setFailed] = useState(false); // a missing file falls back to the wordmark
  return (
    <span className={cx("flex items-center justify-center overflow-hidden rounded-[16px] bg-white px-3 ring-1 ring-black/5", h, className)}>
      {logo && !failed ? (
        <img src={logo} alt={name} loading="lazy" onError={() => setFailed(true)} className={cx("max-w-full object-contain", size === "sm" ? "max-h-5" : size === "lg" ? "max-h-11" : "max-h-8")} />
      ) : (
        <span
          className={cx(
            "line-clamp-2 text-center font-display font-bold leading-[1.05] tracking-tight",
            size === "sm" ? "text-[12.5px]" : size === "lg" ? "text-[20px]" : "text-[15px]",
          )}
          style={{ color }}
        >
          {name}
        </span>
      )}
    </span>
  );
}

export function BrandLogo({ brand, className, size }: { brand: string; className?: string; size?: "sm" | "md" | "lg" }) {
  const b = brandById[brand];
  return <Plate logo={b.logo} name={b.name} color={groupById[b.group].color} className={className} size={size} />;
}

export function GroupLogo({ group, className, size }: { group: GroupId; className?: string; size?: "sm" | "md" | "lg" }) {
  const g = groupById[group];
  return <Plate logo={g.logo} name={g.name} color={g.color} className={className} size={size} />;
}
