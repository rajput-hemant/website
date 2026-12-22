"use client";

import * as React from "react";
import { useFrame, useThree } from "@react-three/fiber";

import {
  createField,
  maybeRipple,
  movePointer,
  releasePointer,
  stepField,
} from "@/lib/lab/signature-field/field";
import {
  sampleWordmark,
  type WordmarkSample,
} from "@/lib/lab/signature-field/sample-wordmark";
import {
  fragmentShader,
  vertexShader,
} from "@/lib/lab/signature-field/shaders";
import {
  applyLayout,
  applyTheme,
  createSignatureGeometry,
  createSignatureUniforms,
  WORD_TO_STAGE,
  type SignatureMaterial,
} from "@/lib/lab/signature-field/signature-material";
import type { AccentColors, ExperimentSceneProps } from "@/lib/lab/types";
import { useSiteIdentity } from "@/components/semantic/identity/site-identity";

import { useStage } from "./canvas-stage";

/* A frame after an idle stretch reports a huge delta; clamping keeps motion continuous, and 1/15 s lets slow devices keep real time. */
const MAX_STEP = 1 / 15;

/** The family the edition sets on `fontClass`, so the particles take its display face. */
function resolveFamily(fontClass: string) {
  const probe = document.createElement("span");
  probe.className = fontClass;
  document.body.append(probe);
  const family = getComputedStyle(probe).fontFamily;
  probe.remove();
  return family || "serif";
}

/** A little tighter on small screens so thin strokes still hold enough particles. */
function particleSpacing(wordWidthPx: number) {
  return Math.min(4.5, Math.max(2.4, wordWidthPx / 210));
}

export type SignatureFieldSceneProps = ExperimentSceneProps & {
  /** The edition's live accent and theme (read outside the canvas). */
  colors: AccentColors;
  /** A class that sets the edition's display face. */
  fontClass: string;
};

/**
 * The signature-field experiment: the word as particles that settle into the
 * letters and ripple from the pointer. Headless; the edition supplies its
 * colours and face.
 */
export function SignatureFieldScene({
  onReady,
  colors,
  fontClass,
}: SignatureFieldSceneProps) {
  const { active, setMoving } = useStage();
  const word = useSiteIdentity().shortName;
  const domElement = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const getState = useThree((state) => state.get);
  const viewport = useThree((state) => state.viewport);
  const height = useThree((state) => state.size.height);

  const [sample, setSample] = React.useState<WordmarkSample | null>(null);
  const [uniforms] = React.useState(createSignatureUniforms);
  const materialRef = React.useRef<SignatureMaterial>(null);
  const geometry = React.useMemo(
    () => sample && createSignatureGeometry(sample),
    [sample]
  );
  const field = React.useRef(createField());
  const reported = React.useRef(false);
  const onReadyRef = React.useRef(onReady);

  React.useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  React.useEffect(() => {
    let cancelled = false;
    const wordWidthPx = domElement.clientWidth * WORD_TO_STAGE;
    sampleWordmark({
      text: word,
      wordWidthPx,
      spacingPx: particleSpacing(wordWidthPx),
      fontFamily: resolveFamily(fontClass),
    })
      .then((result) => {
        if (!cancelled) setSample(result);
      })
      .catch(() => {
        // Without glyph samples the static wordmark underneath stays visible.
      });
    return () => {
      cancelled = true;
    };
  }, [domElement, fontClass, word]);

  React.useEffect(() => () => geometry?.dispose(), [geometry]);

  React.useEffect(() => {
    const material = materialRef.current;
    if (!material) return;
    applyTheme(material, colors);
    invalidate();
  }, [geometry, colors, invalidate]);

  React.useEffect(() => {
    const material = materialRef.current;
    if (!sample || !material) return;
    applyLayout(material, sample, {
      width: viewport.width,
      height: viewport.height,
      pixelHeight: height * viewport.dpr,
    });
    invalidate();
  }, [sample, viewport, height, invalidate]);

  React.useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);

  React.useEffect(() => {
    const state = field.current;

    const toWordUnits = (event: PointerEvent): [number, number] => {
      const rect = domElement.getBoundingClientRect();
      const { width, height } = getState().viewport;
      const scale = materialRef.current?.uniforms.uScale.value ?? 1;
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * width;
      const y = (0.5 - (event.clientY - rect.top) / rect.height) * height;
      return [x / scale, y / scale];
    };

    const ripple = (amplitude: number, force?: boolean) => {
      const ripples = materialRef.current?.uniforms.uRipples.value;
      if (ripples) maybeRipple(state, ripples, amplitude, force);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" && event.buttons === 0) return;
      movePointer(state, ...toWordUnits(event));
      ripple(0.8);
      invalidate();
    };
    const onDown = (event: PointerEvent) => {
      movePointer(state, ...toWordUnits(event));
      ripple(1.3, true);
      invalidate();
    };
    const onRelease = (event: PointerEvent) => {
      if (event.type === "pointerup" && event.pointerType !== "touch") return;
      releasePointer(state);
      invalidate();
    };

    domElement.addEventListener("pointermove", onMove);
    domElement.addEventListener("pointerdown", onDown);
    domElement.addEventListener("pointerup", onRelease);
    domElement.addEventListener("pointercancel", onRelease);
    domElement.addEventListener("pointerleave", onRelease);
    return () => {
      domElement.removeEventListener("pointermove", onMove);
      domElement.removeEventListener("pointerdown", onDown);
      domElement.removeEventListener("pointerup", onRelease);
      domElement.removeEventListener("pointercancel", onRelease);
      domElement.removeEventListener("pointerleave", onRelease);
    };
  }, [domElement, getState, invalidate]);

  useFrame((state, delta) => {
    const material = materialRef.current;
    if (!material) return;
    const current = field.current;
    const moving = stepField(current, Math.min(delta, MAX_STEP));

    const { uniforms } = material;
    uniforms.uTime.value = current.time;
    uniforms.uProgress.value = current.progress;
    uniforms.uPointer.value.set(current.pointerX, current.pointerY);
    uniforms.uPointerStrength.value = current.strength;

    if (moving) state.invalidate();
    if (moving !== current.moving) {
      current.moving = moving;
      setMoving(moving);
    }
    if (!reported.current) {
      reported.current = true;
      onReadyRef.current();
    }
  });

  if (!geometry) return null;
  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={materialRef}
        args={[
          {
            uniforms,
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            depthTest: false,
          },
        ]}
      />
    </points>
  );
}
