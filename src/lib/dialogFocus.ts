/**
 * Where Tab should go inside a pop-up (#569). `index` is the focused item among
 * `count` tabbable items, or -1 when focus is on none of them. Null means the
 * browser moves focus itself.
 */
export function trapTarget(count: number, index: number, shift: boolean): number | null {
  if (count === 0) return null;
  if (index === -1) return shift ? count - 1 : 0;
  if (shift && index === 0) return count - 1;
  if (!shift && index === count - 1) return 0;
  return null;
}
