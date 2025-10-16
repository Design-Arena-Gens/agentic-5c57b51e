'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  evaluateSpin,
  formatMatrixForHistory,
  generateSpinMatrix,
  SYMBOLS,
  type WinningLine,
  type SpinMatrix,
} from '@/lib/slotMachine';

type HistoryEntry = {
  id: number;
  matrix: string;
  bet: number;
  payout: number;
  winningLines: string[];
};

const INITIAL_BALANCE = 500;
const MIN_BET = 10;
const MAX_BET = 100;
const BET_STEP = 10;

const mapLinePositions = (lines: WinningLine[]): Set<string> => {
  const mapped = new Set<string>();
  lines.forEach((line) => {
    line.positions.forEach(([row, col]) => {
      mapped.add(`${row}-${col}`);
    });
  });
  return mapped;
};

export function SlotMachine() {
  const [matrix, setMatrix] = useState<SpinMatrix>(() => generateSpinMatrix());
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [bet, setBet] = useState(20);
  const [message, setMessage] = useState('Press spin to play.');
  const [isSpinning, setIsSpinning] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [winningPositions, setWinningPositions] = useState<Set<string>>(new Set());

  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const stopAnimation = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      stopAnimation();
    },
    [stopAnimation],
  );

  const handleAdjustBet = useCallback((direction: 'up' | 'down') => {
    setBet((current) => {
      if (direction === 'up') {
        return Math.min(current + BET_STEP, MAX_BET);
      }
      return Math.max(current - BET_STEP, MIN_BET);
    });
  }, []);

  const spinReels = useCallback(() => {
    if (isSpinning) {
      return;
    }
    if (balance < bet) {
      setMessage('Insufficient credits. Adjust your bet or top up!');
      return;
    }

    setIsSpinning(true);
    setWinningPositions(new Set());
    setMessage('Spinning...');
    setBalance((prev) => prev - bet);

    intervalRef.current = window.setInterval(() => {
      setMatrix(generateSpinMatrix());
    }, 100);

    timeoutRef.current = window.setTimeout(() => {
      stopAnimation();
      const finalMatrix = generateSpinMatrix();
      const evaluation = evaluateSpin(finalMatrix, bet);

      setMatrix(finalMatrix);
      setWinningPositions(mapLinePositions(evaluation.winningLines));

      if (evaluation.totalPayout > 0) {
        setMessage(`You won ${evaluation.totalPayout} credits!`);
        setBalance((prev) => prev + evaluation.totalPayout);
      } else {
        setMessage('No win this time. Try again!');
      }

      setHistory((prev) => {
        const newEntry: HistoryEntry = {
          id: Date.now(),
          bet,
          payout: evaluation.totalPayout,
          matrix: formatMatrixForHistory(finalMatrix),
          winningLines: evaluation.winningLines.map(
            (line) => `${line.name} (${line.symbol.emoji})`,
          ),
        };
        const combined = [newEntry, ...prev];
        return combined.slice(0, 7);
      });

      setIsSpinning(false);
    }, 1200);
  }, [balance, bet, isSpinning, setWinningPositions, stopAnimation]);

  const handleTopUp = useCallback(() => {
    setBalance((prev) => prev + 100);
    setMessage('Bankroll boosted by 100 credits.');
  }, []);

  const canSpin = balance >= bet && !isSpinning;
  const balanceStatus = balance < bet ? 'low' : 'ok';

  const paytable = useMemo(
    () =>
      SYMBOLS.map((symbol) => ({
        id: symbol.id,
        emoji: symbol.emoji,
        label: symbol.label,
        payout: symbol.basePayout,
      })),
    [],
  );

  return (
    <div className="slot-container">
      <div className="slot-panel">
        <header className="slot-header">
          <h1>Neon Spin Slots</h1>
          <p>Match three symbols across paylines to earn credits.</p>
        </header>

        <section className="slot-status">
          <div className={`balance ${balanceStatus}`}>
            Balance: <span>{balance}</span>
          </div>
          <div className="bet-controls">
            <button
              type="button"
              onClick={() => handleAdjustBet('down')}
              disabled={bet <= MIN_BET || isSpinning}
            >
              −
            </button>
            <div className="bet-display">
              <span>Bet</span>
              <strong>{bet}</strong>
            </div>
            <button
              type="button"
              onClick={() => handleAdjustBet('up')}
              disabled={bet >= MAX_BET || isSpinning}
            >
              +
            </button>
          </div>
        </section>

        <section className={`slot-grid ${isSpinning ? 'spinning' : ''}`}>
          {matrix.map((row, rowIndex) => (
            <div key={`row-${rowIndex}`} className="slot-row">
              {row.map((symbol, colIndex) => {
                const key = `${rowIndex}-${colIndex}`;
                const isWinning = winningPositions.has(key);
                return (
                  <div
                    key={key}
                    className={`slot-cell ${isWinning ? 'winning' : ''}`}
                    aria-label={`${symbol.label}${isWinning ? ' - winning position' : ''}`}
                  >
                    <span>{symbol.emoji}</span>
                  </div>
                );
              })}
            </div>
          ))}
        </section>

        <section className="slot-actions">
          <button
            type="button"
            className="spin-button"
            onClick={spinReels}
            disabled={!canSpin}
          >
            {isSpinning ? 'Good luck…' : 'Spin'}
          </button>
          <button
            type="button"
            className="topup-button"
            onClick={handleTopUp}
            disabled={isSpinning}
          >
            +100 Credits
          </button>
          <p className="slot-message" role="status">
            {balance < bet && !isSpinning
              ? 'Your bet is higher than your balance. Lower your stake to continue.'
              : message}
          </p>
        </section>

        <section className="slot-paytable">
          <h2>Paytable</h2>
          <ul>
            {paytable.map((entry) => (
              <li key={entry.id}>
                <span className="symbol">{entry.emoji}</span>
                <span>{entry.label}</span>
                <span className="payout">x{entry.payout}</span>
              </li>
            ))}
          </ul>
          <p className="paytable-note">
            Three matching symbols across any highlighted payline wins.
            Wild Stars substitute and add a 1.5× bonus.
          </p>
        </section>
      </div>

      <aside className="slot-history">
        <h2>Recent Spins</h2>
        {history.length === 0 ? (
          <p>Spin to see your results history.</p>
        ) : (
          <ul>
            {history.map((entry) => (
              <li key={entry.id}>
                <div className="history-top">
                  <strong>{entry.payout > 0 ? `+${entry.payout}` : '—'}</strong>
                  <span>Bet {entry.bet}</span>
                </div>
                <div className="history-grid">{entry.matrix}</div>
                {entry.winningLines.length > 0 ? (
                  <div className="history-lines">
                    {entry.winningLines.join(', ')}
                  </div>
                ) : (
                  <div className="history-lines muted">No winning lines</div>
                )}
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}

export default SlotMachine;
