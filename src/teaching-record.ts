// 从初爻至上爻，每组三个数字依次为该轮左堆根数。
type ThreeChanges = readonly [number, number, number];
type SixLines = readonly [ThreeChanges, ThreeChanges, ThreeChanges, ThreeChanges, ThreeChanges, ThreeChanges];

export const teachingSplits = [
  [20, 17, 17],
  [17, 17, 17],
  [20, 20, 17],
  [20, 20, 17],
  [20, 20, 17],
  [20, 20, 17],
] as const satisfies SixLines;
