"use client";

import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  ContactShadows,
  Environment,
  useEnvironment,
  useGLTF,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { getImageProps } from "next/image";
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  Color,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  SRGBColorSpace,
  setConsoleFunction,
  type Camera,
  type Group,
  type Mesh,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";

import { cn } from "@/lib/cn";
import {
  runInBackground,
  yieldToMain,
  yieldUntilQuiet,
} from "./sceneScheduler";

setConsoleFunction((type, message, ...rest) => {
  const text = [message, ...rest].map(String).join(" ");
  // Production only: benign teardown when leaving `/`; handled via webglcontextlost.
  if (
    process.env.NODE_ENV === "production" &&
    text.includes("WebGLRenderer: Context Lost")
  ) {
    return;
  }

  if (
    type === "warn" &&
    (text.includes("Clock: This module has been deprecated") ||
      (text.includes("Program Info Log") && text.includes("X4122")))
  ) {
    return;
  }

  const logger = console[type];
  if (typeof logger === "function") {
    logger(message, ...rest);
  }
});

type ShowcasePerformanceProfile = "desktop" | "mobile";

type MobileShowcaseSceneProps = {
  screenshot: string;
  allScreenshots?: string[];
  enableDrag: boolean;
  idleMotion?: boolean;
  isVisible?: boolean;
  performanceProfile?: ShowcasePerformanceProfile;
  playIntro: boolean;
  onContextLost: () => void;
  onReady: () => void;
};

const LimelightLamp = lazy(() =>
  import("./LimelightLamp").then((module) => ({
    default: module.LimelightLamp,
  })),
);

const MODEL_URL = "/models/android-phone.glb?v=perf-v16";
const HDR_URL = "/hdri/studio_small_08_512.hdr";
const restPose = { x: 0.12, y: -0.52 };
const frontPose = { x: 0, y: 0 };
const introLeft = { x: 0, y: 0.42 };
const introRight = { x: 0.08, y: -0.58 };
const introDuration = 2.45;
const pitchLimit = { min: -1.78, max: 1.78 };
const phoneScale = 0.78;

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function introTarget(elapsed: number) {
  if (elapsed < 0.75) {
    const k = easeInOut(elapsed / 0.75);
    return {
      x: MathUtils.lerp(frontPose.x, introLeft.x, k),
      y: MathUtils.lerp(frontPose.y, introLeft.y, k),
    };
  }

  if (elapsed < 1.7) {
    const k = easeInOut((elapsed - 0.75) / 0.95);
    return {
      x: MathUtils.lerp(introLeft.x, introRight.x, k),
      y: MathUtils.lerp(introLeft.y, introRight.y, k),
    };
  }

  if (elapsed < introDuration) {
    const k = easeInOut((elapsed - 1.7) / 0.75);
    return {
      x: MathUtils.lerp(introRight.x, restPose.x, k),
      y: MathUtils.lerp(introRight.y, restPose.y, k),
    };
  }

  return restPose;
}

async function compileScene(
  gl: WebGLRenderer,
  scene: Scene,
  camera: Camera,
) {
  await yieldUntilQuiet();

  const renderer = gl as WebGLRenderer & {
    compileAsync?: (scene: Scene, camera: Camera) => Promise<unknown>;
  };

  if (typeof renderer.compileAsync === "function") {
    await renderer.compileAsync(scene, camera);
    return;
  }

  renderer.compile(scene, camera);
}

function ContextLifecycle({
  onContextLost,
}: Pick<MobileShowcaseSceneProps, "onContextLost">) {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onContextLost();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost);
    return () => {
      canvas.removeEventListener("webglcontextlost", handleContextLost);
    };
  }, [gl, onContextLost]);

  return null;
}

function applySatinFrameMetal(mesh: Mesh) {
  const geometry = mesh.geometry;
  if (
    geometry.index &&
    geometry.getAttribute("uv") &&
    geometry.getAttribute("normal") &&
    !geometry.getAttribute("tangent")
  ) {
    geometry.computeTangents();
  }

  const hasTangent = Boolean(geometry.getAttribute("tangent"));

  mesh.material = new MeshPhysicalMaterial({
    color: new Color(0x4a4d52),
    metalness: 0.96,
    roughness: 0.38,
    anisotropy: hasTangent ? 0.78 : 0,
    anisotropyRotation: Math.PI / 2,
    envMapIntensity: 0.72,
    clearcoat: 0.08,
    clearcoatRoughness: 0.7,
    specularIntensity: 0.55,
  });
}

function applySideChromeFrame(mesh: Mesh) {
  const material = new MeshPhysicalMaterial({
    color: new Color(0x4a4d52),
    metalness: 1,
    roughness: 0.16,
    envMapIntensity: 1.15,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
  });

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
      varying float vEndFacing;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <beginnormal_vertex>",
      `#include <beginnormal_vertex>
      vEndFacing = smoothstep(0.32, 0.82, abs(normalize(objectNormal).y));`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <common>",
      `#include <common>
      varying float vEndFacing;`,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
      roughnessFactor = mix(roughnessFactor, 0.4, vEndFacing);`,
    );
  };

  mesh.material = material;
}

function applyBackGlassFinish(root: Group) {
  root.traverse((child) => {
    if (!("isMesh" in child) || !child.isMesh) {
      return;
    }

    const mesh = child as Mesh;
    const source = mesh.material;
    if (!source || Array.isArray(source)) {
      return;
    }

    if (mesh.name === "BackGlass") {
      mesh.material = new MeshPhysicalMaterial({
        color: new Color(0x1e1e1e),
        metalness: 0.07,
        roughness: 0.62,
        envMapIntensity: 0.2,
        clearcoat: 0.16,
        clearcoatRoughness: 0.68,
        vertexColors: Boolean(mesh.geometry.getAttribute("color")),
        side: DoubleSide,
      });
      return;
    }

    if (mesh.name === "BackLogoRD") {
      const next = source.clone();
      next.side = DoubleSide;
      next.polygonOffset = true;
      next.polygonOffsetFactor = -1;
      next.polygonOffsetUnits = -1;
      next.needsUpdate = true;
      mesh.material = next;
      return;
    }

    if (mesh.name === "Frame") {
      applySideChromeFrame(mesh);
      return;
    }

    if (mesh.name === "AntennaTop") {
      applySatinFrameMetal(mesh);
      return;
    }

    if (mesh.name === "GlassBezel") {
      const next = source.clone();
      if ("metalness" in next) {
        next.metalness = 0.04;
      }
      if ("roughness" in next) {
        next.roughness = 0.42;
      }
      if ("envMapIntensity" in next) {
        next.envMapIntensity = 0.12;
      }
      next.needsUpdate = true;
      mesh.material = next;
      return;
    }

    if (mesh.name.startsWith("LensCoverGlass")) {
      const next = source.clone();
      next.transparent = true;
      next.depthWrite = false;
      next.needsUpdate = true;
      mesh.material = next;
      mesh.renderOrder = 4;
      return;
    }

    const isChamferOrWall =
      mesh.name === "PunchOuterWall" ||
      mesh.name === "PunchBarrelWall" ||
      mesh.name === "PunchBarrelChamfer" ||
      mesh.name.endsWith("Chamfer") ||
      mesh.name.endsWith("BoreWall") ||
      mesh.name.endsWith("Floor") ||
      mesh.name.endsWith("Grill");
    const isDarkInterior =
      mesh.name === "PunchWell" ||
      mesh.name.endsWith("Hole") ||
      mesh.name.endsWith("Floor") ||
      mesh.name.endsWith("BoreWall") ||
      mesh.name.includes("Slit");

    if (isChamferOrWall || isDarkInterior) {
      const next = source.clone();
      if (isChamferOrWall) {
        next.side = DoubleSide;
      }
      if (isDarkInterior && "envMapIntensity" in next) {
        next.envMapIntensity = 0;
      }
      next.needsUpdate = true;
      mesh.material = next;
      return;
    }
  });
}

function getScreenshotSrc(screenshot: string) {
  return getImageProps({
    src: screenshot,
    alt: "",
    width: 1080,
    height: 2340,
    quality: 95,
  }).props.src;
}

const SCREEN_MAP_MAX_WIDTH = 720;

async function createScreenMap(image: HTMLImageElement, maxAnisotropy: number) {
  const scale = Math.min(1, SCREEN_MAP_MAX_WIDTH / Math.max(image.naturalWidth, 1));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });

  if (!context) {
    return null;
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(image, {
      resizeWidth: width,
      resizeHeight: height,
      resizeQuality: "high",
    });
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
  } else {
    context.drawImage(image, 0, 0, width, height);
  }

  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.flipY = true;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = maxAnisotropy;
  map.needsUpdate = true;
  return map;
}

const screenMapCache = new Map<string, Texture>();

async function loadScreenTexture(
  src: string,
  maxAnisotropy = 4,
): Promise<Texture | null> {
  const cached = screenMapCache.get(src);
  if (cached) {
    return cached;
  }

  return new Promise((resolve) => {
    const image = new window.Image();
    image.decoding = "async";

    const handleLoad = () => {
      void createScreenMap(image, maxAnisotropy)
        .then((nextMap) => {
          if (nextMap) {
            screenMapCache.set(src, nextMap);
            resolve(nextMap);
          } else {
            resolve(null);
          }
        })
        .catch(() => resolve(null));
    };

    image.src = src;
    if (image.complete && image.naturalWidth > 0) {
      handleLoad();
    } else {
      image.addEventListener("load", handleLoad, { once: true });
      image.addEventListener("error", () => resolve(null), { once: true });
    }
  });
}

function applyScreenMap(root: Group, map: Texture) {
  root.traverse((child) => {
    if (child.name !== "Screen" || !("isMesh" in child) || !child.isMesh) {
      return;
    }

    const mesh = child as Mesh;
    mesh.visible = true;
    const current = mesh.material;

    if (
      current instanceof MeshBasicMaterial &&
      current.name === "DisplayGlassBasicV5"
    ) {
      current.map = map;
      current.needsUpdate = true;
      return;
    }

    const screenMaterial = new MeshBasicMaterial({
      map,
      toneMapped: false,
    });
    screenMaterial.name = "DisplayGlassBasicV5";
    screenMaterial.customProgramCacheKey = () => "display-glass-basic-v5";
    screenMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWorldNormal;
        varying vec3 vWorldPos;`,
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 R = reflect(-V, N);
        float ndotv = max(dot(N, V), 0.0);

        // Preserve OLED headroom so glass sheen & lamp reflection stay visible on white UIs
        diffuseColor.rgb *= 0.88;

        // Subtle laminated cover-glass Fresnel sheen at oblique angles
        float glassFresnel = pow(1.0 - ndotv, 3.0) * 0.085;
        diffuseColor.rgb += vec3(0.95, 0.97, 1.0) * glassFresnel;

        // Ray-traced circular reflection of the hanging LimelightLamp disc at (0.06, 2.34, -0.68)
        if (R.y > 0.05) {
          float t = (2.34 - vWorldPos.y) / R.y;
          if (t > 0.0) {
            vec3 hit = vWorldPos + R * t;
            float dist = length(hit.xz - vec2(0.06, -0.68));
            float lampDisc = 1.0 - smoothstep(0.12, 0.21, dist);
            float lampHalo = exp(-dist * dist * 4.5) * 0.28;
            float upFade = smoothstep(0.05, 0.25, R.y);
            float refl = (lampDisc * 0.85 + lampHalo) * upFade;
            float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
            float weight = mix(0.22, 0.15, luma);
            diffuseColor.rgb += vec3(1.0, 0.96, 0.88) * refl * weight;
          }
        }`,
      );
    };
    mesh.material = screenMaterial;
  });
}

let loadingScreenTexture: Texture | null = null;

function getLoadingScreenTexture(): Texture {
  if (loadingScreenTexture) {
    return loadingScreenTexture;
  }

  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 780;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Dark sleek display
    ctx.fillStyle = "#0c0d0e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle skeleton cards
    ctx.fillStyle = "#181a1d";
    const ctx2d = ctx as CanvasRenderingContext2D & {
      roundRect?: (x: number, y: number, w: number, h: number, r: number) => void;
    };
    if (typeof ctx2d.roundRect === "function") {
      ctx2d.roundRect(24, 70, 312, 120, 16);
      ctx2d.fill();
      ctx2d.roundRect(24, 210, 312, 280, 16);
      ctx2d.fill();
    } else {
      ctx2d.fillRect(24, 70, 312, 120);
      ctx2d.fillRect(24, 210, 312, 280);
    }

    // Centered loading ring
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(180, 390, 26, 0, Math.PI * 1.5);
    ctx.stroke();

    // Subtle label
    ctx.font = "12px monospace";
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.textAlign = "center";
    ctx.fillText("LOADING", 180, 440);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  loadingScreenTexture = texture;
  return texture;
}

function ScreenTexture({
  screenshot,
  allScreenshots,
  sceneReady,
  root,
  onTextureReady,
}: {
  screenshot: string;
  allScreenshots?: string[];
  sceneReady: boolean;
  root: Group;
  onTextureReady: () => void;
}) {
  const src = getScreenshotSrc(screenshot);
  const readyRef = useRef(false);
  const requestIdRef = useRef(0);
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const maxAnisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());

  // Background pre-warming of remaining showcase screen textures only after 3D is revealed
  useEffect(() => {
    if (!sceneReady || !allScreenshots || allScreenshots.length === 0) {
      return;
    }

    let cancelled = false;
    runInBackground(() => {
      if (cancelled) return;
      void (async () => {
        for (const item of allScreenshots) {
          if (cancelled) break;
          const itemSrc = getScreenshotSrc(item);
          if (!screenMapCache.has(itemSrc)) {
            await yieldUntilQuiet();
            if (cancelled) break;
            await loadScreenTexture(itemSrc, maxAnisotropy);
            await yieldToMain();
          }
        }
      })();
    });

    return () => {
      cancelled = true;
    };
  }, [allScreenshots, maxAnisotropy, sceneReady]);

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    const apply = (map: Texture, isRealTexture: boolean) => {
      if (requestId !== requestIdRef.current) {
        return;
      }

      applyScreenMap(root, map);
      invalidate();

      if (isRealTexture && !readyRef.current) {
        readyRef.current = true;
        onTextureReady();
      }
    };

    const cached = screenMapCache.get(src);
    if (cached) {
      apply(cached, true);
      return;
    }

    // Immediately show the loading placeholder so it never stays stuck on the old screen
    apply(getLoadingScreenTexture(), false);

    let cancelled = false;
    void loadScreenTexture(src, maxAnisotropy).then((nextMap) => {
      if (cancelled || requestId !== requestIdRef.current || !nextMap) {
        return;
      }
      apply(nextMap, true);
    });

    return () => {
      cancelled = true;
    };
  }, [invalidate, maxAnisotropy, onTextureReady, root, src]);

  return null;
}

function CompileAfterEnvironment({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      await compileScene(gl, scene, camera);
      await yieldUntilQuiet();
      if (cancelled) {
        return;
      }

      invalidate();
      onReady();
    })();

    return () => {
      cancelled = true;
    };
  }, [camera, gl, invalidate, onReady, scene]);

  return null;
}

function ShowcaseWarmup({
  textureReady,
  onReady,
}: {
  textureReady: boolean;
  onReady: () => void;
}) {
  if (!textureReady) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <Environment files={HDR_URL} environmentIntensity={0.9} />
      <Suspense fallback={null}>
        <LimelightLamp />
      </Suspense>
      <ContactShadows
        position={[0, -1.98, 0]}
        opacity={0.28}
        scale={7}
        blur={2.8}
        far={3.8}
        frames={1}
        resolution={256}
      />
      {/* Soft backdrop shadow cast behind the phone onto the studio wall from the overhead lamp */}
      <ContactShadows
        position={[0, 0, -1.85]}
        rotation={[Math.PI / 2, 0, 0]}
        opacity={0.52}
        scale={[3.6, 6.2]}
        blur={2.4}
        far={2.8}
        frames={1}
        resolution={256}
      />
      <CompileAfterEnvironment onReady={onReady} />
    </Suspense>
  );
}

function GltfPhone({
  screenshot,
  allScreenshots,
  sceneReady,
  onTextureReady,
}: {
  screenshot: string;
  allScreenshots?: string[];
  sceneReady: boolean;
  onTextureReady: () => void;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const root = useMemo(() => {
    const cloned = scene.clone(true);
    applyBackGlassFinish(cloned);
    return cloned;
  }, [scene]);

  return (
    <group>
      <primitive object={root} />
      <Suspense fallback={null}>
        <ScreenTexture
          screenshot={screenshot}
          allScreenshots={allScreenshots}
          sceneReady={sceneReady}
          root={root}
          onTextureReady={onTextureReady}
        />
      </Suspense>
    </group>
  );
}

function ProductPhone({
  screenshot,
  allScreenshots,
  enableDrag,
  idleMotion = false,
  playIntro,
  sceneReady,
  stageRef,
  onGrabbingChange,
  onTextureReady,
}: Pick<
  MobileShowcaseSceneProps,
  "screenshot" | "allScreenshots" | "enableDrag" | "idleMotion" | "playIntro"
> & {
  sceneReady: boolean;
  stageRef: RefObject<HTMLDivElement | null>;
  onGrabbingChange: (grabbing: boolean) => void;
  onTextureReady: () => void;
}) {
  const groupRef = useRef<Group>(null);
  const [textureReady, setTextureReady] = useState(false);
  const handleTextureReady = useCallback(() => {
    setTextureReady(true);
    onTextureReady();
  }, [onTextureReady]);
  const targetRotation = useRef({ ...frontPose });
  const introStarted = useRef(false);
  const intro = useRef({
    active: false,
    elapsed: 0,
  });
  const idle = useRef({
    elapsed: 0,
  });
  const drag = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
  });
  const invalidate = useThree((state) => state.invalidate);

  const skipScreenshotPoseReset = useRef(true);

  useEffect(() => {
    if (skipScreenshotPoseReset.current) {
      skipScreenshotPoseReset.current = false;
      return;
    }

    intro.current.active = false;
    drag.current.vx = 0;
    drag.current.vy = 0;
    targetRotation.current.x = restPose.x;
    targetRotation.current.y = restPose.y;
    idle.current.elapsed = 0;
    invalidate();
  }, [invalidate, screenshot]);

  useEffect(() => {
    if (!playIntro || introStarted.current) {
      return;
    }

    introStarted.current = true;
    intro.current.active = true;
    intro.current.elapsed = 0;
    targetRotation.current = { ...frontPose };

    const group = groupRef.current;
    if (group) {
      group.rotation.x = frontPose.x;
      group.rotation.y = frontPose.y;
    }

    invalidate();
  }, [invalidate, playIntro]);

  useEffect(() => {
    if (!textureReady) {
      return;
    }

    invalidate();
  }, [invalidate, textureReady]);

  useEffect(() => {
    const stage = stageRef.current;

    if (!stage || !enableDrag) {
      return;
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!drag.current.active) {
        return;
      }

      const dx = event.clientX - drag.current.lastX;
      const dy = event.clientY - drag.current.lastY;
      drag.current.lastX = event.clientX;
      drag.current.lastY = event.clientY;

      const yaw = dx * 0.0085;
      const pitch = dy * 0.0085;
      targetRotation.current.y += yaw;
      targetRotation.current.x = MathUtils.clamp(
        targetRotation.current.x + pitch,
        pitchLimit.min,
        pitchLimit.max,
      );
      drag.current.vx = yaw;
      drag.current.vy = pitch;
      invalidate();
    };

    const onPointerUp = () => {
      if (!drag.current.active) {
        return;
      }

      drag.current.active = false;
      onGrabbingChange(false);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || drag.current.active) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      intro.current.active = false;
      drag.current.active = true;
      drag.current.lastX = event.clientX;
      drag.current.lastY = event.clientY;
      drag.current.vx = 0;
      drag.current.vy = 0;
      onGrabbingChange(true);
      invalidate();
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
    };

    const canvas = stage.querySelector("canvas");
    stage.addEventListener("pointerdown", onPointerDown, true);
    canvas?.addEventListener("pointerdown", onPointerDown, true);

    return () => {
      stage.removeEventListener("pointerdown", onPointerDown, true);
      canvas?.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [enableDrag, invalidate, onGrabbingChange, stageRef]);

  useFrame((_, delta) => {
    const group = groupRef.current;

    if (!group) {
      return;
    }

    const dt = Math.min(delta, 1 / 30);

    if (intro.current.active && !drag.current.active) {
      intro.current.elapsed += dt;
      const next = introTarget(intro.current.elapsed);
      targetRotation.current.x = next.x;
      targetRotation.current.y = next.y;

      if (intro.current.elapsed >= introDuration) {
        intro.current.active = false;
        targetRotation.current.x = restPose.x;
        targetRotation.current.y = restPose.y;
      }
    } else if (idleMotion && !drag.current.active) {
      idle.current.elapsed += dt;
      targetRotation.current.y =
        restPose.y + Math.sin(idle.current.elapsed * 0.32) * 0.16;
      targetRotation.current.x =
        restPose.x + Math.sin(idle.current.elapsed * 0.21) * 0.035;
    } else if (!drag.current.active) {
      targetRotation.current.y += drag.current.vx;
      targetRotation.current.x = MathUtils.clamp(
        targetRotation.current.x + drag.current.vy,
        pitchLimit.min,
        pitchLimit.max,
      );
      const decay = Math.pow(0.935, dt * 60);
      drag.current.vx *= decay;
      drag.current.vy *= decay;

      if (Math.abs(drag.current.vx) < 0.00006) {
        drag.current.vx = 0;
      }

      if (Math.abs(drag.current.vy) < 0.00006) {
        drag.current.vy = 0;
      }
    }

    const damping = drag.current.active ? 22 : intro.current.active ? 6 : 8;
    group.rotation.x = MathUtils.damp(
      group.rotation.x,
      targetRotation.current.x,
      damping,
      dt,
    );
    group.rotation.y = MathUtils.damp(
      group.rotation.y,
      targetRotation.current.y,
      damping,
      dt,
    );

    const stillMoving =
      intro.current.active ||
      drag.current.active ||
      idleMotion ||
      Math.abs(drag.current.vx) > 0 ||
      Math.abs(drag.current.vy) > 0 ||
      Math.abs(group.rotation.x - targetRotation.current.x) > 0.0004 ||
      Math.abs(group.rotation.y - targetRotation.current.y) > 0.0004;

    if (stillMoving) {
      invalidate();
    }
  });

  return (
    <group>
      <group
        ref={groupRef}
        rotation={[frontPose.x, frontPose.y, 0]}
        scale={phoneScale}
      >
        <Suspense fallback={null}>
          <GltfPhone
            screenshot={screenshot}
            allScreenshots={allScreenshots}
            sceneReady={sceneReady}
            onTextureReady={handleTextureReady}
          />
        </Suspense>
      </group>
    </group>
  );
}

export function MobileShowcaseScene({
  screenshot,
  allScreenshots,
  enableDrag,
  idleMotion = false,
  isVisible = true,
  performanceProfile = "desktop",
  playIntro,
  onContextLost,
  onReady,
}: MobileShowcaseSceneProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [textureReady, setTextureReady] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const isMobileProfile = performanceProfile === "mobile";
  const handleTextureReady = useCallback(() => {
    setTextureReady(true);
  }, []);
  const handleWarmupReady = useCallback(() => {
    setSceneReady(true);
    onReady();
  }, [onReady]);

  return (
    <div
      ref={stageRef}
      className={cn(
        "h-full w-full select-none",
        enableDrag ? "touch-none" : null,
        enableDrag ? (grabbing ? "cursor-grabbing" : "cursor-grab") : null,
      )}
      style={enableDrag ? undefined : { pointerEvents: "none" }}
    >
      <Canvas
        className="h-full w-full"
        style={enableDrag ? undefined : { pointerEvents: "none" }}
        frameloop={grabbing || (idleMotion && isVisible) ? "always" : "demand"}
        camera={{ position: [0.1, 0.04, 10.2], fov: 28.5 }}
        dpr={isMobileProfile || idleMotion ? 1 : [1, 1.5]}
        gl={{
          alpha: true,
          antialias: !isMobileProfile,
          powerPreference: isMobileProfile || idleMotion
            ? "default"
            : "high-performance",
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <hemisphereLight args={["#e4e2de", "#1a1b1e", 0.32]} />
        <ambientLight intensity={0.2} />
        <directionalLight position={[5, 4, 4]} intensity={0.5} />
        <directionalLight position={[6, 0.4, 0.2]} intensity={0.24} />
        <directionalLight position={[0.2, 7.2, 4.5]} intensity={0.22} color="#f5f3ef" />
        <directionalLight position={[0.35, 3.2, -6]} intensity={0.16} color="#f2f2f4" />

        <ContextLifecycle onContextLost={onContextLost} />
        <ProductPhone
          screenshot={screenshot}
          allScreenshots={allScreenshots}
          enableDrag={enableDrag}
          idleMotion={idleMotion}
          playIntro={playIntro}
          sceneReady={sceneReady}
          stageRef={stageRef}
          onGrabbingChange={setGrabbing}
          onTextureReady={handleTextureReady}
        />
        <ShowcaseWarmup textureReady={textureReady} onReady={handleWarmupReady} />
      </Canvas>
    </div>
  );
}

export function preloadShowcaseAssets() {
  useGLTF.preload(MODEL_URL);
  useEnvironment.preload({ files: HDR_URL });
}