import React, { useEffect, useState } from 'react';

// Bingo call names for numbers 1-90
const bingoCallNames: Record<number, string> = {
  1: "Kelly's Eye", 2: "One Little Duck", 3: "Cup of Tea", 4: "Knock at the Door",
  5: "Man Alive", 6: "Tom Mix", 7: "Lucky Seven", 8: "Garden Gate",
  9: "Doctor's Orders", 10: "Boris's Den", 11: "Legs Eleven", 12: "One Dozen",
  13: "Unlucky for Some", 14: "Valentine's Day", 15: "Young and Keen", 16: "Sweet Sixteen",
  17: "Dancing Queen", 18: "Coming of Age", 19: "Goodbye Teens", 20: "One Score",
  21: "Key of the Door", 22: "Two Little Ducks", 23: "Thee and Me", 24: "Two Dozen",
  25: "Duck and Dive", 26: "Pick and Mix", 27: "Gateway to Heaven", 28: "In a State",
  29: "Rise and Shine", 30: "Dirty Gertie", 31: "Get Up and Run", 32: "Buckle My Shoe",
  33: "All the Threes", 34: "Ask for More", 35: "Jump and Jive", 36: "Three Dozen",
  37: "More than Eleven", 38: "Christmas Cake", 39: "Steps", 40: "Life Begins",
  41: "Time for Fun", 42: "Winnie the Pooh", 43: "Down on Your Knees", 44: "Droopy Drawers",
  45: "Halfway There", 46: "Up to Tricks", 47: "Four and Seven", 48: "Four Dozen",
  49: "PC", 50: "Half a Century", 51: "Tweak of the Thumb", 52: "Danny La Rue",
  53: "Stuck in a Tree", 54: "Clean the Floor", 55: "Snakes Alive", 56: "Shotts Bus",
  57: "Heinz Varieties", 58: "Make Them Wait", 59: "Brighton Line", 60: "Five Dozen",
  61: "Baker's Bun", 62: "Turn on the Screw", 63: "Tickle Me Sixty-Three", 64: "Red Raw",
  65: "Old Age Pension", 66: "Clickety Click", 67: "Made in Heaven", 68: "Saving Grace",
  69: "Either Way Up", 70: "Three Score and Ten", 71: "Bang on the Drum", 72: "Six Dozen",
  73: "Queen B", 74: "Candy Store", 75: "Strive and Strive", 76: "Trombones",
  77: "Sunset Strip", 78: "Heaven's Gate", 79: "One More Time", 80: "Eight and Blank",
  81: "Stop and Run", 82: "Straight On Through", 83: "Time for Tea", 84: "Seven Dozen",
  85: "Staying Alive", 86: "Between the Sticks", 87: "Torquay in Devon", 88: "Two Fat Ladies",
  89: "Nearly There", 90: "Top of the Shop"
};

export const generateNextNumber = (calledNumbers: number[], maxNumber: number): number | null => {
  const availableNumbers = Array.from({ length: maxNumber }, (_, i) => i + 1)
    .filter(num => !calledNumbers.includes(num));

  if (availableNumbers.length === 0) return null;

  const randomIndex = Math.floor(Math.random() * availableNumbers.length);
  return availableNumbers[randomIndex];
};

export const getBingoCallName = (number: number) => bingoCallNames[number] || "";

export const MIN_NUMBER = 10;
export const MAX_NUMBER = 90;
export const DEFAULT_MAX_NUMBER = 50;
const COLUMN_COUNT = 5;
const COLUMN_HEADERS = ['B', 'I', 'N', 'G', 'O'];

export type ColumnRange = { start: number; end: number };

/**
 * Splits 1..maxNumber into five B/I/N/G/O column ranges as evenly as possible.
 * Shared by the Numbers Board and the printable card so both agree on which
 * column every number belongs to. The first (maxNumber % 5) columns get one extra.
 */
export const getColumnRanges = (maxNumber: number): ColumnRange[] => {
  const base = Math.floor(maxNumber / COLUMN_COUNT);
  const extra = maxNumber % COLUMN_COUNT;
  const ranges: ColumnRange[] = [];
  let start = 1;
  for (let col = 0; col < COLUMN_COUNT; col++) {
    const size = base + (col < extra ? 1 : 0);
    ranges.push({ start, end: start + size - 1 });
    start += size;
  }
  return ranges;
};

export const FREE_SPACE = 'FREE';
export type BingoCard = (number | typeof FREE_SPACE)[][]; // indexed [column][row]

export const getCardRows = (maxNumber: number) => Math.max(1, Math.floor(maxNumber / 10));
const cardHasFreeSpace = (rows: number) => rows % 2 !== 0 && rows >= 3;

const pickSorted = ({ start, end }: ColumnRange, count: number): number[] => {
  const available = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const picked: number[] = [];
  while (picked.length < count && available.length > 0) {
    const randomIndex = Math.floor(Math.random() * available.length);
    picked.push(available.splice(randomIndex, 1)[0]);
  }
  return picked.sort((a, b) => a - b);
};

/** Generates a card as columns of numbers, each drawn only from its own column range. */
export const generateCard = (maxNumber: number): BingoCard => {
  const rows = getCardRows(maxNumber);
  const hasFree = cardHasFreeSpace(rows);
  const middle = Math.floor(rows / 2);
  return getColumnRanges(maxNumber).map((range, col) => {
    if (col === 2 && hasFree) {
      const nums: BingoCard[number] = pickSorted(range, rows - 1);
      nums.splice(middle, 0, FREE_SPACE);
      return nums;
    }
    return pickSorted(range, rows);
  });
};

// ---- UK-style ticket ----------------------------------------------------
// Scaled from the UK 90-ball ticket: 3 rows, one column per tens band
// (1-9, 10-19, ...), each row about 5/9 full, every column used at least once,
// numbers sorted top to bottom within a column.

export const UK_TICKET_ROWS = 3;
/** A trailing band smaller than this joins the previous column (as 90 joins 80-89). */
const UK_MIN_LAST_BAND = 5;

export type UkTicket = (number | null)[][]; // indexed [row][column]; null = blank

/** Tens bands for a UK ticket: 1-9, 10-19, ... with a short final band merged into the one before. */
export const getUkColumnRanges = (maxNumber: number): ColumnRange[] => {
  const ranges: ColumnRange[] = [];
  for (let start = 1; start <= maxNumber; start = Math.floor(start / 10) * 10 + 10) {
    ranges.push({ start, end: Math.min(Math.floor(start / 10) * 10 + 9, maxNumber) });
  }
  const last = ranges[ranges.length - 1];
  if (ranges.length > 1 && last.end - last.start + 1 < UK_MIN_LAST_BAND) {
    ranges.pop();
    ranges[ranges.length - 1].end = maxNumber;
  }
  return ranges;
};

/** Numbers per row: 5 of 9 on a real ticket, scaled to the column count, at least 1. */
export const getUkNumbersPerRow = (columns: number) => Math.max(1, Math.round((columns * 5) / 9));

const shuffle = <T,>(items: T[]): T[] => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const generateUkTicket = (maxNumber: number): UkTicket => {
  const ranges = getUkColumnRanges(maxNumber);
  const cols = ranges.length;
  const perRow = getUkNumbersPerRow(cols);

  // How many numbers each column gets: at least 1, at most one per row
  // (and never more than the band holds), summing to rows * perRow.
  const capacity = ranges.map(r => Math.min(UK_TICKET_ROWS, r.end - r.start + 1));
  const counts = ranges.map(() => 1);
  let remaining = UK_TICKET_ROWS * perRow - cols;
  while (remaining > 0) {
    const open = counts.map((c, i) => i).filter(i => counts[i] < capacity[i]);
    counts[open[Math.floor(Math.random() * open.length)]]++;
    remaining--;
  }

  // Place each column's cells in the rows that still need the most numbers
  // (fullest columns first, ties broken at random). This greedy choice always
  // gives every row exactly perRow numbers when such a layout exists.
  const rowNeeds = Array(UK_TICKET_ROWS).fill(perRow);
  const layout: boolean[][] = Array.from({ length: UK_TICKET_ROWS }, () => Array(cols).fill(false));
  const order = shuffle(ranges.map((_, i) => i)).sort((a, b) => counts[b] - counts[a]);
  for (const col of order) {
    const rows = shuffle([...Array(UK_TICKET_ROWS).keys()])
      .sort((a, b) => rowNeeds[b] - rowNeeds[a])
      .slice(0, counts[col]);
    rows.forEach(r => { layout[r][col] = true; rowNeeds[r]--; });
  }

  const ticket: UkTicket = Array.from({ length: UK_TICKET_ROWS }, () => Array(cols).fill(null));
  ranges.forEach((range, col) => {
    const nums = pickSorted(range, counts[col]);
    let next = 0;
    for (let r = 0; r < UK_TICKET_ROWS; r++) {
      if (layout[r][col]) ticket[r][col] = nums[next++];
    }
  });
  return ticket;
};

export type CardFormat = 'us' | 'uk';
type Cards = { us: BingoCard; uk: UkTicket };
const generateCards = (maxNumber: number): Cards => ({ us: generateCard(maxNumber), uk: generateUkTicket(maxNumber) });

const NumberDisplay: React.FC<{ currentNumber: number | null, callName: string }> = ({ currentNumber, callName }) => (
  <div className="number-display">
    <div className="number-display-label">Current Number</div>
    {currentNumber ? (
      <React.Fragment>
        <div className="current-number" data-testid="current-number" key={currentNumber}>{currentNumber}</div>
        <div className="call-name" data-testid="call-name" key={`${currentNumber}-name`}>{callName}</div>
      </React.Fragment>
    ) : (
      <div className="placeholder-text">Click "Next Number" to start!</div>
    )}
  </div>
);

const HistoryDisplay: React.FC<{ history: number[] }> = ({ history }) => {
  if (history.length === 0) return null;

  return (
    <div className="history-container">
      <div className="history-label">Previous Numbers (last 5)</div>
      <div className="history-list">
        {history.slice(0, 5).map((num, i) => (
          <div key={`${num}-${i}`} className="history-item">
            {num}
          </div>
        ))}
      </div>
    </div>
  );
};

const NextButton: React.FC<{ onClick: () => void, disabled: boolean }> = ({ onClick, disabled }) => (
  <button className="next-button" onClick={onClick} disabled={disabled}>
    {disabled ? "All Numbers Called!" : "Next Number"}
  </button>
);

const ResetButton: React.FC<{ onClick: () => void, style?: React.CSSProperties, label?: string }> = ({ onClick, style, label }) => (
  <button className="reset-button" onClick={onClick} style={style}>
    {label || "Reset Game"}
  </button>
);

const NumberGrid: React.FC<{ calledNumbers: number[], maxNumber: number }> = ({ calledNumbers, maxNumber }) => {
  const ranges = getColumnRanges(maxNumber);
  const numbersPerCol = Math.max(...ranges.map(r => r.end - r.start + 1));
  const called = new Set(calledNumbers);

  const getNumber = (row: number, col: number) => {
    const num = ranges[col].start + row;
    return num <= ranges[col].end ? num : null;
  };

  const isRowFilled = (row: number) =>
    ranges.every((_, col) => {
      const num = getNumber(row, col);
      return num === null || called.has(num);
    });

  return (
    <div className="number-grid-container">
      <h2 className="number-grid-title">Numbers Board</h2>
      <div className="bingo-board">
        <div className="board-headers">
          {COLUMN_HEADERS.map((h, colIndex) => {
            const { start, end } = ranges[colIndex];
            const allInColCalled = Array.from({ length: end - start + 1 }, (_, i) => start + i)
              .every(n => called.has(n));
            return (
              <div key={h} className={`column-header ${allInColCalled ? 'all-called' : ''}`}>
                {h}
              </div>
            );
          })}
        </div>
        <div className="board-body">
          {Array.from({ length: numbersPerCol }).map((_, rowIndex) => {
            const rowFilled = isRowFilled(rowIndex);
            return (
              <div key={rowIndex} className={`board-row ${rowFilled ? 'row-filled' : ''}`}>
                {ranges.map((_, colIndex) => {
                  const num = getNumber(rowIndex, colIndex);
                  return (
                    <div
                      key={colIndex}
                      data-testid={num !== null ? `board-cell-${num}` : undefined}
                      className={`number-cell ${num !== null && called.has(num) ? 'called' : ''} ${num === null ? 'empty' : ''}`}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const SettingsPanel: React.FC<{
  maxNumber: number,
  onMaxNumberChange: (newMax: number) => void
}> = ({ maxNumber, onMaxNumberChange }) => {
  const [localValue, setLocalValue] = useState(maxNumber.toString());

  useEffect(() => {
    setLocalValue(maxNumber.toString());
  }, [maxNumber]);

  const handleApply = () => {
    const val = parseInt(localValue, 10);
    if (!isNaN(val)) {
      onMaxNumberChange(val);
    }
    // Show the current value again; if the change was accepted the effect below
    // replaces it with the new maxNumber. Covers invalid, clamped and cancelled input.
    setLocalValue(maxNumber.toString());
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    }
  };

  return (
    <div className="settings-panel">
      <label className="settings-label">
        Max Number:
        <input
          type="number"
          min={MIN_NUMBER}
          max={MAX_NUMBER}
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleApply}
          onKeyDown={handleKeyDown}
          className="settings-input"
        />
      </label>
    </div>
  );
};

const CardActions: React.FC<{ onNewCard: () => void, newLabel: string }> = ({ onNewCard, newLabel }) => (
  <div className="bingo-card-actions">
    <ResetButton onClick={onNewCard} label={newLabel} style={{ background: 'rgba(0,0,0,0.1)', color: 'black', border: '1px solid #ccc' }} />
    <button className="next-button" onClick={() => window.print()} style={{ minWidth: 'auto' }}>
      Print
    </button>
  </div>
);

const BingoCardView: React.FC<{ card: BingoCard, maxNumber: number, onNewCard: () => void }> = ({ card, maxNumber, onNewCard }) => {
  const rows = getCardRows(maxNumber);

  return (
    <div className="bingo-card-container">
      <div className="bingo-card-header">
        <h2>BINGO (1-{maxNumber})</h2>
      </div>
      {/* Cells are emitted row by row; the CSS grid has 5 columns and flows by row. */}
      <div className="bingo-card-grid" data-testid="bingo-card-grid">
        {Array.from({ length: rows }).flatMap((_, rowIndex) =>
          card.map((col, colIndex) => {
            const value = col[rowIndex] ?? '';
            return (
              <div
                key={`${rowIndex}-${colIndex}`}
                data-col={colIndex}
                className={`bingo-card-cell ${value === FREE_SPACE ? 'free-space' : ''}`}
              >
                {value}
              </div>
            );
          })
        )}
      </div>
      <CardActions onNewCard={onNewCard} newLabel="New Card" />
    </div>
  );
};

const UkTicketView: React.FC<{ ticket: UkTicket, maxNumber: number, onNewTicket: () => void }> = ({ ticket, maxNumber, onNewTicket }) => {
  const cols = ticket[0]?.length ?? 0;
  return (
    <div className="bingo-card-container">
      <div className="bingo-card-header">
        <h2 className="uk-ticket-title">Bingo Ticket (1-{maxNumber})</h2>
      </div>
      {/* Column count varies with maxNumber; cells are emitted row by row. */}
      <div className="uk-ticket-grid" data-testid="uk-ticket-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {ticket.flatMap((row, rowIndex) =>
          row.map((value, colIndex) => (
            <div
              key={`${rowIndex}-${colIndex}`}
              data-row={rowIndex}
              data-col={colIndex}
              className={`uk-ticket-cell ${value === null ? 'blank' : ''}`}
            >
              {value ?? ''}
            </div>
          ))
        )}
      </div>
      <CardActions onNewCard={onNewTicket} newLabel="New Ticket" />
    </div>
  );
};

const CardFormatToggle: React.FC<{ format: CardFormat, onChange: (f: CardFormat) => void }> = ({ format, onChange }) => (
  <div className="card-format-toggle" role="group" aria-label="Card format">
    <button className={`tab-button ${format === 'us' ? 'active' : ''}`} aria-pressed={format === 'us'} onClick={() => onChange('us')}>
      US card (BINGO)
    </button>
    <button className={`tab-button ${format === 'uk' ? 'active' : ''}`} aria-pressed={format === 'uk'} onClick={() => onChange('uk')}>
      UK ticket
    </button>
  </div>
);

const App: React.FC = () => {
  const [maxNumber, setMaxNumber] = useState(DEFAULT_MAX_NUMBER);
  const [currentNumber, setCurrentNumber] = useState<number | null>(null);
  const [callName, setCallName] = useState("");
  const [calledNumbers, setCalledNumbers] = useState<number[]>([]);
  const [history, setHistory] = useState<number[]>([]);
  const [gameComplete, setGameComplete] = useState(false);
  const [activeTab, setActiveTab] = useState<'caller' | 'card'>('caller');
  // Cards live here so they survive switching tabs.
  const [cards, setCards] = useState<Cards>(() => generateCards(DEFAULT_MAX_NUMBER));
  const [cardFormat, setCardFormat] = useState<CardFormat>('us');

  const handleMaxNumberChange = (newMax: number) => {
    const clamped = Math.max(MIN_NUMBER, Math.min(MAX_NUMBER, newMax));
    // Blurring the input without changing the value must not wipe the game.
    if (clamped === maxNumber) return;
    if (calledNumbers.length > 0 && !window.confirm('Changing the max number will reset the current game. Continue?')) {
      return;
    }
    setMaxNumber(clamped);
    setCards(generateCards(clamped));
    handleReset();
  };

  const handleNextNumber = () => {
    const nextNum = generateNextNumber(calledNumbers, maxNumber);

    if (nextNum !== null) {
      const name = getBingoCallName(nextNum);

      setCurrentNumber(nextNum);
      setCallName(name);
      setCalledNumbers(prev => [...prev, nextNum]);
      setHistory(prev => [nextNum, ...prev]);

      if (calledNumbers.length + 1 === maxNumber) {
        setGameComplete(true);
      }
    }
  };

  const handleReset = () => {
    setCurrentNumber(null);
    setCallName("");
    setCalledNumbers([]);
    setHistory([]);
    setGameComplete(false);
  };

  return (
    <div className="app-container">
      <div className="header-controls">
        <div className="tab-nav">
          <button
            className={`tab-button ${activeTab === 'caller' ? 'active' : ''}`}
            onClick={() => setActiveTab('caller')}
          >
            Number Caller
          </button>
          <button
            className={`tab-button ${activeTab === 'card' ? 'active' : ''}`}
            onClick={() => setActiveTab('card')}
          >
            Printable Card
          </button>
        </div>
        <SettingsPanel
          maxNumber={maxNumber}
          onMaxNumberChange={handleMaxNumberChange}
        />
      </div>

      {activeTab === 'caller' ? (
        <div className="game-container">
          <div className="main-area">
            <NumberDisplay currentNumber={currentNumber} callName={callName} />
            <HistoryDisplay history={history.slice(1)} />
            <div className="button-container">
              <NextButton onClick={handleNextNumber} disabled={gameComplete} />
              {calledNumbers.length > 0 && <ResetButton onClick={handleReset} />}
            </div>
            {gameComplete && (
              <div className="game-complete">
                <h2>🎉 All Numbers Called! 🎉</h2>
                <p>Click "Reset Game" to start over</p>
              </div>
            )}
          </div>
          <div className="sidebar" style={{ overflowY: 'auto', maxHeight: '80vh' }}>
            <NumberGrid calledNumbers={calledNumbers} maxNumber={maxNumber} />
          </div>
        </div>
      ) : (
        <div className="card-tab">
          <CardFormatToggle format={cardFormat} onChange={setCardFormat} />
          {cardFormat === 'us' ? (
            <BingoCardView card={cards.us} maxNumber={maxNumber} onNewCard={() => setCards(c => ({ ...c, us: generateCard(maxNumber) }))} />
          ) : (
            <UkTicketView ticket={cards.uk} maxNumber={maxNumber} onNewTicket={() => setCards(c => ({ ...c, uk: generateUkTicket(maxNumber) }))} />
          )}
        </div>
      )}
    </div>
  );
};

export default App;
