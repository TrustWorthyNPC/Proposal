import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m as motion,
  useInView,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Camera,
  Heart,
  Share2,
  Sparkles,
  Utensils,
  Volume2,
  VolumeX,
} from "lucide-react";

import { CastleScene } from "@/components/story/castle-scene";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  CorridorWalls3D,
  CursorMoonlight,
  FlowingDivider,
  HeartbeatSeal,
  InteractiveTilt,
  MoonlightMotes,
  ParallaxBackdrop,
  STORY_EASE,
  STORY_SPRING,
  ShootingStars,
  SparkleBurstLayer,
  Starfield3D,
  StoryFlowCue,
  StorySceneBridge,
  StoryScrollThread,
  type SkyBurst,
} from "@/components/story/story-motion";
import { storyContent } from "@/content/story";
import { getNoButtonLabel, getNoFollowup, shouldRevealKitten } from "@/lib/invitation-state";
import { buildDateInvite } from "@/lib/date-invite";

type Memory = (typeof storyContent.gallery.memories)[number];
type Favourite = (typeof storyContent.favourites.cards)[number];

const MUSIC_VOLUME_KEY = "story-music-volume";
const MUSIC_ENABLED_KEY = "story-music-enabled";

const FAVOURITE_SECRET_NOTES: Record<Favourite["id"], string> = {
  captain: "P.S. Tanishka, I'd choose your side in every universe — without a second thought.",
  fries:
    "P.S. Kittu, you can steal as many fries as you want; watching you smile is my favourite part.",
  food: "P.S. Tanu, every last bite is yours if you just look at me like that.",
};

const NO_HOP_OFFSETS = [
  { x: 0, y: 0 },
  { x: 14, y: -6 },
  { x: -16, y: 5 },
  { x: 18, y: 6 },
  { x: -14, y: -7 },
  { x: 12, y: 4 },
  { x: -10, y: -4 },
];

const CONSTELLATION_CLUES = [
  {
    id: 0,
    label: "Star I",
    clue: "Someone who makes even ordinary days feel special...",
  },
  {
    id: 1,
    label: "Star II",
    clue: "Someone I'd happily share my very last fry with...",
  },
  {
    id: 2,
    label: "Star III",
    clue: "Someone I really, really want to spend more time with...",
  },
] as const;

export function StoryExperience() {
  const reduceMotion = Boolean(useReducedMotion());
  const [noClicks, setNoClicks] = useState(0);
  const [noHoverHop, setNoHoverHop] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [celebrationBurst, setCelebrationBurst] = useState(0);
  const [skyBursts, setSkyBursts] = useState<SkyBurst[]>([]);

  const [selectedMemoryIndex, setSelectedMemoryIndex] = useState<number | null>(null);
  const [likedMemories, setLikedMemories] = useState<Record<string, boolean>>({});

  const [letterUnsealed, setLetterUnsealed] = useState(false);
  const [highlightedParagraph, setHighlightedParagraph] = useState<number | null>(null);

  const [activeFavourite, setActiveFavourite] = useState<string | null>(null);
  const [discoveredFavourites, setDiscoveredFavourites] = useState<Record<string, boolean>>({});

  const [noteOpened, setNoteOpened] = useState(false);
  const [noteStampCount, setNoteStampCount] = useState(0);
  const [nicknameIndex, setNicknameIndex] = useState(0);
  const [puzzleStep, setPuzzleStep] = useState<0 | 1 | 2 | 3>(0);
  const [puzzleHint, setPuzzleHint] = useState<string | null>(null);
  const [surpriseOpened, setSurpriseOpened] = useState(false);
  const [shareLabel, setShareLabel] = useState("Share this story");
  const [lightboxZoomed, setLightboxZoomed] = useState(false);

  const [musicOn, setMusicOn] = useState(false);
  const [musicVolume, setMusicVolume] = useState(() => {
    if (typeof window === "undefined") return 0.42;
    try {
      const stored = Number(window.localStorage.getItem(MUSIC_VOLUME_KEY));
      if (Number.isFinite(stored) && stored >= 0 && stored <= 1) return stored;
    } catch {
      // Ignore storage access errors (private mode, disabled storage).
    }
    return 0.42;
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const oscillatorsRef = useRef<OscillatorNode[]>([]);
  const musicIntervalRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);
  const toggleMusicRef = useRef<() => Promise<void>>(async () => {});

  const openingScrollRef = useRef<HTMLDivElement | null>(null);
  const gallerySectionRef = useRef<HTMLElement | null>(null);
  const letterSectionRef = useRef<HTMLElement | null>(null);
  const favouritesSectionRef = useRef<HTMLElement | null>(null);
  const noteSectionRef = useRef<HTMLElement | null>(null);
  const invitationSectionRef = useRef<HTMLElement | null>(null);
  const burstIdRef = useRef(0);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const ignoreLightboxClickRef = useRef(false);

  const skyParallaxX = useSpring(0, { stiffness: 70, damping: 20 });
  const skyParallaxY = useSpring(0, { stiffness: 70, damping: 20 });

  const { scrollYProgress: openingScroll } = useScroll({
    target: openingScrollRef,
    offset: ["start start", "end start"],
  });
  const gateLeftX = useTransform(openingScroll, [0, 0.42], ["0%", "-106%"]);
  const gateLeftRotateY = useTransform(openingScroll, [0, 0.42], [0, -78]);
  const gateRightX = useTransform(openingScroll, [0, 0.42], ["0%", "106%"]);
  const gateRightRotateY = useTransform(openingScroll, [0, 0.42], [0, 78]);
  const gateSeamOpacity = useTransform(openingScroll, [0, 0.25, 0.42], [0.42, 0.9, 0]);
  const gateSeamScaleX = useTransform(openingScroll, [0, 0.35], [1, 20]);
  const openingCopyOpacity = useTransform(openingScroll, [0, 0.28], [1, 0]);
  const openingCopyScale = useTransform(openingScroll, [0, 0.32], [1, 1.1]);
  const openingCopyY = useTransform(openingScroll, [0, 0.32], [0, -40]);
  const castleApproachScale = useTransform(openingScroll, [0, 0.6], [1, 1.24]);

  const { scrollYProgress: galleryScroll } = useScroll({
    target: gallerySectionRef,
    offset: ["start end", "end start"],
  });
  const oddColumnParallax = useTransform(galleryScroll, [0, 1], [24, -24]);
  const evenColumnParallax = useTransform(galleryScroll, [0, 1], [-14, 26]);
  const galleryRotateX = useTransform(galleryScroll, [0, 0.45, 1], [10, 0, -5]);
  const galleryScale = useTransform(galleryScroll, [0, 0.45, 1], [0.95, 1, 0.98]);

  const { scrollYProgress: letterScroll } = useScroll({
    target: letterSectionRef,
    offset: ["start end", "end start"],
  });
  const letterRotateX = useTransform(letterScroll, [0, 0.45, 1], [11, 0, -6]);
  const letterScale = useTransform(letterScroll, [0, 0.45, 1], [0.94, 1, 0.98]);

  const { scrollYProgress: favouritesScroll } = useScroll({
    target: favouritesSectionRef,
    offset: ["start end", "end start"],
  });
  const alcoveRotateX = useTransform(favouritesScroll, [0, 0.45, 1], [10, 0, -6]);

  const { scrollYProgress: noteScroll } = useScroll({
    target: noteSectionRef,
    offset: ["start end", "end start"],
  });
  const noteTilt = useTransform(noteScroll, [0, 0.5, 1], [-1.8, 0, 1.2]);
  const noteRotateX = useTransform(noteScroll, [0, 0.5, 1], [13, 0, -9]);
  const noteLift = useTransform(noteScroll, [0, 1], [26, -24]);

  const { scrollYProgress: invitationScroll } = useScroll({
    target: invitationSectionRef,
    offset: ["start end", "end start"],
  });
  const invitationRotateX = useTransform(invitationScroll, [0, 0.42], [10, 0]);
  const invitationScale = useTransform(invitationScroll, [0, 0.42], [0.94, 1]);

  useEffect(() => {
    if (reduceMotion) return;
    const interval = window.setInterval(() => {
      setNicknameIndex((index) => (index + 1) % storyContent.recipientNicknames.length);
    }, 2800);
    return () => window.clearInterval(interval);
  }, [reduceMotion]);

  useEffect(
    () => () => {
      if (musicIntervalRef.current !== null) window.clearInterval(musicIntervalRef.current);
      if (fadeIntervalRef.current !== null) window.clearInterval(fadeIntervalRef.current);
      audioElementRef.current?.pause();
      void audioContextRef.current?.close();
    },
    [],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(MUSIC_VOLUME_KEY, String(musicVolume));
    } catch {
      // Ignore storage access errors.
    }
  }, [musicVolume]);

  useEffect(() => {
    const handleVisibility = () => {
      const audio = audioElementRef.current;
      if (document.hidden) {
        audio?.pause();
        void audioContextRef.current?.suspend();
        return;
      }
      if (musicOn && audio) {
        void audio.play().catch(() => {});
      }
      void audioContextRef.current?.resume();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [musicOn]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let wanted = false;
    try {
      wanted = window.localStorage.getItem(MUSIC_ENABLED_KEY) === "true";
    } catch {
      wanted = false;
    }
    if (!wanted) return;

    const resume = (event: Event) => {
      if (event.target instanceof Element && event.target.closest(".story-music-wrap")) {
        return;
      }
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
      void toggleMusicRef.current();
    };
    window.addEventListener("pointerdown", resume);
    window.addEventListener("keydown", resume);
    return () => {
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
    };
  }, []);

  useEffect(() => {
    setLightboxZoomed(false);
  }, [selectedMemoryIndex]);

  useEffect(() => {
    if (selectedMemoryIndex === null) return;
    const memories = storyContent.gallery.memories;
    if (memories.length < 2) return;
    for (const step of [-1, 1]) {
      const neighbor = memories[(selectedMemoryIndex + step + memories.length) % memories.length];
      if (neighbor?.image) {
        const preload = new Image();
        preload.src = neighbor.image;
      }
    }
  }, [selectedMemoryIndex]);

  const clearMusicFade = () => {
    if (fadeIntervalRef.current !== null) {
      window.clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }
  };

  const fadeAudioTo = (
    audio: HTMLAudioElement,
    target: number,
    duration: number,
    onDone?: () => void,
  ) => {
    clearMusicFade();
    const start = audio.volume;
    const steps = Math.max(1, Math.round(duration / 50));
    let step = 0;
    fadeIntervalRef.current = window.setInterval(() => {
      step += 1;
      const t = Math.min(1, step / steps);
      audio.volume = Math.max(0, Math.min(1, start + (target - start) * t));
      if (t >= 1) {
        clearMusicFade();
        onDone?.();
      }
    }, 50);
  };

  const stopMusic = () => {
    if (musicIntervalRef.current !== null) {
      window.clearInterval(musicIntervalRef.current);
      musicIntervalRef.current = null;
    }
    const audio = audioElementRef.current;
    audioElementRef.current = null;
    if (audio) {
      fadeAudioTo(audio, 0, 700, () => audio.pause());
    }
    oscillatorsRef.current.forEach((oscillator) => {
      try {
        oscillator.stop();
      } catch {
        // An oscillator may already have stopped while the browser is closing audio.
      }
    });
    oscillatorsRef.current = [];
    void audioContextRef.current?.close();
    audioContextRef.current = null;
    setMusicOn(false);
    try {
      window.localStorage.setItem(MUSIC_ENABLED_KEY, "false");
    } catch {
      // Ignore storage access errors.
    }
  };

  const startAmbientScore = () => {
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return false;

    const audioContext = new AudioContextConstructor();
    void audioContext.resume();
    const master = audioContext.createGain();
    master.gain.value = 0;
    master.connect(audioContext.destination);
    master.gain.setTargetAtTime(musicVolume * 0.25, audioContext.currentTime, 0.4);
    masterGainRef.current = master;

    const chordNotes = [
      [174.61, 220, 261.63],
      [146.83, 196, 246.94],
      [164.81, 220, 277.18],
      [130.81, 196, 261.63],
    ];
    const voices =
      chordNotes[0]?.map((frequency) => {
        const oscillator = audioContext.createOscillator();
        const voiceGain = audioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        voiceGain.gain.value = 0.16;
        oscillator.connect(voiceGain);
        voiceGain.connect(master);
        oscillator.start();
        return oscillator;
      }) ?? [];

    let chordIndex = 0;
    musicIntervalRef.current = window.setInterval(() => {
      chordIndex = (chordIndex + 1) % chordNotes.length;
      const nextChord = chordNotes[chordIndex];
      if (!nextChord) return;
      voices.forEach((voice, index) => {
        const frequency = nextChord[index];
        if (frequency !== undefined) {
          voice.frequency.setTargetAtTime(frequency, audioContext.currentTime, 2.2);
        }
      });
    }, 5600);

    audioContextRef.current = audioContext;
    oscillatorsRef.current = voices;
    return true;
  };

  const toggleMusic = async () => {
    if (musicOn) {
      stopMusic();
      return;
    }

    if (storyContent.musicUrl) {
      const audio = new Audio(storyContent.musicUrl);
      audio.loop = true;
      audio.volume = 0;
      try {
        await audio.play();
        audioElementRef.current = audio;
        fadeAudioTo(audio, musicVolume, 1200);
        setMusicOn(true);
        try {
          window.localStorage.setItem(MUSIC_ENABLED_KEY, "true");
        } catch {
          // Ignore storage access errors.
        }
      } catch {
        audio.pause();
      }
      return;
    }

    if (startAmbientScore()) {
      setMusicOn(true);
      try {
        window.localStorage.setItem(MUSIC_ENABLED_KEY, "true");
      } catch {
        // Ignore storage access errors.
      }
    }
  };

  toggleMusicRef.current = toggleMusic;

  const handleVolumeChange = (nextPercent: number) => {
    const nextVolume = Math.max(0, Math.min(1, nextPercent / 100));
    setMusicVolume(nextVolume);
    if (audioElementRef.current) {
      audioElementRef.current.volume = nextVolume;
    }
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = nextVolume * 0.25;
    }
  };

  const playChime = (frequency = 660) => {
    const audioContext = audioContextRef.current;
    if (!musicOn || !audioContext || audioContext.state === "closed") return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.72);
  };

  const handleOpeningPointerMove = (event: MouseEvent<HTMLElement>) => {
    if (reduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    skyParallaxX.set(-nx * 18);
    skyParallaxY.set(-ny * 14);
  };

  const openGates = () => {
    playChime(523.25);
    document.getElementById("chapter-one")?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const goToInvitation = () => {
    playChime(587.33);
    document.getElementById("invitation")?.scrollIntoView({ behavior: "smooth" });
  };

  const acceptInvitation = () => {
    playChime(783.99);
    setAccepted(true);
    setCelebrationBurst((count) => count + 1);
    if (!reduceMotion) {
      const salvo = [
        { x: 22, y: 28, delay: 120 },
        { x: 78, y: 26, delay: 320 },
        { x: 50, y: 18, delay: 560 },
      ];
      salvo.forEach((shot) => {
        window.setTimeout(() => {
          const nextId = ++burstIdRef.current;
          setSkyBursts((prev) => [...prev.slice(-8), { id: nextId, x: shot.x, y: shot.y }]);
        }, shot.delay);
      });
    }
  };

  const handleCelebrationTap = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    const nextId = ++burstIdRef.current;
    const chimeScale = [659.25, 783.99, 880, 987.77, 1046.5];
    playChime(chimeScale[nextId % chimeScale.length] ?? 783.99);
    setSkyBursts((prev) => [...prev.slice(-6), { id: nextId, x, y }]);
  };

  const handleAddToCalendar = () => {
    playChime(880);
    try {
      const blob = new Blob([buildDateInvite(storyContent.invitation.datePlan)], {
        type: "text/calendar;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "our-date.ics";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Downloading can fail in restricted browsers; the plan still shows on the pass.
    }
  };

  const handleShare = async () => {
    playChime(987.77);
    const shareData = {
      title: "A Story Written in Grey · For Tanishka",
      text: "A moonlit little story, made just for you.",
      url: window.location.href,
    };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fall back to copying the link if the share sheet is dismissed.
      }
    }
    try {
      await navigator.clipboard.writeText(shareData.url);
      setShareLabel("Link copied ♡");
    } catch {
      setShareLabel("Copy the link above");
    }
    window.setTimeout(() => setShareLabel("Share this story"), 2200);
  };

  const toggleMemoryHeart = (memoryId: string) => {
    setLikedMemories((prev) => {
      const next = !prev[memoryId];
      playChime(next ? 783.99 : 493.88);
      return { ...prev, [memoryId]: next };
    });
  };

  const handleFavouriteToggle = (favouriteId: string) => {
    const opening = activeFavourite !== favouriteId;
    playChime(opening ? 659.25 : 440);
    setActiveFavourite(opening ? favouriteId : null);
    if (opening) {
      setDiscoveredFavourites((prev) => ({ ...prev, [favouriteId]: true }));
    }
  };

  const showMemory = (step: number) => {
    setSelectedMemoryIndex((current) => {
      if (current === null) return current;
      const total = storyContent.gallery.memories.length;
      return (current + step + total) % total;
    });
  };

  const toggleParagraph = (index: number) => {
    playChime(587.33 + index * 40);
    setHighlightedParagraph((current) => (current === index ? null : index));
  };

  const handleLightboxPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    ignoreLightboxClickRef.current = false;
    if (lightboxZoomed || event.pointerType === "mouse") {
      swipeStartRef.current = null;
      return;
    }
    swipeStartRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleLightboxPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || lightboxZoomed) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    ignoreLightboxClickRef.current = true;
    playChime(dx < 0 ? 587.33 : 523.25);
    showMemory(dx < 0 ? 1 : -1);
  };

  const handleLightboxPointerCancel = () => {
    swipeStartRef.current = null;
  };

  const toggleLightboxZoom = () => {
    if (ignoreLightboxClickRef.current) {
      ignoreLightboxClickRef.current = false;
      return;
    }
    setLightboxZoomed((current) => !current);
  };

  const selectedMemory: Memory | null =
    selectedMemoryIndex !== null
      ? (storyContent.gallery.memories[selectedMemoryIndex] ?? null)
      : null;

  const discoveredCount = Object.values(discoveredFavourites).filter(Boolean).length;
  const totalFavourites = storyContent.favourites.cards.length;

  const puzzleSolved = puzzleStep >= 3;

  const advancePuzzle = (nextStep: 1 | 2 | 3, hint: string | null = null) => {
    const chimes = [523.25, 659.25, 783.99];
    playChime(chimes[nextStep - 1] ?? 659.25);
    setPuzzleHint(hint);
    setPuzzleStep(nextStep);
  };

  const revealKitten = shouldRevealKitten(noClicks, storyContent.invitation.noButtonStages.length);
  const noButtonLabel = getNoButtonLabel(
    noClicks,
    storyContent.invitation.noButtonStages,
    storyContent.invitation.initialNoButton,
    storyContent.invitation.noButtonAfterKitten,
  );
  const noFollowup = getNoFollowup(
    noClicks,
    storyContent.invitation.noButtonStages.length,
    storyContent.invitation.noFollowups,
  );

  const yesButtonScale = reduceMotion ? 1 : Math.min(1 + noClicks * 0.055, 1.36);
  const noButtonScale = reduceMotion ? 1 : Math.max(1 - noClicks * 0.028, 0.84);
  const activeHop =
    noClicks > 0 && !reduceMotion
      ? (NO_HOP_OFFSETS[(noClicks + noHoverHop) % NO_HOP_OFFSETS.length] ?? { x: 0, y: 0 })
      : { x: 0, y: 0 };

  return (
    <LazyMotion features={domAnimation}>
      <main className="story-page">
        <div aria-hidden="true" className="story-universe-backdrop" />
        <Starfield3D />
        <MoonlightMotes className="story-motes--global" count={18} seedOffset={11} />
        <CursorMoonlight />
        <StoryScrollThread />

        <a className="story-skip-link" href="#chapter-one">
          Skip to the story
        </a>

        <div className="story-music-wrap">
          <motion.div
            {...(!reduceMotion ? { whileHover: { scale: 1.07 }, whileTap: { scale: 0.94 } } : {})}
          >
            <Button
              aria-label={musicOn ? "Turn music off" : "Turn music on"}
              aria-pressed={musicOn}
              className={`story-music-control${musicOn ? " story-music-control--playing" : ""}`}
              onClick={() => void toggleMusic()}
              size="icon"
              title={musicOn ? "Turn music off" : "Turn music on"}
              type="button"
              variant="outline"
            >
              {musicOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
              {musicOn && !reduceMotion && (
                <span aria-hidden="true" className="story-music-waves">
                  <span />
                  <span />
                  <span />
                </span>
              )}
              <span className="sr-only">{musicOn ? "Music on" : "Music off"}</span>
            </Button>
          </motion.div>
          <AnimatePresence>
            {musicOn && (
              <motion.div
                className="story-music-slider-pill"
                initial={reduceMotion ? false : { opacity: 0, x: 10, scale: 0.92 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                {...(!reduceMotion ? { exit: { opacity: 0, x: 10, scale: 0.92 } } : {})}
                transition={{ duration: 0.22, ease: STORY_EASE }}
              >
                <input
                  aria-label="Music volume"
                  aria-valuetext={`${Math.round(musicVolume * 100)}%`}
                  className="story-music-slider"
                  max={100}
                  min={0}
                  onChange={(event) => handleVolumeChange(Number(event.target.value))}
                  step={1}
                  type="range"
                  value={Math.round(musicVolume * 100)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div ref={openingScrollRef} className="story-opening-scroll" id="opening">
          <section
            aria-labelledby="story-opening-title"
            className="story-castle"
            onMouseMove={handleOpeningPointerMove}
          >
            <ParallaxBackdrop className="story-castle-parallax" range={24}>
              <motion.div
                className="story-castle-pointer-wrap"
                {...(!reduceMotion
                  ? { style: { x: skyParallaxX, y: skyParallaxY, scale: castleApproachScale } }
                  : {})}
              >
                <CastleScene
                  progress={openingScroll}
                  sceneImage={storyContent.castleImage}
                  variant="opening"
                />
              </motion.div>
            </ParallaxBackdrop>
            <div aria-hidden="true" className="story-castle-shade" />
            <div aria-hidden="true" className="story-stars story-stars--opening" />
            <MoonlightMotes count={22} seedOffset={3} />
            <div aria-hidden="true" className="story-fog story-fog--opening" />
            <div aria-hidden="true" className="story-fog story-fog--opening-upper" />

            <div aria-hidden="true" className="story-gate-layer">
              <motion.div
                className="story-gate-panel story-gate-panel--left"
                style={
                  reduceMotion
                    ? { transformOrigin: "left center", transformPerspective: 1500 }
                    : {
                        x: gateLeftX,
                        rotateY: gateLeftRotateY,
                        transformOrigin: "left center",
                        transformPerspective: 1500,
                      }
                }
              >
                <span className="story-gate-arch" />
                <span className="story-gate-crest-half story-gate-crest-half--left" />
              </motion.div>
              <motion.div
                className="story-gate-panel story-gate-panel--right"
                style={
                  reduceMotion
                    ? { transformOrigin: "right center", transformPerspective: 1500 }
                    : {
                        x: gateRightX,
                        rotateY: gateRightRotateY,
                        transformOrigin: "right center",
                        transformPerspective: 1500,
                      }
                }
              >
                <span className="story-gate-arch" />
                <span className="story-gate-crest-half story-gate-crest-half--right" />
              </motion.div>
              <motion.div
                className="story-gate-seam"
                {...(!reduceMotion
                  ? { style: { opacity: gateSeamOpacity, scaleX: gateSeamScaleX } }
                  : {})}
              />
            </div>

            <motion.div
              className="story-opening-topline"
              initial={reduceMotion ? false : { opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, ease: STORY_EASE }}
            >
              <p className="story-wordmark">A story written in grey</p>
              <p className="story-recipient">
                For{" "}
                <AnimatePresence mode="wait">
                  <motion.span
                    key={storyContent.recipientNicknames[nicknameIndex]}
                    className="inline-block"
                    initial={reduceMotion ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    {...(!reduceMotion ? { exit: { opacity: 0, y: -5 } } : {})}
                    transition={{ duration: 0.35, ease: STORY_EASE }}
                  >
                    {storyContent.recipientNicknames[nicknameIndex]}
                  </motion.span>
                </AnimatePresence>
              </p>
            </motion.div>

            <motion.div
              className="story-opening-copy"
              {...(!reduceMotion
                ? {
                    style: {
                      opacity: openingCopyOpacity,
                      scale: openingCopyScale,
                      y: openingCopyY,
                    },
                  }
                : {})}
            >
              <motion.p
                className="story-opening-kicker"
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.12, ease: STORY_EASE }}
              >
                A little world, just for you
              </motion.p>
              <h1 className="story-opening-title" id="story-opening-title">
                <motion.span
                  initial={reduceMotion ? false : { opacity: 0, y: 22, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.95, delay: 0.25, ease: STORY_EASE }}
                >
                  {storyContent.opening.firstLine}
                </motion.span>
                <motion.span
                  className="story-opening-title-second"
                  initial={reduceMotion ? false : { opacity: 0, y: 22, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{ duration: 0.95, delay: 0.45, ease: STORY_EASE }}
                >
                  {storyContent.opening.secondLine}
                </motion.span>
              </h1>
              <motion.p
                className="story-opening-subtitle"
                initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.68, ease: STORY_EASE }}
              >
                {storyContent.opening.invitation}
              </motion.p>
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.85, ease: STORY_EASE }}
                {...(!reduceMotion
                  ? { whileHover: { scale: 1.03 }, whileTap: { scale: 0.97 } }
                  : {})}
              >
                <Button
                  className="story-button story-button--opening"
                  onClick={openGates}
                  size="lg"
                  type="button"
                >
                  <span>{storyContent.opening.button}</span>
                  <span aria-hidden="true">♡</span>
                  <motion.span
                    aria-hidden="true"
                    className="story-opening-arrow"
                    {...(!reduceMotion
                      ? {
                          whileInView: { y: [0, 3.5, 0] },
                          viewport: { once: false },
                          transition: { duration: 2.1, repeat: Infinity, ease: "easeInOut" },
                        }
                      : {})}
                  >
                    <ArrowDown />
                  </motion.span>
                </Button>
              </motion.div>
              <p className="story-scroll-whisper">Scroll to push open the gates</p>
            </motion.div>

            <motion.div
              className="story-opening-footer"
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.95, ease: STORY_EASE }}
            >
              <span>Act I</span>
              <span className="story-opening-footer-rule" />
              <span>Outside the castle gates</span>
            </motion.div>
            <motion.button
              aria-label="Tap the crest to open the gates"
              className="story-opening-corner-mark"
              onClick={openGates}
              title="Open the gates"
              type="button"
              {...(!reduceMotion
                ? {
                    whileInView: { rotate: [0, 4, 0, -4, 0] },
                    viewport: { once: false },
                    transition: { duration: 10, repeat: Infinity, ease: "easeInOut" },
                    whileHover: { scale: 1.12 },
                    whileTap: { scale: 0.92 },
                  }
                : {})}
            >
              T
            </motion.button>
          </section>
        </div>

        <section
          ref={gallerySectionRef}
          aria-labelledby="chapter-one-title"
          className="story-chapter story-chapter--wall"
          id="chapter-one"
        >
          <FlowingDivider variant="dark" />
          <CorridorWalls3D />
          <div aria-hidden="true" className="story-wall-rail" />
          <motion.div
            className="story-chapter-inner story-gallery-inner story-stage-3d"
            {...(!reduceMotion
              ? {
                  style: {
                    rotateX: galleryRotateX,
                    scale: galleryScale,
                    transformPerspective: 1300,
                  },
                }
              : {})}
          >
            <StorySceneBridge
              chapter="Act II · The Gallery Wall"
              text="Beyond the iron gates, you walk down a quiet stone corridor where five framed memories hang along the wall..."
              tone="dark"
            />
            <ChapterHeading
              eyebrow="Frames on the wall · Our little universe"
              title={storyContent.gallery.title}
              subtitle={storyContent.gallery.subtitle}
              id="chapter-one-title"
            />
            <div className="story-photo-grid">
              {storyContent.gallery.memories.map((memory, index) => {
                const baseRotate = index % 2 === 0 ? -1.5 : 1.5;
                const frameAngles = [7, 3.2, 0, -3.2, -7] as const;
                const wallAngleY = frameAngles[index] ?? 0;
                const columnY = index % 2 === 0 ? oddColumnParallax : evenColumnParallax;
                const isLiked = Boolean(likedMemories[memory.id]);

                return (
                  <motion.div
                    key={memory.id}
                    className={`story-photo-tile story-photo-tile--${index + 1}`}
                    {...(!reduceMotion
                      ? {
                          style: {
                            y: columnY,
                            rotateY: wallAngleY,
                            transformPerspective: 1000,
                            transformStyle: "preserve-3d",
                          },
                        }
                      : {})}
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, y: 40, scale: 0.94, rotate: baseRotate * 1.8 }
                    }
                    whileInView={{ opacity: 1, y: 0, scale: 1, rotate: baseRotate }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.9, delay: index * 0.08, ease: STORY_EASE }}
                  >
                    <div aria-hidden="true" className="story-wall-spotlight" />
                    <div aria-hidden="true" className="story-wall-hanger">
                      <span className="story-wall-pin" />
                      <span className="story-wall-wire" />
                    </div>
                    <InteractiveTilt maxTilt={5}>
                      <motion.div
                        style={{ transformOrigin: "top center" }}
                        {...(!reduceMotion
                          ? {
                              whileHover: {
                                y: -6,
                                scale: 1.025,
                                rotate: index % 2 === 0 ? 1.6 : -1.6,
                                transition: STORY_SPRING,
                              },
                              whileTap: { scale: 0.98 },
                            }
                          : {})}
                      >
                        <div
                          className={`story-photo-sway${index % 2 === 0 ? " story-photo-sway--left" : " story-photo-sway--right"}`}
                          style={
                            {
                              "--story-sway-angle": `${1.9 + (index % 3) * 0.45}deg`,
                              animationDelay: `${-index * 1.15}s`,
                              animationDuration: `${3.6 + index * 0.4}s`,
                            } as CSSProperties
                          }
                        >
                          <Button
                            aria-label={`Open photo ${index + 1}: ${memory.caption}`}
                            aria-haspopup="dialog"
                            className="story-photo-frame"
                            onClick={() => {
                              playChime(587.33);
                              setSelectedMemoryIndex(index);
                            }}
                            type="button"
                            variant="ghost"
                          >
                            <span className="story-photo-image">
                              {memory.image ? (
                                <img
                                  alt={memory.caption}
                                  decoding="async"
                                  loading="lazy"
                                  src={memory.image}
                                />
                              ) : (
                                <span className="story-photo-placeholder">
                                  <Camera aria-hidden="true" />
                                  <span>A memory goes here</span>
                                </span>
                              )}
                              <span aria-hidden="true" className="story-photo-sheen" />
                              {isLiked && (
                                <span
                                  aria-label="Hearted memory"
                                  className="story-photo-heart-badge"
                                >
                                  <Heart className="size-3.5 fill-current" aria-hidden="true" />
                                </span>
                              )}
                            </span>
                            <span className="story-photo-caption">
                              <span className="story-photo-note">{memory.note} · Tap to open</span>
                              <span>{memory.caption}</span>
                            </span>
                          </Button>
                        </div>
                      </motion.div>
                    </InteractiveTilt>
                  </motion.div>
                );
              })}
            </div>
            <motion.p
              className="story-gallery-footnote"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.75, ease: STORY_EASE }}
            >
              Five little frames, and still so many more moments to make with you, Kittu.
            </motion.p>
            <StoryFlowCue label="Turn the page" targetId="letter" tone="light" />
          </motion.div>
        </section>

        <section
          ref={letterSectionRef}
          aria-labelledby="letter-title"
          className="story-chapter story-chapter--letter"
          id="letter"
        >
          <FlowingDivider variant="dark" />
          <CorridorWalls3D />
          <div aria-hidden="true" className="story-window-beam" />
          <motion.div
            aria-hidden="true"
            className="story-candle-glow"
            {...(!reduceMotion
              ? {
                  whileInView: {
                    opacity: [0.55, 0.95, 0.65, 1, 0.55],
                    scale: [0.97, 1.04, 0.99, 1.06, 0.97],
                  },
                  viewport: { once: false },
                  transition: { duration: 4.8, repeat: Infinity, ease: "easeInOut" },
                }
              : {})}
          />
          <MoonlightMotes count={16} seedOffset={29} />
          <div aria-hidden="true" className="story-letter-orbit-3d">
            <motion.div
              className="story-letter-orbit"
              {...(!reduceMotion
                ? {
                    whileInView: { rotate: 360 },
                    viewport: { once: false },
                    transition: { duration: 54, repeat: Infinity, ease: "linear" },
                  }
                : {})}
            >
              <span className="story-letter-orbit-dot" />
            </motion.div>
          </div>

          <motion.div
            className="story-chapter-inner story-letter-inner story-stage-3d"
            {...(!reduceMotion
              ? {
                  style: {
                    rotateX: letterRotateX,
                    scale: letterScale,
                    transformPerspective: 1300,
                  },
                }
              : {})}
          >
            <StorySceneBridge
              chapter="Act III · The Candlelit Study"
              text="Further inside, beside a tall arched window where a warm candle still flickers, a sealed letter rests on the desk..."
              tone="dark"
            />
            <ChapterHeading
              eyebrow={storyContent.letter.eyebrow}
              title={storyContent.letter.title}
              subtitle=""
              id="letter-title"
            />

            <AnimatePresence mode="wait">
              {!letterUnsealed ? (
                <motion.div
                  key="letter-sealed"
                  className="story-letter-veil"
                  initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  {...(!reduceMotion ? { exit: { opacity: 0, y: -12, scale: 0.98 } } : {})}
                  transition={{ duration: 0.55, ease: STORY_EASE }}
                >
                  <p className="story-letter-teaser">{storyContent.letter.paragraphs[0]}</p>
                  <div className="story-letter-veil-bars" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                  <motion.button
                    className="story-letter-unseal-btn"
                    onClick={() => {
                      playChime(659.25);
                      setLetterUnsealed(true);
                    }}
                    type="button"
                    {...(!reduceMotion
                      ? {
                          whileHover: { scale: 1.04 },
                          whileTap: { scale: 0.96 },
                          transition: STORY_SPRING,
                        }
                      : {})}
                  >
                    <motion.span
                      aria-hidden="true"
                      className="story-letter-unseal-crest"
                      {...(!reduceMotion
                        ? {
                            whileInView: { scale: [1, 1.2, 1.04, 1.26, 1] },
                            viewport: { once: false },
                            transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" },
                          }
                        : {})}
                    >
                      <Heart className="size-4 fill-current" />
                    </motion.span>
                    <span>Open the seal to read what I wrote for you</span>
                    <Sparkles aria-hidden="true" className="size-4" />
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div
                  key="letter-open"
                  className="story-letter-copy"
                  style={{ transformOrigin: "top center", transformPerspective: 1100 }}
                  initial={reduceMotion ? false : { opacity: 0, rotateX: -28, y: 16 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  transition={{ duration: 0.72, ease: STORY_EASE }}
                >
                  {storyContent.letter.paragraphs.map((paragraph, index) => {
                    const isHighlighted = highlightedParagraph === index;
                    return (
                      <motion.p
                        key={paragraph}
                        className={`story-letter-line${isHighlighted ? " story-letter-line--highlighted" : ""}`}
                        initial={reduceMotion ? false : { opacity: 0, y: 20, filter: "blur(4px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        transition={{ duration: 0.72, delay: index * 0.16, ease: STORY_EASE }}
                        aria-pressed={isHighlighted}
                        onClick={() => toggleParagraph(index)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            toggleParagraph(index);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        title="Tap to hold onto this line"
                      >
                        {paragraph}
                      </motion.p>
                    );
                  })}
                  <motion.div
                    className="story-letter-signature-wrap"
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.85, delay: 0.65, ease: STORY_EASE }}
                  >
                    <motion.span
                      aria-hidden="true"
                      className="story-letter-signature-rule"
                      initial={reduceMotion ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.9, delay: 0.7, ease: STORY_EASE }}
                    />
                    <p className="story-letter-signature">{storyContent.letter.signature}</p>
                    <p className="story-letter-whisper">
                      Take your time — every single word here is true.
                    </p>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <HeartbeatSeal className="story-letter-seal" tone="dark" />
            <StoryFlowCue label="Keep reading" targetId="favourites" tone="light" />
          </motion.div>
        </section>

        <section
          ref={favouritesSectionRef}
          aria-labelledby="favourites-title"
          className="story-chapter story-chapter--favourites"
          id="favourites"
        >
          <FlowingDivider variant="dark" />
          <motion.div
            className="story-chapter-inner story-favourites-inner story-stage-3d"
            {...(!reduceMotion
              ? {
                  style: {
                    rotateX: alcoveRotateX,
                    transformPerspective: 1300,
                  },
                }
              : {})}
          >
            <StorySceneBridge
              chapter="Act IV · The Stone Alcoves"
              text="Along the hall stand three lit alcoves, each holding a little keepsake that reminds me of you..."
              tone="dark"
            />
            <ChapterHeading
              eyebrow="On the castle shelf · The little things"
              title={storyContent.favourites.title}
              subtitle={storyContent.favourites.subtitle}
              id="favourites-title"
            />

            <div className="story-favourite-status" aria-live="polite">
              <Heart aria-hidden="true" className="size-3.5 fill-current" />
              <span>
                {discoveredCount === totalFavourites
                  ? "Every little piece of this is yours ♡"
                  : `Tap each card to read what I didn't say out loud · ${discoveredCount}/${totalFavourites}`}
              </span>
            </div>

            <div className="story-favourite-grid">
              {storyContent.favourites.cards.map((favourite, index) => (
                <FavouriteCard
                  key={favourite.id}
                  favourite={favourite}
                  index={index}
                  active={activeFavourite === favourite.id}
                  discovered={Boolean(discoveredFavourites[favourite.id])}
                  secretNote={FAVOURITE_SECRET_NOTES[favourite.id]}
                  onToggle={() => handleFavouriteToggle(favourite.id)}
                  reduceMotion={reduceMotion}
                />
              ))}
            </div>

            <StoryFlowCue label="One quiet note" targetId="note" tone="light" />
          </motion.div>
        </section>

        <section
          ref={noteSectionRef}
          aria-labelledby="note-title"
          className="story-chapter story-chapter--note"
          id="note"
        >
          <motion.div
            aria-hidden="true"
            className="story-note-glow"
            {...(!reduceMotion
              ? {
                  whileInView: { opacity: [0.65, 1, 0.65], scale: [0.96, 1.06, 0.96] },
                  viewport: { once: false },
                  transition: { duration: 8, repeat: Infinity, ease: "easeInOut" },
                }
              : {})}
          />

          <motion.div
            className="story-note-stage"
            {...(!reduceMotion
              ? {
                  style: {
                    y: noteLift,
                    rotate: noteTilt,
                    rotateX: noteRotateX,
                    transformPerspective: 1200,
                  },
                }
              : {})}
          >
            <StorySceneBridge
              chapter="Act V · By the Parapet Window"
              text="Right before the balcony door, resting softly in the moonlight, waits one folded note..."
              tone="dark"
            />
            <InteractiveTilt maxTilt={4}>
              <AnimatePresence mode="wait">
                {!noteOpened ? (
                  <motion.div
                    key="note-folded"
                    className="story-note-paper story-note-paper--folded"
                    initial={reduceMotion ? false : { opacity: 0, y: 28, scale: 0.96 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.25 }}
                    {...(!reduceMotion ? { exit: { opacity: 0, scale: 0.96, y: -10 } } : {})}
                    transition={{ duration: 0.65, ease: STORY_EASE }}
                  >
                    <p className="story-note-recipient">Dear Tanishka,</p>
                    <h2 className="story-note-title" id="note-title">
                      {storyContent.note.title}
                    </h2>
                    <p className="story-note-folded-hint">
                      A quiet little note for my Kittu, written softly before the final page.
                    </p>
                    <motion.div
                      className="story-note-button-wrap"
                      {...(!reduceMotion
                        ? { whileHover: { scale: 1.03 }, whileTap: { scale: 0.97 } }
                        : {})}
                    >
                      <Button
                        className="story-button story-button--note"
                        onClick={() => {
                          playChime(659.25);
                          setNoteOpened(true);
                        }}
                        size="lg"
                        type="button"
                      >
                        <span>Unfold this note</span>
                        <Heart aria-hidden="true" className="size-4 fill-current" />
                      </Button>
                    </motion.div>
                    <HeartbeatSeal className="story-note-stamp" tone="paper" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="note-opened"
                    className="story-note-paper"
                    style={{ transformOrigin: "top center", transformPerspective: 1100 }}
                    initial={reduceMotion ? false : { opacity: 0, rotateX: -68, y: 18 }}
                    animate={{ opacity: 1, rotateX: 0, y: 0 }}
                    transition={{ duration: 0.78, ease: STORY_EASE }}
                  >
                    <p className="story-note-recipient">Dear Tanishka,</p>
                    <h2 className="story-note-title" id="note-title">
                      {storyContent.note.title}
                    </h2>
                    <div className="story-note-copy">
                      {storyContent.note.paragraphs.map((paragraph, index) => (
                        <motion.p
                          key={paragraph}
                          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.6,
                            delay: 0.12 + index * 0.12,
                            ease: STORY_EASE,
                          }}
                        >
                          {paragraph}
                        </motion.p>
                      ))}
                    </div>
                    <motion.div
                      className="story-note-button-wrap"
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.55, delay: 0.6, ease: STORY_EASE }}
                      {...(!reduceMotion
                        ? {
                            whileHover: { x: 4, transition: STORY_SPRING },
                            whileTap: { scale: 0.97 },
                          }
                        : {})}
                    >
                      <Button
                        className="story-button story-button--note"
                        onClick={goToInvitation}
                        size="lg"
                        type="button"
                      >
                        {storyContent.note.button}
                        <ArrowRight aria-hidden="true" className="story-note-arrow" />
                      </Button>
                    </motion.div>
                    <div className="story-note-stamp-wrap">
                      <AnimatePresence>
                        {noteStampCount > 0 && !reduceMotion && (
                          <motion.span
                            key={noteStampCount}
                            aria-hidden="true"
                            className="story-note-stamp-flutter"
                            initial={{ y: 0, opacity: 0.95, scale: 0.7 }}
                            animate={{ y: -44, opacity: 0, scale: 1.25 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.95, ease: "easeOut" }}
                          >
                            <Heart className="size-4 fill-current" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                      <HeartbeatSeal
                        ariaLabel="Send a heartbeat from this note"
                        className="story-note-stamp"
                        onClick={() => {
                          playChime(783.99);
                          setNoteStampCount((count) => count + 1);
                        }}
                        tone="paper"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </InteractiveTilt>
          </motion.div>
        </section>

        <section
          ref={invitationSectionRef}
          aria-labelledby="invitation-title"
          className="story-invitation"
          id="invitation"
        >
          <ParallaxBackdrop className="story-invitation-parallax" range={38}>
            <CastleScene
              imageClassName="story-invitation-art"
              progress={invitationScroll}
              sceneImage={storyContent.castleImage}
              variant="balcony"
            />
          </ParallaxBackdrop>
          <div aria-hidden="true" className="story-invitation-shade" />
          <div aria-hidden="true" className="story-stars story-stars--invitation" />
          <ShootingStars />
          <MoonlightMotes count={24} seedOffset={57} />
          <div aria-hidden="true" className="story-fog story-fog--invitation" />
          <div aria-hidden="true" className="story-balcony-rail" />

          <motion.div
            className="story-invitation-inner story-stage-3d"
            {...(!reduceMotion
              ? {
                  style: {
                    rotateX: invitationRotateX,
                    scale: invitationScale,
                    transformPerspective: 1300,
                  },
                }
              : {})}
          >
            <StorySceneBridge
              chapter="Act VI · The Moonlit Balcony"
              text="You step out onto the balcony under an open night sky, where the stars are watching quietly..."
              tone="dark"
            />
            <AnimatePresence mode="wait">
              {accepted ? (
                <motion.div
                  key="celebration"
                  className="story-celebration"
                  onClick={handleCelebrationTap}
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.94, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.85, ease: STORY_EASE }}
                >
                  <Confetti key={celebrationBurst} />
                  <FloatingHearts />
                  <SparkleBurstLayer bursts={skyBursts} />
                  {!reduceMotion && (
                    <motion.div
                      aria-hidden="true"
                      className="story-celebration-halo"
                      initial={{ scale: 0.4, opacity: 0.7 }}
                      whileInView={{ scale: 1.5, opacity: 0 }}
                      viewport={{ once: false }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
                    />
                  )}
                  <span className="story-invitation-kicker">The answer I was hoping for</span>
                  <motion.h2
                    initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.75, delay: 0.1, ease: STORY_EASE }}
                  >
                    {storyContent.invitation.celebrationTitle}
                  </motion.h2>
                  <motion.p
                    className="story-celebration-line"
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.25, ease: STORY_EASE }}
                  >
                    {storyContent.invitation.celebrationLine}
                  </motion.p>
                  <motion.p
                    className="story-celebration-lead"
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.4, ease: STORY_EASE }}
                  >
                    {storyContent.invitation.celebrationLead}
                  </motion.p>
                  <motion.div
                    aria-hidden="true"
                    className="story-celebration-fries"
                    {...(!reduceMotion
                      ? {
                          whileInView: {
                            y: [0, -10, 0],
                            rotate: [-4, 4, -4],
                            scale: [1, 1.07, 1],
                          },
                          viewport: { once: false },
                          transition: { duration: 3, repeat: Infinity, ease: "easeInOut" },
                        }
                      : {})}
                  >
                    🍟
                  </motion.div>
                  <p className="story-celebration-note">
                    {storyContent.invitation.celebrationNote}
                  </p>

                  <motion.div
                    className="story-date-ticket"
                    initial={
                      reduceMotion ? false : { opacity: 0, y: 18, rotateX: -24, scale: 0.94 }
                    }
                    animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                    transition={{ duration: 0.8, delay: 0.55, ease: STORY_EASE }}
                  >
                    <div className="story-date-ticket-header">
                      <span>✦ Official Date Pass ✦</span>
                      <span>No. 01 · Confirmed ♡</span>
                    </div>
                    <div className="story-date-ticket-body">
                      <div>
                        <span className="story-date-ticket-label">For</span>
                        <strong>Tanishka · Tanu · Kittu</strong>
                      </div>
                      <div>
                        <span className="story-date-ticket-label">Includes</span>
                        <strong>Good food, extra fries 🍟 &amp; lots of laughs</strong>
                      </div>
                      <div>
                        <span className="story-date-ticket-label">Dress Code</span>
                        <strong>Just your prettiest smile</strong>
                      </div>
                    </div>
                  </motion.div>

                  <div className="story-date-actions">
                    <Button
                      className="story-button story-button--date"
                      onClick={handleAddToCalendar}
                      type="button"
                    >
                      <CalendarPlus aria-hidden="true" />
                      Add to calendar
                    </Button>
                    <Button
                      className="story-button story-button--date"
                      onClick={() => void handleShare()}
                      type="button"
                    >
                      <Share2 aria-hidden="true" />
                      {shareLabel}
                    </Button>
                    <span aria-live="polite" className="sr-only">
                      {shareLabel}
                    </span>
                  </div>

                  <div className="story-surprise-wrap">
                    <AnimatePresence mode="wait">
                      {!surpriseOpened ? (
                        <motion.div
                          key="surprise-locked"
                          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          {...(!reduceMotion ? { exit: { opacity: 0, scale: 0.9 } } : {})}
                          transition={{ duration: 0.35 }}
                        >
                          <Button
                            className="story-button story-button--surprise"
                            onClick={() => {
                              playChime(987.77);
                              setSurpriseOpened(true);
                              setCelebrationBurst((count) => count + 1);
                            }}
                            size="sm"
                            type="button"
                            variant="outline"
                          >
                            <span>Tap to open one last surprise 🎁</span>
                          </Button>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="surprise-revealed"
                          className="story-surprise-card"
                          style={{ transformPerspective: 1000 }}
                          initial={reduceMotion ? false : { opacity: 0, rotateY: -85, scale: 0.9 }}
                          animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                          transition={{ duration: 0.75, ease: STORY_EASE }}
                        >
                          <p className="story-surprise-title">One last promise for you, Kittu ♡</p>
                          <p className="story-surprise-copy">
                            No matter how busy life gets, I&apos;ll always make time for us — and
                            I&apos;ll never let you eat cold fries.
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <p className="story-celebration-tap-hint">
                    You just made my whole week, Tanu · Tap anywhere in the sky for extra sparkles
                    ✨
                  </p>
                  <motion.div
                    className="story-celebration-replay"
                    {...(!reduceMotion
                      ? { whileHover: { scale: 1.04 }, whileTap: { scale: 0.96 } }
                      : {})}
                  >
                    <Button
                      className="story-button story-button--replay"
                      onClick={() => {
                        playChime(880);
                        setCelebrationBurst((count) => count + 1);
                      }}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <Sparkles aria-hidden="true" />
                      <span>Send another little shower ♡</span>
                    </Button>
                  </motion.div>
                  <Sparkles aria-hidden="true" className="story-celebration-sparkle" />
                </motion.div>
              ) : !puzzleSolved ? (
                <motion.div
                  key="constellation-game"
                  className="story-constellation-game"
                  initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  {...(!reduceMotion ? { exit: { opacity: 0, scale: 1.04, y: -12 } } : {})}
                  transition={{ duration: 0.65, ease: STORY_EASE }}
                >
                  <p className="story-invitation-kicker">
                    Unlock the final question · Step {puzzleStep + 1} of 3
                  </p>

                  <AnimatePresence mode="wait">
                    {puzzleStep === 0 && (
                      <motion.div
                        key="step-0"
                        className="story-puzzle-stage"
                        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        {...(!reduceMotion ? { exit: { opacity: 0, y: -12 } } : {})}
                        transition={{ duration: 0.35, ease: STORY_EASE }}
                      >
                        <h2 className="story-constellation-title">
                          First, wake the moonlit sky with a heartbeat
                        </h2>
                        <motion.button
                          className="story-star-orb story-star-orb--lit"
                          onClick={() => advancePuzzle(1)}
                          type="button"
                          {...(!reduceMotion
                            ? {
                                whileInView: { scale: [1, 1.14, 1.04, 1.18, 1] },
                                viewport: { once: false },
                                transition: { duration: 1.45, repeat: Infinity, ease: "easeInOut" },
                                whileHover: { scale: 1.12 },
                                whileTap: { scale: 0.92 },
                              }
                            : {})}
                        >
                          <Heart aria-hidden="true" className="size-6 fill-current" />
                          <span className="story-star-orb-label">Wake ♡</span>
                        </motion.button>
                      </motion.div>
                    )}

                    {puzzleStep === 1 && (
                      <motion.div
                        key="step-1"
                        className="story-puzzle-stage"
                        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        {...(!reduceMotion ? { exit: { opacity: 0, y: -12 } } : {})}
                        transition={{ duration: 0.35, ease: STORY_EASE }}
                      >
                        <h2 className="story-constellation-title">
                          What will I always share with you?
                        </h2>
                        <div className="story-puzzle-choices">
                          {[
                            { label: "☕ Coffee", ok: false, hint: "Close... think crispier! 🍟" },
                            { label: "🍟 Fries", ok: true, hint: null },
                            {
                              label: "🌙 Moonlight",
                              ok: false,
                              hint: "Romantic, but we need snacks 🍟",
                            },
                          ].map((choice) => (
                            <Button
                              key={choice.label}
                              className="story-puzzle-choice"
                              onClick={() => {
                                if (choice.ok) {
                                  advancePuzzle(2, null);
                                } else {
                                  playChime(392);
                                  setPuzzleHint(choice.hint);
                                }
                              }}
                              size="lg"
                              type="button"
                              variant="outline"
                            >
                              {choice.label}
                            </Button>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {puzzleStep === 2 && (
                      <motion.div
                        key="step-2"
                        className="story-puzzle-stage"
                        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        {...(!reduceMotion ? { exit: { opacity: 0, y: -12 } } : {})}
                        transition={{ duration: 0.35, ease: STORY_EASE }}
                      >
                        <h2 className="story-constellation-title">
                          One last check: what&apos;s my favourite thing to see?
                        </h2>
                        <div className="story-puzzle-choices">
                          {[
                            {
                              label: "✨ Shooting stars",
                              ok: false,
                              hint: "Close, but something even brighter! ✨",
                            },
                            { label: "😊 Your smile", ok: true, hint: null },
                            {
                              label: "🏰 Moonlit castles",
                              ok: false,
                              hint: "Pretty, but not as pretty as your smile!",
                            },
                          ].map((choice) => (
                            <Button
                              key={choice.label}
                              className="story-puzzle-choice"
                              onClick={() => {
                                if (choice.ok) {
                                  advancePuzzle(3, null);
                                } else {
                                  playChime(392);
                                  setPuzzleHint(choice.hint);
                                }
                              }}
                              size="lg"
                              type="button"
                              variant="outline"
                            >
                              {choice.label}
                            </Button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <AnimatePresence mode="wait">
                    {puzzleHint && (
                      <motion.p
                        key={puzzleHint}
                        aria-live="polite"
                        className="story-constellation-clue"
                        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        {...(!reduceMotion ? { exit: { opacity: 0, y: -6 } } : {})}
                        transition={{ duration: 0.25 }}
                      >
                        {puzzleHint}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.div
                  key="question"
                  className="story-question"
                  initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  {...(!reduceMotion ? { exit: { opacity: 0, y: -16 } } : {})}
                  transition={{ duration: 0.75, ease: STORY_EASE }}
                >
                  <p className="story-invitation-kicker">The final chapter · For Kittu</p>
                  <motion.p
                    className="story-question-lead"
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ delay: reduceMotion ? 0 : 0.2, duration: 0.7, ease: STORY_EASE }}
                  >
                    {storyContent.invitation.leadIn}
                  </motion.p>
                  <motion.p
                    className="story-question-followup"
                    initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ delay: reduceMotion ? 0 : 0.55, duration: 0.7, ease: STORY_EASE }}
                  >
                    {storyContent.invitation.followUp}
                  </motion.p>
                  <motion.h2
                    id="invitation-title"
                    initial={reduceMotion ? false : { opacity: 0, y: 22, filter: "blur(6px)" }}
                    whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{ delay: reduceMotion ? 0 : 0.9, duration: 0.85, ease: STORY_EASE }}
                  >
                    {storyContent.invitation.question}
                  </motion.h2>
                  <motion.p
                    className="story-question-whisper"
                    initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.35 }}
                    transition={{
                      delay: reduceMotion ? 0 : 1.15,
                      duration: 0.75,
                      ease: STORY_EASE,
                    }}
                  >
                    No rush, no pressure, Tanishka — just honesty, and a lot of care for you.
                  </motion.p>

                  <div className="story-answer-buttons">
                    <motion.div
                      animate={{ scale: yesButtonScale }}
                      transition={STORY_SPRING}
                      {...(!reduceMotion
                        ? {
                            whileHover: { scale: yesButtonScale * 1.05 },
                            whileTap: { scale: yesButtonScale * 0.95 },
                          }
                        : {})}
                    >
                      <Button
                        className={`story-button story-button--yes${noClicks > 0 ? " story-button--yes-glow" : ""}`}
                        onClick={acceptInvitation}
                        size="lg"
                        type="button"
                      >
                        {storyContent.invitation.yesButton}
                      </Button>
                    </motion.div>

                    <motion.div
                      key={noClicks}
                      {...(!reduceMotion
                        ? {
                            animate:
                              noClicks > 0
                                ? {
                                    scale: noButtonScale,
                                    x: activeHop.x,
                                    y: activeHop.y,
                                    rotate: [0, -2.5, 2.5, -1, 0],
                                  }
                                : { scale: 1, x: 0, y: 0, rotate: 0 },
                            transition: {
                              ...STORY_SPRING,
                              rotate: { duration: 0.42, ease: STORY_EASE },
                            },
                            whileHover: { scale: noButtonScale * 0.98 },
                            whileTap: { scale: noButtonScale * 0.92 },
                          }
                        : {})}
                      onMouseEnter={() => {
                        if (noClicks >= 2 && !reduceMotion) {
                          setNoHoverHop((hop) => hop + 1);
                        }
                      }}
                    >
                      <Button
                        className="story-button story-button--no"
                        onClick={() => {
                          playChime(392);
                          setNoClicks((clicks) => clicks + 1);
                        }}
                        size="lg"
                        type="button"
                        variant="outline"
                      >
                        <AnimatePresence mode="wait">
                          <motion.span
                            key={noButtonLabel}
                            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            {...(!reduceMotion ? { exit: { opacity: 0, y: -6 } } : {})}
                            transition={{ duration: 0.2 }}
                          >
                            {noButtonLabel}
                          </motion.span>
                        </AnimatePresence>
                      </Button>
                    </motion.div>
                  </div>

                  <AnimatePresence mode="wait">
                    {revealKitten && (
                      <motion.div
                        key="kitten-plea"
                        aria-live="polite"
                        className="story-kitten-plea"
                        initial={reduceMotion ? false : { opacity: 0, y: 26, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: "spring", stiffness: 130, damping: 16 }}
                      >
                        <motion.img
                          alt="A silver-grey kitten looking up with enormous pleading eyes"
                          loading="lazy"
                          src={storyContent.kittenImage}
                          {...(!reduceMotion
                            ? {
                                whileInView: { y: [0, -5, 0], rotate: [-0.8, 0.8, -0.8] },
                                viewport: { once: false },
                                transition: { duration: 4.2, repeat: Infinity, ease: "easeInOut" },
                              }
                            : {})}
                        />
                        <div className="story-kitten-copy">
                          <p className="story-kitten-title">
                            {storyContent.invitation.kittenTitle}
                          </p>
                          <p>{storyContent.invitation.kittenLine}</p>
                          <AnimatePresence mode="wait">
                            <motion.p
                              key={noFollowup ?? "last-chance"}
                              className="story-kitten-followup"
                              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              {...(!reduceMotion ? { exit: { opacity: 0, y: -8 } } : {})}
                              transition={{ duration: 0.28 }}
                            >
                              {noFollowup ?? storyContent.invitation.lastChance}
                            </motion.p>
                          </AnimatePresence>
                          <motion.div
                            {...(!reduceMotion
                              ? {
                                  whileHover: { scale: 1.05 },
                                  whileTap: { scale: 0.96 },
                                  transition: STORY_SPRING,
                                }
                              : {})}
                          >
                            <Button
                              className="story-button story-button--kitten-yes"
                              onClick={acceptInvitation}
                              size="lg"
                              type="button"
                            >
                              {storyContent.invitation.yesButton}
                            </Button>
                          </motion.div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          <p className="story-endmark">A story written in grey · {storyContent.recipientNames}</p>
        </section>

        <Dialog
          open={selectedMemory !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedMemoryIndex(null);
          }}
        >
          <DialogContent
            className="story-lightbox"
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                playChime(523.25);
                showMemory(-1);
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                playChime(587.33);
                showMemory(1);
              }
            }}
          >
            {selectedMemory && selectedMemoryIndex !== null && (
              <>
                <DialogTitle className="story-lightbox-title">
                  <span className="story-lightbox-note">{selectedMemory.note}</span>{" "}
                  {selectedMemory.caption}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  A memory from Tanishka&apos;s story.
                </DialogDescription>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={selectedMemory.id}
                    className={`story-lightbox-image${lightboxZoomed ? " story-lightbox-image--zoomed" : ""}`}
                    initial={reduceMotion ? false : { opacity: 0, x: 16, scale: 0.98 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    {...(!reduceMotion ? { exit: { opacity: 0, x: -16, scale: 0.98 } } : {})}
                    onPointerCancel={handleLightboxPointerCancel}
                    onPointerDown={handleLightboxPointerDown}
                    onPointerUp={handleLightboxPointerUp}
                    transition={{ duration: 0.32, ease: STORY_EASE }}
                  >
                    {selectedMemory.image ? (
                      <img
                        alt={selectedMemory.caption}
                        aria-label={
                          lightboxZoomed ? "Zoom out of this memory" : "Zoom into this memory"
                        }
                        decoding="async"
                        onClick={toggleLightboxZoom}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            toggleLightboxZoom();
                          }
                        }}
                        role="button"
                        src={selectedMemory.image}
                        tabIndex={0}
                      />
                    ) : (
                      <div className="story-photo-placeholder story-photo-placeholder--large">
                        <Camera aria-hidden="true" />
                        <span>A memory goes here</span>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
                <div className="story-lightbox-bar">
                  <p className="story-lightbox-caption">{selectedMemory.caption}</p>
                  <div className="story-lightbox-actions">
                    <Button
                      aria-pressed={Boolean(likedMemories[selectedMemory.id])}
                      className={`story-lightbox-heart${likedMemories[selectedMemory.id] ? " story-lightbox-heart--active" : ""}`}
                      onClick={() => toggleMemoryHeart(selectedMemory.id)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <Heart
                        aria-hidden="true"
                        className={`size-4${likedMemories[selectedMemory.id] ? " fill-current" : ""}`}
                      />
                      <span>
                        {likedMemories[selectedMemory.id]
                          ? "Saved in my heart"
                          : "Hold onto this moment"}
                      </span>
                    </Button>
                    <div className="story-lightbox-nav">
                      <Button
                        aria-label="Previous memory"
                        className="size-8"
                        onClick={() => {
                          playChime(523.25);
                          showMemory(-1);
                        }}
                        size="icon"
                        type="button"
                        variant="outline"
                      >
                        <ArrowLeft aria-hidden="true" />
                      </Button>
                      <Button
                        aria-label="Next memory"
                        className="size-8"
                        onClick={() => {
                          playChime(587.33);
                          showMemory(1);
                        }}
                        size="icon"
                        type="button"
                        variant="outline"
                      >
                        <ArrowRight aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </LazyMotion>
  );
}

function ChapterHeading({
  eyebrow,
  title,
  subtitle,
  id,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  id: string;
}) {
  const reduceMotion = Boolean(useReducedMotion());

  return (
    <motion.div
      className="story-chapter-heading"
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.75, ease: STORY_EASE }}
    >
      <motion.p
        className="story-chapter-eyebrow"
        initial={reduceMotion ? false : { opacity: 0, x: -10 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.65, delay: 0.06, ease: STORY_EASE }}
      >
        {eyebrow}
      </motion.p>
      <h2 id={id}>{title}</h2>
      {subtitle && <p className="story-chapter-subtitle">{subtitle}</p>}
    </motion.div>
  );
}

function FavouriteCard({
  favourite,
  index,
  active,
  discovered,
  secretNote,
  onToggle,
  reduceMotion,
}: {
  favourite: Favourite;
  index: number;
  active: boolean;
  discovered: boolean;
  secretNote: string;
  onToggle: () => void;
  reduceMotion: boolean;
}) {
  const alcoveAngles = [8, 0, -8] as const;
  const restRotateY = alcoveAngles[index] ?? 0;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 28, rotateY: restRotateY * 1.4 }}
      whileInView={{ opacity: 1, y: 0, rotateY: restRotateY }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.75, delay: index * 0.13, ease: STORY_EASE }}
      {...(!reduceMotion
        ? {
            style: { transformPerspective: 1100, transformStyle: "preserve-3d" },
            whileHover: { y: -8, rotateY: 0, transition: STORY_SPRING },
            whileTap: { scale: 0.985 },
          }
        : {})}
    >
      <InteractiveTilt maxTilt={4}>
        <Button
          aria-pressed={active}
          className={`story-favourite-card story-alcove-card${active ? " story-favourite-card--active" : ""}`}
          onClick={onToggle}
          type="button"
          variant="ghost"
        >
          <span aria-hidden="true" className="story-alcove-sconce" />
          <FavouriteArt favourite={favourite} active={active} reduceMotion={reduceMotion} />
          <span className="story-favourite-text">
            <span className="story-favourite-title">{favourite.title}</span>
            <span className="story-favourite-subtitle">{favourite.subtitle}</span>
            <AnimatePresence mode="wait">
              {active ? (
                <motion.span
                  key="secret"
                  className="story-favourite-secret"
                  initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  {...(!reduceMotion ? { exit: { opacity: 0, y: -4 } } : {})}
                  transition={{ duration: 0.28, ease: STORY_EASE }}
                >
                  {secretNote}
                </motion.span>
              ) : (
                <motion.span
                  key="hint"
                  className="story-favourite-hint"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                >
                  {discovered ? "Tap to peek again ✨" : "Tap to uncover a little note"}
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </Button>
      </InteractiveTilt>
    </motion.div>
  );
}

function FavouriteArt({
  favourite,
  active,
  reduceMotion,
}: {
  favourite: Favourite;
  active: boolean;
  reduceMotion: boolean;
}) {
  const idleAnimation =
    favourite.art === "shield"
      ? { y: [0, -5, 0], rotate: [-2.5, 2.5, -2.5] }
      : favourite.art === "fries"
        ? { y: [0, -6, 0], rotate: [-3.5, 3.5, -3.5] }
        : { y: [0, -4, 0], rotate: [-4, 4, -4] };

  return (
    <motion.span
      aria-hidden="true"
      className={`story-favourite-art story-favourite-art--${favourite.art}`}
      animate={
        active && !reduceMotion
          ? {
              rotate: favourite.art === "shield" ? 360 : [0, -6, 6, 0],
              scale: 1.09,
            }
          : { rotate: 0, scale: 1 }
      }
      transition={
        favourite.art === "shield"
          ? { type: "spring", stiffness: 110, damping: 14 }
          : {
              rotate: { duration: 0.45, ease: STORY_EASE },
              scale: { type: "spring", stiffness: 220, damping: 14 },
            }
      }
    >
      <motion.span
        className="story-favourite-art-float"
        {...(!reduceMotion
          ? {
              whileInView: idleAnimation,
              viewport: { once: false },
              transition: { duration: 4.2, repeat: Infinity, ease: "easeInOut" },
            }
          : {})}
      >
        {favourite.art === "shield" ? (
          <CaptainShield />
        ) : favourite.art === "fries" ? (
          <span className="story-fries-illustration">🍟</span>
        ) : (
          <Utensils aria-hidden="true" className="story-food-illustration" />
        )}
      </motion.span>
      <AnimatePresence>
        {active && !reduceMotion && (
          <>
            <motion.span
              className="story-favourite-sparkle-wrap story-favourite-sparkle-wrap--one"
              initial={{ opacity: 0, scale: 0.4, rotate: -25 }}
              animate={{ opacity: 1, scale: 1.15, rotate: 15 }}
              exit={{ opacity: 0, scale: 0.4 }}
              transition={STORY_SPRING}
            >
              <Sparkles className="story-favourite-sparkle" />
            </motion.span>
            <motion.span
              className="story-favourite-sparkle-wrap story-favourite-sparkle-wrap--two"
              initial={{ opacity: 0, scale: 0.3 }}
              animate={{ opacity: 0.85, scale: 0.9, rotate: -20 }}
              exit={{ opacity: 0, scale: 0.3 }}
              transition={{ ...STORY_SPRING, delay: 0.06 }}
            >
              <Sparkles className="story-favourite-sparkle" />
            </motion.span>
          </>
        )}
      </AnimatePresence>
    </motion.span>
  );
}

function CaptainShield() {
  return (
    <svg
      className="story-shield-illustration"
      viewBox="0 0 180 180"
      role="img"
      aria-label="A silver, blue and red hero shield"
    >
      <circle cx="90" cy="90" r="78" fill="var(--story-silver)" />
      <circle cx="90" cy="90" r="65" fill="var(--story-red)" />
      <circle cx="90" cy="90" r="49" fill="var(--story-pearl)" />
      <circle cx="90" cy="90" r="34" fill="var(--story-blue)" />
      <path
        d="m90 65 6.7 16.8 18.1 1.3-13.9 11.6 4.7 17.5L90 102.6l-15.6 9.6 4.7-17.5-13.9-11.6 18.1-1.3z"
        fill="var(--story-pearl)"
      />
      <circle cx="90" cy="90" r="78" fill="none" stroke="var(--story-mist)" strokeWidth="2" />
    </svg>
  );
}

function FloatingHearts() {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "160px" });
  if (reduceMotion) return null;

  const hearts = Array.from({ length: 10 }, (_, index) => ({
    id: index,
    left: `${8 + index * 9}%`,
    delay: (index % 5) * 0.55,
    duration: 4.5 + (index % 3) * 1.1,
    drift: (index % 2 === 0 ? 1 : -1) * 18,
  }));

  return (
    <div ref={ref} aria-hidden="true" className="story-floating-hearts">
      {inView &&
        hearts.map((heart) => (
          <motion.span
            key={heart.id}
            className="story-floating-heart"
            style={{ left: heart.left }}
            initial={{ y: 40, opacity: 0, scale: 0.6 }}
            animate={{
              y: [-10, -220],
              x: [0, heart.drift, 0],
              opacity: [0, 0.72, 0],
              scale: [0.7, 1.1, 0.85],
            }}
            transition={{
              duration: heart.duration,
              delay: heart.delay,
              repeat: Infinity,
              ease: "easeOut",
            }}
          >
            <Heart className="size-4 fill-current" />
          </motion.span>
        ))}
    </div>
  );
}

function Confetti() {
  return (
    <div aria-hidden="true" className="story-confetti">
      {Array.from({ length: 34 }, (_, index) => (
        <span key={index} />
      ))}
    </div>
  );
}
