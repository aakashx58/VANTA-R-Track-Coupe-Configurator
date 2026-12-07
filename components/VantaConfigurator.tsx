/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { buildVantaAssets, VantaAssets } from '@/lib/vanta-assets';
import {
  AERO_OPTIONS,
  CAR_CX,
  CAR_CY,
  CAR_IMG_H,
  CAR_IMG_W,
  CAR_SPAN_H,
  CAR_SPAN_W,
  COLOUR_CIRCLE_TABLE,
  DISC_R,
  FRONT_HUB_X,
  HUB_Y,
  inOutCubic,
  inOutQuart,
  INTERIOR_CIRCLE_TABLE,
  MATERIAL_CIRCLE_TABLE,
  MATERIALS,
  outCubic,
  PAINTS,
  POWER_OPTIONS,
  REAR_HUB_X,
  RIM_RADIUS,
  sampleLogTable,
  STEP_TO_TAB_INDEX,
  StepId,
  TABS,
  tickerEase,
  WHEEL_BOTTOM_Y,
  WHEELS,
  wipeEase,
} from '@/lib/vanta-data';

type QueuedRequest =
  | { type: 'step'; step: StepId }
  | { type: 'power'; index: number }
  | { type: 'aero'; index: number }
  | { type: 'colour'; index: number }
  | { type: 'wheel'; index: number }
  | { type: 'mat'; index: number };

interface ActiveTween {
  tag?: string;
  startAt: number;
  duration: number;
  ease: (t: number) => number;
  onUpdate: (eased: number, raw: number) => void;
  onComplete?: () => void;
  resolve: () => void;
}

const FRAMING_PRESETS: Array<{ scale: number; origin: string }> = [
  { scale: 1, origin: '50% 50%' },
  { scale: 1.55, origin: '28% 38%' },
  { scale: 1.45, origin: '72% 62%' },
];

export default function VantaConfigurator() {
  const [assets, setAssets] = useState<VantaAssets | null>(null);
  const [ready, setReady] = useState(false);
  const [activeStep, setActiveStep] = useState<StepId>('colours');
  const [powerIdx, setPowerIdx] = useState(0);
  const [aeroIdx, setAeroIdx] = useState(1);
  const [paintIdx, setPaintIdx] = useState(0);
  const [wheelIdx, setWheelIdx] = useState(0);
  const [matIdx, setMatIdx] = useState(0);
  const [centeredColour, setCenteredColour] = useState(0);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [reservedCode, setReservedCode] = useState<string | null>(null);

  // DOM refs
  const darkHeaderRef = useRef<HTMLElement | null>(null);
  const lightHeaderRef = useRef<HTMLElement | null>(null);
  const darkPillRef = useRef<HTMLDivElement | null>(null);
  const lightPillRef = useRef<HTMLDivElement | null>(null);
  const darkTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lightTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const worldRef = useRef<HTMLDivElement | null>(null);
  const layerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const carboxRefs = useRef<Array<HTMLDivElement | null>>([]);
  const rimboxRef = useRef<HTMLDivElement | null>(null);

  // [slot 0 = rear, slot 1 = front][wheel 0..2]
  const dipRefs = useRef<Array<HTMLDivElement | null>>([null, null]);
  const stackRefs = useRef<Array<Array<HTMLDivElement | null>>>([
    [null, null, null],
    [null, null, null],
  ]);
  const rimImgRefs = useRef<Array<Array<HTMLImageElement | null>>>([
    [null, null, null],
    [null, null, null],
  ]);
  const calImgRefs = useRef<Array<Array<HTMLImageElement | null>>>([
    [null, null, null],
    [null, null, null],
  ]);

  const powerStripRef = useRef<HTMLDivElement | null>(null);
  const powerCardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const aeroStripRef = useRef<HTMLDivElement | null>(null);
  const aeroCardRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tickerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tkRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const arrowRef = useRef<HTMLDivElement | null>(null);

  const wheelCardsRef = useRef<HTMLDivElement | null>(null);
  const wheelCardRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const interiorRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const shotRefs = useRef<Array<HTMLDivElement | null>>([]);
  const shotImgRefs = useRef<Array<HTMLImageElement | null>>([]);

  const matCardsRef = useRef<HTMLDivElement | null>(null);
  const matCardRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const lightRef = useRef<HTMLDivElement | null>(null);
  const topboxRef = useRef<HTMLDivElement | null>(null);
  const topImgRefs = useRef<Array<HTMLImageElement | null>>([]);
  const specsRef = useRef<HTMLDivElement | null>(null);
  const finishFadeRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Mutable animation engine ref
  const engineRef = useRef<{
    dispatch: (req: QueuedRequest) => void;
    stepOption: (dir: 1 | -1) => void;
  } | null>(null);

  // Load & process all canvas assets on mount
  useEffect(() => {
    let cancelled = false;
    let built: VantaAssets | null = null;

    buildVantaAssets().then((res) => {
      if (cancelled) {
        res.revokeAll();
        return;
      }
      built = res;
      setAssets(res);
    });

    return () => {
      cancelled = true;
      if (built) built.revokeAll();
    };
  }, []);

  // Once assets are in the DOM, decode images & initialize rAF engine + layout
  useEffect(() => {
    if (!assets) return;

    const st = {
      step: 'colours' as StepId,
      power: 0,
      aero: 1,
      paint: 0,
      wheel: 0,
      mat: 0,
      zoom: 0,
      push: 0,
      tickerPos: 0,
      pillPos: 2, // Tab index 2 = Colours
      rimAngle: [0, 0, 0],
      framingIdx: 0,
      busy: false,
      queued: null as QueuedRequest | null,
      lastScrollStepAt: 0,
      scrollTimer: null as number | null,
      queuedScrollDir: null as (1 | -1) | null,
      // Layout metrics
      vw: window.innerWidth,
      vh: window.innerHeight,
      mob: window.innerWidth <= 600,
      tab: window.innerWidth <= 1100,
      hdr: 100,
      k: 1,
      boxLeft: 0,
      boxTop: 0,
      cy: 0,
      oy: 0,
      hubX: 0,
      hubY: 0,
      spacing: 242,
      // Arrow state
      ptrX: window.innerWidth * 0.5,
      ptrY: window.innerHeight * 0.5,
      hasPtr: false,
      arrowX: window.innerWidth * 0.5,
      arrowY: window.innerHeight * 0.5,
      arrowRot: 0,
      arrowVis: 0,
      arrowGhost: 1,
      // z-index counter for layers & shots
      layerZ: 10,
      shotZ: 10,
    };

    const tweens: ActiveTween[] = [];
    let rafId = 0;

    const applyWorldCamera = () => {
      const world = worldRef.current;
      if (!world) return;
      const s = 1 + 1.23 * st.zoom + st.push;
      const target = (st.tab ? 0.5 : 0.36) * st.vw;
      const ox = (2.23 * st.hubX - target) / 1.23;
      const oy = st.oy;
      world.style.transform = `translate(${ox}px, ${oy}px) scale(${s}) translate(${-ox}px, ${-oy}px)`;
    };

    const getHubScreenPos = () => {
      const s = 1 + 1.23 * st.zoom + st.push;
      const target = (st.tab ? 0.5 : 0.36) * st.vw;
      const ox = (2.23 * st.hubX - target) / 1.23;
      const oy = st.oy;
      return {
        hx: ox + s * (st.hubX - ox),
        hy: oy + s * (st.hubY - oy),
        s,
      };
    };

    const applyTicker = () => {
      const track = trackRef.current;
      if (track) {
        track.style.transform = `translateX(${st.vw / 2 - st.tickerPos * st.spacing}px)`;
      }
      PAINTS.forEach((_, i) => {
        const el = tkRefs.current[i];
        if (!el) return;
        const d = Math.min(1, Math.abs(i - st.tickerPos));
        el.style.left = `${i * st.spacing}px`;
        el.style.opacity = String(1 - 0.62 * d);
        el.style.transform = `scale(${1 - 0.14 * d})`;
      });
    };

    const applyPill = (pos: number) => {
      st.pillPos = pos;
      const applyForBar = (
        pill: HTMLDivElement | null,
        tabs: Array<HTMLButtonElement | null>
      ) => {
        if (!pill) return;
        const lo = Math.max(0, Math.min(TABS.length - 1, Math.floor(pos)));
        const hi = Math.max(0, Math.min(TABS.length - 1, Math.ceil(pos)));
        const t = pos - lo;
        const elA = tabs[lo];
        const elB = tabs[hi];
        if (!elA || !elB) return;
        const x = elA.offsetLeft + (elB.offsetLeft - elA.offsetLeft) * t;
        const w = elA.offsetWidth + (elB.offsetWidth - elA.offsetWidth) * t;
        pill.style.width = `${w}px`;
        pill.style.transform = `translateX(${x}px)`;
      };
      applyForBar(darkPillRef.current, darkTabRefs.current);
      applyForBar(lightPillRef.current, lightTabRefs.current);
    };

    const layout = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const mob = vw <= 600;
      const tab = vw <= 1100;
      st.vw = vw;
      st.vh = vh;
      st.mob = mob;
      st.tab = tab;

      const hdrRect = darkHeaderRef.current?.getBoundingClientRect();
      const hdr = hdrRect ? hdrRect.bottom : 100;
      st.hdr = hdr;

      const avail = mob ? 0.36 * vh : tab ? 0.34 * vh : 0.42 * vh;
      const carW = Math.min(
        mob ? 0.94 * vw : tab ? 0.8 * vw : 0.55 * vw,
        (avail * CAR_SPAN_W) / CAR_SPAN_H
      );
      const k = carW / CAR_SPAN_W;
      st.k = k;

      const boxW = CAR_IMG_W * k;
      const boxH = CAR_IMG_H * k;
      const cy = mob
        ? hdr + 0.38 * (vh - hdr)
        : tab
          ? hdr + 0.43 * (vh - hdr)
          : 0.46 * vh;
      const boxLeft = vw / 2 - CAR_CX * k;
      const boxTop = cy - CAR_CY * k;

      st.cy = cy;
      st.boxLeft = boxLeft;
      st.boxTop = boxTop;
      st.oy = boxTop + WHEEL_BOTTOM_Y * k;
      st.hubX = boxLeft + FRONT_HUB_X * k;
      st.hubY = boxTop + HUB_Y * k;

      carboxRefs.current.forEach((el) => {
        if (!el) return;
        el.style.left = `${boxLeft}px`;
        el.style.top = `${boxTop}px`;
        el.style.width = `${boxW}px`;
        el.style.height = `${boxH}px`;
      });

      if (rimboxRef.current) {
        rimboxRef.current.style.left = `${boxLeft}px`;
        rimboxRef.current.style.top = `${boxTop}px`;
        rimboxRef.current.style.width = `${boxW}px`;
        rimboxRef.current.style.height = `${boxH}px`;
      }

      // Ticker & Power/Aero option strips
      st.spacing = mob ? 130 : 242;
      let tTop = mob
        ? st.oy + 60
        : tab
          ? st.oy + 70
          : vh * 0.57 + Math.max(0, st.oy - 0.57 * vh) + 40;
      tTop = Math.min(tTop, mob ? vh - 110 : vh - 130);
      if (tickerRef.current) {
        tickerRef.current.style.top = `${tTop}px`;
      }
      if (!tab) {
        if (powerStripRef.current) powerStripRef.current.style.top = `${tTop}px`;
        if (aeroStripRef.current) aeroStripRef.current.style.top = `${tTop}px`;
      } else {
        if (powerStripRef.current) powerStripRef.current.style.top = '';
        if (aeroStripRef.current) aeroStripRef.current.style.top = '';
      }

      // Wheel cards desktop vs tablet/mobile
      if (wheelCardsRef.current) {
        if (!tab) {
          wheelCardsRef.current.style.top = `${Math.max(hdr + 20, 0.5 * vh - 176)}px`;
          wheelCardsRef.current.style.right = '40px';
          wheelCardsRef.current.style.left = 'auto';
          wheelCardsRef.current.style.bottom = 'auto';
        } else {
          wheelCardsRef.current.style.top = '';
          wheelCardsRef.current.style.right = '';
          wheelCardsRef.current.style.left = '';
          wheelCardsRef.current.style.bottom = '';
        }
      }

      // Summary (#topbox & #specs)
      const lightHdrRect = lightHeaderRef.current?.getBoundingClientRect();
      const sHdr = lightHdrRect && lightHdrRect.bottom > 0 ? lightHdrRect.bottom : hdr;
      const topRatio = (2476 - 208) / 2688;
      const topCenterRatio = (208 + 2476) / 2 / 2688;

      if (!tab) {
        const sCarW = 0.41 * vw;
        const sCx = 0.305 * vw;
        const sCy = 0.56 * vh;
        const topW = sCarW / topRatio;
        const topH = topW * (1131 / 2000);
        if (topboxRef.current) {
          topboxRef.current.style.left = `${sCx - topCenterRatio * topW}px`;
          topboxRef.current.style.top = `${sCy - 0.5 * topH}px`;
          topboxRef.current.style.width = `${topW}px`;
          topboxRef.current.style.height = `${topH}px`;
        }
        if (specsRef.current) {
          specsRef.current.style.width = `${0.37 * vw}px`;
          specsRef.current.style.right = `${0.038 * vw}px`;
          specsRef.current.style.left = 'auto';
          specsRef.current.style.top = `${sCy}px`;
          specsRef.current.style.transform = 'translateY(-50%)';
          specsRef.current.style.paddingBottom = '0px';
        }
      } else {
        const sCarW = mob ? 0.86 * vw : Math.min(0.7 * vw, vh - sHdr);
        const sCx = 0.5 * vw;
        const sCy = sHdr + (mob ? 0.2 : 0.24) * (vh - sHdr) + (mob ? 0 : 10);
        const topW = sCarW / topRatio;
        const topH = topW * (1131 / 2000);
        if (topboxRef.current) {
          topboxRef.current.style.left = `${sCx - topCenterRatio * topW}px`;
          topboxRef.current.style.top = `${sCy - 0.5 * topH}px`;
          topboxRef.current.style.width = `${topW}px`;
          topboxRef.current.style.height = `${topH}px`;
        }
        if (specsRef.current) {
          specsRef.current.style.width = `${Math.min(640, vw - (mob ? 32 : 56))}px`;
          specsRef.current.style.left = '50%';
          specsRef.current.style.right = 'auto';
          specsRef.current.style.top = `${sCy + 0.5 * topH + (mob ? 18 : 24)}px`;
          specsRef.current.style.transform = 'translateX(-50%)';
          specsRef.current.style.paddingBottom = '32px';
        }
      }

      applyWorldCamera();
      applyTicker();
      applyPill(st.pillPos);
    };

    const tick = (now: number) => {
      // Run active tweens
      for (let i = tweens.length - 1; i >= 0; i--) {
        const tw = tweens[i];
        if (now < tw.startAt) continue;
        const raw = Math.min(1, (now - tw.startAt) / tw.duration);
        const eased = tw.ease(raw);
        tw.onUpdate(eased, raw);
        if (raw >= 1) {
          tweens.splice(i, 1);
          tw.onComplete?.();
          tw.resolve();
        }
      }

      // Arrow cursor follower
      const targetX = st.ptrX + 16;
      const targetY = st.ptrY + 14;
      st.arrowX += (targetX - st.arrowX) * 0.22;
      st.arrowY += (targetY - st.arrowY) * 0.22;
      const targetRot = st.ptrX < st.vw / 2 ? 180 : 0;
      st.arrowRot += (targetRot - st.arrowRot) * 0.18;
      const targetVis = st.step === 'colours' && st.hasPtr && !st.mob ? 1 : 0;
      st.arrowVis += (targetVis - st.arrowVis) * 0.12;

      if (arrowRef.current) {
        arrowRef.current.style.transform = `translate(${st.arrowX}px, ${st.arrowY}px) translate(-50%, -50%) rotate(${st.arrowRot}deg)`;
        arrowRef.current.style.opacity = String(st.arrowVis * st.arrowGhost);
      }

      rafId = requestAnimationFrame(tick);
    };

    const cancelTweens = (tag: string) => {
      for (let i = tweens.length - 1; i >= 0; i--) {
        if (tweens[i].tag === tag) {
          const [removed] = tweens.splice(i, 1);
          removed.resolve();
        }
      }
    };

    const tween = (opts: {
      tag?: string;
      duration: number;
      delay?: number;
      ease?: (t: number) => number;
      onUpdate: (eased: number, raw: number) => void;
      onComplete?: () => void;
    }): Promise<void> => {
      return new Promise((resolve) => {
        const startAt = performance.now() + (opts.delay || 0) * 1000;
        const duration = Math.max(1, opts.duration * 1000);
        tweens.push({
          tag: opts.tag,
          startAt,
          duration,
          ease: opts.ease || ((t) => t),
          onUpdate: opts.onUpdate,
          onComplete: opts.onComplete,
          resolve,
        });
      });
    };

    const wait = (sec: number): Promise<void> =>
      tween({ duration: sec, onUpdate: () => undefined });

    const setWheelStackVisible = (idx: number, visible: boolean) => {
      [0, 1].forEach((slot) => {
        const el = stackRefs.current[slot][idx];
        if (el) el.style.opacity = visible ? '1' : '0';
      });
    };

    const setRimRotation = (idx: number, deg: number) => {
      st.rimAngle[idx] = deg;
      [0, 1].forEach((slot) => {
        const rim = rimImgRefs.current[slot][idx];
        if (rim) rim.style.transform = `rotate(${deg}deg)`;
      });
    };

    const setRimFilter = (idx: number, blurPx: number, bright: number, calBright = bright) => {
      [0, 1].forEach((slot) => {
        const rim = rimImgRefs.current[slot][idx];
        const cal = calImgRefs.current[slot][idx];
        if (rim) {
          rim.style.filter =
            blurPx <= 0.01 && Math.abs(bright - 1) <= 0.005
              ? 'none'
              : `blur(${blurPx.toFixed(2)}px) brightness(${bright.toFixed(3)})`;
        }
        if (cal) {
          cal.style.filter =
            Math.abs(calBright - 1) <= 0.005 ? 'none' : `brightness(${calBright.toFixed(3)})`;
        }
      });
    };

    const setDipOpacity = (op: number) => {
      [0, 1].forEach((slot) => {
        const dip = dipRefs.current[slot];
        if (dip) dip.style.opacity = String(op);
      });
    };

    const maxCornerDist = (cx: number, cy: number) => {
      const dx = Math.max(cx, st.vw - cx);
      const dy = Math.max(cy, st.vh - cy);
      return Math.hypot(dx, dy);
    };

    // --- Scripted Transitions ---

    const runColourChange = async (newIdx: number) => {
      if (newIdx === st.paint || newIdx < 0 || newIdx >= PAINTS.length) return;
      const oldIdx = st.paint;
      st.paint = newIdx;
      setPaintIdx(newIdx);
      setCenteredColour(newIdx);

      const oldLayer = layerRefs.current[oldIdx];
      const newLayer = layerRefs.current[newIdx];
      const startTicker = st.tickerPos;

      // Arrow ghosting: 0.55s starting at 0.05s
      const pGhost = tween({
        duration: 0.55,
        delay: 0.05,
        onUpdate: (_, raw) => {
          st.arrowGhost = 1 - 0.75 * Math.sin(Math.PI * raw);
        },
        onComplete: () => {
          st.arrowGhost = 1;
        },
      });

      // Ticker glide: 0.62s with cubic-bezier(.6,0,.2,1)
      const pTicker = tween({
        duration: 0.62,
        ease: tickerEase,
        onUpdate: (e) => {
          st.tickerPos = startTicker + (newIdx - startTicker) * e;
          applyTicker();
        },
      });

      // Circle reveal: starts at 0.1s, 0.53s duration
      const pCircle = tween({
        duration: 0.53,
        delay: 0.1,
        onUpdate: (_, raw) => {
          if (!newLayer) return;
          if (raw === 0 || newLayer.style.opacity !== '1') {
            st.layerZ += 1;
            newLayer.style.zIndex = String(st.layerZ);
            newLayer.style.opacity = '1';
          }
          const cx = st.vw / 2;
          const cy = st.cy;
          const val = sampleLogTable(COLOUR_CIRCLE_TABLE, raw * 0.53);
          const screenR = (val / 316) * maxCornerDist(cx, cy);
          newLayer.style.clipPath = `circle(${screenR.toFixed(1)}px at ${cx}px ${cy}px)`;
        },
        onComplete: () => {
          if (newLayer) {
            newLayer.style.clipPath = 'none';
          }
          if (oldLayer) {
            oldLayer.style.opacity = '0';
          }
        },
      });

      await Promise.all([pGhost, pTicker, pCircle]);
    };

    const runLandingSpin = (idx: number) => {
      cancelTweens('landingSpin');
      const startAngle = st.rimAngle[idx];
      return tween({
        tag: 'landingSpin',
        duration: 3.2,
        delay: 1.58,
        onUpdate: (_, raw) => {
          const t = raw * 3.2;
          const delta =
            t < 0.3
              ? (95 * t * t) / 0.6
              : 14.25 + 95 * (t - 0.3) - (95 * Math.pow(t - 0.3, 2)) / 5.8;
          setRimRotation(idx, startAngle - delta);
        },
      });
    };

    const runColoursToWheels = async () => {
      st.step = 'wheels';
      setActiveStep('wheels');

      const startPill = st.pillPos;
      const pPill = tween({
        duration: 0.6,
        ease: outCubic,
        onUpdate: (e) => applyPill(startPill + (3 - startPill) * e),
      });

      const pTicker = tween({
        duration: 0.6,
        onUpdate: (_, raw) => {
          if (tickerRef.current) {
            tickerRef.current.style.opacity = String(1 - raw);
            tickerRef.current.style.pointerEvents = 'none';
          }
        },
      });

      const startZoom = st.zoom;
      const pZoom = tween({
        duration: 1.25,
        delay: 0.6,
        ease: inOutQuart,
        onUpdate: (e) => {
          st.zoom = startZoom + (1 - startZoom) * e;
          applyWorldCamera();
        },
      });

      const staggers = [0, 0.1, 0.17];
      const pCards = staggers.map((stg, idx) =>
        tween({
          duration: 0.5,
          delay: 0.71 + stg,
          ease: outCubic,
          onUpdate: (e) => {
            const card = wheelCardRefs.current[idx];
            if (card) {
              card.style.opacity = String(e);
              card.style.pointerEvents = e > 0.05 ? 'auto' : 'none';
            }
          },
        })
      );

      // Fire landing spin (1.58s delay, 3.2s duration) without blocking queue after zoom+cards settle?
      // Wait: if user clicks a wheel during landing spin, queue runs right after or should landing spin run concurrently once Wheels is reached?
      // Let's wait for zoom + cards (1.85s) so user can pick a wheel immediately once cards appear & zoom lands, while landing spin continues smoothly!
      runLandingSpin(st.wheel);
      await Promise.all([pPill, pTicker, pZoom, ...pCards]);
    };

    const runWheelsToColours = async () => {
      st.step = 'colours';
      setActiveStep('colours');

      const startPill = st.pillPos;
      const pPill = tween({
        duration: 0.6,
        ease: outCubic,
        onUpdate: (e) => applyPill(startPill + (2 - startPill) * e),
      });

      const staggers = [0.2, 0.13, 0];
      const pCards = staggers.map((stg, idx) =>
        tween({
          duration: 0.5,
          delay: stg,
          ease: outCubic,
          onUpdate: (e) => {
            const card = wheelCardRefs.current[idx];
            if (card) {
              card.style.opacity = String(1 - e);
              card.style.pointerEvents = 'none';
            }
          },
        })
      );

      const startZoom = st.zoom;
      const pZoom = tween({
        duration: 1.25,
        delay: 0.25,
        ease: inOutQuart,
        onUpdate: (e) => {
          st.zoom = startZoom + (0 - startZoom) * e;
          applyWorldCamera();
        },
      });

      await Promise.all([pPill, ...pCards, pZoom]);

      await tween({
        duration: 0.6,
        onUpdate: (_, raw) => {
          if (tickerRef.current) {
            tickerRef.current.style.opacity = String(raw);
            tickerRef.current.style.pointerEvents = raw > 0.5 ? 'auto' : 'none';
          }
        },
      });
    };

    const runWheelChange = async (newIdx: number) => {
      if (newIdx === st.wheel || newIdx < 0 || newIdx >= WHEELS.length) return;
      cancelTweens('landingSpin');
      const oldIdx = st.wheel;
      st.wheel = newIdx;
      setWheelIdx(newIdx);

      const s = 1 + 1.23 * st.zoom + st.push;
      const b = (st.k * s) / 0.55;
      const maxBlur = 3.2 * b;
      const oldStartAngle = st.rimAngle[oldIdx];

      // Old rim spin-up: 0.12s delay, 0.22s duration, 1400 deg/s^2
      const pOld = tween({
        duration: 0.22,
        delay: 0.12,
        onUpdate: (_, raw) => {
          const dt = raw * 0.22;
          const angle = oldStartAngle - 0.5 * 1400 * dt * dt;
          setRimRotation(oldIdx, angle);
          setRimFilter(oldIdx, maxBlur * raw, 1 - 0.7 * raw, 1);
          const op = raw < 0.6 ? 1 : 1 - (raw - 0.6) / 0.4;
          [0, 1].forEach((slot) => {
            const el = stackRefs.current[slot][oldIdx];
            if (el) el.style.opacity = String(op);
          });
        },
        onComplete: () => {
          setWheelStackVisible(oldIdx, false);
          setRimFilter(oldIdx, 0, 1, 1);
          setRimRotation(oldIdx, 0);
        },
      });

      // Dip disc pulse: 0.05s delay, 0.36s duration
      const pDip = tween({
        duration: 0.36,
        delay: 0.05,
        onUpdate: (_, raw) => {
          setDipOpacity(0.85 * Math.sin(Math.PI * raw));
        },
        onComplete: () => setDipOpacity(0),
      });

      // New rim decelerate: 0.17s delay, 0.3s duration
      const pNew = tween({
        duration: 0.3,
        delay: 0.17,
        onUpdate: (_, raw) => {
          const rem = 1 - raw;
          const angle = 210 * rem * rem;
          setRimRotation(newIdx, angle);
          const blur = maxBlur * rem;
          const bright = 0.3 + 0.7 * raw;
          setRimFilter(newIdx, blur, bright, bright);
          const op = Math.min(1, raw / 0.25);
          [0, 1].forEach((slot) => {
            const el = stackRefs.current[slot][newIdx];
            if (el) el.style.opacity = String(op);
          });
        },
        onComplete: () => {
          setRimRotation(newIdx, 0);
          setRimFilter(newIdx, 0, 1, 1);
          setWheelStackVisible(newIdx, true);
        },
      });

      await Promise.all([pOld, pDip, pNew]);
    };

    const setFramingOnAllShots = (presetIdx: number) => {
      st.framingIdx = presetIdx;
      const preset = FRAMING_PRESETS[presetIdx];
      MATERIALS.forEach((_, idx) => {
        const img = shotImgRefs.current[idx];
        if (img) {
          img.style.transformOrigin = preset.origin;
          img.style.transform = `scale(${preset.scale})`;
        }
      });
    };

    const runWheelsToInterior = async () => {
      st.step = 'interior';
      setActiveStep('interior');

      // Framing 0 on open
      setFramingOnAllShots(0);
      MATERIALS.forEach((_, idx) => {
        const sEl = shotRefs.current[idx];
        if (sEl) {
          sEl.style.opacity = idx === st.mat ? '1' : '0';
          sEl.style.clipPath = 'none';
          sEl.style.zIndex = idx === st.mat ? String(++st.shotZ) : '1';
        }
      });

      const staggersOut = [0, 0.13, 0.2];
      const pWC = staggersOut.map((stg, idx) =>
        tween({
          duration: 0.5,
          delay: stg,
          ease: outCubic,
          onUpdate: (e) => {
            const card = wheelCardRefs.current[idx];
            if (card) {
              card.style.opacity = String(1 - e);
              card.style.pointerEvents = 'none';
            }
          },
        })
      );

      const startPill = st.pillPos;
      const pPill = tween({
        duration: 0.6,
        delay: 0.1,
        ease: outCubic,
        onUpdate: (e) => applyPill(startPill + (4 - startPill) * e),
      });

      const startPush = st.push;
      const pPush = tween({
        duration: 1.3,
        ease: outCubic,
        onUpdate: (e) => {
          st.push = startPush + (0.22 - startPush) * e;
          applyWorldCamera();
        },
      });

      // Disc opens on front hub at 0.42s for 0.65s
      const pDisc = tween({
        duration: 0.65,
        delay: 0.42,
        onUpdate: (_, raw) => {
          const { hx, hy, s } = getHubScreenPos();
          const tSec = raw * 0.65;
          const val = sampleLogTable(INTERIOR_CIRCLE_TABLE, tSec);
          const rimScreenR = RIM_RADIUS * st.k * s;
          const maxR = 1.2 * Math.hypot(st.vw, st.vh);
          const screenR = Math.min(maxR, (val / 25) * rimScreenR);
          const fScale = Math.pow(Math.max(1, 330 / val), 0.45);

          if (interiorRef.current) {
            interiorRef.current.style.clipPath = `circle(${screenR.toFixed(1)}px at ${hx.toFixed(1)}px ${hy.toFixed(1)}px)`;
            interiorRef.current.style.pointerEvents = 'auto';
          }
          if (frameRef.current) {
            frameRef.current.style.transform = `translate(${hx}px, ${hy}px) scale(${fScale}) translate(${-hx}px, ${-hy}px)`;
          }
        },
        onComplete: () => {
          if (interiorRef.current) {
            interiorRef.current.style.clipPath = 'none';
          }
        },
      }).then(() =>
        // Settle from 1.02 to 1 in 0.2s outCubic
        tween({
          duration: 0.2,
          ease: outCubic,
          onUpdate: (e) => {
            const sc = 1.02 - 0.02 * e;
            const cx = st.vw / 2;
            const cy = st.vh / 2;
            if (frameRef.current) {
              frameRef.current.style.transform = `translate(${cx}px, ${cy}px) scale(${sc}) translate(${-cx}px, ${-cy}px)`;
            }
          },
          onComplete: () => {
            if (frameRef.current) frameRef.current.style.transform = 'none';
          },
        })
      );

      const pMats = MATERIALS.map((_, idx) =>
        tween({
          duration: 0.2,
          delay: 0.5 + idx * 0.075,
          onUpdate: (_, raw) => {
            const card = matCardRefs.current[idx];
            if (card) {
              card.style.opacity = String(raw);
              card.style.pointerEvents = raw > 0.05 ? 'auto' : 'none';
            }
          },
        })
      );

      await Promise.all([...pWC, pPill, pPush, pDisc, ...pMats]);
    };

    const runInteriorToWheels = async () => {
      st.step = 'wheels';
      setActiveStep('wheels');

      const startPill = st.pillPos;
      const pPill = tween({
        duration: 0.6,
        ease: outCubic,
        onUpdate: (e) => applyPill(startPill + (3 - startPill) * e),
      });

      const pMats = MATERIALS.map((_, idx) =>
        tween({
          duration: 0.2,
          delay: (MATERIALS.length - 1 - idx) * 0.075,
          onUpdate: (_, raw) => {
            const card = matCardRefs.current[idx];
            if (card) {
              card.style.opacity = String(1 - raw);
              card.style.pointerEvents = 'none';
            }
          },
        })
      );

      // Reverse disc curve (0.65s), shrinks to 0 over last 15%
      const pDisc = tween({
        duration: 0.65,
        onUpdate: (_, raw) => {
          const { hx, hy, s } = getHubScreenPos();
          const rev = 1 - raw;
          const tSec = rev * 0.65;
          const val = sampleLogTable(INTERIOR_CIRCLE_TABLE, tSec);
          const rimScreenR = RIM_RADIUS * st.k * s;
          const maxR = 1.2 * Math.hypot(st.vw, st.vh);
          let screenR = Math.min(maxR, (val / 25) * rimScreenR);
          if (raw > 0.85) {
            screenR *= (1 - raw) / 0.15;
          }
          const fScale = Math.pow(Math.max(1, 330 / val), 0.45);

          if (interiorRef.current) {
            interiorRef.current.style.clipPath = `circle(${Math.max(0, screenR).toFixed(1)}px at ${hx.toFixed(1)}px ${hy.toFixed(1)}px)`;
          }
          if (frameRef.current) {
            frameRef.current.style.transform = `translate(${hx}px, ${hy}px) scale(${fScale}) translate(${-hx}px, ${-hy}px)`;
          }
        },
        onComplete: () => {
          if (interiorRef.current) {
            interiorRef.current.style.clipPath = 'circle(0px at 0px 0px)';
            interiorRef.current.style.pointerEvents = 'none';
          }
          if (frameRef.current) {
            frameRef.current.style.transform = 'none';
          }
        },
      });

      const startPush = st.push;
      const pPush = tween({
        duration: 1.1,
        delay: 0.3,
        ease: inOutCubic,
        onUpdate: (e) => {
          st.push = startPush + (0 - startPush) * e;
          applyWorldCamera();
        },
      });

      const staggersIn = [0, 0.1, 0.17];
      const pWC = staggersIn.map((stg, idx) =>
        tween({
          duration: 0.5,
          delay: 0.45 + stg,
          ease: outCubic,
          onUpdate: (e) => {
            const card = wheelCardRefs.current[idx];
            if (card) {
              card.style.opacity = String(e);
              card.style.pointerEvents = e > 0.05 ? 'auto' : 'none';
            }
          },
        })
      );

      await Promise.all([pPill, ...pMats, pDisc, pPush, ...pWC]);
    };

    const runMaterialChange = async (newIdx: number) => {
      if (newIdx === st.mat || newIdx < 0 || newIdx >= MATERIALS.length) return;
      const oldIdx = st.mat;
      st.mat = newIdx;
      setMatIdx(newIdx);

      const newShot = shotRefs.current[newIdx];
      const oldShot = shotRefs.current[oldIdx];

      // At 0.13s, hard-cut to next close-up framing (alternating 1 and 2)
      const nextFraming = st.framingIdx === 1 ? 2 : 1;
      const pCut = wait(0.13).then(() => {
        setFramingOnAllShots(nextFraming);
        if (newShot) {
          st.shotZ += 1;
          newShot.style.zIndex = String(st.shotZ);
          newShot.style.opacity = '1';
          newShot.style.clipPath = 'circle(0px at 50% 50%)';
        }
      });

      // At 0.36s, grow over 0.99s
      const pGrow = tween({
        duration: 0.99,
        delay: 0.36,
        onUpdate: (_, raw) => {
          if (!newShot) return;
          const val = sampleLogTable(MATERIAL_CIRCLE_TABLE, raw * 0.99);
          const halfDiag = 0.5 * Math.hypot(st.vw, st.vh);
          const screenR = (val / 316) * halfDiag;
          newShot.style.clipPath = `circle(${screenR.toFixed(1)}px at 50% 50%)`;
        },
        onComplete: () => {
          if (newShot) newShot.style.clipPath = 'none';
          if (oldShot) oldShot.style.opacity = '0';
        },
      });

      await Promise.all([pCut, pGrow]);
    };

    const runToFinish = async () => {
      const slide = st.tab ? 0.16 * st.vw : 0.3125 * st.vw;

      if (lightRef.current) {
        lightRef.current.style.pointerEvents = 'auto';
      }
      finishFadeRefs.current.forEach((el) => {
        if (el) el.style.opacity = '0';
      });

      const startPill = st.pillPos;
      const pPill = tween({
        duration: 0.6,
        delay: 0.05,
        ease: outCubic,
        onUpdate: (e) => applyPill(startPill + (5 - startPill) * e),
      });

      const pWipe = tween({
        duration: 1.4,
        ease: wipeEase,
        onUpdate: (e) => {
          const leftPct = (1 - e) * 100;
          if (lightRef.current) {
            lightRef.current.style.clipPath = `inset(0 0 0 ${leftPct.toFixed(3)}%)`;
          }
        },
        onComplete: () => {
          if (lightRef.current) {
            lightRef.current.style.clipPath = 'inset(0 0 0 0)';
          }
        },
      });

      const pSlide = tween({
        duration: 1.8,
        ease: outCubic,
        onUpdate: (e) => {
          const x = -slide * (1 - e);
          if (topboxRef.current) {
            topboxRef.current.style.transform = `translateX(${x}px)`;
          }
        },
        onComplete: () => {
          if (topboxRef.current) topboxRef.current.style.transform = 'translateX(0px)';
        },
      });

      const pFades = tween({
        duration: 0.3,
        delay: 0.45,
        onUpdate: (_, raw) => {
          finishFadeRefs.current.forEach((el) => {
            if (el) el.style.opacity = String(raw);
          });
        },
      });

      const pStepMark = wait(1.8).then(() => {
        st.step = 'finish';
        setActiveStep('finish');
      });

      await Promise.all([pPill, pWipe, pSlide, pFades, pStepMark]);
    };

    const setStripVisible = (
      strip: HTMLDivElement | null,
      cards: Array<HTMLButtonElement | null>,
      visible: boolean,
      duration = 0.45
    ) => {
      if (strip) strip.style.pointerEvents = visible ? 'auto' : 'none';
      return Promise.all(
        cards.map((card, idx) =>
          tween({
            duration,
            delay: visible ? idx * 0.07 : (cards.length - 1 - idx) * 0.05,
            ease: outCubic,
            onUpdate: (e) => {
              if (!card) return;
              const op = visible ? e : 1 - e;
              card.style.opacity = String(op);
              card.style.pointerEvents = visible && op > 0.05 ? 'auto' : 'none';
            },
          })
        )
      );
    };

    const setDarkSceneImmediate = (target: Exclude<StepId, 'finish'>) => {
      cancelTweens('landingSpin');
      st.step = target;
      setActiveStep(target);
      applyPill(STEP_TO_TAB_INDEX[target]);

      const showPower = target === 'power';
      const showAero = target === 'aero';
      const showColours = target === 'colours';
      const showWheels = target === 'wheels';
      const showInterior = target === 'interior';

      if (target === 'power' || target === 'aero' || target === 'colours') {
        st.zoom = 0;
        st.push = 0;
      } else if (target === 'wheels') {
        st.zoom = 1;
        st.push = 0;
        setRimRotation(st.wheel, 0);
      } else {
        st.zoom = 1;
        st.push = 0.22;
        setFramingOnAllShots(0);
        MATERIALS.forEach((_, idx) => {
          const sEl = shotRefs.current[idx];
          if (sEl) {
            sEl.style.opacity = idx === st.mat ? '1' : '0';
            sEl.style.clipPath = 'none';
          }
        });
      }
      applyWorldCamera();

      if (powerStripRef.current) powerStripRef.current.style.pointerEvents = showPower ? 'auto' : 'none';
      powerCardRefs.current.forEach((c) => {
        if (c) {
          c.style.opacity = showPower ? '1' : '0';
          c.style.pointerEvents = showPower ? 'auto' : 'none';
        }
      });

      if (aeroStripRef.current) aeroStripRef.current.style.pointerEvents = showAero ? 'auto' : 'none';
      aeroCardRefs.current.forEach((c) => {
        if (c) {
          c.style.opacity = showAero ? '1' : '0';
          c.style.pointerEvents = showAero ? 'auto' : 'none';
        }
      });

      if (tickerRef.current) {
        tickerRef.current.style.opacity = showColours ? '1' : '0';
        tickerRef.current.style.pointerEvents = showColours ? 'auto' : 'none';
      }

      wheelCardRefs.current.forEach((c) => {
        if (c) {
          c.style.opacity = showWheels ? '1' : '0';
          c.style.pointerEvents = showWheels ? 'auto' : 'none';
        }
      });

      if (interiorRef.current) {
        interiorRef.current.style.clipPath = showInterior ? 'none' : 'circle(0px at 0px 0px)';
        interiorRef.current.style.pointerEvents = showInterior ? 'auto' : 'none';
      }
      if (frameRef.current) {
        frameRef.current.style.transform = 'none';
      }

      matCardRefs.current.forEach((c) => {
        if (c) {
          c.style.opacity = showInterior ? '1' : '0';
          c.style.pointerEvents = showInterior ? 'auto' : 'none';
        }
      });
    };

    const runBackFromFinish = async (target: Exclude<StepId, 'finish'>) => {
      const slide = st.tab ? 0.16 * st.vw : 0.3125 * st.vw;
      setDarkSceneImmediate(target);
      setCheckoutOpen(false);
      if (lightRef.current) lightRef.current.scrollTop = 0;

      const darkSlideEls = [
        worldRef.current,
        powerStripRef.current,
        aeroStripRef.current,
        tickerRef.current,
        wheelCardsRef.current,
        interiorRef.current,
        matCardsRef.current,
      ];

      const pWipe = tween({
        duration: 1.4,
        ease: wipeEase,
        onUpdate: (e) => {
          const rightPct = e * 100;
          if (lightRef.current) {
            lightRef.current.style.clipPath = `inset(0 ${rightPct.toFixed(3)}% 0 0)`;
          }
        },
        onComplete: () => {
          if (lightRef.current) {
            lightRef.current.style.pointerEvents = 'none';
            lightRef.current.style.clipPath = 'inset(0 0 0 100%)';
          }
        },
      });

      const pSlide = tween({
        duration: 1.8,
        ease: outCubic,
        onUpdate: (e) => {
          const x = slide * (1 - e);
          darkSlideEls.forEach((el) => {
            if (el) el.style.translate = `${x}px 0`;
          });
        },
        onComplete: () => {
          darkSlideEls.forEach((el) => {
            if (el) el.style.translate = '0px 0px';
          });
        },
      });

      await Promise.all([pWipe, pSlide]);
    };

    const runSideStepSwitch = async (
      from: 'power' | 'aero' | 'colours',
      to: 'power' | 'aero' | 'colours'
    ) => {
      st.step = to;
      setActiveStep(to);

      const startPill = st.pillPos;
      const targetTab = STEP_TO_TAB_INDEX[to];
      const pPill = tween({
        duration: 0.6,
        ease: outCubic,
        onUpdate: (e) => applyPill(startPill + (targetTab - startPill) * e),
      });

      const hideCurrent = async () => {
        if (from === 'power') {
          await setStripVisible(powerStripRef.current, powerCardRefs.current, false, 0.35);
        } else if (from === 'aero') {
          await setStripVisible(aeroStripRef.current, aeroCardRefs.current, false, 0.35);
        } else {
          await tween({
            duration: 0.45,
            onUpdate: (_, raw) => {
              if (tickerRef.current) {
                tickerRef.current.style.opacity = String(1 - raw);
                tickerRef.current.style.pointerEvents = 'none';
              }
            },
          });
        }
      };

      const showNext = async () => {
        if (to === 'power') {
          await setStripVisible(powerStripRef.current, powerCardRefs.current, true, 0.45);
        } else if (to === 'aero') {
          await setStripVisible(aeroStripRef.current, aeroCardRefs.current, true, 0.45);
        } else {
          await tween({
            duration: 0.5,
            onUpdate: (_, raw) => {
              if (tickerRef.current) {
                tickerRef.current.style.opacity = String(raw);
                tickerRef.current.style.pointerEvents = raw > 0.5 ? 'auto' : 'none';
              }
            },
          });
        }
      };

      await Promise.all([pPill, hideCurrent().then(() => showNext())]);
    };

    const executeRequest = async (req: QueuedRequest) => {
      if (req.type === 'power') {
        if (st.step !== 'power') return;
        st.power = req.index;
        setPowerIdx(req.index);
      } else if (req.type === 'aero') {
        if (st.step !== 'aero') return;
        st.aero = req.index;
        setAeroIdx(req.index);
      } else if (req.type === 'colour') {
        if (st.step !== 'colours') return;
        await runColourChange(req.index);
      } else if (req.type === 'wheel') {
        if (st.step !== 'wheels') return;
        await runWheelChange(req.index);
      } else if (req.type === 'mat') {
        if (st.step !== 'interior') return;
        await runMaterialChange(req.index);
      } else if (req.type === 'step') {
        const target = req.step;
        if (target === st.step) return;
        if (st.step === 'finish' && target !== 'finish') {
          await runBackFromFinish(target);
        } else if (target === 'finish') {
          cancelTweens('landingSpin');
          await runToFinish();
        } else {
          // Normalize leaving interior -> wheels, or wheels -> colours, or between power/aero/colours
          const isSideStep = (s: StepId): s is 'power' | 'aero' | 'colours' =>
            s === 'power' || s === 'aero' || s === 'colours';

          if (isSideStep(st.step) && isSideStep(target)) {
            await runSideStepSwitch(st.step, target);
          } else if (isSideStep(st.step) && (target === 'wheels' || target === 'interior')) {
            if (st.step !== 'colours') {
              await runSideStepSwitch(st.step, 'colours');
            }
            await runColoursToWheels();
            if (target === 'interior') {
              await runWheelsToInterior();
            }
          } else if (st.step === 'wheels' && isSideStep(target)) {
            cancelTweens('landingSpin');
            await runWheelsToColours();
            if (target !== 'colours') {
              await runSideStepSwitch('colours', target);
            }
          } else if (st.step === 'wheels' && target === 'interior') {
            cancelTweens('landingSpin');
            await runWheelsToInterior();
          } else if (st.step === 'interior' && target === 'wheels') {
            await runInteriorToWheels();
          } else if (st.step === 'interior' && isSideStep(target)) {
            await runInteriorToWheels();
            await runWheelsToColours();
            if (target !== 'colours') {
              await runSideStepSwitch('colours', target);
            }
          }
        }
      }
    };

    const dispatch = async (req: QueuedRequest) => {
      if (st.busy) {
        st.queued = req;
        return;
      }
      st.busy = true;
      try {
        await executeRequest(req);
      } finally {
        st.busy = false;
        const next = st.queued;
        st.queued = null;
        if (next) {
          dispatch(next);
        }
      }
    };

    const triggerOptionDelta = (dir: 1 | -1) => {
      const targetStep = st.queued?.type === 'step' ? st.queued.step : st.step;
      if (targetStep === 'power') {
        const next = Math.max(0, Math.min(POWER_OPTIONS.length - 1, st.power + dir));
        if (next !== st.power) dispatch({ type: 'power', index: next });
      } else if (targetStep === 'aero') {
        const next = Math.max(0, Math.min(AERO_OPTIONS.length - 1, st.aero + dir));
        if (next !== st.aero) dispatch({ type: 'aero', index: next });
      } else if (targetStep === 'colours') {
        const next = Math.max(0, Math.min(PAINTS.length - 1, st.paint + dir));
        if (next !== st.paint) dispatch({ type: 'colour', index: next });
      } else if (targetStep === 'wheels') {
        const next = Math.max(0, Math.min(WHEELS.length - 1, st.wheel + dir));
        if (next !== st.wheel) dispatch({ type: 'wheel', index: next });
      } else if (targetStep === 'interior') {
        const next = Math.max(0, Math.min(MATERIALS.length - 1, st.mat + dir));
        if (next !== st.mat) dispatch({ type: 'mat', index: next });
      }
    };

    const stepOption = (dir: 1 | -1) => {
      if (st.step === 'finish') return;
      const now = performance.now();
      const elapsed = now - st.lastScrollStepAt;

      if (!st.busy && elapsed >= 1100) {
        st.lastScrollStepAt = now;
        st.queuedScrollDir = null;
        if (st.scrollTimer !== null) {
          window.clearTimeout(st.scrollTimer);
          st.scrollTimer = null;
        }
        triggerOptionDelta(dir);
      } else {
        // Queue one deep until 1.1s cooldown & not busy
        st.queuedScrollDir = dir;
        if (st.scrollTimer === null) {
          const waitMs = Math.max(40, 1100 - elapsed);
          st.scrollTimer = window.setTimeout(() => {
            st.scrollTimer = null;
            const d = st.queuedScrollDir;
            st.queuedScrollDir = null;
            if (d !== null) stepOption(d);
          }, waitMs);
        }
      }
    };

    engineRef.current = { dispatch, stepOption };

    // Initialize visual state
    layerRefs.current.forEach((el, idx) => {
      if (!el) return;
      el.style.opacity = idx === 0 ? '1' : '0';
      el.style.zIndex = idx === 0 ? '10' : '1';
      el.style.clipPath = 'none';
    });
    [0, 1, 2].forEach((wIdx) => {
      setWheelStackVisible(wIdx, wIdx === 0);
      setRimRotation(wIdx, 0);
      setRimFilter(wIdx, 0, 1, 1);
    });
    setDipOpacity(0);
    layout();
    rafId = requestAnimationFrame(tick);

    // Wheel, Touch, Keyboard, Pointer, Resize handlers
    let lastWheelAt = 0;
    let gestureStartAt = 0;
    let lastWheelDir = 0;
    let lastWheelMag = 0;

    const onWheel = (e: WheelEvent) => {
      if (st.step === 'finish' && st.tab) return; // Native scroll on tablet/mobile Finish
      e.preventDefault();
      if (st.step === 'finish') return;

      const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (raw === 0) return;

      const now = performance.now();
      const dir: 1 | -1 = raw > 0 ? 1 : -1;
      const mag = Math.abs(raw);

      const isQuiet = now - lastWheelAt >= 180;
      const isDirChange = dir !== lastWheelDir;
      const isStrongPush =
        mag >= 12 && mag >= 1.6 * lastWheelMag && now - gestureStartAt >= 250;

      lastWheelAt = now;
      lastWheelMag = mag;
      lastWheelDir = dir;

      if (isQuiet || isDirChange || isStrongPush) {
        gestureStartAt = now;
        stepOption(dir);
      }
    };

    let touchX = 0;
    let touchY = 0;
    let touchInMatStrip = false;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchX = e.touches[0].clientX;
      touchY = e.touches[0].clientY;
      const target = e.target as HTMLElement | null;
      touchInMatStrip = Boolean(target && target.closest('#matCards'));
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.changedTouches.length !== 1) return;
      if (st.step === 'finish' && st.tab) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (touchInMatStrip && Math.abs(dx) > Math.abs(dy)) return;
      if (Math.abs(dy) >= 50 && Math.abs(dy) > 1.2 * Math.abs(dx)) {
        stepOption(dy < 0 ? 1 : -1);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCheckoutOpen(false);
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        stepOption(1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        stepOption(-1);
      } else if (e.key === 'ArrowRight' && st.step === 'colours') {
        e.preventDefault();
        stepOption(1);
      } else if (e.key === 'ArrowLeft' && st.step === 'colours') {
        e.preventDefault();
        stepOption(-1);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      st.ptrX = e.clientX;
      st.ptrY = e.clientY;
      st.hasPtr = true;
    };

    const onPointerLeave = () => {
      st.hasPtr = false;
    };

    const onResize = () => layout();

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointermove', onPointerMove);
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('resize', onResize);

    // Reveal once DOM images & fonts are ready
    let unmounted = false;
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('#app img'));
    Promise.all([
      document.fonts ? document.fonts.ready.catch(() => undefined) : Promise.resolve(),
      ...imgs.map((im) =>
        im.decode ? im.decode().catch(() => undefined) : Promise.resolve()
      ),
    ]).then(() => {
      if (unmounted) return;
      layout();
      setReady(true);
    });

    return () => {
      unmounted = true;
      if (st.scrollTimer !== null) window.clearTimeout(st.scrollTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
    };
  }, [assets]);

  const handleTabClick = (step: StepId) => {
    engineRef.current?.dispatch({ type: 'step', step });
  };

  const handleNextStep = () => {
    if (activeStep === 'power') engineRef.current?.dispatch({ type: 'step', step: 'aero' });
    else if (activeStep === 'aero') engineRef.current?.dispatch({ type: 'step', step: 'colours' });
    else if (activeStep === 'colours') engineRef.current?.dispatch({ type: 'step', step: 'wheels' });
    else if (activeStep === 'wheels')
      engineRef.current?.dispatch({ type: 'step', step: 'interior' });
    else if (activeStep === 'interior')
      engineRef.current?.dispatch({ type: 'step', step: 'finish' });
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeStep !== 'colours') return;
    const target = e.target as HTMLElement;
    if (target.closest('header') || target.closest('#ticker') || target.closest('button')) return;
    const dir: 1 | -1 = e.clientX < window.innerWidth / 2 ? -1 : 1;
    const next = Math.max(0, Math.min(PAINTS.length - 1, paintIdx + dir));
    if (next !== paintIdx) {
      engineRef.current?.dispatch({ type: 'colour', index: next });
    }
  };

  const handleCheckout = () => {
    setReservedCode(null);
    setCheckoutOpen(true);
  };

  const handleConfirmBuild = () => {
    const code = `VR-${PAINTS[paintIdx].num}${WHEELS[wheelIdx].num}${MATERIALS[matIdx].num}-26`;
    setReservedCode(code);
  };

  const slotBoxStyle = (hubX: number, hubY: number): React.CSSProperties => ({
    left: `${((hubX - DISC_R) / CAR_IMG_W) * 100}%`,
    top: `${((hubY - DISC_R) / CAR_IMG_H) * 100}%`,
    width: `${((2 * DISC_R) / CAR_IMG_W) * 100}%`,
    height: `${((2 * DISC_R) / CAR_IMG_H) * 100}%`,
  });

  const currentPower = POWER_OPTIONS[powerIdx];
  const currentAero = AERO_OPTIONS[aeroIdx];
  const currentPaint = PAINTS[paintIdx];
  const currentWheel = WHEELS[wheelIdx];
  const currentMat = MATERIALS[matIdx];
  const totalPrice = 189000 + currentPower.priceDelta + currentAero.priceDelta;
  const formattedPrice = `$ ${totalPrice.toLocaleString('en-US')}`;

  return (
    <div id="app" className={ready ? 'ready' : ''}>
      {/* DARK SCENE */}
      <div
        id="dark"
        onClick={handleStageClick}
        style={{ cursor: activeStep === 'colours' ? 'pointer' : 'default' }}
      >
        <header ref={darkHeaderRef} className="hdr dark">
          <div className="brand">VANTA R</div>

          <nav className="tabs" aria-label="Configuration steps">
            <div ref={darkPillRef} className="pill" />
            {TABS.map((t, i) => (
              <button
                key={t.label}
                ref={(el) => {
                  darkTabRefs.current[i] = el;
                }}
                type="button"
                className={`tab${t.step === activeStep ? ' active' : ''}`}
                onClick={() => handleTabClick(t.step)}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="price">{formattedPrice}</div>

          <button type="button" className="next-btn" onClick={handleNextStep}>
            <span>Next step</span>
            <ArrowRight size={12} strokeWidth={1.75} />
          </button>
        </header>

        {/* CAMERA WORLD */}
        <div ref={worldRef} id="world">
          <div id="layers">
            {PAINTS.map((p, idx) => (
              <div
                key={p.id}
                ref={(el) => {
                  layerRefs.current[idx] = el;
                }}
                className="layer"
                style={{ backgroundColor: p.tone }}
              >
                <div
                  ref={(el) => {
                    carboxRefs.current[idx] = el;
                  }}
                  className="carbox"
                >
                  {assets && (
                    <img
                      src={assets.sideUrls[idx]}
                      alt={`VANTA R in ${p.name}`}
                      className="car-img"
                      draggable={false}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* WHEEL & CALIPER SLOTS */}
          <div ref={rimboxRef} id="rimbox">
            {[
              { key: 'rear', x: REAR_HUB_X, y: HUB_Y },
              { key: 'front', x: FRONT_HUB_X, y: HUB_Y },
            ].map((slot, sIdx) => (
              <div key={slot.key} className="slot" style={slotBoxStyle(slot.x, slot.y)}>
                <div
                  ref={(el) => {
                    dipRefs.current[sIdx] = el;
                  }}
                  className="dip"
                />
                {WHEELS.map((w, wIdx) => (
                  <div
                    key={w.id}
                    ref={(el) => {
                      stackRefs.current[sIdx][wIdx] = el;
                    }}
                    className="rs"
                  >
                    {assets && (
                      <>
                        <img
                          ref={(el) => {
                            rimImgRefs.current[sIdx][wIdx] = el;
                          }}
                          src={assets.wheels[wIdx].rimUrl}
                          alt=""
                          className="rim"
                          draggable={false}
                        />
                        <img
                          ref={(el) => {
                            calImgRefs.current[sIdx][wIdx] = el;
                          }}
                          src={assets.wheels[wIdx].calUrl}
                          alt=""
                          className="cal"
                          draggable={false}
                        />
                      </>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* POWER CARDS */}
        <div ref={powerStripRef} id="powerCards" className="opt-strip">
          {POWER_OPTIONS.map((opt, idx) => (
            <button
              key={opt.id}
              ref={(el) => {
                powerCardRefs.current[idx] = el;
              }}
              type="button"
              className={`oc${powerIdx === idx ? ' active' : ''}`}
              onClick={() => engineRef.current?.dispatch({ type: 'power', index: idx })}
            >
              <div className="oc-title">
                <span className="oc-num">{opt.num}</span>
                <span>{opt.name}</span>
              </div>
              <div className="oc-meta">
                <span>{opt.spec}</span>
                <span>{opt.priceDelta === 0 ? 'Included' : `+$ ${opt.priceDelta.toLocaleString('en-US')}`}</span>
              </div>
            </button>
          ))}
        </div>

        {/* AERO CARDS */}
        <div ref={aeroStripRef} id="aeroCards" className="opt-strip">
          {AERO_OPTIONS.map((opt, idx) => (
            <button
              key={opt.id}
              ref={(el) => {
                aeroCardRefs.current[idx] = el;
              }}
              type="button"
              className={`oc${aeroIdx === idx ? ' active' : ''}`}
              onClick={() => engineRef.current?.dispatch({ type: 'aero', index: idx })}
            >
              <div className="oc-title">
                <span className="oc-num">{opt.num}</span>
                <span>{opt.name}</span>
              </div>
              <div className="oc-meta">
                <span>{opt.spec}</span>
                <span>{opt.priceDelta === 0 ? 'Included' : `+$ ${opt.priceDelta.toLocaleString('en-US')}`}</span>
              </div>
            </button>
          ))}
        </div>

        {/* COLOUR TICKER */}
        <div ref={tickerRef} id="ticker">
          <div ref={trackRef} id="track">
            {PAINTS.map((p, idx) => (
              <button
                key={p.id}
                ref={(el) => {
                  tkRefs.current[idx] = el;
                }}
                type="button"
                className={`tk${centeredColour === idx ? ' centered' : ''}`}
                onClick={() => engineRef.current?.dispatch({ type: 'colour', index: idx })}
              >
                <span className="tk-num">{p.num}</span>
                <span className="tk-name">{p.name}</span>
                <span className="tk-dot" style={{ backgroundColor: p.dot }} />
                {idx < 3 && <span className="tk-sep" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>

        {/* FLOATING ARROW CURSOR */}
        <div ref={arrowRef} id="arrow" aria-hidden="true">
          <ArrowRight size={28} strokeWidth={1.6} />
        </div>

        {/* WHEEL CARDS */}
        <div ref={wheelCardsRef} id="wheelCards">
          {WHEELS.map((w, idx) => (
            <button
              key={w.id}
              ref={(el) => {
                wheelCardRefs.current[idx] = el;
              }}
              type="button"
              className={`wc${wheelIdx === idx ? ' active' : ''}`}
              onClick={() => engineRef.current?.dispatch({ type: 'wheel', index: idx })}
            >
              <div className="wc-info">
                <div className="wc-title">
                  <span className="wc-num">{w.num}</span>
                  <span>{w.name}</span>
                </div>
                <div className="wc-sub">{w.sub}</div>
              </div>
              {assets && (
                <img
                  src={assets.wheels[idx].thumbUrl}
                  alt={w.name}
                  className="wc-thumb"
                  draggable={false}
                />
              )}
            </button>
          ))}
        </div>

        {/* INTERIOR REVEAL */}
        <div ref={interiorRef} id="interior">
          <div ref={frameRef} id="frame">
            {MATERIALS.map((m, idx) => (
              <div
                key={m.id}
                ref={(el) => {
                  shotRefs.current[idx] = el;
                }}
                className="shot"
              >
                {assets && (
                  <img
                    ref={(el) => {
                      shotImgRefs.current[idx] = el;
                    }}
                    src={assets.interiorUrls[idx]}
                    alt={m.fullName}
                    crossOrigin="anonymous"
                    draggable={false}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* MATERIAL CARDS */}
        <div ref={matCardsRef} id="matCards">
          {MATERIALS.map((m, idx) => (
            <button
              key={m.id}
              ref={(el) => {
                matCardRefs.current[idx] = el;
              }}
              type="button"
              className={`mc${matIdx === idx ? ' active' : ''}`}
              onClick={() => engineRef.current?.dispatch({ type: 'mat', index: idx })}
            >
              <div className="mc-title">
                {m.num} {m.line1}
                <br />
                {m.line2}
              </div>
              <div className="mc-swatch">
                <div
                  className="mc-swatch-l"
                  style={{
                    backgroundImage: assets ? `url(${assets.swatchUrls[idx]})` : undefined,
                  }}
                />
                <div
                  className="mc-swatch-r"
                  style={{
                    backgroundImage: assets ? `url(${assets.swatchUrls[idx]})` : undefined,
                  }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* LIGHT FINISH PANEL */}
      <div ref={lightRef} id="light">
        <header ref={lightHeaderRef} className="hdr light">
          <div className="brand">VANTA R</div>

          <nav className="tabs" aria-label="Configuration summary steps">
            <div ref={lightPillRef} className="pill" />
            {TABS.map((t, i) => (
              <button
                key={t.label}
                ref={(el) => {
                  lightTabRefs.current[i] = el;
                }}
                type="button"
                className={`tab${t.step === 'finish' ? ' active' : ''}`}
                onClick={() => handleTabClick(t.step)}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="price">{formattedPrice}</div>

          <button type="button" className="next-btn" onClick={handleCheckout}>
            <span>Checkout</span>
            <ArrowRight size={12} strokeWidth={1.75} />
          </button>
        </header>

        <div ref={topboxRef} id="topbox">
          {PAINTS.map((p, idx) => (
            <img
              key={p.id}
              ref={(el) => {
                topImgRefs.current[idx] = el;
              }}
              src={assets ? assets.topUrls[idx] : p.topUrl}
              alt={`VANTA R top view in ${p.name}`}
              className="top-img"
              style={{ opacity: paintIdx === idx ? 1 : 0 }}
              crossOrigin="anonymous"
              draggable={false}
            />
          ))}
        </div>

        <div ref={specsRef} id="specs">
          <div className="sc">
            <div className="sc-lbl">Range</div>
            <div className="sc-val">
              <span>
                {currentPower.rangeKm} <span className="sc-sub">(est.)</span>
              </span>
            </div>
          </div>

          <div className="sc">
            <div className="sc-lbl">Upgrades</div>
            <div className="sc-val">
              <div>
                <div>{currentAero.name}</div>
                <div className="sc-sub" style={{ marginTop: 4 }}>
                  {currentAero.spec}
                </div>
              </div>
            </div>
          </div>

          <div className="sc">
            <div className="sc-lbl">Colour</div>
            <div className="sc-val">
              <span>{currentPaint.name}</span>
              <div
                ref={(el) => {
                  finishFadeRefs.current[0] = el;
                }}
                className="sc-dot"
                style={{ backgroundColor: currentPaint.dot }}
              />
            </div>
          </div>

          <div className="sc">
            <div className="sc-lbl">Wheels</div>
            <div className="sc-val">
              <span>{currentWheel.name}</span>
              <div
                ref={(el) => {
                  finishFadeRefs.current[1] = el;
                }}
                className="sc-thumb"
              >
                {assets && (
                  <img
                    src={assets.wheels[wheelIdx].thumbUrl}
                    alt={currentWheel.name}
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    draggable={false}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="sc wide">
            <div>
              <div className="sc-lbl">Interior</div>
              <div className="sc-val">{currentMat.fullName}</div>
            </div>
            <div
              ref={(el) => {
                finishFadeRefs.current[2] = el;
              }}
              className="sc-swatch"
            >
              <div
                className="mc-swatch-l"
                style={{
                  backgroundImage: assets ? `url(${assets.swatchUrls[matIdx]})` : undefined,
                }}
              />
              <div
                className="mc-swatch-r"
                style={{
                  backgroundImage: assets ? `url(${assets.swatchUrls[matIdx]})` : undefined,
                }}
              />
            </div>
          </div>
        </div>

        {/* RESERVATION DRAWER */}
        {checkoutOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
            style={{ backgroundColor: 'rgba(18, 16, 16, 0.45)' }}
            onClick={() => setCheckoutOpen(false)}
          >
            <div
              className="w-full max-w-md border p-8"
              style={{
                backgroundColor: '#f6f3f1',
                borderColor: '#dcd5d1',
                color: '#342c2c',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-6 border-b border-[#dcd5d1]">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.14em] text-[#8c827f] font-medium">
                    Allocation Summary
                  </div>
                  <div className="text-xl font-light tracking-[0.16em] mt-1">VANTA R</div>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  aria-label="Close checkout"
                  className="p-2 text-[#6e6461] hover:text-[#121010] cursor-pointer"
                >
                  <X size={18} strokeWidth={1.6} />
                </button>
              </div>

              <div className="py-6 space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#8c827f]">Powertrain</span>
                  <span className="font-medium">{currentPower.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8c827f]">Aero Package</span>
                  <span className="font-medium">{currentAero.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8c827f]">Exterior Paint</span>
                  <span className="font-medium flex items-center gap-2">
                    <span
                      className="inline-block w-3 h-3 rounded-full"
                      style={{ backgroundColor: currentPaint.dot }}
                    />
                    {currentPaint.name}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8c827f]">Wheel Set</span>
                  <span className="font-medium">{currentWheel.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#8c827f]">Cabin Trim</span>
                  <span className="font-medium">{currentMat.fullName}</span>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-[#dcd5d1]">
                  <span className="text-[#8c827f]">Configured Price</span>
                  <span className="text-xl font-light tabular-nums">{formattedPrice}</span>
                </div>
              </div>

              {reservedCode ? (
                <div
                  className="p-4 border flex items-center gap-3 text-sm"
                  style={{ borderColor: '#c42a2a', backgroundColor: '#f0ece9' }}
                >
                  <Check size={16} strokeWidth={2} style={{ color: '#c42a2a' }} />
                  <div>
                    <div className="font-medium">Build Sheet Locked</div>
                    <div className="text-xs text-[#6e6461] mt-0.5 tabular-nums">
                      Reference {reservedCode}
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmBuild}
                  className="w-full h-11 flex items-center justify-center gap-2 text-xs font-medium text-white cursor-pointer transition-opacity hover:opacity-85"
                  style={{ backgroundColor: '#c42a2a' }}
                >
                  <span>Reserve Build Allocation</span>
                  <ArrowRight size={13} strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
