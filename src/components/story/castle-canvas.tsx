import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export type CastleVariant = "opening" | "balcony";

export interface ProgressSource {
  get(): number;
}

interface SharedPointer {
  x: number;
  y: number;
}

const PALETTE = {
  sky: "#080b14",
  fog: "#0a1020",
  stone: "#2c3549",
  stoneDark: "#1a2130",
  stoneLight: "#3a465f",
  moon: "#f4f1e8",
  window: "#ffce88",
  hill: "#0b1020",
  ground: "#070a12",
} as const;

function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Starfield() {
  const ref = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const count = 800;
    const positions = new Float32Array(count * 3);
    const random = seededRandom(1337);

    for (let i = 0; i < count; i += 1) {
      const radius = 34 + random() * 46;
      const angle = random() * Math.PI * 2;
      const lift = random();

      positions[i * 3] = Math.cos(angle) * radius * (0.55 + lift * 0.45);
      positions[i * 3 + 1] = 4 + lift * radius * 0.8;
      positions[i * 3 + 2] = -Math.abs(Math.sin(angle) * radius) - 6;
    }

    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 0.006;
    }
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        color={PALETTE.moon}
        depthWrite={false}
        opacity={0.9}
        size={0.16}
        sizeAttenuation
        transparent
      />
    </points>
  );
}

function Moon({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const glow = useMemo(() => {
    const size = 256;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const gradient = ctx.createRadialGradient(
        size / 2,
        size / 2,
        0,
        size / 2,
        size / 2,
        size / 2,
      );
      gradient.addColorStop(0, "rgba(248,246,238,0.95)");
      gradient.addColorStop(0.16, "rgba(214,226,255,0.6)");
      gradient.addColorStop(0.42, "rgba(150,180,240,0.22)");
      gradient.addColorStop(1, "rgba(120,150,220,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  useEffect(() => () => glow.dispose(), [glow]);

  return (
    <group position={position} scale={scale}>
      <mesh>
        <sphereGeometry args={[1.75, 48, 48]} />
        <meshBasicMaterial color={PALETTE.moon} toneMapped={false} />
      </mesh>
      <mesh scale={1.012}>
        <sphereGeometry args={[1.75, 48, 48]} />
        <meshBasicMaterial
          blending={THREE.AdditiveBlending}
          color="#cfdcff"
          opacity={0.28}
          toneMapped={false}
          transparent
        />
      </mesh>
      <sprite scale={[13, 13, 1]}>
        <spriteMaterial
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          map={glow}
          transparent
        />
      </sprite>
      <pointLight color="#cdd9ff" decay={0} distance={70} intensity={2.1} />
    </group>
  );
}

interface TowerProps {
  x: number;
  z: number;
  radius: number;
  height: number;
  roof: number;
  lit?: boolean;
}

function Tower({ x, z, radius, height, roof, lit = false }: TowerProps) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[radius, radius * 1.09, height, 14]} />
        <meshStandardMaterial color={PALETTE.stone} metalness={0.08} roughness={0.94} />
      </mesh>
      <mesh position={[0, height - 0.12, 0]}>
        <cylinderGeometry args={[radius * 1.16, radius * 1.16, 0.24, 14]} />
        <meshStandardMaterial color={PALETTE.stoneLight} metalness={0.1} roughness={0.9} />
      </mesh>
      <mesh position={[0, height + roof / 2, 0]}>
        <coneGeometry args={[radius * 1.3, roof, 14]} />
        <meshStandardMaterial color={PALETTE.stoneDark} metalness={0.15} roughness={0.82} />
      </mesh>
      <mesh position={[0, height + roof + 0.12, 0]}>
        <coneGeometry args={[radius * 0.16, 0.6, 8]} />
        <meshStandardMaterial
          color={PALETTE.window}
          emissive={PALETTE.window}
          emissiveIntensity={lit ? 2.4 : 0.4}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, height * 0.55, radius * 0.98]}>
        <boxGeometry args={[radius * 0.34, radius * 0.62, 0.06]} />
        <meshStandardMaterial
          color="#0a0d14"
          emissive={PALETTE.window}
          emissiveIntensity={lit ? 1.9 : 0.25}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function Keep() {
  const battlements = useMemo(() => {
    const items: { key: string; x: number; y: number; z: number }[] = [];
    for (let i = 0; i < 8; i += 1) {
      const x = -1.75 + i * 0.5;
      items.push({ key: `f-${i}`, x, y: 5.5, z: 1.45 });
      items.push({ key: `b-${i}`, x, y: 5.5, z: -1.45 });
    }
    for (let i = 0; i < 6; i += 1) {
      const z = -1.25 + i * 0.5;
      items.push({ key: `l-${i}`, x: -1.75, y: 5.5, z });
      items.push({ key: `r-${i}`, x: 1.75, y: 5.5, z });
    }
    return items;
  }, []);

  const windows = useMemo(() => {
    const rows = [2.1, 3.35, 4.6];
    const cols = [-1.05, 0, 1.05];
    const items: { key: string; x: number; y: number; lit: boolean }[] = [];
    rows.forEach((y, rowIndex) => {
      cols.forEach((x, colIndex) => {
        items.push({
          key: `${rowIndex}-${colIndex}`,
          x,
          y,
          lit: (rowIndex + colIndex) % 3 !== 1,
        });
      });
    });
    return items;
  }, []);

  return (
    <group>
      <mesh position={[0, 2.7, 0]}>
        <boxGeometry args={[3.5, 5.4, 2.9]} />
        <meshStandardMaterial color={PALETTE.stone} metalness={0.08} roughness={0.92} />
      </mesh>
      <mesh position={[0, 5.42, 0]}>
        <boxGeometry args={[4, 0.3, 3.4]} />
        <meshStandardMaterial color={PALETTE.stoneLight} metalness={0.1} roughness={0.9} />
      </mesh>

      {battlements.map((block) => (
        <mesh key={block.key} position={[block.x, block.y, block.z]}>
          <boxGeometry args={[0.32, 0.5, 0.32]} />
          <meshStandardMaterial color={PALETTE.stoneDark} roughness={0.9} />
        </mesh>
      ))}

      {windows.map((window) => (
        <mesh key={window.key} position={[window.x, window.y, 1.46]}>
          <boxGeometry args={[0.24, 0.52, 0.07]} />
          <meshStandardMaterial
            color="#080b11"
            emissive={PALETTE.window}
            emissiveIntensity={window.lit ? 2.1 : 0.22}
            toneMapped={false}
          />
        </mesh>
      ))}

      <mesh position={[0, 1.05, 1.48]}>
        <boxGeometry args={[1.15, 2.1, 0.12]} />
        <meshStandardMaterial color="#05070c" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.1, 1.5]} rotation={[0, 0, Math.PI]}>
        <cylinderGeometry args={[0.58, 0.58, 0.12, 20, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color="#05070c" roughness={0.7} />
      </mesh>
      <pointLight
        color={PALETTE.window}
        decay={2}
        distance={9}
        intensity={6}
        position={[0, 1.4, 2.1]}
      />
    </group>
  );
}

function CastleWalls() {
  return (
    <group>
      <mesh position={[-3.1, 1.7, 0.9]}>
        <boxGeometry args={[3.1, 3.4, 0.9]} />
        <meshStandardMaterial color={PALETTE.stone} metalness={0.06} roughness={0.95} />
      </mesh>
      <mesh position={[3.1, 1.7, 0.9]}>
        <boxGeometry args={[3.1, 3.4, 0.9]} />
        <meshStandardMaterial color={PALETTE.stone} metalness={0.06} roughness={0.95} />
      </mesh>
      <mesh position={[-3.1, 1.7, -0.9]}>
        <boxGeometry args={[3.1, 3.4, 0.9]} />
        <meshStandardMaterial color={PALETTE.stone} metalness={0.06} roughness={0.95} />
      </mesh>
      <mesh position={[3.1, 1.7, -0.9]}>
        <boxGeometry args={[3.1, 3.4, 0.9]} />
        <meshStandardMaterial color={PALETTE.stone} metalness={0.06} roughness={0.95} />
      </mesh>
    </group>
  );
}

function Castle({ variant }: { variant: CastleVariant }) {
  const scale = variant === "balcony" ? 1.02 : 1;
  return (
    <group position={[0, 0, 0]} scale={scale}>
      <CastleWalls />
      <Keep />
      <Tower height={7.6} lit radius={0.78} roof={1.9} x={-2.35} z={1.2} />
      <Tower height={7.6} lit radius={0.78} roof={1.9} x={2.35} z={1.2} />
      <Tower height={7.1} radius={0.72} roof={1.7} x={-2.35} z={-1.2} />
      <Tower height={7.1} radius={0.72} roof={1.7} x={2.35} z={-1.2} />
      <Tower height={9.2} lit radius={0.92} roof={2.3} x={-4.7} z={0.6} />
      <Tower height={9.2} radius={0.92} roof={2.3} x={4.7} z={0.6} />
      <Tower height={8.2} radius={0.8} roof={2} x={-4.7} z={-2.4} />
      <Tower height={8.2} radius={0.8} roof={2} x={4.7} z={-2.4} />
    </group>
  );
}

function Mountains() {
  const peaks = useMemo(
    () => [
      { x: -16, z: -30, h: 12, r: 9 },
      { x: -6, z: -34, h: 15, r: 11 },
      { x: 7, z: -32, h: 13, r: 10 },
      { x: 18, z: -30, h: 11, r: 9 },
      { x: 0, z: -42, h: 20, r: 14 },
      { x: -26, z: -34, h: 10, r: 8 },
      { x: 28, z: -36, h: 12, r: 9 },
    ],
    [],
  );

  return (
    <group>
      {peaks.map((peak) => (
        <mesh key={`${peak.x}-${peak.z}`} position={[peak.x, 0, peak.z]}>
          <coneGeometry args={[peak.r, peak.h, 6]} />
          <meshStandardMaterial color={PALETTE.hill} metalness={0} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Ground() {
  return (
    <group>
      <mesh position={[0, -0.02, -6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[240, 160]} />
        <meshStandardMaterial color={PALETTE.ground} metalness={0} roughness={1} />
      </mesh>
      <mesh position={[0, 0.16, 4.2]}>
        <boxGeometry args={[5.4, 0.32, 8.5]} />
        <meshStandardMaterial color={PALETTE.stoneDark} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.34, 2.9]}>
        <boxGeometry args={[4.2, 0.36, 1.2]} />
        <meshStandardMaterial color={PALETTE.stone} roughness={0.95} />
      </mesh>
    </group>
  );
}

function Fireflies() {
  const ref = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const count = 90;
    const positions = new Float32Array(count * 3);
    const random = seededRandom(90210);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (random() - 0.5) * 16;
      positions[i * 3 + 1] = 0.6 + random() * 6.5;
      positions[i * 3 + 2] = -3 + random() * 7;
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ref.current) {
      ref.current.position.y = Math.sin(t * 0.5) * 0.18;
      ref.current.rotation.y = Math.sin(t * 0.08) * 0.06;
    }
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial
        blending={THREE.AdditiveBlending}
        color={PALETTE.window}
        depthWrite={false}
        opacity={0.85}
        size={0.1}
        sizeAttenuation
        transparent
      />
    </points>
  );
}

interface CameraRigProps {
  variant: CastleVariant;
  pointer: { current: SharedPointer };
  progress?: ProgressSource | undefined;
}

function CameraRig({ variant, pointer, progress }: CameraRigProps) {
  const { camera, size } = useThree();
  const target = useRef(new THREE.Vector3(0, 3.4, 0));

  const config = useMemo(
    () =>
      variant === "balcony"
        ? { base: new THREE.Vector3(0, 2.8, 9.2), look: new THREE.Vector3(0, 3.8, 0), dolly: 3.2 }
        : { base: new THREE.Vector3(0, 3.4, 12), look: new THREE.Vector3(0, 3.4, 0), dolly: 5 },
    [variant],
  );

  useFrame((state, delta) => {
    const p = progress ? Math.min(1, Math.max(0, progress.get())) : 0;
    const idle = state.clock.elapsedTime;
    const pointerX = pointer.current.x;
    const pointerY = pointer.current.y;
    const aspect = size.width / Math.max(1, size.height);
    const framing = aspect < 1 ? (1 - aspect) * 7 : 0;

    const desiredX = config.base.x + pointerX * 1.7 + Math.sin(idle * 0.3) * 0.16;
    const desiredY = config.base.y - pointerY * 1.15 + Math.cos(idle * 0.42) * 0.12;
    const desiredZ = config.base.z + framing - p * config.dolly;

    const damp = THREE.MathUtils.damp;
    camera.position.x = damp(camera.position.x, desiredX, 3.2, delta);
    camera.position.y = damp(camera.position.y, desiredY, 3.2, delta);
    camera.position.z = damp(camera.position.z, desiredZ, 3.2, delta);

    target.current.x = damp(target.current.x, config.look.x + pointerX * 0.5, 3.2, delta);
    target.current.y = damp(target.current.y, config.look.y - p * 0.5, 3.2, delta);
    target.current.z = damp(target.current.z, config.look.z, 3.2, delta);
    camera.lookAt(target.current);
  });

  return null;
}

export interface CastleCanvasProps {
  variant?: CastleVariant;
  progress?: ProgressSource | undefined;
}

function usePageVisible() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return visible;
}

function useCoarsePointer() {
  const [coarse, setCoarse] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(pointer: coarse)");
    const update = () => setCoarse(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return coarse;
}

export default function CastleCanvas({ variant = "opening", progress }: CastleCanvasProps) {
  const pointer = useRef<SharedPointer>({ x: 0, y: 0 });
  const pageVisible = usePageVisible();
  const coarse = useCoarsePointer();

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  return (
    <Canvas
      camera={{ fov: 50, far: 220, near: 0.1, position: [0, 3.4, 12] }}
      dpr={coarse ? [1, 1.3] : [1, 1.8]}
      frameloop={pageVisible ? "always" : "never"}
      gl={{
        antialias: !coarse,
        alpha: false,
        powerPreference: coarse ? "default" : "high-performance",
      }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <color args={[PALETTE.sky]} attach="background" />
      <fog args={[PALETTE.fog, 16, 58]} attach="fog" />

      <ambientLight color="#4b5a82" intensity={0.55} />
      <directionalLight color="#bcc9ff" intensity={1.5} position={[-8, 12, 7]} />
      <directionalLight color="#3a4a78" intensity={0.5} position={[9, 6, -6]} />

      <Moon position={variant === "balcony" ? [-4, 6.4, -12] : [-5.2, 6.8, -13]} />
      <Starfield />
      <Mountains />
      <Ground />
      <Castle variant={variant} />
      <Fireflies />
      <CameraRig pointer={pointer} progress={progress} variant={variant} />
    </Canvas>
  );
}
