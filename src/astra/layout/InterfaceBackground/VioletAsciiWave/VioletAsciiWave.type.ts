export const shades = " .:+-=%#@";
export const samplesPerCell = 4;
export const colors = Array.from({ length: 10 }, (_, index) =>
  `rgba(${95 + index * 6}, ${61 + index * 5}, ${180 + index * 7}, ${(index + 1) / 10})`,
);
