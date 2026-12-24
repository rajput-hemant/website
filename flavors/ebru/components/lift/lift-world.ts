import { gridNormals, heldPoint, meniscus } from "@/flavors/ebru/lib/lift";
import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  EquirectangularReflectionMapping,
  ExtrudeGeometry,
  FrontSide,
  Group,
  HemisphereLight,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  Shape,
  SRGBColorSpace,
  Vector4,
  type BufferGeometry,
  type WebGLRenderer,
} from "three";

import { tokenColor } from "@/lib/scene/colors";

/** The tray's inside, metres: a little wider than deep, as a marbler's is. */
const TRAY_W = 1.34;
const TRAY_D = 1.0;
const WALL = 0.06;
const WALL_H = 0.11;
/** The size stands this high in the tray, and climbs each wall so far. */
const SIZE_Y = 0.08;
const CLIMB = 0.01;
const CLIMB_WIDTH = 0.03;
/** The sheet: square, as the book keeps it. */
const SHEET = 0.86;
/** The sheet's grid: columns across, rows from the far edge to the near. */
const GRID = 40;
/** The sheet lies a little toward the reader, so its wet edge is mid-tray once lifted. */
const SHEET_Z = 0.06;

/**
 * The face's mip chain, halved in 2D down to one pixel. A canvas scales
 * in sRGB, as the plate on the page is scaled, so a far level keeps the
 * sheet's colours apart; the GPU's own mipmaps average in linear light,
 * which lifts every fine dark vein toward grey and washes the face out
 * where it is small (a phone).
 */
export function mipChain(source: HTMLCanvasElement): HTMLCanvasElement[] {
  const levels = [source];
  let w = source.width;
  let h = source.height;
  let from = source;
  while (w > 1 || h > 1) {
    w = Math.max(1, w >> 1);
    h = Math.max(1, h >> 1);
    const prev = from;
    from = paint(w, h, (ctx) => {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(prev, 0, 0, w, h);
    });
    levels.push(from);
  }
  return levels;
}

/** A canvas, drawn once, for a texture made in code. */
function paint(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  return canvas;
}

/**
 * The room the size reflects: a warm workshop, the window at the upper
 * left (as on every page of the book) and a bright sky through it, so the
 * wet size and the wet sheet catch a sheen where a real one would.
 */
function roomCanvas() {
  return paint(256, 128, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, "#d9ccb4");
    sky.addColorStop(0.42, "#a8977c");
    sky.addColorStop(0.55, "#6e5c44");
    sky.addColorStop(1, "#2e2418");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 256, 128);
    // The windows along the bench, low and long, so the size seen from
    // the reader's place holds them as a soft sheen across its far half.
    const band = ctx.createLinearGradient(0, 44, 0, 76);
    band.addColorStop(0, "rgba(255,250,238,0)");
    band.addColorStop(0.35, "rgba(255,252,244,1)");
    band.addColorStop(0.7, "rgba(255,250,240,0.9)");
    band.addColorStop(1, "rgba(255,248,232,0)");
    ctx.fillStyle = band;
    ctx.fillRect(0, 44, 256, 32);
    // Their frames.
    ctx.fillStyle = "rgba(70,56,40,0.55)";
    for (let x = 40; x < 256; x += 64) ctx.fillRect(x, 44, 10, 32);
  });
}

/** Wood with a straight grain, light and dark by turns: the tray's walls. */
function woodCanvas() {
  return paint(256, 32, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 256, 32);
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let y = 0; y < 32; y += 1) {
      const shade = 0.8 + 0.2 * Math.sin(y * 0.9 + rand() * 0.8);
      ctx.fillStyle = `rgba(60,38,18,${(1 - shade) * 0.9})`;
      ctx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = `rgba(55,34,14,${0.08 + rand() * 0.12})`;
      ctx.lineWidth = 0.6 + rand();
      ctx.beginPath();
      const y = rand() * 32;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(80, y + rand() * 3 - 1.5, 170, y - rand() * 3, 256, y);
      ctx.stroke();
    }
  });
}

/** The rim's chamfer: how far its top edges are cut back, in and out. */
const CHAMFER = 0.012;
/** The tray's floor: the rim runs down past it, so the sides are one board. */
const BASE = 0.04;

/** A rounded rectangle, centred, as a shape's outline (or a hole's). */
function roundedRect(target: Shape, w: number, d: number, r: number) {
  const x = w / 2;
  const y = d / 2;
  target.moveTo(-x + r, -y);
  target.lineTo(x - r, -y);
  target.quadraticCurveTo(x, -y, x, -y + r);
  target.lineTo(x, y - r);
  target.quadraticCurveTo(x, y, x - r, y);
  target.lineTo(-x + r, y);
  target.quadraticCurveTo(-x, y, -x, y - r);
  target.lineTo(-x, -y + r);
  target.quadraticCurveTo(-x, -y, -x + r, -y);
  return target;
}

/**
 * The tray's rim as one solid: its outline with the tray's inside cut out,
 * stood up from under the floor to the wall's height, its edges chamfered.
 * Lies from the floor's underside to the wall's height once placed.
 */
function rimGeometry() {
  const outline = roundedRect(
    new Shape(),
    TRAY_W + WALL * 2 - CHAMFER * 2,
    TRAY_D + WALL * 2 - CHAMFER * 2,
    0.035
  );
  // The bevel grows the hole's edge into it too: cut it that much larger,
  // so the inner face stands at the tray's inside.
  outline.holes.push(
    roundedRect(new Shape(), TRAY_W + CHAMFER * 2, TRAY_D + CHAMFER * 2, 0.012)
  );
  const g = new ExtrudeGeometry(outline, {
    depth: WALL_H + BASE - CHAMFER * 2,
    bevelEnabled: true,
    bevelThickness: CHAMFER,
    bevelSize: CHAMFER,
    bevelSegments: 2,
    curveSegments: 6,
  });
  // Extruded along z: stand it up (z to y).
  g.rotateX(-Math.PI / 2);
  return g;
}

/** A soft dark oval: the shadow where the paper meets the size. */
function shadowCanvas() {
  return paint(128, 64, (ctx) => {
    ctx.translate(64, 32);
    ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 62);
    g.addColorStop(0, "rgba(0,0,0,0.85)");
    g.addColorStop(0.55, "rgba(0,0,0,0.35)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-64, -64, 128, 128);
  });
}

/**
 * The pull in true perspective: the marbler's tray seen from the bench,
 * the size standing in it, wet and glossy, with its meniscus up each wall,
 * and the sheet, printed underneath with the project's own pattern (the
 * painted plate), lifted by the two corners of its near edge until it
 * stands square to the reader, its far edge still lying on the size in a
 * wet line with its shadow. It has no renderer of its own: the bath's
 * session draws it (`lift-bus.ts`), on the shared clock, only while it
 * moves. Built materials end in three's colour-space conversion.
 */
export function createLiftWorld(source: HTMLCanvasElement) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 4 / 3, 0.1, 20);
  camera.position.set(0.24, 1.3, 3.3);
  camera.lookAt(0.03, 0.3, -0.02);

  const geometries: BufferGeometry[] = [];
  const keep = <T extends BufferGeometry>(g: T) => {
    geometries.push(g);
    return g;
  };

  const room = new CanvasTexture(roomCanvas());
  room.mapping = EquirectangularReflectionMapping;
  room.colorSpace = SRGBColorSpace;
  scene.environment = room;
  scene.environmentIntensity = 0.7;

  const sky = new HemisphereLight(0xfff6e6, 0x6b5a44, 0.6);
  const sun = new DirectionalLight(0xfff1d6, 1.7);
  // The window at the upper left, a little in front of the sheet.
  sun.position.set(-1.5, 2.4, 1.6);
  // And the far window, low behind the tray: the wet size gives it back
  // to the reader as a glint.
  const glint = new DirectionalLight(0xfff8ea, 0.22);
  glint.position.set(-0.5, 1.25, -3.3);
  scene.add(sky, sun, glint);

  // The tray: a base and one rim around it, cut from a single grained
  // board with a chamfered top, so its corners are one piece of wood (the
  // grain runs on along the long sides and shows its ends on the short).
  const grain = new CanvasTexture(woodCanvas());
  grain.colorSpace = SRGBColorSpace;
  grain.wrapS = RepeatWrapping;
  grain.wrapT = RepeatWrapping;
  grain.repeat.set(0.8, 1.4);
  const wood = new MeshStandardMaterial({
    map: grain,
    roughness: 0.62,
    metalness: 0,
  });
  const tray = new Group();
  const base = new Mesh(
    keep(new BoxGeometry(TRAY_W + CHAMFER * 2, BASE, TRAY_D + CHAMFER * 2)),
    wood
  );
  base.position.y = -BASE / 2;
  tray.add(base);
  const rim = new Mesh(keep(rimGeometry()), wood);
  rim.position.y = CHAMFER - BASE;
  tray.add(rim);
  scene.add(tray);

  // The size: glossy, climbing each wall it meets.
  const sizeGeo = keep(new PlaneGeometry(TRAY_W, TRAY_D, 48, 36));
  sizeGeo.rotateX(-Math.PI / 2);
  {
    const pos = sizeGeo.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const dx = TRAY_W / 2 - Math.abs(pos.getX(i));
      const dz = TRAY_D / 2 - Math.abs(pos.getZ(i));
      const up = Math.max(meniscus(dx, CLIMB_WIDTH), meniscus(dz, CLIMB_WIDTH));
      pos.setY(i, SIZE_Y + CLIMB * up);
    }
    sizeGeo.computeVertexNormals();
  }
  const sizeMat = new MeshPhysicalMaterial({
    roughness: 0.4,
    metalness: 0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.14,
    // The wet size holds the window as a sheen.
    envMapIntensity: 1.3,
  });
  const size = new Mesh(sizeGeo, sizeMat);
  scene.add(size);

  // The shadow along the wet line, darker as the sheet stands up.
  const shadowTex = new CanvasTexture(shadowCanvas());
  const shade = new MeshBasicMaterial({
    map: shadowTex,
    color: 0x2a1c0c,
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const shadow = new Mesh(keep(new PlaneGeometry(SHEET * 1.12, 0.22)), shade);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 1;
  scene.add(shadow);

  // The sheet: the pattern is on its underside, the side that lay on the
  // size, so it shows once the near edge is lifted toward the reader; its
  // top is plain paper. Both are wet: a clear coat over the paper.
  const sheetGeo = keep(new PlaneGeometry(SHEET, SHEET, GRID, GRID));
  sheetGeo.rotateX(-Math.PI / 2);
  const flatX = new Float32Array(sheetGeo.getAttribute("position").count);
  const flatZ = new Float32Array(flatX.length);
  {
    const pos = sheetGeo.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      flatX[i] = pos.getX(i);
      flatZ[i] = pos.getZ(i);
    }
  }
  const texture = new CanvasTexture(source);
  texture.colorSpace = SRGBColorSpace;
  // The face is a pull of its own at a mip-friendly 1024 (lift-hand),
  // filtered down through its own sRGB mipmaps (`mipChain`) and as steeply as the GPU allows
  // (three clamps this), so fine veins seen at a slant never shimmer.
  texture.anisotropy = 16;
  texture.mipmaps = mipChain(source);
  texture.generateMipmaps = false;
  texture.minFilter = LinearMipmapLinearFilter;
  // The underside is seen from below, and the held edge is the painting's
  // top: turn the painting so the lifted sheet reads as the book shows it.
  texture.repeat.set(1, -1);
  texture.offset.set(0, 1);
  const face = new MeshPhysicalMaterial({
    map: texture,
    side: BackSide,
    roughness: 0.55,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
    envMapIntensity: 1.4,
  });
  const back = new MeshStandardMaterial({ side: FrontSide, roughness: 0.9 });
  const sheet = new Group();
  sheet.add(new Mesh(sheetGeo, face), new Mesh(sheetGeo, back));
  sheet.position.set(0, SIZE_Y + 0.003, SHEET_Z);
  scene.add(sheet);

  // A thin line of wet ink where the far edge still lies on the size.
  const wetMat = new MeshBasicMaterial({
    color: 0x1d140a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: DoubleSide,
  });
  const wet = new Mesh(keep(new PlaneGeometry(SHEET * 1.01, 0.012)), wetMat);
  wet.rotation.x = -Math.PI / 2;
  wet.renderOrder = 2;
  scene.add(wet);

  const at: [number, number, number] = [0, 0, 0];
  const cols = GRID + 1;
  let lifted = -1;

  function setLift(t: number) {
    if (Math.abs(t - lifted) < 1e-4) return;
    lifted = t;
    const pos = sheetGeo.getAttribute("position");
    const normal = sheetGeo.getAttribute("normal");
    for (let i = 0; i < pos.count; i++) {
      heldPoint(flatX[i] ?? 0, flatZ[i] ?? 0, SHEET, t, at);
      pos.setXYZ(i, at[0], at[1], at[2]);
    }
    gridNormals(pos.array, normal.array, cols, cols);
    pos.needsUpdate = true;
    normal.needsUpdate = true;
    sheetGeo.computeBoundingSphere();
    // The wet line and its shadow follow the strip still on the size.
    heldPoint(0, -SHEET / 2 + SHEET * 0.05, SHEET, t, at);
    const line = SHEET_Z + at[2];
    wet.position.set(0, SIZE_Y + 0.0035, line);
    wetMat.opacity = 0.35 * Math.min(1, t * 3);
    shadow.position.set(0, SIZE_Y + 0.002, line + 0.035);
    shade.opacity = 0.75 * Math.min(1, t * 1.6);
  }

  function setColors() {
    wood.color.set(tokenColor("--color-lift-tray", "#7a5f3e"));
    sizeMat.color.set(tokenColor("--color-size", "#e7e0d0"));
    back.color.set(tokenColor("--color-ticket", "#fbf7ee"));
  }

  function setAspect(aspect: number) {
    if (!aspect || Math.abs(camera.aspect - aspect) < 1e-4) return;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  function render(gl: WebGLRenderer) {
    gl.render(scene, camera);
  }

  const kept = new Vector4();
  const keptColor = new Color();

  /**
   * Draws the figure with the session's renderer into the lower left of
   * its canvas and copies it, in the same task, onto the figure's own 2D
   * canvas (`w` by `h` pixels), then leaves the renderer as it was; the
   * bath is drawn over the whole canvas next. Where the session's canvas
   * is smaller than the figure (a phone's bath is a short strip), the
   * figure is drawn in tiles, each a window on the same frustum
   * (`setViewOffset`), so it is always drawn at its own resolution: never
   * drawn small and stretched, which blurs the sheet's fine veins to grey.
   */
  function drawTo(
    gl: WebGLRenderer,
    out: CanvasRenderingContext2D,
    w: number,
    h: number
  ) {
    const buffer = gl.domElement;
    const bw = buffer.width;
    const bh = buffer.height;
    if (!w || !h || !bw || !bh) return false;
    const cols = Math.ceil(w / bw);
    const rows = Math.ceil(h / bh);
    const tw = Math.ceil(w / cols);
    const th = Math.ceil(h / rows);
    const ratio = gl.getPixelRatio();
    const target = gl.getRenderTarget();
    const scissor = gl.getScissorTest();
    const autoClear = gl.autoClear;
    const alpha = gl.getClearAlpha();
    gl.getClearColor(keptColor);
    gl.getViewport(kept);
    gl.setRenderTarget(null);
    gl.setScissorTest(false);
    gl.autoClear = true;
    gl.setClearColor(0x000000, 0);
    setAspect(w / h);
    out.clearRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * tw;
        const y = r * th;
        const cw = Math.min(tw, w - x);
        const ch = Math.min(th, h - y);
        if (cw < 1 || ch < 1) continue;
        if (cols > 1 || rows > 1) camera.setViewOffset(w, h, x, y, cw, ch);
        gl.setViewport(0, 0, cw / ratio, ch / ratio);
        gl.render(scene, camera);
        out.drawImage(buffer, 0, bh - ch, cw, ch, x, y, cw, ch);
      }
    }
    if (cols > 1 || rows > 1) camera.clearViewOffset();
    gl.setViewport(kept);
    gl.setClearColor(keptColor, alpha);
    gl.autoClear = autoClear;
    gl.setScissorTest(scissor);
    gl.setRenderTarget(target);
    return true;
  }

  function dispose() {
    for (const g of geometries) g.dispose();
    for (const m of [wood, sizeMat, face, back, shade, wetMat]) m.dispose();
    for (const t of [texture, grain, room, shadowTex]) t.dispose();
  }

  setColors();
  setLift(0);
  return {
    setLift,
    setColors,
    setAspect,
    render,
    drawTo,
    dispose,
  };
}

export type LiftWorld = ReturnType<typeof createLiftWorld>;
