/** What `layout: auto` currently shows. */
export interface LayoutState {
  stacked: boolean;
  /** The card width at which the table fits again; `0` while the table is shown. */
  neededWidth: number;
}

/** The measured sizes of the element that holds the table or the blocks. */
export interface Box {
  offsetWidth: number;
  clientWidth: number;
  scrollWidth: number;
}

export const TABLE_STATE: LayoutState = { stacked: false, neededWidth: 0 };

/**
 * The layout that follows from a measurement; returns `state` itself when nothing changes.
 * Outer widths are compared, so a vertical scrollbar that only one layout has cannot make the
 * card flip back and forth.
 */
export function nextLayout(state: LayoutState, box: Box): LayoutState {
  // A hidden card has no width and says nothing about what fits.
  if (box.offsetWidth === 0) return state;
  if (state.stacked) return box.offsetWidth >= state.neededWidth ? TABLE_STATE : state;
  if (box.scrollWidth <= box.clientWidth) return state;
  return { stacked: true, neededWidth: box.scrollWidth + (box.offsetWidth - box.clientWidth) };
}
