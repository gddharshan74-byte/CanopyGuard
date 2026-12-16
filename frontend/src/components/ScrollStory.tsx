"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { createCanopyIslandScene, type CanopySceneController } from "@/components/CanopyIslandScene";

const VISION_LINES = [
  ["From", "Fragmented", "Records", "to"],
  ["Evidence-Backed,"],
  ["Living", "Urban", "Care"],
];

const ACCT_WORDS =
  "Our tree-centred evidence system translates census records, citizen observations, and field science into verifiable action — so every intervention is traceable from sapling to mature canopy.".split(
    " "
  );

const HOTSPOTS = [
  {
    id: "inventory",
    left: "12%",
    top: "58%",
    label: "Tree inventory",
    value: "Census + SHA-256",
  },
  {
    id: "canopy",
    left: "33%",
    top: "41%",
    label: "Canopy & heat",
    value: "Sentinel-2 · Landsat",
  },
  {
    id: "species",
    left: "70%",
    top: "66%",
    label: "Species richness",
    value: "Verified taxonomy",
  },
  {
    id: "risk",
    left: "83%",
    top: "47%",
    label: "Field risk audit",
    value: "Urban Forest Manual",
  },
];

const FEATURES = [
  { idx: "01", label: "Attributable tree census registry", href: "/explore" },
  { idx: "02", label: "Citizen reporting & live tracking", href: "/report" },
  { idx: "03", label: "Bengaluru Forest Manual risk scoring", href: "/app/inspections" },
  { idx: "04", label: "Verified maintenance work orders", href: "/app/work-orders" },
  { idx: "05", label: "GreenPulse locality gap intelligence", href: "/greenpulse" },
];

const SOLUTIONS = [
  {
    tag: "[Tree protection]",
    titleLines: ["Protect existing", "heritage trees"],
    body: "Search attributable census records, submit geolocated citizen observations, and verify field maintenance work orders.",
    href: "/explore",
    variant: "protect" as const,
  },
  {
    tag: "[GreenPulse intelligence]",
    titleLines: ["Understand", "locality needs"],
    body: "Compare canopy proxy, surface heat, and park access using transparent indicator scorecards with visible data gaps.",
    href: "/greenpulse",
    variant: "greenpulse" as const,
  },
  {
    tag: "[Corridor planning]",
    titleLines: ["Plan and verify", "new planting"],
    body: "Test candidate planting corridors, estimate canopy requirements, and monitor sapling survival over repeat inspections.",
    href: "/app/planting-planner",
    variant: "corridor" as const,
  },
];

const STATS = [
  { target: 9, decimals: 0, comma: false, suffix: "", label: "Workflow stages (Discover → Monitor)" },
  { target: 6, decimals: 0, comma: false, suffix: "", label: "Data provenance classes" },
  { target: 12, decimals: 0, comma: false, suffix: "", label: "Civic & officer modules" },
  { target: 100, decimals: 0, comma: false, suffix: "%", label: "Source & date attributed" },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function seg(p: number, a: number, b: number): number {
  return clamp01((p - a) / (b - a));
}

function easeCubicInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function CanopyCrownSprigs() {
  // Fine pinnate Rain Tree leaflet clusters kissing the bottom edge of the hero headline
  const sprigs = [
    { x: 560, y: 342, rot: -16, s: 0.9 },
    { x: 615, y: 330, rot: -8, s: 1.05 },
    { x: 675, y: 320, rot: -4, s: 1.15 },
    { x: 742, y: 314, rot: 2, s: 1.18 },
    { x: 805, y: 316, rot: 5, s: 1.12 },
    { x: 868, y: 324, rot: 10, s: 1.08 },
    { x: 928, y: 334, rot: 16, s: 0.96 },
    { x: 985, y: 344, rot: 22, s: 0.85 },
  ];
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      {sprigs.map((sp, idx) => (
        <g
          key={idx}
          transform={`translate(${sp.x} ${sp.y}) rotate(${sp.rot}) scale(${sp.s})`}
          fill={idx % 2 === 0 ? "#1e4228" : "#2d5f36"}
          opacity={idx % 2 === 0 ? 0.9 : 0.82}
        >
          <path d="M0 24 Q2 -6 4 -24" stroke="#1b3822" strokeWidth="1.6" fill="none" />
          <ellipse cx="-8" cy="10" rx="9" ry="4" transform="rotate(-28 -8 10)" />
          <ellipse cx="9" cy="8" rx="9" ry="4" transform="rotate(26 9 8)" />
          <ellipse cx="-9" cy="-2" rx="8.5" ry="3.8" transform="rotate(-24 -9 -2)" />
          <ellipse cx="9" cy="-4" rx="8.5" ry="3.8" transform="rotate(24 9 -4)" />
          <ellipse cx="-6" cy="-14" rx="7.5" ry="3.4" transform="rotate(-18 -6 -14)" />
          <ellipse cx="7" cy="-15" rx="7.5" ry="3.4" transform="rotate(18 7 -15)" />
          <ellipse cx="1" cy="-24" rx="6" ry="3" transform="rotate(4 1 -24)" />
        </g>
      ))}
    </svg>
  );
}

function SolutionArtwork({ variant }: { variant: "protect" | "greenpulse" | "corridor" }) {
  if (variant === "protect") {
    return (
      <svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="cg-art1-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c5d0c9" />
            <stop offset="48%" stopColor="#4a6b54" />
            <stop offset="100%" stopColor="#10291a" />
          </linearGradient>
          <radialGradient id="cg-art1-mist" cx="50%" cy="32%" r="55%">
            <stop offset="0%" stopColor="#f4f7f3" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#f4f7f3" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="600" height="720" fill="url(#cg-art1-bg)" />
        <rect width="600" height="720" fill="url(#cg-art1-mist)" />
        {/* Heritage Rain Tree silhouette + aerial canopy */}
        <path d="M275 720 L292 380 L235 270 L256 262 L305 340 L345 245 L368 256 L325 385 L344 720Z" fill="#182a1e" />
        <ellipse cx="300" cy="215" rx="225" ry="118" fill="#1c3e26" opacity="0.88" />
        <ellipse cx="215" cy="240" rx="145" ry="86" fill="#275333" opacity="0.82" />
        <ellipse cx="395" cy="238" rx="150" ry="84" fill="#2d6039" opacity="0.78" />
        <ellipse cx="305" cy="170" rx="165" ry="74" fill="#427c45" opacity="0.58" />
        {/* Understory ferns */}
        <path d="M0 640 Q140 560 280 650 T600 620 L600 720 L0 720Z" fill="#132c1c" />
        <circle cx="430" cy="480" r="3.5" fill="#c6f35c" />
        <circle cx="430" cy="480" r="14" stroke="#c6f35c" strokeOpacity="0.45" fill="none" />
      </svg>
    );
  }
  if (variant === "greenpulse") {
    return (
      <svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="cg-art2-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d2dcd6" />
            <stop offset="55%" stopColor="#355742" />
            <stop offset="100%" stopColor="#12281b" />
          </linearGradient>
        </defs>
        <rect width="600" height="720" fill="url(#cg-art2-bg)" />
        {/* Geospatial topography contour lines */}
        <g stroke="#e7ebe8" strokeOpacity="0.22" fill="none" strokeWidth="1.2">
          <ellipse cx="310" cy="370" rx="260" ry="190" transform="rotate(-14 310 370)" />
          <ellipse cx="310" cy="370" rx="205" ry="145" transform="rotate(-14 310 370)" />
          <ellipse cx="310" cy="370" rx="150" ry="102" transform="rotate(-14 310 370)" />
          <ellipse cx="310" cy="370" rx="92" ry="62" transform="rotate(-14 310 370)" />
        </g>
        {/* Urban canopy islands */}
        <circle cx="240" cy="310" r="78" fill="#1e442b" opacity="0.86" />
        <circle cx="340" cy="355" r="95" fill="#2c5f3a" opacity="0.8" />
        <circle cx="290" cy="430" r="68" fill="#407846" opacity="0.72" />
        <circle cx="385" cy="270" r="54" fill="#265133" opacity="0.78" />
        {/* Locality parcel grid lines */}
        <path d="M40 240 L560 470 M110 620 L480 140" stroke="#c6f35c" strokeOpacity="0.32" strokeDasharray="5 6" />
        <circle cx="310" cy="370" r="5" fill="#c6f35c" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="cg-art3-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cfd8d1" />
          <stop offset="50%" stopColor="#3c6047" />
          <stop offset="100%" stopColor="#11261a" />
        </linearGradient>
      </defs>
      <rect width="600" height="720" fill="url(#cg-art3-bg)" />
      {/* Corridor pathway & young native saplings */}
      <path d="M120 720 L255 340 L345 340 L480 720Z" fill="#22372a" opacity="0.75" />
      <g fill="#2b5a36" opacity="0.9">
        <circle cx="195" cy="430" r="64" />
        <circle cx="405" cy="430" r="64" />
        <circle cx="235" cy="325" r="46" fill="#3b7242" />
        <circle cx="365" cy="325" r="46" fill="#3b7242" />
        <circle cx="300" cy="270" r="58" fill="#4f894b" />
      </g>
      {/* Sapling guard geometry */}
      <rect x="285" y="455" width="30" height="88" rx="4" stroke="#c6f35c" strokeOpacity="0.65" fill="none" strokeWidth="1.8" />
      <line x1="300" y1="395" x2="300" y2="545" stroke="#a9dd3a" strokeWidth="2.5" />
      <ellipse cx="285" cy="410" rx="18" ry="10" transform="rotate(-24 285 410)" fill="#c6f35c" fillOpacity="0.78" />
      <ellipse cx="315" cy="402" rx="18" ry="10" transform="rotate(24 315 402)" fill="#a9dd3a" fillOpacity="0.88" />
    </svg>
  );
}

export function ScrollStory() {
  const storyRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const camRef = useRef<HTMLDivElement>(null);
  const camFRef = useRef<HTMLDivElement>(null);
  const fogRef = useRef<HTMLDivElement>(null);
  const progRef = useRef<HTMLDivElement>(null);

  const l0Ref = useRef<HTMLDivElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const heroH1Ref = useRef<HTMLHeadingElement>(null);
  const heroSpanRef = useRef<HTMLSpanElement>(null);

  const l1Ref = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  const l2Ref = useRef<HTMLDivElement>(null);
  const vChipRef = useRef<HTMLSpanElement>(null);
  const vParaRef = useRef<HTMLParagraphElement>(null);
  const vWordRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const l3Ref = useRef<HTMLDivElement>(null);
  const acctWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hsRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const l4Ref = useRef<HTMLDivElement>(null);
  const credRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const cardNumRef = useRef<HTMLSpanElement>(null);
  const sparkRef = useRef<SVGPolylineElement>(null);
  const featRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const solRef = useRef<HTMLElement>(null);
  const solCardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const statRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [activeFeat, setActiveFeat] = useState<number>(0);
  const [forceStatic, setForceStatic] = useState(false);

  // Subscribe cleanly to OS reduced-motion preference without synchronous setState in effect
  const reducedMotion = useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );

  const isStatic = reducedMotion || forceStatic;

  // Hero headline placement: aligns lower letter baseline with top foliage crown
  useEffect(() => {
    if (isStatic) return;

    const layoutHero = () => {
      const heroCopy = heroCopyRef.current;
      const h1 = heroH1Ref.current;
      const span = heroSpanRef.current;
      if (!heroCopy || !h1 || !span) return;

      const W = window.innerWidth;
      const H = window.innerHeight;

      if (W <= 820) {
        heroCopy.style.top = "";
        h1.style.fontSize = "";
        return;
      }

      const bw = W * 1.06;
      const bh = H * 1.12;
      const k = Math.max(bw / 1600, bh / 900);
      const fernTop = -0.09 * H + (bh - 900 * k) / 2 + 275 * k + 0.04 * H;
      let fs = Math.min(92, 64 * k);
      h1.style.fontSize = `${fs}px`;

      const textWidth = span.getBoundingClientRect().width;
      if (textWidth > W * 0.86) {
        fs = fs * ((W * 0.86) / textWidth);
        h1.style.fontSize = `${fs}px`;
      }

      const blockHeight = heroCopy.getBoundingClientRect().height;
      const topPos = Math.max(88, fernTop + 0.34 * fs - blockHeight);
      heroCopy.style.top = `${topPos}px`;
    };

    layoutHero();
    window.addEventListener("resize", layoutHero);
    document.fonts?.ready.then(layoutHero).catch(() => {});

    return () => window.removeEventListener("resize", layoutHero);
  }, [isStatic]);

  // Unified rAF loop driving Three.js camera, DOM scroll beats, parallax, and sparkline
  useEffect(() => {
    if (isStatic) return;

    const canvas = canvasRef.current;
    const story = storyRef.current;
    if (!canvas || !story) return;

    const sceneCtrl: CanopySceneController | null = createCanopyIslandScene(canvas);
    const sparkLen = sparkRef.current?.getTotalLength() || 240;
    if (sparkRef.current) {
      sparkRef.current.style.strokeDasharray = `${sparkLen}`;
      sparkRef.current.style.strokeDashoffset = `${sparkLen}`;
    }

    let sp = 0;
    let mx = 0;
    let my = 0;
    let sx = 0;
    let sy = 0;
    let rafId = 0;
    let lastTs = performance.now();
    let inView = true;

    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    const onPointerMove = (e: PointerEvent) => {
      if (!isFinePointer) return;
      mx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
      my = e.clientY / Math.max(1, window.innerHeight) - 0.5;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      sceneCtrl?.resize();
    };
    window.addEventListener("resize", onResize);

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0 }
    );
    io.observe(story);

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || !inView) {
        lastTs = now;
        return;
      }

      const dt = Math.min(64, Math.max(1, now - lastTs));
      lastTs = now;

      const rect = story.getBoundingClientRect();
      const maxScroll = Math.max(1, story.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / maxScroll);

      const alpha = 1 - Math.pow(0.86, dt / 16.7);
      sp += (p - sp) * alpha;
      if (Math.abs(p - sp) < 0.0002) sp = p;

      sx += (mx - sx) * 0.06;
      sy += (my - sy) * 0.06;

      const vp = easeCubicInOut(seg(sp, 0.05, 0.7));
      const aIn = seg(sp, 0.45, 0.55);
      const aOut = seg(sp, 0.63, 0.68);

      // Render WebGL Floating Island + Fly-in scene in sync
      sceneCtrl?.render(sp, vp, sx, sy, now * 0.001, aIn * (1 - aOut));

      // Camera box + front cutout parallax
      const camTransform = `translate3d(${(-sx * 18).toFixed(2)}px, ${(-sy * 12 + (1 - vp) * window.innerHeight * 0.04).toFixed(2)}px, 0) scale(${(1 + 0.02 * (1 - vp)).toFixed(4)})`;
      if (camRef.current) camRef.current.style.transform = camTransform;

      const ho = seg(sp, 0.06, 0.11);
      if (camFRef.current) {
        camFRef.current.style.transform = camTransform;
        camFRef.current.style.opacity = `${1 - ho}`;
        camFRef.current.style.visibility = ho >= 1 ? "hidden" : "visible";
      }

      // Fog bank roll-in
      const fg = easeCubicInOut(seg(sp, 0.38, 0.47));
      if (fogRef.current) {
        if (fg <= 0) {
          fogRef.current.style.visibility = "hidden";
        } else {
          fogRef.current.style.visibility = "visible";
          fogRef.current.style.opacity = `${fg * (1 - seg(sp, 0.68, 0.76))}`;
          fogRef.current.style.transform = `translate3d(${((fg - 1) * 18 + sx * -10).toFixed(2)}vw, ${(sy * -6).toFixed(2)}px, 0)`;
        }
      }

      // L0 + L1 Hero
      const h = seg(sp, 0.02, 0.1);
      if (l0Ref.current) l0Ref.current.style.visibility = h >= 1 ? "hidden" : "visible";
      if (l1Ref.current) l1Ref.current.style.visibility = h >= 1 ? "hidden" : "visible";

      if (heroCopyRef.current && h < 1) {
        heroCopyRef.current.style.transform = `translate3d(${(-sx * 10).toFixed(2)}px, ${(-h * 80 - sy * 6).toFixed(2)}px, 0) scale(${(1 + h * 0.12).toFixed(4)})`;
        heroCopyRef.current.style.filter = h > 0.005 ? `blur(${(h * 14).toFixed(2)}px)` : "none";
        heroCopyRef.current.style.opacity = `${1 - h}`;
      }
      if (hudRef.current && h < 1) {
        hudRef.current.style.transform = `translate3d(${(sx * 26).toFixed(2)}px, ${(sy * 18 - h * 40).toFixed(2)}px, 0)`;
        hudRef.current.style.opacity = `${1 - seg(sp, 0.02, 0.08)}`;
      }
      const capOp = `${1 - seg(sp, 0.01, 0.05)}`;
      if (capRef.current) capRef.current.style.opacity = capOp;
      if (hintRef.current) hintRef.current.style.opacity = capOp;

      // L2 Vision
      const vIn = seg(sp, 0.16, 0.27);
      const vOut = seg(sp, 0.34, 0.42);
      const vVis = vIn > 0 && vOut < 1;
      if (l2Ref.current) {
        l2Ref.current.style.visibility = vVis ? "visible" : "hidden";
      }
      if (vVis) {
        const subOp = `${clamp01(vIn * 2 - 0.6) * (1 - vOut)}`;
        const subTransform = `translate3d(0, ${(-vOut * 50).toFixed(2)}px, 0)`;
        if (vChipRef.current) {
          vChipRef.current.style.opacity = subOp;
          vChipRef.current.style.transform = subTransform;
        }
        if (vParaRef.current) {
          vParaRef.current.style.opacity = subOp;
          vParaRef.current.style.transform = subTransform;
        }
        vWordRefs.current.forEach((el, idx) => {
          if (!el) return;
          const k = clamp01(vIn * 1.6 - idx * 0.08);
          el.style.transform = `translate3d(0, ${((1 - k) * 30 - vOut * 60).toFixed(2)}px, 0)`;
          el.style.filter = `blur(${((1 - k) * 12 + vOut * 14).toFixed(2)}px)`;
          el.style.opacity = `${k * (1 - vOut)}`;
        });
      }

      // L3 Landscape & Hotspots
      const l3Vis = aIn > 0 && aOut < 1;
      if (l3Ref.current) {
        l3Ref.current.style.visibility = l3Vis ? "visible" : "hidden";
      }
      if (l3Vis) {
        const total = ACCT_WORDS.length;
        acctWordRefs.current.forEach((el, i) => {
          if (!el) return;
          const k = clamp01(aIn * 2.2 - (i / total) * 1.2);
          el.style.opacity = `${(0.15 + 0.85 * k) * (1 - aOut)}`;
          el.style.filter = `blur(${((1 - k) * 6 + aOut * 10).toFixed(2)}px)`;
        });
        hsRefs.current.forEach((el, i) => {
          if (!el) return;
          const k = seg(sp, 0.49 + i * 0.02, 0.53 + i * 0.02);
          el.style.transform = `translate3d(${(sx * -30).toFixed(2)}px, ${(sy * -20).toFixed(2)}px, 0) scale(${(k * (1 - aOut)).toFixed(3)})`;
          el.style.visibility = k * (1 - aOut) <= 0.01 ? "hidden" : "visible";
        });
      }

      // L4 Station
      const sIn = seg(sp, 0.72, 0.82);
      const cIn = easeCubicInOut(seg(sp, 0.74, 0.86));
      if (l4Ref.current) {
        l4Ref.current.style.visibility = sIn > 0 ? "visible" : "hidden";
      }
      if (sIn > 0) {
        if (credRef.current) {
          credRef.current.style.opacity = `${sIn}`;
          credRef.current.style.transform = `translate3d(0, ${((1 - sIn) * 30).toFixed(2)}px, 0)`;
          credRef.current.style.filter = `blur(${((1 - sIn) * 8).toFixed(2)}px)`;
        }
        if (cardRef.current) {
          cardRef.current.style.opacity = `${cIn}`;
          cardRef.current.style.transform = `perspective(900px) translate3d(${(sx * -14).toFixed(2)}px, ${((1 - cIn) * 60 + sy * -10).toFixed(2)}px, 0) rotateY(${(sx * 8).toFixed(2)}deg) rotateX(${(-sy * 8).toFixed(2)}deg)`;
        }
        if (cardNumRef.current) {
          cardNumRef.current.textContent = `${Math.round(24 * seg(sp, 0.76, 0.9))}`;
        }
        if (sparkRef.current) {
          const drawP = seg(sp, 0.77, 0.92);
          sparkRef.current.style.strokeDashoffset = `${sparkLen * (1 - drawP)}`;
        }
        featRefs.current.forEach((el, i) => {
          if (!el) return;
          const k = easeCubicInOut(seg(sp, 0.76 + i * 0.025, 0.82 + i * 0.025));
          el.style.opacity = `${k}`;
          el.style.transform = `translateX(${((1 - k) * 40).toFixed(2)}px)`;
        });
      }

      // Progress bar
      if (progRef.current) {
        progRef.current.style.transform = `scaleX(${sp.toFixed(4)})`;
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      sceneCtrl?.dispose();
    };
  }, [isStatic]);

  // Solutions panel stats count-up (triggers once when #sol crosses 60% viewport)
  useEffect(() => {
    const solEl = solRef.current;
    if (!solEl) return;

    let started = false;
    const runCountUp = () => {
      if (started) return;
      started = true;

      if (isStatic) {
        statRefs.current.forEach((el, i) => {
          if (!el) return;
          const st = STATS[i];
          el.textContent = `${st.target}${st.suffix}`;
        });
        return;
      }

      const start = performance.now();
      const duration = 1600;
      const step = (now: number) => {
        const t = clamp01((now - start) / duration);
        const eased = easeCubicInOut(t);
        statRefs.current.forEach((el, i) => {
          if (!el) return;
          const st = STATS[i];
          const val = st.target * eased;
          const formatted = st.comma
            ? Math.round(val).toLocaleString("en-IN")
            : st.decimals > 0
            ? val.toFixed(st.decimals)
            : `${Math.round(val)}`;
          el.textContent = `${formatted}${st.suffix}`;
        });
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runCountUp();
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -40% 0px", threshold: 0 }
    );
    io.observe(solEl);
    return () => io.disconnect();
  }, [isStatic]);

  // Pointer tilt for the 3 solution cards
  const handleCardPointerMove = (idx: number, e: React.PointerEvent<HTMLAnchorElement>) => {
    if (isStatic || e.pointerType === "touch") return;
    const card = solCardRefs.current[idx];
    if (!card) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
    const y = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
    card.style.transform = `perspective(1000px) rotateY(${(x * 6).toFixed(2)}deg) rotateX(${(-y * 6).toFixed(2)}deg)`;
  };

  const handleCardPointerLeave = (idx: number) => {
    const card = solCardRefs.current[idx];
    if (card) card.style.transform = "";
  };

  let visionWordIdx = 0;

  return (
    <>
      <section
        ref={storyRef}
        id="story"
        className={`cg-story ${isStatic ? "is-static" : ""}`}
        aria-label="CanopyGuard Interactive Canopy Story"
      >
        {isStatic ? (
          /* Reduced-motion / Static Accessible Flow */
          <div className="mx-auto max-w-[1440px] px-[18px] pt-28 pb-16 min-[821px]:px-[34px] space-y-12">
            <div className="rounded-2xl border border-[#10291a]/10 bg-[#dfe3e0] p-8 md:p-14">
              <span className="chip">Urban Canopy Intelligence</span>
              <h1 className="mt-5 text-4xl font-medium tracking-[-0.04em] leading-[0.95] text-[#10291a] md:text-7xl">
                Protect the Living Canopy
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#2c4434]">
                A healthier city begins with the trees we protect. Grounded in Bengaluru census
                records, field inspections, and transparent provenance.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#10291a] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#f6f7f4]"
                >
                  Explore GIS Map
                </Link>
                <Link
                  href="/greenpulse"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#10291a]/25 bg-white/70 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#10291a]"
                >
                  Discover GreenPulse
                </Link>
                {!reducedMotion && (
                  <button
                    type="button"
                    onClick={() => setForceStatic(false)}
                    className="ml-auto rounded border border-[#10291a]/20 bg-white/60 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#10291a]"
                  >
                    Enable scroll scene
                  </button>
                )}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl bg-[#10291a] p-8 text-white">
                <span className="chip">Our vision</span>
                <h2 className="mt-4 text-3xl font-medium tracking-[-0.03em] leading-[1.04]">
                  From Fragmented Records to Evidence-Backed, Living Urban Care
                </h2>
                <p className="mt-4 text-sm text-white/80 leading-relaxed">
                  City-wide tree governance built for public trust, field arborists, and
                  neighbourhood resilience.
                </p>
              </div>
              <div className="rounded-2xl border border-[#10291a]/12 bg-[#f6f7f4] p-8 text-[#10291a]">
                <span className="chip">Evidence layers</span>
                <p className="mt-4 text-lg leading-snug tracking-[-0.02em]">
                  {ACCT_WORDS.join(" ")}
                </p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  {HOTSPOTS.map((hs) => (
                    <div
                      key={hs.id}
                      className="rounded-lg border border-[#10291a]/12 bg-white px-3.5 py-2.5"
                    >
                      <span className="block font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#10291a]">
                        {hs.label}
                      </span>
                      <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#4f8a12] mt-0.5">
                        {hs.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#10291a]/12 bg-white p-8">
              <span className="chip">✕ Field station · BLR-07</span>
              <h2 className="mt-4 text-2xl font-medium tracking-[-0.025em]">
                Scientific credibility for civic urban forestry
              </h2>
              <div className="mt-6 grid gap-3 md:grid-cols-5">
                {FEATURES.map((f) => (
                  <Link
                    key={f.idx}
                    href={f.href}
                    className="rounded-xl border border-[#10291a]/12 bg-[#f6f7f4] p-4 hover:border-[#2e6f40] transition-colors"
                  >
                    <span className="font-mono text-[10.5px] text-[#2c4434]/70">{f.idx}</span>
                    <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#10291a]">
                      {f.label}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Pinned 640vh Atmospheric Scroll Stage */
          <div className="cg-stage">
            {/* 1. Camera Box + WebGL Floating Canopy Island Canvas + Mist */}
            <div ref={camRef} className="cg-cam">
              <canvas
                ref={canvasRef}
                className="block h-full w-full"
                aria-hidden="true"
              />
              <div className="cg-mist" aria-hidden="true" />
            </div>

            {/* 2. Fog Bank (rolls in from left in Beat 3) */}
            <div
              ref={fogRef}
              className="cg-fog"
              style={{ visibility: "hidden", opacity: 0 }}
              aria-hidden="true"
            >
              <div
                className="absolute inset-0"
                style={{
                  background: "radial-gradient(60% 55% at 40% 45%, #d9dddd, #cfd4d4 60%, #c9cfcf)",
                  filter: "blur(10px)",
                }}
              />
              <div
                className="cg-fog-1 absolute -inset-[20%] opacity-55"
                style={{
                  filter: "blur(14px)",
                  backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='700' height='460'><filter id='f1'><feTurbulence type='fractalNoise' baseFrequency='0.006 0.014' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .74 0 0 0 0 .78 0 0 0 0 .79 1.4 0 0 0 -.7'/></filter><rect width='100%' height='100%' filter='url(%23f1)'/></svg>")`,
                  backgroundSize: "cover",
                }}
              />
              <div
                className="cg-fog-2 absolute -inset-[20%] opacity-90"
                style={{
                  filter: "blur(8px)",
                  backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='700' height='460'><filter id='f2'><feTurbulence type='fractalNoise' baseFrequency='0.004 0.009' numOctaves='4' seed='11'/><feColorMatrix values='0 0 0 0 .9 0 0 0 0 .92 0 0 0 0 .92 1.6 0 0 0 -.55'/></filter><rect width='100%' height='100%' filter='url(%23f2)'/></svg>")`,
                  backgroundSize: "cover",
                }}
              />
            </div>

            {/* 3. Layer L0: Hero Headline Block */}
            <div ref={l0Ref} className="cg-layer z-[3]">
              <div
                ref={heroCopyRef}
                className="cg-layer-interactive absolute left-0 right-0 top-[15vh] text-center max-[820px]:top-[13vh] max-[820px]:px-3"
              >
                <span className="chip">Urban Canopy Intelligence</span>
                <h1
                  ref={heroH1Ref}
                  className="mt-[18px] text-[clamp(30px,8vw,48px)] min-[821px]:text-[clamp(48px,5.8vw,92px)] font-medium leading-[0.94] tracking-[-0.045em] text-[#10291a]"
                >
                  <span className="block overflow-hidden pb-[0.06em] min-[821px]:whitespace-nowrap">
                    <span ref={heroSpanRef} className="cg-hero-line-inner">
                      Protect the Living Canopy
                    </span>
                  </span>
                </h1>
              </div>
            </div>

            {/* 4. Front Canopy Cut-Out (delicate leaflet sprigs overlapping headline baseline) */}
            <div ref={camFRef} className="cg-cam-front" aria-hidden="true">
              <CanopyCrownSprigs />
            </div>

            {/* 5. Layer L1: Hero HUD, Caption & Scroll Hint */}
            <div ref={l1Ref} className="cg-layer z-[6]">
              {/* HUD on island */}
              <div
                ref={hudRef}
                className="cg-layer-interactive absolute left-[53.5%] top-[62%] max-[820px]:left-1/2 max-[820px]:-translate-x-1/2 max-[820px]:top-[58%]"
              >
                {/* White 22px crosshair 44px left */}
                <div
                  className="pointer-events-none absolute -left-[44px] top-[4px] h-[22px] w-[22px]"
                  aria-hidden="true"
                >
                  <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/85" />
                  <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-white/85" />
                </div>

                <div className="relative">
                  {/* Corner-bracket frame */}
                  <div
                    className="pointer-events-none absolute -left-[8px] -top-[8px] -right-[14px] -bottom-[10px] border border-white/55"
                    style={{
                      clipPath:
                        "polygon(0 0, 14px 0, 14px 2px, 2px 2px, 2px 14px, 0 14px, 0 calc(100% - 14px), 2px calc(100% - 14px), 2px calc(100% - 2px), 14px calc(100% - 2px), 14px 100%, 0 100%, calc(100% - 14px) 100%, calc(100% - 14px) calc(100% - 2px), calc(100% - 2px) calc(100% - 2px), calc(100% - 2px) calc(100% - 14px), 100% calc(100% - 14px), 100% 100%, 100% 14px, calc(100% - 2px) 14px, calc(100% - 2px) 2px, calc(100% - 14px) 2px, calc(100% - 14px) 0, 100% 0)",
                    }}
                    aria-hidden="true"
                  />
                  <span className="chip">Shanthala Nagar</span>
                  <pre className="mt-3 font-mono text-[11px] leading-[1.65] tracking-[0.12em] text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.45)]">
                    {"LAT  12.9763° N\nLON  77.5929° E\nELEV 920 M"}
                  </pre>
                </div>
              </div>

              {/* Bottom-left Caption + Direct Actions */}
              <div
                ref={capRef}
                className="cg-layer-interactive absolute bottom-[34px] left-[34px] border-l-2 border-[#c6f35c] pl-4 [text-shadow:0_1px_12px_rgba(223,227,224,0.95)] max-[820px]:left-[18px] max-[820px]:right-[18px] max-[820px]:bottom-[68px]"
              >
                <p className="font-mono text-[11.5px] leading-[1.75] tracking-[0.13em] uppercase text-[#10291a]">
                  A healthier city begins with the trees we protect.
                  <br />
                  Grounded in Bengaluru census records,
                  <br />
                  field inspections, and transparent provenance.
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-4">
                  <Link
                    href="/explore"
                    className="font-mono text-[10.5px] uppercase tracking-[0.15em] text-[#10291a] underline decoration-[#a9dd3a] decoration-2 underline-offset-4 hover:text-[#2e6f40] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] rounded"
                  >
                    Explore GIS map →
                  </Link>
                  <Link
                    href="/greenpulse"
                    className="font-mono text-[10.5px] uppercase tracking-[0.15em] text-[#10291a]/80 hover:text-[#10291a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] rounded"
                  >
                    Discover GreenPulse
                  </Link>
                </div>
              </div>

              {/* Bottom-right Scroll Hint + Skip/Static controls */}
              <div
                ref={hintRef}
                className="cg-layer-interactive absolute bottom-[36px] right-[34px] flex items-center gap-4 [text-shadow:0_1px_12px_rgba(223,227,224,0.95)] max-[820px]:right-[18px] max-[820px]:bottom-[22px]"
              >
                <button
                  type="button"
                  onClick={() => setForceStatic(true)}
                  className="hidden sm:inline-flex font-mono text-[10px] uppercase tracking-[0.14em] text-[#10291a]/80 hover:text-[#10291a] underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] rounded"
                >
                  Static view
                </button>
                <a
                  href="#sol"
                  className="inline-flex items-center gap-2.5 font-mono text-[11px] tracking-[0.16em] uppercase text-[#10291a] hover:text-[#2e6f40] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] rounded"
                >
                  <span
                    className="inline-flex h-[20px] w-[20px] items-center justify-center rounded-full border-[1.3px] border-[#10291a]"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 10 10" className="cg-hint-chevron h-2.5 w-2.5">
                      <path
                        d="M2 3.5l3 3 3-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  <span>Scroll to explore</span>
                </a>
              </div>
            </div>

            {/* 7. Layer L2: Vision (resolves out of blur mid-flight) */}
            <div
              ref={l2Ref}
              className="cg-layer z-[7]"
              style={{ visibility: "hidden" }}
            >
              <div className="absolute left-1/2 top-1/2 w-[min(820px,90vw)] -translate-x-1/2 -translate-y-1/2 text-center text-white">
                <span ref={vChipRef} className="chip">
                  Our vision
                </span>
                <h2 className="mt-[18px] mb-[20px] text-[clamp(34px,4.6vw,70px)] font-medium leading-[1] tracking-[-0.04em] [text-shadow:0_2px_40px_rgba(10,30,15,0.55),0_1px_3px_rgba(10,30,15,0.3)]">
                  {VISION_LINES.map((line, li) => (
                    <React.Fragment key={li}>
                      {line.map((word) => {
                        const idx = visionWordIdx++;
                        return (
                          <span
                            key={`${li}-${idx}`}
                            ref={(el) => {
                              vWordRefs.current[idx] = el;
                            }}
                            className="inline-block mr-[0.24em] will-change-[transform,opacity,filter]"
                          >
                            {word}
                          </span>
                        );
                      })}
                      {li < VISION_LINES.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </h2>
                <p
                  ref={vParaRef}
                  className="text-[16px] leading-[1.45] [text-shadow:0_1px_14px_rgba(10,30,15,0.7)]"
                >
                  City-wide tree governance built for public trust,
                  <br />
                  field arborists, and neighbourhood resilience.
                </p>
              </div>
            </div>

            {/* 8. Layer L3: Landscape Accounting & 4 Interactive Hotspots */}
            <div
              ref={l3Ref}
              className="cg-layer z-[8]"
              style={{ visibility: "hidden" }}
            >
              <p className="cg-layer-interactive absolute left-[34px] top-[14vh] w-[min(560px,86vw)] text-[clamp(20px,1.9vw,29px)] leading-[1.16] tracking-[-0.02em] text-[#10291a] [text-shadow:0_0_24px_rgba(255,255,255,0.85)] max-[820px]:left-[18px]">
                {ACCT_WORDS.map((word, i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      acctWordRefs.current[i] = el;
                    }}
                    className="inline-block mr-[0.26em] will-change-[opacity,filter]"
                  >
                    {word}
                  </span>
                ))}
              </p>

              {HOTSPOTS.map((hs, i) => {
                const isOn = activeHotspot === hs.id;
                return (
                  <button
                    key={hs.id}
                    ref={(el) => {
                      hsRefs.current[i] = el;
                    }}
                    type="button"
                    aria-expanded={isOn}
                    onClick={() => setActiveHotspot(isOn ? null : hs.id)}
                    style={{ left: hs.left, top: hs.top }}
                    className={`cg-hs cg-layer-interactive absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-2.5 text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10291a] rounded-full ${
                      isOn ? "on" : ""
                    }`}
                  >
                    <span className="cg-hs-dot relative flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-full bg-[#c6f35c] transition-transform duration-300 shadow-sm">
                      <span className="h-[1.4px] w-[10px] bg-[#10291a]" />
                      <span className="absolute h-[10px] w-[1.4px] bg-[#10291a]" />
                    </span>
                    <span className="rounded-[4px] bg-[rgba(246,248,245,0.82)] px-[9px] py-[6px] backdrop-blur-[8px] border border-[#10291a]/10 shadow-xs">
                      <span className="block font-mono text-[10.5px] leading-none tracking-[0.14em] uppercase text-[#10291a]">
                        {hs.label}
                      </span>
                      <em className="cg-hs-val not-italic">{hs.value}</em>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* 9. Layer L4: Field Station, Glass Monitoring Card & 5-Row Feature List */}
            <div
              ref={l4Ref}
              className="cg-layer z-[9]"
              style={{ visibility: "hidden" }}
            >
              {/* Heading .cred */}
              <div
                ref={credRef}
                className="cg-layer-interactive absolute left-[34px] top-[13vh] max-w-[380px] max-[820px]:left-[18px] max-[820px]:top-[11vh] max-[820px]:max-w-[80vw]"
              >
                <span className="flex w-max items-center rounded-[3px] bg-[#c6f35c] px-[8px] py-[4px] font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#10291a]">
                  ✕ Field station · BLR-07
                </span>
                <h2 className="mt-3 text-[clamp(22px,2vw,30px)] font-medium leading-[1.08] tracking-[-0.025em] text-[#10291a] [text-shadow:0_0_24px_rgba(255,255,255,0.85)]">
                  Scientific credibility for civic urban forestry
                </h2>
              </div>

              {/* Glass Monitoring Card */}
              <div
                ref={cardRef}
                className="cg-layer-interactive absolute left-[38%] top-[38vh] w-[250px] rounded-[10px] border border-white/25 bg-[rgba(32,48,36,0.52)] p-[18px] text-white backdrop-blur-[16px] backdrop-saturate-[1.2] shadow-xl max-[820px]:left-[18px] max-[820px]:top-auto max-[820px]:bottom-[6vh] max-[820px]:w-[210px]"
              >
                <h3 className="text-[15px] font-medium leading-[1.2]">
                  Observed canopy
                  <br />
                  inspections
                </h3>
                <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-white/75">
                  Demo Plot 07 · 12 months
                </p>

                <div className="mt-3 flex items-baseline gap-1.5">
                  <span
                    ref={cardNumRef}
                    className="text-[46px] font-medium leading-none tracking-[-0.04em] tabular-nums"
                  >
                    0
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/80">
                    plots
                  </span>
                </div>

                <span className="chip absolute right-[16px] top-[96px]">+4 verified</span>

                <svg
                  viewBox="0 0 220 70"
                  className="mt-3 h-[70px] w-full overflow-visible"
                  role="img"
                  aria-label="Illustrative 12-month field inspection trend rising across four quarters"
                >
                  <polyline
                    ref={sparkRef}
                    points="0,60 30,55 60,57 90,44 120,46 150,30 180,24 214,10"
                    fill="none"
                    stroke="#c6f35c"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="90" cy="44" r="2.4" fill="#ffffff" />
                  <circle cx="150" cy="30" r="2.4" fill="#ffffff" />
                  <circle cx="214" cy="10" r="3.4" fill="#c6f35c" />
                </svg>

                <div className="mt-1 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.14em] text-white/75">
                  <span>Q1 · Q2 · Q3 · Q4</span>
                  <span>Simulated</span>
                </div>
              </div>

              {/* 5-Row Feature List .feats */}
              <div className="cg-layer-interactive absolute right-[34px] top-[30vh] w-[min(400px,36vw)] rounded-[10px] bg-[rgba(246,248,245,0.82)] px-[16px] py-[6px] backdrop-blur-[14px] border border-[#10291a]/10 shadow-sm max-[820px]:right-[18px] max-[820px]:top-auto max-[820px]:bottom-[6vh] max-[820px]:w-[45vw]">
                {FEATURES.map((feat, i) => (
                  <button
                    key={feat.idx}
                    ref={(el) => {
                      featRefs.current[i] = el;
                    }}
                    type="button"
                    onClick={() => setActiveFeat(i)}
                    className={`cg-feat-row max-[820px]:text-[9.5px] max-[820px]:grid-cols-[24px_1fr] ${
                      activeFeat === i ? "on" : ""
                    }`}
                  >
                    <span className="opacity-60">{feat.idx}</span>
                    <span>{feat.label}</span>
                    <span className="cg-feat-arrow max-[820px]:hidden" aria-hidden="true">
                      →
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 10. Scroll Progress Bar */}
            <div
              className="pointer-events-none absolute bottom-[22px] left-1/2 z-10 h-[2px] w-[120px] -translate-x-1/2 rounded-[2px] bg-[rgba(16,41,26,0.18)]"
              aria-hidden="true"
            >
              <div
                ref={progRef}
                className="h-full w-full origin-left rounded-[2px] bg-[#a9dd3a]"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Rising Rounded White Solutions Panel (#sol) */}
      <section
        ref={solRef}
        id="sol"
        className={`relative z-[15] rounded-t-[22px] bg-white px-[34px] pt-[70px] pb-[90px] text-[#10291a] shadow-[0_-30px_60px_rgba(16,41,26,0.12)] max-[820px]:px-[18px] max-[820px]:pt-[50px] max-[820px]:pb-[70px] ${
          isStatic ? "mt-0" : "-mt-[30vh]"
        }`}
      >
        <div className="mx-auto max-w-[1440px]">
          {/* Head */}
          <div className="flex flex-wrap items-end justify-between gap-10">
            <div>
              <span className="chip">Our solutions</span>
              <h2 className="mt-5 max-w-[640px] text-[clamp(34px,3.9vw,58px)] font-medium leading-[1] tracking-[-0.04em] text-[#10291a]">
                Protecting and planning Bengaluru&apos;s living canopy
              </h2>
            </div>
            <p className="max-w-[360px] text-[15px] leading-[1.55] text-[#4a5a4f]">
              Spatial tree census records, field arboricultural assessments, and GreenPulse
              locality scorecards unified into one auditable workflow — so every action traces back
              to verified ground evidence.
            </p>
          </div>

          {/* 3 Tilting Cards */}
          <div className="mt-[54px] grid grid-cols-3 gap-[14px] max-[820px]:grid-cols-1">
            {SOLUTIONS.map((card, i) => (
              <Link
                key={card.tag}
                href={card.href}
                ref={(el) => {
                  solCardRefs.current[i] = el;
                }}
                onPointerMove={(e) => handleCardPointerMove(i, e)}
                onPointerLeave={() => handleCardPointerLeave(i)}
                className="cg-sol-card group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e6f40] focus-visible:ring-offset-2"
              >
                <div className="cg-sol-card-bg">
                  <SolutionArtwork variant={card.variant} />
                </div>
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(10,25,15,0.48), transparent 35%, transparent 52%, rgba(10,25,15,0.84))",
                  }}
                  aria-hidden="true"
                />

                {/* Top row */}
                <div className="absolute left-[18px] right-[18px] top-[18px] flex items-center justify-between">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/90">
                    {card.tag}
                  </span>
                  <span
                    className="cg-sol-card-arrow inline-flex h-[28px] w-[28px] items-center justify-center rounded-full bg-[#c6f35c] text-[13px] font-medium text-[#10291a]"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </div>

                {/* Bottom content */}
                <div className="absolute bottom-[20px] left-[20px] right-[20px]">
                  <h3 className="text-[25px] font-medium leading-[1.05] tracking-[-0.03em] text-white">
                    {card.titleLines[0]}
                    <br />
                    {card.titleLines[1]}
                  </h3>
                  <p className="cg-sol-card-body text-[13.5px] leading-[1.48] text-white/90">
                    {card.body}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* 4-Column Platform Stats */}
          <div className="mt-[60px] grid grid-cols-4 gap-6 border-t border-[#e0e5e0] max-[820px]:grid-cols-2">
            {STATS.map((st, i) => (
              <div key={st.label} className="pt-[22px]">
                <span
                  ref={(el) => {
                    statRefs.current[i] = el;
                  }}
                  className="block text-[44px] font-medium leading-none tracking-[-0.04em] text-[#10291a] tabular-nums"
                >
                  {isStatic ? `${st.target}${st.suffix}` : `0${st.suffix}`}
                </span>
                <span className="mt-2.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#4a5a4f]">
                  {st.label}
                </span>
              </div>
            ))}
          </div>

          {/* Live Provenance & Direct Platform CTA */}
          <div className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-[#10291a] px-8 py-8 text-white">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="chip">Live Civic Registry</span>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#c6f35c]">
                  Bengaluru Pilot · Shanthala Nagar · Domlur · Jayanagar
                </span>
              </div>
              <h3 className="mt-3 text-2xl font-medium tracking-[-0.025em]">
                Ready to inspect the Bengaluru GIS registry?
              </h3>
              <p className="mt-1.5 text-sm text-[#e7ebe8]/75 max-w-xl">
                Explore street-level tree records, submit a citizen observation, or open the
                operational triage workspace.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/explore"
                className="rounded-lg border border-white/25 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-white hover:bg-white/10 transition-colors"
              >
                Explore map
              </Link>
              <Link
                href="/app/overview"
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#c6f35c] px-5 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#10291a] hover:bg-[#a9dd3a] transition-colors"
              >
                Open platform
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
