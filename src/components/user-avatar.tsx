"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  src?: string | null;
  name: string;
  size?: "sm" | "md";
  className?: string;
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function UserAvatar({
  src,
  name,
  size = "md",
  className,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const sizeClass = size === "sm" ? "h-8 w-8 text-[11px]" : "h-10 w-10 text-xs";
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage && src) {
    return (
      // biome-ignore lint/performance/noImgElement: External Discord CDN avatars require runtime onError fallback
      <img
        src={src}
        alt={name}
        width={size === "sm" ? 32 : 40}
        height={size === "sm" ? 32 : 40}
        onError={() => setFailedSrc(src)}
        className={cn(
          "shrink-0 rounded-full border border-foreground/15 bg-foreground/[0.04] object-cover",
          sizeClass,
          className,
        )}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={name}
      className={cn(
        "flex shrink-0 select-none items-center justify-center rounded-full border border-foreground/15 bg-foreground/[0.06] font-mono font-medium text-foreground/75",
        sizeClass,
        className,
      )}
    >
      {getInitials(name)}
    </div>
  );
}
