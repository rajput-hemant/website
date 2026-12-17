/**
 * How far the wind is carrying the live cloud, written by the sky on every
 * frame it draws and read by the stage, so the lettered parts and their
 * leaders ride with the cloud instead of pointing at the sky it left. All
 * three are in stage widths: `drift` carries the whole cloud across,
 * `shear` leans it by the square of the height through it, and `lift`
 * raises it in proportion to that height (the shader's own terms). At rest
 * all three are 0. Nothing here allocates: the listeners are a plain array
 * walked by index.
 */
export const carry = { drift: 0, shear: 0, lift: 0 };

const listeners: (() => void)[] = [];

export function setCarry(drift: number, shear: number, lift: number) {
  if (carry.drift === drift && carry.shear === shear && carry.lift === lift)
    return;
  carry.drift = drift;
  carry.shear = shear;
  carry.lift = lift;
  for (let i = 0; i < listeners.length; i++) listeners[i]?.();
}

export function onCarry(listener: () => void) {
  listeners.push(listener);
  return () => {
    const at = listeners.indexOf(listener);
    if (at >= 0) listeners.splice(at, 1);
  };
}
