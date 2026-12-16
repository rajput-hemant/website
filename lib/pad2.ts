/**
 * "05": a number as at least two digits (month, index, sheet). Its own
 * module, so client code that only pads does not pull in `lib/format`.
 */
export const pad2 = (value: number) => String(value).padStart(2, "0");
