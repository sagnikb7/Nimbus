export function getChartRange(values, bounds, floor = -Infinity) {
  if (bounds) return bounds;
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  if (minimum === maximum) return [Math.max(floor, minimum - 1), maximum + 1];

  const interval = (maximum - minimum) / 3;
  const magnitude = 10 ** Math.floor(Math.log10(interval));
  const step = [1, 2, 5, 10].find((number) => number * magnitude >= interval) * magnitude;
  return [Math.max(floor, Math.floor(minimum / step) * step), Math.ceil(maximum / step) * step];
}

export function getChartPath(values, min, max) {
  return values.map((value, index) => {
    if (!Number.isFinite(value)) return null;
    const x = ((index + 0.5) / values.length) * 100;
    const y = 100 - ((value - min) / (max - min)) * 100;
    const command = Number.isFinite(values[index - 1]) ? 'L' : 'M';
    return `${command}${x} ${y}`;
  }).filter(Boolean).join(' ');
}
