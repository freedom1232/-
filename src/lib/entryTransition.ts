export type EntryTransitionKind = 'sample' | 'prefilled' | 'upload';
export type EntryTransitionPhase = 'covering' | 'holding' | 'revealing';

/** The full-screen gate covers the entry, holds the status copy, then shrinks
 * inward to reveal the destination that is already mounted underneath. */
export const ENTRY_TRANSITION = {
  coverMs: 300,
  holdMs: 360,
  revealMs: 340,
} as const;
