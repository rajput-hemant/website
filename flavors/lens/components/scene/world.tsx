import * as React from "react";
import { indexForm, type Form } from "@/flavors/lens/lib/optics";
import { dialogOpen } from "@/flavors/lens/lib/scene/dialog";
import {
  blendInto,
  gridIndex,
  vertexCount,
  writeForm,
  type Grid,
} from "@/flavors/lens/lib/scene/form-geometry";
import {
  hold,
  onHold,
  settleStep,
  THROW_MAX,
} from "@/flavors/lens/lib/scene/hold";
import {
  parseForm,
  parseGlass,
  parseKind,
  parseStretch,
  sameForm,
} from "@/flavors/lens/lib/scene/plate";
import {
  aim,
  approach,
  breath,
  cameraDistance,
  GLASS_FOV,
  GLASS_SHARE,
  restPose,
  type Pose,
} from "@/flavors/lens/lib/scene/pose";
import { useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { useSceneSlot } from "@/lib/scene/session";
import { input, sceneStore } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import {
  createGlassMaterial,
  createShadowMaterial,
  setSpectral,
} from "./glass-material";
import { createPlateTexture } from "./plate-texture";

/**
 * The glass is a reading glass: its form's thickness pressed to this share,
 * so it magnifies the plate instead of folding it, and its edge still shows
 * as a band of glass when it turns.
 */
const THIN = 0.36;
/** Padding round the title's box, in lines, that the glass keeps clear of its rim. */
const TEXT_PAD = 0.12;
/** CSS pixels past that over which the clear zone gives way to the rim. */
const TEXT_FADE = 28;
/** Seconds a re-form takes. */
const MORPH_S = 0.95;
/**
 * Texels per CSS pixel for the plate's photograph, by tier. The glass
 * magnifies the plate about 1.4 times at its centre, so the photograph is
 * taken finer than the page to stay crisp under it (a phone's bench is
 * small: about 1 MB at tier 1; a desktop bench about 6 MB at tier 2, and
 * never more than 2048 texels a side).
 */
const PLATE_SCALE = { 1: 1.25, 2: 1.6 } satisfies Record<1 | 2, number>;
/** Grid density by tier: columns round, rows pole to pole. */
const GRIDS = {
  1: { columns: 80, rows: 40 },
  2: { columns: 128, rows: 64 },
} satisfies Record<1 | 2, Grid>;

const AXES: readonly (keyof Pose)[] = ["yaw", "pitch", "roll"];

/** How fast the glass follows a hand holding it (let go, it rides a spring home). */
const HELD_RATE = 0.4;

/** Eases `value` toward `target`, landing on it within a tenth of a pixel. */
const glide = (value: number, target: number, rate: number, dt: number) =>
  Math.abs(target - value) < 0.1 ? target : approach(value, target, rate, dt);

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

type Slot = { readonly current: HTMLElement } | null;

function createWorld(tier: 1 | 2) {
  const grid = GRIDS[tier];
  const count = vertexCount(grid);
  const index = gridIndex(grid);
  /* Two shapes in flight: `from` and `to`, blended on the GPU by uMorph. */
  const fromPositions = new Float32Array(count * 3);
  const fromNormals = new Float32Array(count * 3);
  const toPositions = new Float32Array(count * 3);
  const toNormals = new Float32Array(count * 3);
  writeForm(indexForm, grid, index, fromPositions, fromNormals);
  toPositions.set(fromPositions);
  toNormals.set(fromNormals);

  const geometry = new BufferGeometry();
  geometry.setIndex(new BufferAttribute(index, 1));
  const fromPosition = new BufferAttribute(fromPositions, 3);
  const fromNormal = new BufferAttribute(fromNormals, 3);
  const toPosition = new BufferAttribute(toPositions, 3);
  const toNormal = new BufferAttribute(toNormals, 3);
  geometry.setAttribute("position", fromPosition);
  geometry.setAttribute("normal", fromNormal);
  geometry.setAttribute("position2", toPosition);
  geometry.setAttribute("normal2", toNormal);

  const glass = createGlassMaterial(tier === 2);
  const lens = new Mesh(geometry, glass.material);
  lens.scale.z = THIN;
  lens.frustumCulled = false;
  lens.renderOrder = 1;

  const shadowGeometry = new PlaneGeometry(2.6, 2.6);
  const shadow = createShadowMaterial();
  const shade = new Mesh(shadowGeometry, shadow.material);
  shade.position.set(0.55, -0.6, -1.8);
  shade.frustumCulled = false;

  const pivot = new Group();
  pivot.add(lens);
  const root = new Group();
  root.add(shade, pivot);

  const plate = createPlateTexture();
  glass.uniforms.uPlate.value = plate.texture;

  let ground = "#f1f2f0";
  const colours = () => {
    ground = tokenColor("--color-ground", ground);
    glass.uniforms.uGround.value.set(ground);
    glass.uniforms.uFloor.value.set(
      tokenColor("--color-glass-floor", "#2a2e35")
    );
    glass.uniforms.uSky.value.set(tokenColor("--color-glass-sky", "#ffffff"));
    glass.uniforms.uKey.value.set(tokenColor("--color-glass-key", "#ffffff"));
    glass.uniforms.uTint.value.set(tokenColor("--color-glass-tint", "#e3e9f1"));
    shadow.uniforms.uShadow.value.set(
      tokenColor("--color-glass-shadow", "#1a1d22")
    );
    const dark = document.documentElement.dataset.theme === "dark";
    shadow.uniforms.uOpacity.value = dark ? 0.55 : 0.16;
    shadow.uniforms.uCaustic.value.set(
      tokenColor("--color-glass-key", "#ffffff")
    );
    shadow.uniforms.uGlow.value = dark ? 0.85 : 0.75;
  };

  /* The current form, the one arriving, and how far along the morph is. */
  let form: Form = indexForm;
  let morph = 1;
  let target = { nC: 1.61503, nd: 1.62004, nF: 1.63208 };
  let base: Pose = restPose(sceneStore.getState().route, form.twist);

  /** Starts a re-form to `next`, baking any morph in flight into `from` first. */
  function reform(next: Form) {
    if (sameForm(next, form)) return;
    const t = morph < 1 ? easeInOut(morph) : 1;
    blendInto(fromPositions, toPositions, t);
    blendInto(fromNormals, toNormals, t);
    writeForm(next, grid, index, toPositions, toNormals);
    fromPosition.needsUpdate = true;
    fromNormal.needsUpdate = true;
    toPosition.needsUpdate = true;
    toNormal.needsUpdate = true;
    form = next;
    base = restPose(sceneStore.getState().route, form.twist);
    morph = motionOn() ? 0 : 1;
    glass.uniforms.uMorph.value = motionOn() ? 0 : 1;
    kick();
  }

  /** Lands a finished morph: `to` becomes `from`, so the next one starts clean. */
  function land() {
    fromPositions.set(toPositions);
    fromNormals.set(toNormals);
    fromPosition.needsUpdate = true;
    fromNormal.needsUpdate = true;
    glass.uniforms.uMorph.value = 0;
  }

  /* The bench this world is drawn into, and its plate, rebound on navigation. */
  let host: HTMLElement | null = null;
  let plateEl: HTMLElement | null = null;
  let dirty = true;
  const markDirty = () => {
    dirty = true;
    kick();
  };
  const observer = new MutationObserver(markDirty);
  const resize = new ResizeObserver(markDirty);

  function bind(next: HTMLElement) {
    host = next;
    observer.disconnect();
    resize.disconnect();
    plateEl =
      next
        .closest("[data-scene-slot]")
        ?.querySelector<HTMLElement>("[data-lens-plate]") ?? null;
    if (plateEl) {
      observer.observe(plateEl, {
        attributes: true,
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
    resize.observe(next);
    markDirty();
  }

  /** Re-photographs the plate and takes up its form, glass, stretch and title box. */
  function refresh() {
    if (!host) return;
    if (!plate.draw(host, plateEl, PLATE_SCALE[tier], ground)) return;
    dirty = false;
    reform(parseForm(plateEl?.dataset.plateForm));
    target = parseGlass(plateEl?.dataset.plateGlass);
    goalStretch = parseStretch(plateEl?.dataset.plateStretch);
    glass.uniforms.uKind.value = parseKind(plateEl?.dataset.plateKind);
    // The first plate is taken as it stands: the poster already shows the
    // glass at this stretch, and easing out to it from round cost seconds
    // of slow frames on a weak GPU before the scene could sleep. Later
    // plates (a hovered slide) still ease.
    if (!motionOn() || !stretchSet) stretch = goalStretch;
    stretchSet = true;
    if (!plate.titleBox(host, plateEl, TEXT_PAD, glass.uniforms.uText.value)) {
      glass.uniforms.uText.value.set(2, 2, -2, -2);
    }
    const rect = host.getBoundingClientRect();
    // The glass's home is the middle of the matter under it, which a bench
    // may set off its centre (the home page lifts it clear of the tray).
    const field = plateEl?.querySelector<HTMLElement>(".plate-matter");
    const f = field?.getBoundingClientRect();
    homeX = f ? f.left + f.width / 2 - (rect.left + rect.width / 2) : 0;
    homeY = f ? f.top + f.height / 2 - (rect.top + rect.height / 2) : 0;
    glass.uniforms.uTextFade.value.set(
      TEXT_FADE / Math.max(1, rect.width),
      TEXT_FADE / Math.max(1, rect.height)
    );
    kick();
  }

  /* Where the glass sits on the bench, in CSS px from its centre: its home, plus a hand's drag. */
  let homeX = 0;
  let homeY = 0;
  const at = { x: 0, y: 0 };
  /** Each axis as it settles, with the speed the hand left it. */
  const sx = { x: 0, v: 0 };
  const sy = { x: 0, v: 0 };
  let placed = false;

  /* The glass's sideways stretch: a long title gets a bar of glass. */
  let stretch = 1;
  let goalStretch = 1;
  let stretchSet = false;

  const goal: Pose = { yaw: 0, pitch: 0, roll: 0 };
  const now: Pose = { ...base };
  const lean = { x: 0, y: 0 };

  function frame(
    camera: PerspectiveCamera,
    slot: Slot,
    width: number,
    height: number,
    delta: number
  ) {
    const dt = Math.min(delta, 1 / 20);
    if (slot && slot.current !== host) bind(slot.current);
    if (dirty) refresh();
    let busy = false;

    if (morph < 1) {
      morph = Math.min(1, morph + dt / MORPH_S);
      glass.uniforms.uMorph.value = easeInOut(morph);
      if (morph >= 1) land();
      busy = true;
    }

    // Behind an open dialog's blurred backdrop every frame costs the blur
    // too, and nobody is watching the glass: whatever is easing lands at
    // once, so the scene sleeps in a frame instead of easing for seconds.
    const moving = motionOn() && !dialogOpen();
    const nextStretch = moving
      ? approach(stretch, goalStretch, 0.12, dt)
      : goalStretch;
    if (nextStretch !== goalStretch) busy = true;
    stretch = nextStretch;
    lens.scale.x = stretch;
    shade.scale.x = stretch;
    const ior = glass.uniforms.uIor.value;
    const nC = moving ? approach(ior.x, target.nC, 0.08, dt) : target.nC;
    const nd = moving ? approach(ior.y, target.nd, 0.08, dt) : target.nd;
    const nF = moving ? approach(ior.z, target.nF, 0.08, dt) : target.nF;
    busy = busy || nC !== target.nC || nd !== target.nd || nF !== target.nF;
    ior.set(nC, nd, nF);
    glass.uniforms.uStrength.value =
      0.3 * (1 + breath(morph < 1 ? morph : 1) * 0.9);
    shadow.uniforms.uFocus.value = nd;

    const px = input.inside ? input.px : 0;
    const py = input.inside ? input.py : 0;
    lean.x = moving ? approach(lean.x, px, 0.06, dt) : px;
    lean.y = moving ? approach(lean.y, py, 0.06, dt) : py;
    aim(base, sceneStore.getState().progress, lean.x, lean.y, goal);
    for (const key of AXES) {
      const next = moving ? approach(now[key], goal[key], 0.09, dt) : goal[key];
      if (next !== now[key]) busy = true;
      now[key] = next;
    }
    busy = busy || lean.x !== px || lean.y !== py;
    pivot.rotation.set(now.pitch, now.yaw, now.roll);

    // Carried by hand, or settling home: CSS px to glass radii, the glass
    // spanning GLASS_SHARE of the bench's shorter side.
    const goalX = homeX + hold.x;
    const goalY = homeY + hold.y;
    const glideOn = moving && placed && dt > 0;
    if (!glideOn) {
      at.x = goalX;
      at.y = goalY;
      sx.v = 0;
      sy.v = 0;
    } else if (hold.held) {
      // In hand it follows closely; how fast it went is kept for the throw.
      const x = glide(at.x, goalX, HELD_RATE, dt);
      const y = glide(at.y, goalY, HELD_RATE, dt);
      const cap = (v: number) => Math.max(-THROW_MAX, Math.min(THROW_MAX, v));
      sx.v = cap((x - at.x) / dt);
      sy.v = cap((y - at.y) / dt);
      at.x = x;
      at.y = y;
    } else {
      // Let go, it carries on a little, stops softly past home and returns.
      sx.x = at.x;
      sy.x = at.y;
      settleStep(sx, goalX, dt);
      settleStep(sy, goalY, dt);
      at.x = sx.x;
      at.y = sy.x;
    }
    placed = true;
    busy = busy || at.x !== goalX || at.y !== goalY || sx.v !== 0 || sy.v !== 0;
    const unit = (GLASS_SHARE * Math.min(width, height)) / 2;
    root.position.set(at.x / unit, -at.y / unit, 0);
    // Carried a fifth of its radius or more, the title bends like the rest.
    const carried = Math.hypot(at.x - homeX, at.y - homeY) / unit;
    glass.uniforms.uCarry.value = Math.min(
      1,
      Math.max(0, (carried - 0.04) / 0.16)
    );

    const aspect = width / Math.max(1, height);
    const distance =
      cameraDistance(GLASS_SHARE, GLASS_FOV) / Math.min(1, aspect);
    camera.fov = GLASS_FOV;
    camera.aspect = aspect;
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    settle(busy);
  }

  /** Binds the theme, the store and font loading; returns the unbind. */
  function start() {
    const offTheme = watchTheme(() => {
      colours();
      markDirty();
    });
    const offStore = sceneStore.subscribe((state, prev) => {
      if (state.route !== prev.route) {
        base = restPose(state.route, form.twist);
        kick();
      }
      if (state.tier !== prev.tier && state.tier > 0) {
        setSpectral(glass.material, state.tier === 2);
        kick();
      }
    });
    const fonts = document.fonts;
    let live = true;
    fonts.addEventListener("loadingdone", markDirty);
    void fonts.ready.then(() => {
      if (live) markDirty();
    });
    const offHold = onHold(kick);
    colours();
    markDirty();
    return () => {
      live = false;
      offHold();
      offTheme();
      offStore();
      fonts.removeEventListener("loadingdone", markDirty);
      observer.disconnect();
      resize.disconnect();
      host = null;
      plateEl = null;
    };
  }

  return {
    root,
    frame,
    start,
    /** Frees the GPU copies; three uploads them again if the world is used after. */
    dispose() {
      geometry.dispose();
      glass.material.dispose();
      shadowGeometry.dispose();
      shadow.material.dispose();
      plate.dispose();
    },
  };
}

/** One piece of glass over the bench, turned by scroll and leaning to the pointer. */
export function World() {
  const slot = useSceneSlot();
  const [w] = React.useState(() =>
    createWorld(sceneStore.getState().tier === 2 ? 2 : 1)
  );
  React.useEffect(() => {
    const stop = w.start();
    return () => {
      stop();
      w.dispose();
    };
  }, [w]);
  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      w.frame(state.camera, slot, state.size.width, state.size.height, delta);
    }
  });
  return (
    <>
      <primitive object={w.root} />
      <SceneMonitor />
    </>
  );
}
