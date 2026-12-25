const HZ = 60;

export const PACE = { focus: 90, enter: 160 } as const;
export const GLIDE = [0.33, 1, 0.68, 1] as const;

export const eased = (x: number): number => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
export const entered = (ticks: number): number => eased((ticks * 1000) / HZ / PACE.enter);
