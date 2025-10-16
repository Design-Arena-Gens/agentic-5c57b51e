import { describe, expect, it } from 'vitest';

import {
  evaluateSpin,
  formatMatrixForHistory,
  SYMBOLS,
  type SpinMatrix,
} from '@/lib/slotMachine';

const symbolById = (id: typeof SYMBOLS[number]['id']) => {
  const symbol = SYMBOLS.find((entry) => entry.id === id);
  if (!symbol) {
    throw new Error(`Unknown symbol: ${id}`);
  }
  return symbol;
};

const buildMatrix = (rows: typeof SYMBOLS[number]['id'][][]): SpinMatrix =>
  rows.map((row) => row.map(symbolById));

describe('evaluateSpin', () => {
  it('awards payout for matching rows', () => {
    const matrix = buildMatrix([
      ['cherries', 'lemons', 'bells'],
      ['sevens', 'sevens', 'sevens'],
      ['lemons', 'bells', 'lemons'],
    ]);

    const { totalPayout, winningLines } = evaluateSpin(matrix, 10);

    expect(totalPayout).toBe(symbolById('sevens').basePayout * 10);
    expect(winningLines).toHaveLength(1);
    expect(winningLines[0]).toMatchObject({ name: 'Middle Line' });
  });

  it('uses wild symbols as substitutes with a bonus multiplier', () => {
    const matrix = buildMatrix([
      ['wild', 'sevens', 'sevens'],
      ['bells', 'lemons', 'bells'],
      ['lemons', 'bells', 'lemons'],
    ]);

    const bet = 5;
    const { totalPayout, winningLines } = evaluateSpin(matrix, bet);

    const expectedPrimary = Math.round(symbolById('sevens').basePayout * bet * 1.5);
    const expectedDiagonal = Math.round(symbolById('lemons').basePayout * bet * 1.5);
    expect(totalPayout).toBe(expectedPrimary + expectedDiagonal);
    expect(winningLines).toHaveLength(2);
    expect(winningLines[0]).toMatchObject({ name: 'Top Line' });
  });

  it('returns zero payout when there are no matching lines', () => {
    const matrix = buildMatrix([
      ['lemons', 'bells', 'sevens'],
      ['wild', 'cherries', 'bells'],
      ['sevens', 'lemons', 'cherries'],
    ]);

    const outcome = evaluateSpin(matrix, 10);
    expect(outcome.totalPayout).toBe(0);
    expect(outcome.winningLines).toHaveLength(0);
  });
});

describe('formatMatrixForHistory', () => {
  it('generates a compact representation of the matrix', () => {
    const matrix = buildMatrix([
      ['cherries', 'cherries', 'cherries'],
      ['bells', 'lemons', 'bells'],
      ['sevens', 'wild', 'sevens'],
    ]);

    const formatted = formatMatrixForHistory(matrix);
    expect(formatted.split('|')).toHaveLength(3);
    expect(formatted).toContain('🍒 🍒 🍒');
  });
});
