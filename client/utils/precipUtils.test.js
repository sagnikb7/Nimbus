import { expect, it } from 'vitest';
import { getPrecipIntensity } from './precipUtils';

it.each([
  [0, 'dry'],
  [0.1, 'very-light'],
  [0.5, 'light'],
  [2, 'light'],
  [2.5, 'moderate'],
  [7.6, 'heavy'],
  [50, 'very-heavy'],
  [undefined, undefined],
])('maps %s mm in one hour to the matching band', (amount, expected) => {
  expect(getPrecipIntensity(amount)?.key).toBe(expected);
});
