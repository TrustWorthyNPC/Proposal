import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  m as motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDown, Heart } from "lucide-react";

export const STORY_EASE = [0.22, 1, 0.36, 1] as const;

export const STORY_SPRING = {
  type: "spring",
  stiffness: 110,
  damping: 18,
  mass: 0.9,
} as const;

const STORY_CHAPTERS = [
  { id: "opening", act: "Act I", label: "The Castle Gates" },
  { id: "chapter-one", act: "Act II", label: "Gallery Wall" },
  { id: "letter", act: "Act III", label: "Candlelit Study" },
  { id: "favourites", act: "Act IV", label: "Stone Alcoves" },
  { id: "note", act: "Act V", label: "Parapet Note" },
  { id: "invitation", act: "Act VI", label: "Moonlit Balcony" },
] as const;

interface MoteSpec {
  id: number;
  left: string;
  top: string;
  size: number;
  driftX: number;
  driftY: number;
  duration: number;
  delay: number;
  tint: "pearl" | "silver" | "blue";
}

function buildDeterministicMotes(count: number, seedOffset: number): MoteSpec[] {
  const tints: MoteSpec["tint"][] = ["pearl", "silver", "blue"];
  return Array.from({ length: count }, (_, index) => {
    const n = index + 1 + seedOffset;
    const pseudoA = Math.sin(n * 12.9898) * 43758.5453;
    const pseudoB = Math.sin(n * 78.233) * 24634.6345;
    const randA = pseudoA - Math.floor(pseudoA);
    const randB = pseudoB - Math.floor(pseudoB);

    return {
      id: index,
      left: `${(randA * 92 + 4).toFixed(2)}%`,
      top: `${(randB * 88 + 6).toFixed(2)}%`,
      size: 2 + (index % 3) * 1.4,
      driftX: (index % 2 === 0 ? 1 : -1) * (12 + (index % 5) * 6),
      driftY: -(18 + (index % 4) * 10),
      duration: 6.5 + (index % 5) * 1.8,
      delay: (index % 6) * 0.65,
      tint: tints[index % tints.length] ?? "silver",
    };
  });
}

/**
 * Floating luminous moon-dust motes with deterministic positions so SSR and client match.
 */
export function MoonlightMotes({
  count = 18,
  seedOffset = 0,
  className = "",
}: {
  count?: number;
  seedOffset?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "240px" });
  const motes = buildDeterministicMotes(count, seedOffset);

  if (reduceMotion) return null;

  return (
    <div ref={ref} aria-hidden="true" className={`story-motes ${className}`}>
      {inView &&
        motes.map((mote) => (
          <motion.span
            key={mote.id}
            className={`story-mote story-mote--${mote.tint}`}
            style={{
              left: mote.left,
              top: mote.top,
              width: `${mote.size}px`,
              height: `${mote.size}px`,
            }}
            animate={{
              x: [0, mote.driftX, mote.driftX * -0.45, 0],
              y: [0, mote.driftY, mote.driftY * 0.4, 0],
              opacity: [0.12, 0.72, 0.25, 0.12],
              scale: [0.85, 1.35, 0.95, 0.85],
            }}
            transition={{
              duration: mote.duration,
              delay: mote.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
    </div>
  );
}

/**
 * Top luminous scroll thread plus a subtle desktop chapter rail for smooth navigation.
 */
export function StoryScrollThread() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const updateActiveChapter = () => {
      const viewportMid = window.scrollY + window.innerHeight * 0.42;
      let current = 0;

      STORY_CHAPTERS.forEach((chapter, index) => {
        const element = document.getElementById(chapter.id);
        if (element && element.offsetTop <= viewportMid) {
          current = index;
        }
      });

      setActiveIndex(current);
    };

    updateActiveChapter();
    window.addEventListener("scroll", updateActiveChapter, { passive: true });
    window.addEventListener("resize", updateActiveChapter, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateActiveChapter);
      window.removeEventListener("resize", updateActiveChapter);
    };
  }, []);

  const scrollToChapter = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <>
      <div aria-hidden="true" className="story-progress-track">
        <motion.div
          className="story-progress-fill"
          style={{ scaleX: reduceMotion ? scrollYProgress : smoothProgress }}
        />
      </div>

      <div aria-hidden="true" className="story-depth-hud">
        <span className="story-depth-act">{STORY_CHAPTERS[activeIndex]?.act}</span>
        <span className="story-depth-sep" />
        <span className="story-depth-room">{STORY_CHAPTERS[activeIndex]?.label}</span>
      </div>

      <nav aria-label="Story chapters" className="story-chapter-rail">
        {STORY_CHAPTERS.map((chapter, index) => {
          const active = index === activeIndex;
          const passed = index < activeIndex;
          return (
            <button
              key={chapter.id}
              aria-current={active ? "location" : undefined}
              aria-label={`Jump to ${chapter.label}`}
              className={`story-rail-dot${active ? " story-rail-dot--active" : ""}${passed ? " story-rail-dot--passed" : ""}`}
              onClick={() => scrollToChapter(chapter.id)}
              type="button"
            >
              <span className="story-rail-tooltip">
                {chapter.act} · {chapter.label}
              </span>
              <span aria-hidden="true" className="story-rail-pip" />
            </button>
          );
        })}
      </nav>
    </>
  );
}

/**
 * Soft moonlit radial glow that trails the pointer on fine-pointer devices.
 */
export function CursorMoonlight() {
  const reduceMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const pointerX = useMotionValue(-300);
  const pointerY = useMotionValue(-300);
  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 24, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 24, mass: 0.5 });

  useEffect(() => {
    if (reduceMotion) return;
    const finePointer = window.matchMedia?.("(pointer: fine)")?.matches;
    if (!finePointer) return;

    setEnabled(true);
    const onPointerMove = (event: PointerEvent) => {
      pointerX.set(event.clientX);
      pointerY.set(event.clientY);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [pointerX, pointerY, reduceMotion]);

  if (!enabled || reduceMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="story-cursor-glow"
      style={{
        x: smoothX,
        y: smoothY,
      }}
    />
  );
}

/**
 * Smooth scroll-linked parallax wrapper for atmospheric background artwork.
 */
export function ParallaxBackdrop({
  children,
  range = 42,
  className = "",
}: {
  children: ReactNode;
  range?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-range, range]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.06, 1.02, 1.08]);

  return (
    <div ref={ref} aria-hidden="true" className={`story-parallax-wrap ${className}`}>
      <motion.div
        className="story-parallax-inner"
        {...(!reduceMotion ? { style: { y, scale } } : {})}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Pointer-reactive 3D tilt container with silky spring return.
 */
export function InteractiveTilt({
  children,
  className = "",
  maxTilt = 6,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const reduceMotion = useReducedMotion();
  const rotateX = useSpring(0, { stiffness: 200, damping: 22 });
  const rotateY = useSpring(0, { stiffness: 200, damping: 22 });
  const rectRef = useRef<DOMRect | null>(null);

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType === "touch") return;
    rectRef.current = event.currentTarget.getBoundingClientRect();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || event.pointerType === "touch") return;
    const rect = rectRef.current ?? event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    rotateX.set(-py * maxTilt * 2);
    rotateY.set(px * maxTilt * 2);
  };

  const handlePointerLeave = () => {
    rectRef.current = null;
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      className={`story-tilt-wrap ${className}`}
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      {...(!reduceMotion
        ? {
            style: {
              rotateX,
              rotateY,
              transformPerspective: 1000,
              transformStyle: "preserve-3d",
            },
          }
        : {})}
    >
      {children}
    </motion.div>
  );
}

/**
 * Multi-plane 3D starfield responding smoothly to vertical scroll for spatial depth.
 */
export function Starfield3D() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const yFar = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const yMid = useTransform(scrollYProgress, [0, 1], [0, -160]);
  const yNear = useTransform(scrollYProgress, [0, 1], [0, -280]);

  return (
    <div aria-hidden="true" className="story-starfield-3d">
      <motion.div
        className="story-star-plane story-star-plane--far"
        {...(!reduceMotion ? { style: { y: yFar } } : {})}
      />
      <motion.div
        className="story-star-plane story-star-plane--mid"
        {...(!reduceMotion ? { style: { y: yMid } } : {})}
      />
      <motion.div
        className="story-star-plane story-star-plane--near"
        {...(!reduceMotion ? { style: { y: yNear } } : {})}
      />
    </div>
  );
}

/**
 * Subtle 3D angled architectural corridor walls framing castle interior scenes.
 */
export function CorridorWalls3D() {
  return (
    <div aria-hidden="true" className="story-corridor-3d">
      <div className="story-corridor-wall story-corridor-wall--left" />
      <div className="story-corridor-wall story-corridor-wall--right" />
      <div className="story-corridor-floor" />
    </div>
  );
}

/**
 * Flowing luminous horizon ribbon bridging adjacent story sections.
 */
export function FlowingDivider({ variant = "dark" }: { variant?: "dark" | "paper" }) {
  const reduceMotion = useReducedMotion();

  return (
    <div aria-hidden="true" className={`story-flow-divider story-flow-divider--${variant}`}>
      <motion.span
        className="story-flow-pulse"
        {...(!reduceMotion
          ? {
              whileInView: { x: ["-35%", "135%"] },
              viewport: { once: false },
              transition: { duration: 6.5, repeat: Infinity, ease: "easeInOut" },
            }
          : {})}
      />
    </div>
  );
}

/**
 * Soft floating chapter transition button that guides the reader onward smoothly.
 */
export function StoryFlowCue({
  targetId,
  label,
  tone = "light",
}: {
  targetId: string;
  label: string;
  tone?: "light" | "dark";
}) {
  const reduceMotion = useReducedMotion();

  const handleClick = () => {
    document.getElementById(targetId)?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className="story-flow-cue-wrap">
      <motion.button
        className={`story-flow-cue story-flow-cue--${tone}`}
        onClick={handleClick}
        type="button"
        {...(!reduceMotion
          ? {
              whileHover: { y: 3, scale: 1.03 },
              whileTap: { scale: 0.97 },
              transition: STORY_SPRING,
            }
          : {})}
      >
        <span>{label}</span>
        <motion.span
          aria-hidden="true"
          className="story-flow-cue-icon"
          {...(!reduceMotion
            ? {
                whileInView: { y: [0, 3.5, 0] },
                viewport: { once: false },
                transition: { duration: 2.2, repeat: Infinity, ease: "easeInOut" },
              }
            : {})}
        >
          <ArrowDown className="size-3.5" />
        </motion.span>
      </motion.button>
    </div>
  );
}

export interface SkyBurst {
  id: number;
  x: number;
  y: number;
}

/**
 * Radial particle burst rendered at click coordinates for interactive celebration moments.
 */
export function SparkleBurstLayer({ bursts }: { bursts: SkyBurst[] }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion || bursts.length === 0) return null;

  const rays = Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2;
    const distance = 44 + (index % 3) * 18;
    return {
      id: index,
      dx: Math.cos(angle) * distance,
      dy: Math.sin(angle) * distance,
    };
  });

  return (
    <div aria-hidden="true" className="story-burst-layer">
      {bursts.map((burst) => (
        <div
          key={burst.id}
          className="story-burst-origin"
          style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
        >
          {rays.map((ray) => (
            <motion.span
              key={ray.id}
              className="story-burst-spark"
              initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
              animate={{ x: ray.dx, y: ray.dy, scale: [0.6, 1.3, 0], opacity: [1, 0.9, 0] }}
              transition={{ duration: 0.85, ease: STORY_EASE }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Romantic circular heart seal with a realistic lub-dub heartbeat and expanding pulse ring.
 */
export function HeartbeatSeal({
  className = "",
  tone = "paper",
  onClick,
  ariaLabel = "Beating heart seal",
}: {
  className?: string;
  tone?: "paper" | "dark";
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const reduceMotion = useReducedMotion();

  const inner = (
    <>
      {!reduceMotion && (
        <motion.span
          aria-hidden="true"
          className="story-heartbeat-ring"
          animate={{ scale: [0.92, 1.6], opacity: [0.58, 0] }}
          transition={{ duration: 1.45, repeat: Infinity, ease: "easeOut" }}
        />
      )}
      <motion.span
        aria-hidden="true"
        className="story-heartbeat-icon"
        {...(!reduceMotion
          ? {
              animate: { scale: [1, 1.24, 1.05, 1.32, 1, 1] },
              transition: {
                duration: 1.45,
                times: [0, 0.14, 0.28, 0.42, 0.65, 1],
                repeat: Infinity,
                ease: "easeInOut",
              },
            }
          : {})}
      >
        <Heart className="size-4 fill-current" />
      </motion.span>
    </>
  );

  if (onClick) {
    return (
      <motion.button
        aria-label={ariaLabel}
        className={`story-heartbeat-seal story-heartbeat-seal--${tone} story-heartbeat-seal--interactive ${className}`}
        onClick={onClick}
        title="Send a heartbeat"
        type="button"
        {...(!reduceMotion ? { whileHover: { scale: 1.12 }, whileTap: { scale: 0.9 } } : {})}
      >
        {inner}
      </motion.button>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`story-heartbeat-seal story-heartbeat-seal--${tone} ${className}`}
    >
      {inner}
    </span>
  );
}

/**
 * Poetic storybook narrator bridge guiding the reader from one castle room to the next.
 */
export function StorySceneBridge({
  chapter,
  text,
  tone = "dark",
}: {
  chapter: string;
  text: string;
  tone?: "dark" | "wall";
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={`story-scene-bridge story-scene-bridge--${tone}`}
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.75, ease: STORY_EASE }}
    >
      <span className="story-scene-bridge-chapter">{chapter}</span>
      <span aria-hidden="true" className="story-scene-bridge-rule" />
      <p className="story-scene-bridge-text">{text}</p>
    </motion.div>
  );
}

/**
 * Occasional shooting stars gliding softly across the moonlit balcony sky.
 */
export function ShootingStars() {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;

  const stars = [
    { id: 1, top: "14%", left: "18%", delay: 1.5, duration: 5.5 },
    { id: 2, top: "24%", left: "62%", delay: 4.8, duration: 6.4 },
    { id: 3, top: "10%", left: "42%", delay: 8.2, duration: 7.0 },
  ];

  return (
    <div aria-hidden="true" className="story-shooting-stars">
      {stars.map((star) => (
        <motion.span
          key={star.id}
          className="story-shooting-star"
          style={{ top: star.top, left: star.left }}
          initial={{ opacity: 0, x: 0, y: 0, scaleX: 0.3 }}
          animate={{
            opacity: [0, 0.9, 0.9, 0],
            x: [0, 140, 220],
            y: [0, 62, 98],
            scaleX: [0.3, 1.2, 0.4],
          }}
          transition={{
            duration: 1.35,
            delay: star.delay,
            repeat: Infinity,
            repeatDelay: star.duration,
            ease: "easeOut",
          }}
        />
      ))}
    </div>
  );
}
