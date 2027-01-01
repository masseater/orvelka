const spare = (): number => (Number.isInteger(devicePixelRatio) ? 0 : 1);

export const pane = (): readonly [wide: number, tall: number] => [
  innerWidth + spare(),
  innerHeight + spare(),
];
