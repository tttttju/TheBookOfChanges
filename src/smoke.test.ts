import { expect, test } from 'vitest';
import { teachingSplits } from './teaching-record';

test('工程可载入教学案的十八次分堆样例', () => {
  expect(teachingSplits).toHaveLength(6);
  expect(teachingSplits.flat()).toHaveLength(18);
});
