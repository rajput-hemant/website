import {
  deckStore,
  LEAD_IN,
  PLAY_LIMIT,
  setPlaying,
  SPIN_MS,
} from "@/flavors/runout/lib/deck";
import { RECORD, stylusDepth, type Side } from "@/flavors/runout/lib/release";
import {
  armYaw,
  bandCodeOf,
  CAMERA,
  DECK,
  decodeBoard,
  LIGHT_PIVOT,
  releaseItem,
  releaseKeyOf,
  STAGE,
  type StageBoard,
} from "@/flavors/runout/lib/stage";
import {
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
  type PerspectiveCamera,
} from "three";

import { input, sceneStore } from "@/lib/scene/store";

import { recordMaterial, sleeveMaterial } from "./materials";
import { evict, press, type Pressed } from "./press";

/** The slow turn under the light, radians a second (about five turns a minute). */
const TURN = 0.55;
/** How long the record keeps turning after it slides out, in seconds. */
const REVEAL_TURN = 2.5;
/** A hovered release must hold this long before the record changes, so a sweep across rows does not churn. */
const SELECT_DELAY = 0.16;
/** Pointer over the stage turns the record for this long after it last moved, in ms. */
const HOVER_TURN_MS = 4000;
/** The light's elevation: low, so its reflection is one thin streak. */
const LIGHT_ELEVATION = 0.34;
const FLIP_SECONDS = 1.3;
const TAU = Math.PI * 2;
/**
 * How hard the turn brakes as it comes to rest, radians a second squared:
 * from the slow turn to still in about 1.2 s, wherever the label is, as a
 * record on a platter that is switched off.
 */
const BRAKE = 0.45;
/**
 * Turning over tips the record away until it is edge-on to the camera,
 * swaps the side there (where neither face shows), then brings the other
 * face up through upright and down: one half turn, in place on the
 * platter, never out past the frame.
 */
const EDGE_ON = Math.PI / 2 - (CAMERA.tilt * Math.PI) / 180;
const DEG = Math.PI / 180;
const TILT_TAN = Math.tan(CAMERA.tilt * DEG);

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
 * The turntable stage, seen across the table at a raking angle: a sleeve
 * lying over the edge of a platter, the record that slides out of it onto
 * the platter, a tonearm whose stylus finds the band being read, and their
 * soft shadows. Everything is built once; a frame only writes numbers into
 * existing objects.
 */
export function createRig(options: {
  motion: () => boolean;
  sounds: Sounds;
  onRedraw: () => void;
}): Rig {
  const { sleeve: sleeveBox, record: recordSpec } = STAGE;
  const R = recordSpec.r;
  const root = new Group();

  const { platterTop, platterR, recordThickness: thick, arm } = DECK;
  const lit = (color: number, shininess: number, specular = 0x555555) =>
    new MeshPhongMaterial({ color, shininess, specular });

  // A low key light from the pivot's side, and enough fill to read the forms.
  const ambient = new AmbientLight(0xffffff, 1.1);
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(LIGHT_PIVOT.x + 1.2, 1.4, LIGHT_PIVOT.z - 0.4);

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
  roundShadow.scale.set(platterR * 2 * 1.26, 1, platterR * 2 * 1.26);
  roundShadow.position.set(STAGE.outX + 0.03, 0.001, 0.045);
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
    sleeveBox.x + sleeveBox.size / 2 + 0.03,
    0.001,
    sleeveBox.z + sleeveBox.size / 2 + 0.05
  );
  squareShadow.renderOrder = 0;

  // The platter: a turned metal drum with a rubber mat, fixed where the record plays.
  const platterSide = new CylinderGeometry(
    platterR,
    platterR * 0.985,
    platterTop,
    128,
    1,
    true
  );
  const platterSideMaterial = lit(0x3b3b3a, 70, 0x9a9a9a);
  const platterSideMesh = new Mesh(platterSide, platterSideMaterial);
  platterSideMesh.position.set(STAGE.outX, platterTop / 2, 0);
  const mat = new CircleGeometry(platterR, 128);
  mat.rotateX(-Math.PI / 2);
  const matMaterial = new MeshBasicMaterial({ color: 0x151515 });
  const matMesh = new Mesh(mat, matMaterial);
  matMesh.position.set(STAGE.outX, platterTop, 0);
  // Its turned rim catches the light all the way round.
  const rim = new RingGeometry(platterR * 0.992, platterR, 128);
  rim.rotateX(-Math.PI / 2);
  const rimMaterial = new MeshBasicMaterial({ color: 0x8d8b86 });
  const rimMesh = new Mesh(rim, rimMaterial);
  rimMesh.position.set(STAGE.outX, platterTop + 0.0004, 0);

  // The record: a flip group (turn over), a spin group (the slow turn), the disc and its edge.
  const flipGroup = new Group();
  const spin = new Group();
  spin.name = "spin";
  const disc = new CircleGeometry(R, 160);
  const record = recordMaterial(R);
  const discMesh = new Mesh(disc, record.material);
  discMesh.rotation.x = -Math.PI / 2;
  discMesh.position.y = thick / 2;
  discMesh.renderOrder = 1;
  spin.add(discMesh);
  const edge = new CylinderGeometry(R, R, thick, 160, 1, true);
  const edgeMaterial = lit(0x0b0b0b, 40, 0x3a3a3a);
  const edgeMesh = new Mesh(edge, edgeMaterial);
  flipGroup.add(spin, edgeMesh);

  // The sleeve: card with a little thickness, lying over the platter's edge.
  const sleeveTop = platterTop + thick + 0.006;
  const sleeve = sleeveMaterial();
  const sleeveMesh = new Mesh(plane, sleeve.material);
  sleeveMesh.scale.set(sleeveBox.size, 1, sleeveBox.size);
  sleeveMesh.position.set(
    sleeveBox.x + sleeveBox.size / 2,
    sleeveTop,
    sleeveBox.z + sleeveBox.size / 2
  );
  sleeveMesh.renderOrder = 2;
  const card = new BoxGeometry(sleeveBox.size, 0.006, sleeveBox.size);
  const cardMaterial = lit(0xd6d2c9, 8, 0x111111);
  const cardMesh = new Mesh(card, cardMaterial);
  cardMesh.position.set(
    sleeveBox.x + sleeveBox.size / 2,
    sleeveTop - 0.0035,
    sleeveBox.z + sleeveBox.size / 2
  );

  // The tonearm: a plinth and bearing at the pivot, then the arm (tube,
  // counterweight, headshell) on a group that yaws and lifts.
  const plinth = new CylinderGeometry(0.05, 0.056, platterTop, 48);
  const bearing = new CylinderGeometry(
    0.026,
    0.03,
    arm.height - platterTop,
    32
  );
  const armDark = lit(0x232323, 50, 0x777777);
  const armMetal = lit(0xc9c5bd, 90, 0xffffff);
  const plinthMesh = new Mesh(plinth, armDark);
  plinthMesh.position.set(LIGHT_PIVOT.x, platterTop / 2, LIGHT_PIVOT.z);
  const bearingMesh = new Mesh(bearing, armMetal);
  bearingMesh.position.set(
    LIGHT_PIVOT.x,
    platterTop + (arm.height - platterTop) / 2,
    LIGHT_PIVOT.z
  );
  const tube = new CylinderGeometry(0.0062, 0.0062, arm.length * 0.92, 16);
  tube.rotateZ(-Math.PI / 2);
  tube.translate(arm.length * 0.46, 0, 0);
  const weight = new CylinderGeometry(0.024, 0.024, 0.05, 32);
  weight.rotateZ(Math.PI / 2);
  weight.translate(-0.06, 0, 0);
  const shell = new BoxGeometry(0.07, 0.007, 0.034);
  shell.translate(arm.length - 0.02, -0.002, 0);
  const cartridge = new BoxGeometry(0.026, 0.016, 0.02);
  cartridge.translate(arm.length - 0.012, -0.012, 0);
  const armGroup = new Group();
  armGroup.add(
    new Mesh(tube, armMetal),
    new Mesh(weight, armDark),
    new Mesh(shell, armMetal),
    new Mesh(cartridge, armDark)
  );
  armGroup.position.set(LIGHT_PIVOT.x, arm.height, LIGHT_PIVOT.z);

  root.add(
    ambient,
    key,
    squareShadow,
    roundShadow,
    platterSideMesh,
    matMesh,
    rimMesh,
    flipGroup,
    cardMesh,
    sleeveMesh,
    plinthMesh,
    bearingMesh,
    armGroup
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
    turnUntil = time + (options.motion() ? REVEAL_TURN : 0);
    tidy();
  };

  /**
   * The raking camera: looking at the framed box's centre from above the
   * near edge, at the still's tilt, from a distance that matches the
   * still's scale (see `stageTilt`), so the poster and the scene agree.
   */
  const fit = (camera: PerspectiveCamera) => {
    if (camera.aspect === fitAspect) return;
    fitAspect = camera.aspect;
    const { box } = STAGE;
    const half = Math.tan((CAMERA.fov * Math.PI) / 360);
    const d = box.h / 2 / half / CAMERA.scale;
    const cx = box.x + box.w / 2;
    const cz = box.z + box.h / 2;
    const tilt = CAMERA.tilt * DEG;
    camera.fov = CAMERA.fov;
    camera.near = Math.max(0.05, d - 2);
    camera.far = d + 2;
    camera.up.set(0, 1, 0);
    camera.position.set(cx, d * Math.cos(tilt), cz + d * Math.sin(tilt));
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
      } else {
        // Nothing to press (a malformed board): keep what is shown, so the rig can rest.
        want = shown;
      }
      retracting = false;
      slideTarget = 1;
      turnUntil = time + REVEAL_TURN;
      options.sounds.slide();
    }

    // Turning over: in place, lifted clear of the platter as it tips.
    if (deck.side !== side && flipT < 0 && !retracting && slide > 0.98) {
      if (motion) {
        flipT = 0;
        flipSwapped = false;
      } else {
        side = deck.side;
        if (shownPressed) applyRelease(shownPressed, side);
      }
    }
    let lift = 0;
    let toward = 0;
    let flipAngle = 0;
    if (flipT >= 0) {
      flipT += dt / FLIP_SECONDS;
      const p = Math.min(1, flipT);
      const turned = smooth(0.04, 0.96, p) * Math.PI;
      if (!flipSwapped && turned >= EDGE_ON) {
        flipSwapped = true;
        side = deck.side;
        if (shownPressed) applyRelease(shownPressed, side);
      }
      flipAngle = turned < EDGE_ON ? -turned : Math.PI - turned;
      // Lifted so the low edge never dips into the platter (and clear of
      // the sleeve from the start), and drawn towards the reader by as
      // much as the lift raises it on screen, so its middle holds still
      // in the frame and the upright record never leaves it.
      const tip = Math.abs(Math.sin(flipAngle));
      lift = R * tip + 0.03 * smooth(0, 0.08, p) * (1 - smooth(0.92, 1, p));
      toward = R * TILT_TAN * tip * 0.85;
      if (flipT >= 1) {
        flipT = -1;
        flipAngle = 0;
        lift = 0;
        toward = 0;
        turnUntil = time + REVEAL_TURN / 2;
      }
    }

    // Slide.
    slide = motion
      ? approach(slide, slideTarget, slideTarget > slide ? 4.2 : 7.5, dt)
      : slideTarget;
    if (Math.abs(slide - slideTarget) < 5e-4) slide = slideTarget;
    const x = STAGE.inX + (STAGE.outX - STAGE.inX) * slide;
    flipGroup.position.set(x, platterTop + thick / 2 + lift, toward);
    flipGroup.rotation.x = flipAngle;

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
      // Brake to rest where it is: a constant brake, so the whole coast is
      // about a second and the clock sleeps soon after any turn.
      omega = Math.max(0, omega - BRAKE * dt);
      angle = (angle - omega * dt) % TAU;
    }
    spin.rotation.y = angle;

    // A small lean towards the pointer while over the stage.
    const leanX = motion && input.inside ? -input.py * 0.05 : 0;
    const leanZ = motion && input.inside ? input.px * 0.05 : 0;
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
    // The stylus: on the band of the track being read, else at the
    // run-out; parked off the edge while the record is out of reach.
    let reachTarget = R * (RECORD.programInner + 0.02);
    const needleBand =
      deck.needle && shownPressed && flipT < 0
        ? shownPressed.codes[side].indexOf(deck.needle)
        : -1;
    if (needleBand >= 0 && shownPressed) {
      const bands = shownPressed.bands[side];
      const inner = bands[needleBand * 4] ?? RECORD.programInner;
      const outer = bands[needleBand * 4 + 1] ?? RECORD.programOuter;
      reachTarget = R * (outer - (outer - inner) * stylusDepth(deck.at));
    } else if (playing && shownPressed && shownPressed.count[side] > 0) {
      // Play with no track set: the stylus is set down in the lead-in.
      const bands = shownPressed.bands[side];
      const inner = bands[0] ?? RECORD.programInner;
      const outer = bands[1] ?? RECORD.programOuter;
      reachTarget = R * (outer - (outer - inner) * LEAD_IN);
    }
    if (slide < 0.98 || flipT >= 0) reachTarget = platterR * 1.12;
    armR = motion ? approach(armR, reachTarget, 5, dt) : reachTarget;
    if (Math.abs(armR - reachTarget) < 2e-4) armR = reachTarget;
    // Lifted while it travels; set down when it arrives.
    const lifted = Math.min(1, Math.abs(armR - reachTarget) * 40);
    armGroup.rotation.y = -armYaw(armR);
    armGroup.position.y = arm.height + lifted * 0.022;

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
    armMetal.color.setStyle(light);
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
    for (const geometry of [
      plane,
      disc,
      edge,
      platterSide,
      mat,
      rim,
      card,
      plinth,
      bearing,
      tube,
      weight,
      shell,
      cartridge,
    ]) {
      geometry.dispose();
    }
    for (const material of [
      roundShadow.material,
      squareShadow.material,
      record.material,
      sleeve.material,
      edgeMaterial,
      platterSideMaterial,
      matMaterial,
      rimMaterial,
      cardMaterial,
      armDark,
      armMetal,
    ]) {
      material.dispose();
    }
    roundShadowTex.dispose();
    squareShadowTex.dispose();
    key.dispose();
    ambient.dispose();
    root.clear();
  };

  return { root, frame, paint, repress, dispose };
}
