/**
 * Whether the year is being scrubbed (the timeline's knob is held) or played.
 *
 * A year step re-lays and repaints the whole map, which is far more than a knob under a finger can
 * wait for. While this is on, the map follows only the years its borders change in
 * (`settledYear`), and lands on the exact year the moment the knob is let go.
 */
export const scrub = $state({ active: false });
