"use client";

import { useState } from "react";
import Image from "next/image";

import { cn } from "@/lib/cn";
import { phoneFrontLayout } from "./phoneFrontLayout";

type AndroidPhoneFrameProps = {
  screenshot?: string;
  /** Multi-screen set with instant CSS crossfade (for showcase tab switching without re-fetch). */
  screens?: string[];
  activeScreenIndex?: number;
  alt?: string;
  /** Stacked screen images for case-study scroll (frame stays; screens crossfade). */
  layers?: {
    src: string;
    alt: string;
  }[];
  /**
   * `panel` — height-led; matches desktop Work 3D loading slot (9:19.5).
   * `stack` — width-led; Work mobile + case study screenshots (same aspect).
   */
  size?: "panel" | "stack";
  sizes?: string;
  priority?: boolean;
  eagerActive?: boolean;
  className?: string;
  frameShadow?: string;
};

/**
 * CSS 2D Android front (frame → glass → screen + punch-hole).
 * Tokens from `phoneFrontLayout` stay in sync with the GLB front face.
 * Image uses `object-fill` so production screenshots map 1:1 into the screen.
 */
export function AndroidPhoneFrame({
  screenshot,
  screens,
  activeScreenIndex = 0,
  alt = "",
  layers,
  size = "stack",
  sizes = "(min-width: 1024px) 280px, 55vw",
  priority = false,
  eagerActive = true,
  className,
  frameShadow,
}: AndroidPhoneFrameProps) {
  const [loadedScreens, setLoadedScreens] = useState<Record<string, boolean>>({});
  const isPanel = size === "panel";

  const activeSrc = screens && screens.length > 0 ? screens[activeScreenIndex] : screenshot;
  const isCurrentScreenLoaded = activeSrc ? Boolean(loadedScreens[activeSrc]) : true;

  return (
    <div
      className={
        isPanel
          ? `flex h-full w-full items-center justify-center ${className ?? ""}`
          : `mx-auto w-full max-w-68 ${className ?? ""}`
      }
    >
      <div
        className={
          isPanel ? "relative w-auto max-w-full" : "relative mx-auto w-full"
        }
        style={{
          ...(isPanel ? { height: phoneFrontLayout.viewportHeight } : {}),
          aspectRatio: isPanel
            ? phoneFrontLayout.aspectRatio
            : phoneFrontLayout.stackAspectRatio,
          containerType: "size",
        }}
      >
        {/* Physical Power & Volume button nubs protruding on the right rail (matches 3D GLB model) */}
        <span
          className="pointer-events-none absolute left-full z-0 block"
          style={{
            top: phoneFrontLayout.buttons.power.top,
            height: phoneFrontLayout.buttons.power.height,
            width: phoneFrontLayout.buttons.protrusion,
            background: phoneFrontLayout.buttons.background,
            boxShadow: phoneFrontLayout.buttons.boxShadow,
            borderRadius: phoneFrontLayout.buttons.borderRadius,
          }}
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute left-full z-0 block"
          style={{
            top: phoneFrontLayout.buttons.volume.top,
            height: phoneFrontLayout.buttons.volume.height,
            width: phoneFrontLayout.buttons.protrusion,
            background: phoneFrontLayout.buttons.background,
            boxShadow: phoneFrontLayout.buttons.boxShadow,
            borderRadius: phoneFrontLayout.buttons.borderRadius,
          }}
          aria-hidden="true"
        />

        <div
          className="relative box-border flex h-full w-full flex-col overflow-hidden"
          style={{
            background: phoneFrontLayout.frame.background,
            borderRadius: phoneFrontLayout.frame.borderRadius,
            padding: phoneFrontLayout.frame.padding,
            boxShadow: frameShadow ?? phoneFrontLayout.frame.boxShadow,
          }}
        >
          <div
            className="relative box-border flex min-h-0 w-full flex-1 flex-col overflow-hidden"
            style={{
              backgroundColor: phoneFrontLayout.colors.glassBezel,
              borderRadius: phoneFrontLayout.glass.borderRadius,
              boxShadow: phoneFrontLayout.glass.boxShadow,
              padding: phoneFrontLayout.glass.padding,
            }}
          >
            {/* Front speaker ear-piece micro-slit flush at top seam */}
            <span
              className="pointer-events-none absolute top-[0.06cqw] left-1/2 z-20 -translate-x-1/2 rounded-full"
              style={{
                width: phoneFrontLayout.speaker.width,
                height: phoneFrontLayout.speaker.height,
                background: phoneFrontLayout.speaker.background,
                boxShadow: phoneFrontLayout.speaker.boxShadow,
                filter: phoneFrontLayout.speaker.filter,
              }}
              aria-hidden="true"
            />

            <div
              className="relative isolate box-border min-h-0 w-full flex-1 overflow-hidden"
              style={{
                backgroundColor: phoneFrontLayout.colors.display,
                borderRadius: phoneFrontLayout.screen.borderRadius,
                // Android Chrome can drop parent cqw clip-path/overflow rounding on promoted <img> layers until a tab switch re-rasterizes them.
                transform: "translateZ(0)",
              }}
            >
              {screens && screens.length > 0 ? (
                <>
                  <div
                    aria-hidden={isCurrentScreenLoaded || undefined}
                    className={cn(
                      "pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center overflow-hidden bg-[#0c0d0e] transition-opacity duration-200",
                      isCurrentScreenLoaded ? "opacity-0" : "opacity-100",
                    )}
                    style={{
                      borderRadius: phoneFrontLayout.screen.borderRadius,
                    }}
                  >
                    <div className="size-6 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
                    <span className="mt-2 font-mono text-[10px] tracking-wider uppercase text-white/60">
                      Loading
                    </span>
                  </div>
                  {screens.map((src, index) => {
                    const isActive = index === activeScreenIndex;
                    const isLoaded = Boolean(loadedScreens[src]);
                    return (
                      <Image
                        key={src}
                        src={src}
                        alt={isActive ? alt : ""}
                        fill
                        sizes={sizes}
                        quality={95}
                        loading={
                          priority && index === 0
                            ? undefined
                            : isActive && eagerActive
                              ? "eager"
                              : "lazy"
                        }
                        decoding="sync"
                        className={cn(
                          "object-fill transition-opacity duration-200 ease-out",
                          isActive && isLoaded
                            ? "opacity-100 z-1"
                            : "opacity-0 pointer-events-none z-0",
                        )}
                        style={{
                          borderRadius: phoneFrontLayout.screen.borderRadius,
                        }}
                        priority={priority && index === 0}
                        ref={(img) => {
                          if (
                            img &&
                            img.complete &&
                            img.naturalWidth > 0 &&
                            !isLoaded
                          ) {
                            queueMicrotask(() => {
                              setLoadedScreens((prev) =>
                                prev[src] ? prev : { ...prev, [src]: true },
                              );
                            });
                          }
                        }}
                        onLoad={() =>
                          setLoadedScreens((prev) => ({ ...prev, [src]: true }))
                        }
                        aria-hidden={isActive ? undefined : true}
                      />
                    );
                  })}
                </>
              ) : screenshot ? (
                <Image
                  src={screenshot}
                  alt={alt}
                  fill
                  sizes={sizes}
                  quality={95}
                  className="object-fill"
                  style={{
                    borderRadius: phoneFrontLayout.screen.borderRadius,
                  }}
                  priority={priority}
                  onLoad={() => {
                    if (screenshot) {
                      setLoadedScreens((prev) => ({ ...prev, [screenshot]: true }));
                    }
                  }}
                />
              ) : null}
              {layers?.map((layer, index) => (
                <Image
                  key={layer.src}
                  src={layer.src}
                  alt={index === 0 ? layer.alt : ""}
                  fill
                  sizes={sizes}
                  quality={95}
                  data-case-story-screen=""
                  data-active="false"
                  className="object-fill bg-background"
                  style={{
                    borderRadius: phoneFrontLayout.screen.borderRadius,
                  }}
                  priority={priority && index === 0}
                  aria-hidden={index === 0 ? undefined : true}
                />
              ))}

              {/* Physical front camera punch-hole: single-shader concentric circle so sub-pixel box rounding never creates ovals */}
              <span
                className="pointer-events-none absolute left-1/2 z-20 block rounded-full"
                style={{
                  top: phoneFrontLayout.punchHole.centerTop,
                  width: phoneFrontLayout.punchHole.size,
                  height: phoneFrontLayout.punchHole.size,
                  transform: "translate(-50%, -50%)",
                  background: [
                    // Ring mask (top): transparent lens window (0–37.4% of radius), soft dark lens lip,
                    // graphite barrel (to 68%), pitch-black bezel, anti-aliased outer edge.
                    "radial-gradient(circle closest-side at 50% 50%, transparent 0%, transparent 35.5%, rgba(4, 6, 11, 0.9) 38.5%, #0c0f18 42%, #161922 50%, #242832 63%, #1a1d25 66.5%, #08090c 68.5%, #020203 70.5%, #020203 95%, rgba(2, 2, 3, 0) 100%)",
                    // AR glints inside the lens window (upper-left blue, lower-right violet).
                    "radial-gradient(circle closest-side at 41% 41%, rgba(59, 130, 246, 0.88) 0%, rgba(37, 99, 235, 0.34) 36%, transparent 57%)",
                    "radial-gradient(circle closest-side at 59.4% 59%, rgba(168, 85, 247, 0.76) 0%, rgba(126, 34, 206, 0.26) 37%, transparent 58%)",
                    // Lens base: dark pupil (fades out past the lens so corners stay transparent).
                    "radial-gradient(circle closest-side at 50% 50%, #030408 0%, #070b16 32.8%, #0a0e19 37.4%, rgba(10, 14, 25, 0) 40%)",
                  ].join(", "),
                }}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}