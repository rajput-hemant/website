/** Everything the faceplate's controls play, behind one import so it loads as one chunk. */
export { playVoice, suspendSound } from "@/lib/sound";
export { knobSounds } from "./detents";
export {
  playAlarm,
  playConfirm,
  playLatch,
  playRelay,
  playSlide,
  VOICES,
} from "./voices";
