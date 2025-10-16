export type SymbolKey =
  | 'cherries'
  | 'lemons'
  | 'sevens'
  | 'bells'
  | 'wild';

export interface SymbolDefinition {
  id: SymbolKey;
  label: string;
  emoji: string;
  weight: number;
  basePayout: number;
}

export const SYMBOLS: SymbolDefinition[] = [
  { id: 'cherries', label: 'Cherries', emoji: '🍒', weight: 26, basePayout: 4 },
  { id: 'lemons', label: 'Lemon', emoji: '🍋', weight: 22, basePayout: 6 },
  { id: 'bells', label: 'Bell', emoji: '🔔', weight: 16, basePayout: 10 },
  { id: 'sevens', label: 'Seven', emoji: '7️⃣', weight: 10, basePayout: 20 },
  { id: 'wild', label: 'Wild Star', emoji: '⭐️', weight: 6, basePayout: 30 },
];

export interface WinningLine {
  name: string;
  positions: [number, number][];
  symbol: SymbolDefinition;
  payout: number;
}

export type SpinMatrix = SymbolDefinition[][]; // row-major 3x3 grid

const REEL_SIZE = 3;
const REEL_COUNT = 3;

const weightedSymbols: SymbolDefinition[] = SYMBOLS.flatMap((symbol) =>
  Array(symbol.weight).fill(symbol),
);

const lines: { name: string; positions: [number, number][] }[] = [
  { name: 'Top Line', positions: [[0, 0], [0, 1], [0, 2]] },
  { name: 'Middle Line', positions: [[1, 0], [1, 1], [1, 2]] },
  { name: 'Bottom Line', positions: [[2, 0], [2, 1], [2, 2]] },
  { name: 'Diagonal ↘', positions: [[0, 0], [1, 1], [2, 2]] },
  { name: 'Diagonal ↗', positions: [[2, 0], [1, 1], [0, 2]] },
];

export const getRandomSymbol = (): SymbolDefinition => {
  const index = Math.floor(Math.random() * weightedSymbols.length);
  return weightedSymbols[index];
};

export const generateSpinMatrix = (): SpinMatrix => {
  const matrix: SpinMatrix = [];
  for (let row = 0; row < REEL_SIZE; row += 1) {
    const rowSymbols: SymbolDefinition[] = [];
    for (let col = 0; col < REEL_COUNT; col += 1) {
      rowSymbols.push(getRandomSymbol());
    }
    matrix.push(rowSymbols);
  }
  return matrix;
};

const isLineMatch = (
  matrix: SpinMatrix,
  positions: [number, number][],
): { symbol: SymbolDefinition | null; hasWild: boolean } => {
  const symbolsOnLine = positions.map(([row, col]) => matrix[row][col]);
  const baseSymbol = symbolsOnLine.find((symbol) => symbol.id !== 'wild') ?? symbolsOnLine[0];
  if (!baseSymbol) {
    return { symbol: null, hasWild: false };
  }

  const allMatch = symbolsOnLine.every(
    (symbol) => symbol.id === baseSymbol.id || symbol.id === 'wild',
  );

  if (!allMatch) {
    return { symbol: null, hasWild: false };
  }

  const hasWild = symbolsOnLine.some((symbol) => symbol.id === 'wild');
  return { symbol: baseSymbol, hasWild };
};

export const evaluateSpin = (
  matrix: SpinMatrix,
  bet: number,
): { totalPayout: number; winningLines: WinningLine[] } => {
  const winningLines: WinningLine[] = [];
  let totalPayout = 0;

  for (const line of lines) {
    const { symbol, hasWild } = isLineMatch(matrix, line.positions);
    if (!symbol) {
      continue;
    }

    const multiplier = hasWild ? 1.5 : 1;
    const payout = Math.round(symbol.basePayout * bet * multiplier);
    totalPayout += payout;
    winningLines.push({
      name: line.name,
      positions: line.positions,
      symbol,
      payout,
    });
  }

  return { totalPayout, winningLines };
};

export const formatMatrixForHistory = (matrix: SpinMatrix): string =>
  matrix
    .map((row) => row.map((symbol) => symbol.emoji).join(' '))
    .join(' | ');
