import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

import type { CastleVariant, ProgressSource } from "./castle-canvas";

const CastleCanvas = lazy(() => import("./castle-canvas"));

interface CastleSceneProps {
  sceneImage: string;
  variant?: CastleVariant;
  progress?: ProgressSource | undefined;
  imageClassName?: string;
}

/**
 * SSR-safe wrapper around the WebGL castle scene. Renders a static image until the
 * client is ready (and whenever WebGL is unavailable or motion is reduced), then
 * upgrades in place to the interactive three.js environment.
 */
export function CastleScene({
  sceneImage,
  variant = "opening",
  progress,
  imageClassName = "story-castle-art",
}: CastleSceneProps) {
  const reduceMotion = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
      setWebglReady(Boolean(gl));
      if (gl) {
        (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
      }
    } catch {
      setWebglReady(false);
    }
  }, []);

  useEffect(() => {
    if (!mounted || reduceMotion) return;
    const element = wrapRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setVisible(entry.isIntersecting);
        });
      },
      { rootMargin: "220px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [mounted, reduceMotion]);

  const showCanvas = mounted && webglReady && !reduceMotion && visible;

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className={`story-webgl story-webgl--${variant}${showCanvas ? " story-webgl--live" : ""}`}
      data-webgl={showCanvas ? "on" : "off"}
    >
      <img
        alt=""
        aria-hidden="true"
        className={`${imageClassName} story-webgl-fallback`}
        fetchPriority={variant === "opening" ? "high" : "auto"}
        loading={variant === "opening" ? "eager" : "lazy"}
        src={sceneImage}
      />
      {showCanvas && (
        <Suspense fallback={null}>
          <CastleCanvas progress={progress} variant={variant} />
        </Suspense>
      )}
    </div>
  );
}
