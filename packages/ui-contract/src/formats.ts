/** Names of the display formats. How a format prints is the implementation's. */
export const NUMBER_FORMATS = ['number', 'compact', 'percent', 'bytes', 'ms'] as const;
export const TIME_FORMATS = ['time', 'date', 'datetime'] as const;

export type NumberFormat = (typeof NUMBER_FORMATS)[number];
export type TimeFormat = (typeof TIME_FORMATS)[number];
