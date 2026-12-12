/**
 * One tone in a synthesized sound: its pitch, its length, and when it starts
 * relative to the start of the sound.
 */
export type TimerToneSpec = {
  frequencyHz: number;
  durationS: number;
  startOffsetS: number;
};
