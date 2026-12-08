"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Button } from "@/components/primitives";
import { cn } from "@/lib/cn";
import { site } from "@/content/site";
import {
  MobileProjectPhone,
  MobileShowcaseHeader,
  ProductPhonePlaceholder,
} from "./MobileShowcasePresentation";
import type { MobileShowcaseProject } from "./types";
import {
  runInBackground,
  yieldToMain,
  yieldUntilQuiet,
} from "./sceneScheduler";

const MobileShowcaseScene = dynamic(
  () =>
    import("./MobileShowcaseScene").then((module) => module.MobileShowcaseScene),
  {
    ssr: false,
    loading: () => null,
  },
);

type ShowcaseState = {
  projectIndex: number;
  screenIndex: number;
};

type ShowcaseAction =
  | { type: "select-project"; projectIndex: number }
  | { type: "select-screen"; screenIndex: number };

type SceneCapabilities = {
  evaluated: boolean;
  motionAllowed: boolean;
  desktopLayout: boolean;
  finePointer: boolean;
  webglSupported: boolean;
  dataSaver: boolean;
  lowMemory: boolean;
};

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  hardwareConcurrency?: number;
  connection?: { saveData?: boolean };
};

/** Experimental mobile WebGL — conservative; 4 GB class phones stay on 2D. */
function isMobileWebGLViable() {
  const nav = navigator as NavigatorHints;

  if (nav.connection?.saveData) {
    return false;
  }

  const memory = nav.deviceMemory;
  if (typeof memory !== "number" || memory < 6) {
    return false;
  }

  const cores = nav.hardwareConcurrency;
  if (typeof cores === "number" && cores > 0 && cores < 8) {
    return false;
  }

  return true;
}

type SceneErrorBoundaryProps = {
  children: ReactNode;
  onError: () => void;
};

type SceneErrorBoundaryState = {
  failed: boolean;
};

function showcaseReducer(
  state: ShowcaseState,
  action: ShowcaseAction,
): ShowcaseState {
  switch (action.type) {
    case "select-project":
      return { projectIndex: action.projectIndex, screenIndex: 0 };
    case "select-screen":
      return { ...state, screenIndex: action.screenIndex };
  }
}

class SceneErrorBoundary extends Component<
  SceneErrorBoundaryProps,
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

let cachedWebGLSupport: boolean | null = null;

function detectWebGLSupport() {
  if (cachedWebGLSupport !== null) {
    return cachedWebGLSupport;
  }

  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    cachedWebGLSupport = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return cachedWebGLSupport;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

function getNavigatorHints() {
  const nav = navigator as NavigatorHints;

  return {
    dataSaver: Boolean(nav.connection?.saveData),
    lowMemory:
      typeof nav.deviceMemory === "number" && nav.deviceMemory > 0
        ? nav.deviceMemory < 4
        : false,
  };
}

/**
 * Download and parse Three.js / GLB / HDR in the background after first paint.
 * Do not wait for the Work section or a scroll pause — that just delayed the hitch.
 */
function useBackgroundSceneAssets(
  enabled: boolean,
  onUnsupported: (failed: boolean) => void,
) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!enabled || ready) {
      return;
    }

    let cancelled = false;

    const glb = document.createElement("link");
    glb.rel = "prefetch";
    glb.as = "fetch";
    glb.href = "/models/android-phone.glb?v=perf-v16";
    glb.crossOrigin = "anonymous";
    document.head.appendChild(glb);

    const hdri = document.createElement("link");
    hdri.rel = "prefetch";
    hdri.as = "fetch";
    hdri.href = "/hdri/studio_small_08_512.hdr";
    hdri.crossOrigin = "anonymous";
    document.head.appendChild(hdri);

    runInBackground(() => {
      if (cancelled) {
        return;
      }

      if (!detectWebGLSupport()) {
        onUnsupported(true);
        return;
      }

      void import("./MobileShowcaseScene")
        .then(async (module) => {
          await yieldToMain();
          if (cancelled) {
            return;
          }

          module.preloadShowcaseAssets();
          setReady(true);
        })
        .catch(() => {
          if (!cancelled) {
            onUnsupported(true);
          }
        });
    });

    return () => {
      cancelled = true;
      glb.remove();
      hdri.remove();
    };
  }, [enabled, onUnsupported, ready]);

  return ready;
}

function useYieldingCanvasMount(enabled: boolean) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!enabled || allowed) {
      return;
    }

    let cancelled = false;

    void (async () => {
      await yieldUntilQuiet();
      if (!cancelled) {
        setAllowed(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [allowed, enabled]);

  return allowed;
}

const SCREEN_LABEL_OVERRIDES: Record<string, string> = {
  "zoom-restart-after-download": "Restart Download",
  "student-onboarding": "Onboarding",
  "zoom-on-demand": "Zoom On Demand",
  "zoom-join-preview": "Join Preview",
  "zoom-cancel-download": "Cancel Download",
  "zoom-dfm-preparing": "Preparing",
  "test-session": "Live Test",
  "test-overview": "Overview",
  "test-analysis-charts": "Analysis Charts",
  "test-analysis": "Test Analysis",
};

function getScreenLabel(screenshot: string) {
  const filename = screenshot.split("/").at(-1)?.replace(/\.[^.]+$/, "");

  if (!filename) {
    return "Screen";
  }

  if (SCREEN_LABEL_OVERRIDES[filename]) {
    return SCREEN_LABEL_OVERRIDES[filename];
  }

  return filename
    .split("-")
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(" ");
}

const screenChipButtonClass =
  "relative z-1 inline-flex min-h-10 cursor-pointer touch-manipulation items-center justify-center overflow-hidden rounded-full border border-background/20 bg-background/10 px-3 text-center text-xs sm:text-sm font-medium text-background/75 transition-[background-color,border-color,color,transform] duration-150 ease-out [@media(hover:hover)]:hover:border-background/35 [@media(hover:hover)]:hover:bg-background/20 [@media(hover:hover)]:hover:text-background active:scale-[0.98] active:bg-background/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background aria-pressed:border-transparent aria-pressed:bg-transparent aria-pressed:text-background";

/**
 * Touch: fill / half-row chips. Mouse/trackpad (`compact`): label-sized wrap like DFC / AptiBooster tabs.
 * Driven by JS `finePointer` — CSS `max-lg` stretch was winning over media-query overrides.
 */
function getScreenChipGroupClass(screenCount: number, compact: boolean) {
  if (!compact && screenCount >= 4) {
    return "mt-3 grid grid-cols-2 gap-2";
  }

  return "mt-3 flex flex-wrap gap-2";
}

function getScreenChipButtonClass(screenCount: number, compact: boolean) {
  if (compact) {
    return `${screenChipButtonClass} max-w-full truncate`;
  }

  if (screenCount >= 4) {
    return `${screenChipButtonClass} w-full min-w-0 truncate`;
  }

  if (screenCount === 3) {
    return `${screenChipButtonClass} max-w-full truncate max-lg:max-w-[calc(50%-0.25rem)] max-lg:flex-[1_1_calc(50%-0.25rem)] lg:max-w-none lg:flex-none`;
  }

  return `${screenChipButtonClass} max-w-full truncate`;
}

/** Desktop Work 3D stage — same height/width cap side-by-side or stacked. */
const showcaseStageClassName =
  "relative mx-auto h-[min(100%,44rem)] w-full max-w-[38.5rem]";

export function MobileShowcaseEnhancement({
  projects,
}: {
  projects: MobileShowcaseProject[];
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [state, dispatch] = useReducer(showcaseReducer, {
    projectIndex: 0,
    screenIndex: 0,
  });
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isInViewport, setIsInViewport] = useState(false);
  const [desktopIdleReady, setDesktopIdleReady] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [capabilities, setCapabilities] = useState<SceneCapabilities>({
    evaluated: false,
    motionAllowed: false,
    desktopLayout: false,
    finePointer: false,
    webglSupported: false,
    dataSaver: false,
    lowMemory: false,
  });

  useEffect(() => {
    const root = rootRef.current;

    if (!root || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }

        setIsNearViewport(true);
      },
      { rootMargin: "480px 0px" },
    );

    const visibleObserver = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(entry.isIntersecting);
      },
      { rootMargin: "0px" },
    );

    nearObserver.observe(root);
    visibleObserver.observe(root);
    return () => {
      nearObserver.disconnect();
      visibleObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    /** Side-by-side copy + phone only at `lg`. */
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    /** Resized desktop still has a mouse — keep compact chips + 3D in the stacked panel. */
    const finePointerQuery = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    );

    const updateCapabilities = () => {
      const hints = getNavigatorHints();

      setCapabilities({
        evaluated: true,
        motionAllowed: !motionQuery.matches,
        desktopLayout: desktopQuery.matches,
        finePointer: finePointerQuery.matches,
        webglSupported: detectWebGLSupport(),
        dataSaver: hints.dataSaver,
        lowMemory: hints.lowMemory,
      });
    };

    updateCapabilities();
    motionQuery.addEventListener("change", updateCapabilities);
    desktopQuery.addEventListener("change", updateCapabilities);
    finePointerQuery.addEventListener("change", updateCapabilities);

    return () => {
      motionQuery.removeEventListener("change", updateCapabilities);
      desktopQuery.removeEventListener("change", updateCapabilities);
      finePointerQuery.removeEventListener("change", updateCapabilities);
    };
  }, []);

  const mobile3DRequested = site.features.mobile3DShowcase;
  const mobileCapable =
    capabilities.webglSupported &&
    capabilities.motionAllowed &&
    !capabilities.dataSaver &&
    !capabilities.lowMemory &&
    isMobileWebGLViable();
  const mobile3DEligible =
    capabilities.evaluated &&
    mobile3DRequested &&
    !capabilities.desktopLayout &&
    mobileCapable &&
    !sceneFailed;
  /** Wide layout or resized desktop (mouse): WebGL. Real phones stay on 2D unless the flag is on. */
  const preferWebGLShowcase =
    capabilities.evaluated &&
    capabilities.motionAllowed &&
    capabilities.webglSupported &&
    !capabilities.dataSaver &&
    !capabilities.lowMemory &&
    !sceneFailed &&
    (capabilities.desktopLayout || capabilities.finePointer);

  useEffect(() => {
    if (!preferWebGLShowcase || desktopIdleReady) {
      return;
    }

    let cancelled = false;
    let delayTimer: number | null = null;

    const markReady = () => {
      if (cancelled) {
        return;
      }
      setDesktopIdleReady(true);
    };

    const onInteraction = () => {
      markReady();
    };

    const scheduleIdleWarm = () => {
      if (cancelled || delayTimer !== null) {
        return;
      }
      delayTimer = window.setTimeout(() => {
        runInBackground(markReady);
      }, 2500);
    };

    window.addEventListener("scroll", onInteraction, { passive: true, once: true });
    window.addEventListener("wheel", onInteraction, { passive: true, once: true });
    window.addEventListener("pointerdown", onInteraction, { passive: true, once: true });
    window.addEventListener("touchstart", onInteraction, { passive: true, once: true });
    window.addEventListener("keydown", onInteraction, { passive: true, once: true });

    if (document.readyState === "complete") {
      scheduleIdleWarm();
    } else {
      window.addEventListener("load", scheduleIdleWarm, { once: true });
    }

    return () => {
      cancelled = true;
      if (delayTimer !== null) {
        window.clearTimeout(delayTimer);
      }
      window.removeEventListener("scroll", onInteraction);
      window.removeEventListener("wheel", onInteraction);
      window.removeEventListener("pointerdown", onInteraction);
      window.removeEventListener("touchstart", onInteraction);
      window.removeEventListener("keydown", onInteraction);
      window.removeEventListener("load", scheduleIdleWarm);
    };
  }, [desktopIdleReady, preferWebGLShowcase]);

  const canWarmDesktop =
    preferWebGLShowcase && (isNearViewport || desktopIdleReady);
  const canWarmMobile = mobile3DEligible && isNearViewport;
  const canWarmAssets = canWarmDesktop || canWarmMobile;
  const assetsReady = useBackgroundSceneAssets(canWarmAssets, setSceneFailed);
  const canEvaluateScene = canWarmAssets && isNearViewport && assetsReady;
  const sceneMountAllowed = useYieldingCanvasMount(canEvaluateScene);

  const handleSceneReady = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setSceneReady(true);
      });
    });
  }, []);

  const handleContextLost = useCallback(() => {
    setSceneReady(false);
    setSceneFailed(true);
  }, []);

  const allScreenshots = useMemo(
    () => projects.flatMap((p) => p.screenshots),
    [projects],
  );

  const projectTabsRef = useRef<HTMLDivElement>(null);
  const projectBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [projectIndicator, setProjectIndicator] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    opacity: number;
  } | null>(null);
  const [projectTransitionReady, setProjectTransitionReady] = useState(false);

  const screenChipsRef = useRef<HTMLDivElement>(null);
  const screenBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [screenIndicator, setScreenIndicator] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    opacity: number;
  } | null>(null);
  const [screenTransitionReady, setScreenTransitionReady] = useState(false);

  const updateProjectIndicator = useCallback(() => {
    const container = projectTabsRef.current;
    const activeBtn = projectBtnRefs.current[state.projectIndex];
    if (!container || !activeBtn) {
      setProjectIndicator(null);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const borderLeft = parseFloat(
      getComputedStyle(container).borderLeftWidth || "0",
    );
    const borderTop = parseFloat(
      getComputedStyle(container).borderTopWidth || "0",
    );
    setProjectIndicator({
      left: btnRect.left - containerRect.left - borderLeft,
      top: btnRect.top - containerRect.top - borderTop,
      width: btnRect.width,
      height: btnRect.height,
      opacity: 1,
    });
  }, [state.projectIndex]);

  const updateScreenIndicator = useCallback(() => {
    const container = screenChipsRef.current;
    const activeBtn = screenBtnRefs.current[state.screenIndex];
    if (!container || !activeBtn) {
      setScreenIndicator(null);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    const borderLeft = parseFloat(
      getComputedStyle(container).borderLeftWidth || "0",
    );
    const borderTop = parseFloat(
      getComputedStyle(container).borderTopWidth || "0",
    );
    setScreenIndicator({
      left: btnRect.left - containerRect.left - borderLeft,
      top: btnRect.top - containerRect.top - borderTop,
      width: btnRect.width,
      height: btnRect.height,
      opacity: 1,
    });
  }, [state.screenIndex]);

  const activeProject = projects[state.projectIndex] ?? projects[0];
  const activeScreenshot =
    activeProject?.screenshots[state.screenIndex] ??
    activeProject?.screenshots[0];
  const screenCount = activeProject?.screenshots.length ?? 0;
  /** Until matchMedia runs, prefer compact pills (avoids a stretch flash on desktop). */
  const compactChips = !capabilities.evaluated || capabilities.finePointer;

  useEffect(() => {
    updateProjectIndicator();
    const timer = setTimeout(() => setProjectTransitionReady(true), 60);
    return () => clearTimeout(timer);
  }, [updateProjectIndicator, state.projectIndex]);

  useEffect(() => {
    updateScreenIndicator();
    const timer = setTimeout(() => setScreenTransitionReady(true), 60);
    return () => clearTimeout(timer);
  }, [updateScreenIndicator, state.projectIndex, state.screenIndex, compactChips]);

  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver(() => {
      updateProjectIndicator();
      updateScreenIndicator();
    });

    if (projectTabsRef.current) ro.observe(projectTabsRef.current);
    if (screenChipsRef.current) ro.observe(screenChipsRef.current);

    const activeProjectBtn = projectBtnRefs.current[state.projectIndex];
    if (activeProjectBtn) ro.observe(activeProjectBtn);

    const activeScreenBtn = screenBtnRefs.current[state.screenIndex];
    if (activeScreenBtn) ro.observe(activeScreenBtn);

    return () => ro.disconnect();
  }, [
    updateProjectIndicator,
    updateScreenIndicator,
    state.projectIndex,
    state.screenIndex,
    compactChips,
  ]);

  useEffect(() => {
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => {
        updateProjectIndicator();
        updateScreenIndicator();
      });
    }
  }, [updateProjectIndicator, updateScreenIndicator]);

  if (!activeProject || !activeScreenshot) {
    return null;
  }

  const canRenderScene = canEvaluateScene && sceneMountAllowed;

  const markSceneFailed = () => {
    setSceneReady(false);
    setSceneFailed(true);
  };

  const selectProject = (projectIndex: number) => {
    dispatch({ type: "select-project", projectIndex });
  };

  const selectScreen = (screenIndex: number) => {
    dispatch({ type: "select-screen", screenIndex });
  };

  return (
    <div
      ref={rootRef}
      data-showcase-mode={canRenderScene ? "webgl" : "static"}
      className="overflow-hidden rounded-4xl border border-foreground bg-foreground text-background"
    >
      <MobileShowcaseHeader />

      <div className="grid border-t border-background/15 lg:grid-cols-[minmax(18rem,0.8fr)_minmax(22rem,1.2fr)]">
        <div className="p-6 sm:p-8 lg:p-10">
          <div
            ref={projectTabsRef}
            role="group"
            aria-label="Production mobile project"
            className="relative inline-flex w-full sm:w-auto rounded-full border border-background/25 bg-background/10 p-1"
          >
            {projectIndicator ? (
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute top-0 left-0 rounded-full bg-background shadow-sm",
                  projectTransitionReady && capabilities.motionAllowed
                    ? "transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    : "transition-none",
                )}
                style={{
                  transform: `translate3d(${projectIndicator.left}px, ${projectIndicator.top}px, 0)`,
                  width: projectIndicator.width,
                  height: projectIndicator.height,
                  opacity: projectIndicator.opacity,
                }}
              />
            ) : null}

            {projects.map((project, index) => {
              const isSelected = index === state.projectIndex;
              return (
                <button
                  key={project.id}
                  ref={(el) => {
                    projectBtnRefs.current[index] = el;
                  }}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => selectProject(index)}
                  className={cn(
                    "relative z-1 flex-1 min-w-0 sm:flex-none sm:min-w-36 inline-flex min-h-10 sm:min-h-11 cursor-pointer touch-manipulation items-center justify-center rounded-full border-0 px-6 text-center text-sm font-medium transition-colors duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background",
                    isSelected
                      ? "text-foreground font-semibold"
                      : "text-background/75 hover:text-background",
                  )}
                >
                  <span className="relative z-1">{project.name}</span>
                </button>
              );
            })}
          </div>

          <div
            id="mobile-showcase-project"
            aria-live="polite"
            className="mt-7 sm:mt-8"
          >
            <h4 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              {activeProject.name}
            </h4>
            <p className="mt-3.5 min-h-24 text-sm leading-6 text-background/70 sm:mt-4 sm:min-h-21 sm:text-base sm:leading-7">
              {activeProject.tagline}
            </p>

            {activeProject.metrics.length > 0 ? (
              <dl className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-1 xl:grid-cols-2">
                {activeProject.metrics.map((metric) => (
                  <div
                    key={metric.id}
                    className="flex flex-col justify-between rounded-2xl border border-background/20 p-3.5 sm:p-4"
                  >
                    <dt className="text-xs leading-snug text-background/65 text-pretty sm:leading-5">
                      {metric.label}
                    </dt>
                    <dd className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                      {metric.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {activeProject.screenshots.length > 1 ? (
              <div
                className="mt-6 sm:mt-7"
                role="group"
                aria-label={`${activeProject.name} app screens`}
              >
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-background/65">
                  Screen
                </p>
                <div
                  ref={screenChipsRef}
                  className={cn(
                    "relative",
                    getScreenChipGroupClass(screenCount, compactChips),
                  )}
                >
                  {screenIndicator ? (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute top-0 left-0 rounded-full border border-background/55 bg-background/30 shadow-[0_0_12px_-2px_rgba(255,255,255,0.18)]",
                        screenTransitionReady && capabilities.motionAllowed
                          ? "transition-[transform,width,height,opacity] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)]"
                          : "transition-none",
                      )}
                      style={{
                        transform: `translate3d(${screenIndicator.left}px, ${screenIndicator.top}px, 0)`,
                        width: screenIndicator.width,
                        height: screenIndicator.height,
                        opacity: screenIndicator.opacity,
                      }}
                    />
                  ) : null}

                  {activeProject.screenshots.map((screenshot, index) => {
                    const isSelected = index === state.screenIndex;
                    return (
                      <button
                        key={screenshot}
                        ref={(el) => {
                          screenBtnRefs.current[index] = el;
                        }}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => selectScreen(index)}
                        className={getScreenChipButtonClass(
                          screenCount,
                          compactChips,
                        )}
                      >
                        <span className="relative z-1 truncate max-w-full">
                          {getScreenLabel(screenshot)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}


            <div
              className={
                compactChips
                  ? "mt-6 flex flex-wrap gap-3 border-t border-background/15 pt-5 sm:mt-7"
                  : "mt-6 grid grid-cols-2 gap-2 border-t border-background/15 pt-5 sm:mt-7"
              }
              role="group"
              aria-label="Project links"
            >
              <Button
                href={activeProject.caseStudyHref}
                className={
                  compactChips
                    ? "whitespace-nowrap bg-background px-3 text-foreground active:opacity-90 focus-visible:outline-background"
                    : `w-full min-w-0 whitespace-nowrap bg-background px-3 text-foreground active:opacity-90 focus-visible:outline-background${activeProject.storeUrl ? "" : " col-span-2"}`
                }
              >
                Read case study
              </Button>
              {activeProject.storeUrl ? (
                <Button
                  href={activeProject.storeUrl}
                  variant="secondary"
                  className={
                    compactChips
                      ? "whitespace-nowrap border-background/45 px-3 text-background active:scale-[0.98] active:border-background/55 active:bg-background/10 focus-visible:outline-background [@media(hover:hover)]:hover:border-background/55 [@media(hover:hover)]:hover:bg-background/10"
                      : "w-full min-w-0 whitespace-nowrap border-background/45 px-3 text-background active:scale-[0.98] active:border-background/55 active:bg-background/10 focus-visible:outline-background [@media(hover:hover)]:hover:border-background/55 [@media(hover:hover)]:hover:bg-background/10"
                  }
                >
                  View on Play Store
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        <div
          className={`relative overflow-hidden border-t border-background/15 bg-[#050505] p-8 sm:p-10 lg:border-l lg:border-t-0 lg:p-10 ${preferWebGLShowcase || capabilities.desktopLayout
            ? "min-h-176"
            : "min-h-144 lg:min-h-176"
            }`}
        >
          <div
            className={
              preferWebGLShowcase || mobile3DEligible ? "hidden" : "lg:hidden"
            }
          >
            <MobileProjectPhone
              project={activeProject}
              screenshotIndex={state.screenIndex}
            />
          </div>

          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-500 ${preferWebGLShowcase || mobile3DEligible
              ? "flex"
              : "hidden lg:flex"
              } ${sceneReady ? "opacity-0" : "opacity-100"}`}
          >
            {mobile3DEligible ? (
              <MobileProjectPhone
                project={activeProject}
                screenshotIndex={state.screenIndex}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center p-8">
                <div className={showcaseStageClassName}>
                  <ProductPhonePlaceholder
                    project={activeProject}
                    screenshotIndex={state.screenIndex}
                  />
                </div>
              </div>
            )}
          </div>

          {canRenderScene ? (
            <>
              <div
                className={`absolute inset-0 z-0 flex items-stretch justify-center px-8 transition-opacity duration-500 ${preferWebGLShowcase || mobile3DEligible
                  ? "flex"
                  : "hidden lg:flex"
                  } ${sceneReady
                    ? capabilities.finePointer
                      ? "pointer-events-auto opacity-100"
                      : "pointer-events-none opacity-100"
                    : "pointer-events-none opacity-0"
                  }`}
                aria-hidden={!sceneReady}
              >
                <div
                  className={`relative mx-auto h-full w-full max-w-154 ${capabilities.finePointer
                    ? sceneReady
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                    : "pointer-events-none"
                    }`}
                >
                  <SceneErrorBoundary onError={markSceneFailed}>
                    <MobileShowcaseScene
                      screenshot={activeScreenshot}
                      allScreenshots={allScreenshots}
                      enableDrag={capabilities.finePointer}
                      idleMotion={false}
                      isVisible={isInViewport}
                      performanceProfile={
                        mobile3DEligible ? "mobile" : "desktop"
                      }
                      playIntro={
                        sceneReady && isInViewport && capabilities.finePointer
                      }
                      onContextLost={handleContextLost}
                      onReady={handleSceneReady}
                    />
                  </SceneErrorBoundary>
                </div>
              </div>
              {sceneReady && capabilities.finePointer ? (
                <p className="pointer-events-none absolute bottom-5 left-5 right-5 z-20 text-center text-xs text-background/55">
                  Drag to rotate the Android device.
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}