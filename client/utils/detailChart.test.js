import { expect, it } from 'vitest';
import { getChartPath, getChartRange } from './detailChart';

it('keeps a flat hourly forecast visible with a nonzero scale', () => {
  expect(getChartRange([4, 4, 4])).toEqual([3, 5]);
  expect(getChartPath([4, 4], 3, 5)).toBe('M25 50 L75 50');
});

it('breaks the line at missing points', () => {
  expect(getChartPath([10, null, 20, 15], 10, 20)).toBe('M12.5 100 M62.5 0 L87.5 50');
});

it('retains percentage bounds even when all values are zero', () => {
  expect(getChartRange([0, 0, 0], [0, 100])).toEqual([0, 100]);
  expect(getChartRange([0, 0, 0], undefined, 0)).toEqual([0, 1]);
});
