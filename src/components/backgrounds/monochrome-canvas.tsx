"use client";

import { useEffect, useState } from "react";
import AeroShards from "./aero-shards";

export function MonochromeCanvas() {
  const [isDark, setIsDark] = useState(true);
  const [gpuFailed, setGpuFailed] = useState(false);

  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };

    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      {/* Layer 1: Official ReactBits AeroShards in pure monochrome (no grain, no mouse effects) */}
      {!gpuFailed ? (
        <AeroShards
          shardColor={isDark ? "#9a9a9a" : "#737373"}
          accentColor={isDark ? "#ffffff" : "#171717"}
          backgroundColor={isDark ? "#080808" : "#fafafa"}
          lightMode={!isDark}
          placement="full"
          material="glass"
          count={1200}
          shardSize={1.05}
          spread={1.1}
          speed={0.55}
          depthOfField={0.75}
          glow={0.28}
          grain={0}
          vignette={0.25}
          intro={false}
          mouseInteraction={false}
          mouseStrength={0}
          markers="none"
          pulseOnClick={false}
          holdToGather={false}
          parallax={0}
          onError={() => setGpuFailed(true)}
          className="fixed inset-0 h-full w-full"
        />
      ) : (
        <div
          className="fixed inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 25%, color-mix(in oklch, var(--foreground) 8%, transparent), var(--background) 80%)",
          }}
        />
      )}

      {/* Layer 2: Semi-transparent frosted glass veil in front of AeroShards */}
      <div className="fixed inset-0 bg-background/45 backdrop-blur-[10px] transition-colors duration-300" />
    </div>
  );
}
