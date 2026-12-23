import {
  deckStore,
  PLAY_LIMIT,
  setPlaying,
  SPIN_MS,
} from "@/flavors/runout/lib/deck";
import { RECORD, type Side } from "@/flavors/runout/lib/release";
import {
  bandCodeOf,
  decodeBoard,
  LIGHT_PIVOT,
  releaseItem,
  releaseKeyOf,
  STAGE,
  type StageBoard,
} from "@/flavors/runout/lib/stage";
import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type PerspectiveCamera,
} from "three";

import { input, sceneStore } from "@/lib/scene/store";

import { recordMaterial, sleeveMaterial } from "./materials";
import { evict, press, type Pressed } from "./press";

/** The slow turn under the light, radians a second (about five turns a minute). */
const TURN = 0.55;
/** How long the record keeps turning after it slides out, in seconds. */
const REVEAL_TURN = 3;
/** A hovered release must hold this long before the record changes, so a sweep across rows does not churn. */
const SELECT_DELAY = 0.16;
/** Pointer over the stage turns the record for this long after it last moved, in ms. */
const HOVER_TURN_MS = 4000;
/** The light's elevation: low, so its reflection is one thin streak. */
const LIGHT_ELEVATION = 0.34;
const FLIP_SECONDS = 1.15;
const TAU = Math.PI * 2;
/** How hard the turn brakes as it comes to rest, radians a second squared. */
const BRAKE = 0.32;
const FOV = 14;

const approach = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt);

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function shadowTexture(round: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.filter = "blur(14px)";
    ctx.fillStyle = "rgb(0 0 0 / 0.5)";
    ctx.beginPath();
    if (round) ctx.arc(128, 128, 104, 0, Math.PI * 2);
    else ctx.rect(22, 22, 212, 212);
    ctx.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export type Sounds = {
  slide: () => void;
  needle: () => void;
  surface: (on: boolean) => void;
};

export type Rig = {
  root: Group;
  /** Advances one frame; returns whether anything still moves. */
  frame: (dt: number, camera: PerspectiveCamera) => boolean;
  /** Re-reads the accent and the light from the page's tokens. */
  paint: (accent: string, light: string) => void;
  /** Presses the shown release again, e.g. after a tier change freed the textures. */
  repress: () => void;
  dispose: () => void;
};

/**
 * The turntable stage: a sleeve, the record that slides out of it, their
 * soft shadows and the reading light. Everything is built once; a frame
 * only writes numbers into existing objects.
 */
export function createRig(options: {
  motion: () => boolean;
  sounds: Sounds;
  onRedraw: () => void;
}): Rig {
  const { sleeve: sleeveBox, record: recordSpec } = STAGE;
  const R = recordSpec.r;
  const root = new Group();

  // Shadows on the (transparent) table.
  const plane = new PlaneGeometry(1, 1);
  plane.rotateX(-Math.PI / 2);
  const roundShadowTex = shadowTexture(true);
  const squareShadowTex = shadowTexture(false);
  const roundShadow = new Mesh(
    plane,
    new MeshBasicMaterial({
      map: roundShadowTex,
      transparent: true,
      depthWrite: false,
      color: 0x000000,
      opacity: 0.7,
    })
  );
  roundShadow.scale.set(R * 2 * 1.22, 1, R * 2 * 1.22);
  roundShadow.renderOrder = 0;
  const squareShadow = new Mesh(
    plane,
    new MeshBasicMaterial({
      map: squareShadowTex,
      transparent: true,
      depthWrite: false,
      color: 0x000000,
      opacity: 0.6,
    })
  );
  squareShadow.scale.set(sleeveBox.size * 1.2, 1, sleeveBox.size * 1.2);
  squareShadow.position.set(
    sleeveBox.x + sleeveBox.size / 2 + 0.012,
    -0.002,
    sleeveBox.z + sleeveBox.size / 2 + 0.018
  );
  squareShadow.renderOrder = 0;

  // The record: a flip group (turn over), a spin group (the slow turn), the disc.
  const flipGroup = new Group();
  const spin = new Group();
  spin.name = "spin";
  const disc = new CircleGeometry(R, 160);
  const record = recordMaterial(R);
  const discMesh = new Mesh(disc, record.material);
  discMesh.rotation.x = -Math.PI / 2;
  discMesh.renderOrder = 1;
  spin.add(discMesh);
  flipGroup.add(spin);

  // The sleeve's front, above the record so the record slides out from under it.
  const sleeve = sleeveMaterial();
  const sleeveMesh = new Mesh(plane, sleeve.material);
  sleeveMesh.scale.set(sleeveBox.size, 1, sleeveBox.size);
  sleeveMesh.position.set(
    sleeveBox.x + sleeveBox.size / 2,
    0.03,
    sleeveBox.z + sleeveBox.size / 2
  );
  sleeveMesh.renderOrder = 2;

  // The reading light: a fine filament from the pivot towards the run-out, and its tip.
  const lightMaterial = new MeshBasicMaterial({
    color: 0xd9d6cf,
    transparent: true,
    depthWrite: false,
  });
  const beam = new BoxGeometry(1, 0.002, 0.0044);
  const beamMesh = new Mesh(beam, lightMaterial);
  beamMesh.renderOrder = 3;
  const tipGeometry = new CircleGeometry(0.005, 24);
  tipGeometry.rotateX(-Math.PI / 2);
  const tipMaterial = new MeshBasicMaterial({
    color: 0xf4f1ea,
    transparent: true,
    depthWrite: false,
  });
  const tip = new Mesh(tipGeometry, tipMaterial);
  tip.renderOrder = 3;
  // The light's pivot: a small fixed disc where the filament starts.
  const pivotGeometry = new CircleGeometry(0.011, 32);
  pivotGeometry.rotateX(-Math.PI / 2);
  const pivotMaterial = new MeshBasicMaterial({ color: 0xf4f1ea });
  const pivot = new Mesh(pivotGeometry, pivotMaterial);
  pivot.position.set(LIGHT_PIVOT.x, 0.06, LIGHT_PIVOT.z);
  pivot.renderOrder = 3;

  root.add(
    squareShadow,
    roundShadow,
    flipGroup,
    sleeveMesh,
    beamMesh,
    tip,
    pivot
  );

  // State, all numbers.
  let boardText: string | null = null;
  let board: StageBoard | null = null;
  let shown = -1;
  let shownPressed: Pressed | null = null;
  let want = -1;
  let wantAt = 0;
  let retracting = false;
  let slide = 1;
  let slideTarget = 1;
  let fade = 1;
  let side: Side = "A";
  let flipT = -1;
  let flipSwapped = false;
  let omega = 0;
  let angle = 0;
  let time = 0;
  let turnUntil = 0;
  let playing = false;
  let playStart = 0;
  let tiltX = 0;
  let tiltZ = 0;
  let lastHovered: string | null = null;
  let hoverCode: string | null = null;
  let hiDirty = true;
  /** Where the needle is, as a radius on the record, and where it is going. */
  let armR = R * (RECORD.programInner + 0.02);
  let activeFor: Pressed | null = null;
  let fitAspect = 0;

  const applyRelease = (entry: Pressed, faceSide: Side) => {
    const u = record.u;
    u.uBands.value.set(entry.bands[faceSide]);
    u.uCount.value = entry.count[faceSide];
    u.uLabel.value = entry.label;
    u.uSide.value = faceSide === "A" ? 0 : 1;
    hiDirty = true;
  };

  const pressAt = (index: number): Pressed | null => {
    const spec = board?.releases[index];
    return spec ? press(spec, options.onRedraw) : null;
  };

  /** Shows a release at once: first paint, a new page, or motion off. */
  const showNow = (index: number) => {
    const entry = pressAt(index);
    if (!entry) return;
    shown = index;
    want = index;
    shownPressed = entry;
    sleeve.u.uFrom.value = entry.sleeve;
    sleeve.u.uTo.value = entry.sleeve;
    sleeve.u.uMix.value = 1;
    fade = 1;
    applyRelease(entry, side);
  };

  const keepSet = new Set<string>();
  const tidy = () => {
    keepSet.clear();
    if (shownPressed) keepSet.add(shownPressed.key);
    evict(keepSet);
  };

  const routeOf = () => sceneStore.getState().route;

  const readBoard = () => {
    const text = sceneStore.getState().board;
    if (text === boardText) return;
    boardText = text;
    board = decodeBoard(text);
    retracting = false;
    if (!board) return;
    const deck = deckStore.getState();
    side = deck.side;
    flipT = -1;
    showNow(board.current);
    // A release page opens with the record sliding out of its sleeve.
    slide = options.motion() && routeOf() === "project" ? 0 : 1;
    slideTarget = 1;
    // A fresh page: a few turns to show it is a record, then rest.
    turnUntil = time + (options.motion() ? 4 : 0);
    tidy();
  };

  const fit = (camera: PerspectiveCamera) => {
    if (camera.aspect === fitAspect) return;
    fitAspect = camera.aspect;
    const { box } = STAGE;
    const half = Math.tan((FOV * Math.PI) / 360);
    const d = Math.max(box.h / 2, box.w / 2 / camera.aspect) / half;
    const cx = box.x + box.w / 2;
    const cz = box.z + box.h / 2;
    camera.fov = FOV;
    camera.near = Math.max(0.05, d - 2);
    camera.far = d + 2;
    camera.up.set(0, 0, -1);
    camera.position.set(cx, d, cz);
    camera.lookAt(cx, 0, cz);
    camera.updateProjectionMatrix();
  };

  const frame = (rawDt: number, camera: PerspectiveCamera) => {
    const dt = Math.min(rawDt, 1 / 20);
    time += dt;
    fit(camera);
    readBoard();
    if (!board) {
      root.visible = false;
      return false;
    }
    root.visible = true;
    const motion = options.motion();
    const state = sceneStore.getState();
    const deck = deckStore.getState();

    // Which release: a hovered row picks one; otherwise the last pick stays.
    if (state.hovered !== lastHovered) {
      lastHovered = state.hovered;
      hoverCode = bandCodeOf(lastHovered);
      hiDirty = true;
      const key = releaseKeyOf(lastHovered);
      const { releases } = board;
      for (let i = 0; key && i < releases.length; i++) {
        if (releases[i]?.key !== key || i === want) continue;
        want = i;
        wantAt = time;
      }
    }
    if (
      want !== shown &&
      !retracting &&
      flipT < 0 &&
      time - wantAt >= SELECT_DELAY
    ) {
      if (motion) {
        retracting = true;
        slideTarget = 0;
      } else {
        showNow(want);
        tidy();
      }
    }
    if (retracting && slide < 0.02) {
      const from = shownPressed;
      const entry = pressAt(want);
      if (entry) {
        shown = want;
        shownPressed = entry;
        sleeve.u.uFrom.value = from?.sleeve ?? entry.sleeve;
        sleeve.u.uTo.value = entry.sleeve;
        fade = 0;
        side = "A";
        if (deck.side !== "A") deckStore.setState({ side: "A" });
        applyRelease(entry, side);
        tidy();
      }
      retracting = false;
      slideTarget = 1;
      turnUntil = time + REVEAL_TURN;
      options.sounds.slide();
    }

    // Turning over: out past the sleeve, up, over, back.
    if (deck.side !== side && flipT < 0 && !retracting && slide > 0.98) {
      if (motion) {
        flipT = 0;
        flipSwapped = false;
      } else {
        side = deck.side;
        if (shownPressed) applyRelease(shownPressed, side);
      }
    }
    let flipX = 0;
    let lift = 0;
    let flipAngle = 0;
    if (flipT >= 0) {
      flipT += dt / FLIP_SECONDS;
      const p = Math.min(1, flipT);
      const out = smooth(0, 0.25, p) - smooth(0.75, 1, p);
      flipX = (STAGE.clearX - STAGE.outX) * out;
      lift = 0.16 * out;
      const over = smooth(0.25, 0.75, p);
      if (!flipSwapped && over >= 0.5) {
        flipSwapped = true;
        side = deck.side;
        if (shownPressed) applyRelease(shownPressed, side);
      }
      flipAngle = over < 0.5 ? over * Math.PI : (over - 1) * Math.PI;
      if (flipT >= 1) {
        flipT = -1;
        turnUntil = time + REVEAL_TURN / 2;
      }
    }

    // Slide.
    slide = motion
      ? approach(slide, slideTarget, slideTarget > slide ? 4.2 : 7.5, dt)
      : slideTarget;
    if (Math.abs(slide - slideTarget) < 5e-4) slide = slideTarget;
    const x = STAGE.inX + (STAGE.outX - STAGE.inX) * slide + flipX;
    flipGroup.position.set(x, 0.012 + lift, 0);
    flipGroup.rotation.z = flipAngle;

    // Sleeve crossfade.
    if (fade < 1) {
      fade = motion ? Math.min(1, fade + dt / 0.35) : 1;
      sleeve.u.uMix.value = fade;
    }

    // Play: the record turns until stopped or for at most PLAY_LIMIT seconds.
    if (deck.playing && !playing) {
      playing = true;
      playStart = time;
      options.sounds.needle();
      options.sounds.surface(true);
    } else if (!deck.playing && playing) {
      playing = false;
      options.sounds.surface(false);
    }
    if (playing && time - playStart > PLAY_LIMIT) setPlaying(false);

    const now = performance.now();
    const hovering = input.inside && now - input.movedAt < HOVER_TURN_MS;
    const reading = now - deck.spunAt < SPIN_MS;
    const turning =
      motion &&
      slide > 0.5 &&
      (time < turnUntil || playing || hovering || reading);
    if (turning) {
      omega = approach(omega, TURN, 1.6, dt);
      angle = (angle - omega * dt) % TAU;
    } else if (omega > 0) {
      // Coast to rest with the label upright, as the still draws it: at
      // the slow turn's speed, capped by a constant brake over what is
      // left of the turn, so it never overshoots or crawls.
      const left = ((angle % TAU) + TAU) % TAU;
      omega = Math.min(
        approach(omega, TURN, 1.6, dt),
        Math.sqrt(2 * BRAKE * left)
      );
      const step = omega * dt;
      if (step >= left || left < 1e-4) {
        angle = 0;
        omega = 0;
      } else {
        angle -= step;
      }
    }
    spin.rotation.y = angle;

    // A small lean towards the pointer while over the stage.
    const leanX = motion && input.inside ? -input.py * 0.035 : 0;
    const leanZ = motion && input.inside ? input.px * 0.035 : 0;
    tiltX = approach(tiltX, leanX, 6, dt);
    tiltZ = approach(tiltZ, leanZ, 6, dt);
    root.rotation.set(tiltX, 0, tiltZ);

    // The light reads along the line from the pivot to the record's centre.
    const dx = LIGHT_PIVOT.x - x;
    const dz = LIGHT_PIVOT.z;
    const len = Math.hypot(dx, dz) || 1;
    const ce = Math.cos(LIGHT_ELEVATION);
    record.u.uLightDir.value
      .set((dx / len) * ce, Math.sin(LIGHT_ELEVATION), (dz / len) * ce)
      .normalize();
    // The needle: on the band of the track being read, else at the run-out.
    let reachTarget = R * (RECORD.programInner + 0.02);
    const needleBand =
      deck.needle && shownPressed && flipT < 0
        ? shownPressed.codes[side].indexOf(deck.needle)
        : -1;
    if (needleBand >= 0 && shownPressed) {
      const bands = shownPressed.bands[side];
      const inner = bands[needleBand * 4] ?? RECORD.programInner;
      const outer = bands[needleBand * 4 + 1] ?? RECORD.programOuter;
      reachTarget = R * (inner + (outer - inner) * 0.7);
    }
    armR = motion ? approach(armR, reachTarget, 5, dt) : reachTarget;
    if (Math.abs(armR - reachTarget) < 2e-4) armR = reachTarget;
    // Lifted while it travels; set down when it arrives.
    const lifted = Math.min(1, Math.abs(armR - reachTarget) * 40);
    const reach = armR;
    const span = Math.max(0.01, len - reach);
    const ang = Math.atan2(-dz, -dx);
    beamMesh.scale.x = span;
    beamMesh.position.set(
      LIGHT_PIVOT.x + (Math.cos(ang) * span) / 2,
      0.06,
      LIGHT_PIVOT.z + (Math.sin(ang) * span) / 2
    );
    beamMesh.rotation.y = -ang;
    tip.position.set(
      LIGHT_PIVOT.x + Math.cos(ang) * span,
      0.061,
      LIGHT_PIVOT.z + Math.sin(ang) * span
    );
    const glow = 0.85 * slide;
    lightMaterial.opacity = glow;
    tipMaterial.opacity = slide;
    tip.scale.setScalar(1 + lifted * 0.8);

    roundShadow.position.set(
      x + 0.014 + lift * 0.4,
      -0.001,
      0.022 + lift * 0.3
    );
    roundShadow.material.opacity = 0.7 - lift * 2;

    // A personnel row lights its band on the side that is up.
    if (hiDirty) {
      hiDirty = false;
      record.u.uHi.value =
        hoverCode && shownPressed
          ? shownPressed.codes[side].indexOf(hoverCode)
          : -1;
    }

    if (shownPressed !== activeFor) {
      activeFor = shownPressed;
      sceneStore.setState({
        active: shownPressed ? releaseItem(shownPressed.key) : null,
      });
    }

    return (
      want !== shown ||
      retracting ||
      flipT >= 0 ||
      slide !== slideTarget ||
      fade < 1 ||
      omega > 0 ||
      armR !== reachTarget ||
      Math.abs(tiltX - leanX) > 1e-4 ||
      Math.abs(tiltZ - leanZ) > 1e-4
    );
  };

  const paint = (accent: string, light: string) => {
    record.u.uAccent.value.setStyle(accent);
    lightMaterial.color.setStyle(light);
    tipMaterial.color.setStyle(light);
    pivotMaterial.color.setStyle(light);
  };

  const repress = () => {
    if (!board || shown < 0) return;
    const entry = pressAt(shown);
    if (!entry) return;
    shownPressed = entry;
    sleeve.u.uFrom.value = entry.sleeve;
    sleeve.u.uTo.value = entry.sleeve;
    applyRelease(entry, side);
  };

  const dispose = () => {
    options.sounds.surface(false);
    plane.dispose();
    disc.dispose();
    beam.dispose();
    tipGeometry.dispose();
    pivotGeometry.dispose();
    roundShadowTex.dispose();
    squareShadowTex.dispose();
    roundShadow.material.dispose();
    squareShadow.material.dispose();
    record.material.dispose();
    sleeve.material.dispose();
    lightMaterial.dispose();
    tipMaterial.dispose();
    pivotMaterial.dispose();
    root.clear();
  };

  return { root, frame, paint, repress, dispose };
}
