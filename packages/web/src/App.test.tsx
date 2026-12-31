import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App, {
  FREE_SPACE, MAX_SHEETS, TICKETS_PER_SHEET, UK_TICKET_ROWS, generateCard, generateNextNumber, generateUkTicket, getBingoCallName,
  getCardRows, getColumnRanges, getUkColumnRanges, getUkNumbersPerRow,
} from './App';
import { CALL_STYLES, getCallName } from './callNames';

describe('Bingo Logic', () => {
  it('generateNextNumber returns a number within range', () => {
    const next = generateNextNumber([], 90);
    expect(next).toBeGreaterThanOrEqual(1);
    expect(next).toBeLessThanOrEqual(90);
  });

  it('generateNextNumber does not return already called numbers', () => {
    const called = [1, 2, 3];
    for (let i = 0; i < 100; i++) {
      const next = generateNextNumber(called, 5);
      if (next !== null) {
        expect(called).not.toContain(next);
      }
    }
  });

  it('getBingoCallName returns the correct name', () => {
    expect(getBingoCallName(1)).toBe("Kelly's Eye");
    expect(getBingoCallName(88)).toBe("Two Fat Ladies");
    expect(getBingoCallName(99)).toBe("");
  });
});

describe('Bingo Components', () => {
  it('renders the initial state correctly', () => {
    render(<App />);
    expect(screen.getByText(/Number Caller/i)).toBeInTheDocument();
    expect(screen.getByText(/Click "Next Number" to start!/i)).toBeInTheDocument();
  });

  it('generates a number and displays its call name when Next Number is clicked', () => {
    render(<App />);
    const nextButton = screen.getByRole('button', { name: /Next Number/i });

    fireEvent.click(nextButton);

    expect(screen.getByTestId('current-number')).toBeInTheDocument();
    expect(screen.getByTestId('call-name')).toBeInTheDocument();
    expect(screen.queryByText(/Click "Next Number" to start!/i)).not.toBeInTheDocument();
  });

  it('resets the game when Reset is clicked', () => {
    render(<App />);
    const nextButton = screen.getByRole('button', { name: /Next Number/i });

    fireEvent.click(nextButton);
    const resetButton = screen.getByRole('button', { name: /Reset Game/i });
    fireEvent.click(resetButton);

    expect(screen.getByText(/Click "Next Number" to start!/i)).toBeInTheDocument();
  });

  it('switches tabs to Printable Card', () => {
    render(<App />);
    const cardTabButton = screen.getByRole('button', { name: /Printable Card/i });

    fireEvent.click(cardTabButton);

    expect(screen.getByText(/BINGO \(1-/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /New Card/i })).toBeInTheDocument();
  });
  it('displays all numbers called message when game is complete', () => {
    render(<App />);
    const settingsInput = screen.getByLabelText(/Max Number:/i);
    fireEvent.change(settingsInput, { target: { value: '10' } });
    fireEvent.blur(settingsInput);

    const nextButton = screen.getByRole('button', { name: /Next Number/i });
    for (let i = 0; i < 10; i++) {
      fireEvent.click(nextButton);
    }

    expect(screen.getByRole('heading', { name: /All Numbers Called!/i })).toBeInTheDocument();
    expect(nextButton).toBeDisabled();
  });

  it('updates bingo card when max number changes', () => {
    render(<App />);
    const cardTabButton = screen.getByRole('button', { name: /Printable Card/i });
    fireEvent.click(cardTabButton);

    expect(screen.getByText(/BINGO \(1-50\)/i)).toBeInTheDocument();

    const settingsInput = screen.getByLabelText(/Max Number:/i);
    fireEvent.change(settingsInput, { target: { value: '75' } });
    fireEvent.blur(settingsInput);

    expect(screen.getByText(/BINGO \(1-75\)/i)).toBeInTheDocument();
  });
});

describe('Column ranges', () => {
  it('cover 1..max exactly once, contiguously, for every allowed max', () => {
    for (let max = 10; max <= 90; max++) {
      const ranges = getColumnRanges(max);
      expect(ranges).toHaveLength(5);
      expect(ranges[0].start).toBe(1);
      expect(ranges[4].end).toBe(max);
      for (let c = 1; c < 5; c++) expect(ranges[c].start).toBe(ranges[c - 1].end + 1);
      const sizes = ranges.map(r => r.end - r.start + 1);
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    }
  });

  it('splits 53 as 11,11,11,10,10', () => {
    expect(getColumnRanges(53).map(r => [r.start, r.end])).toEqual([[1, 11], [12, 22], [23, 33], [34, 43], [44, 53]]);
  });
});

describe('Card generation', () => {
  it('draws each column only from its own range, unique, sorted, with FREE in the middle when rows are odd', () => {
    for (let max = 10; max <= 90; max++) {
      const rows = getCardRows(max);
      const ranges = getColumnRanges(max);
      const card = generateCard(max);
      expect(card).toHaveLength(5);
      card.forEach((col, c) => {
        expect(col).toHaveLength(rows);
        const nums = col.filter((v): v is number => v !== FREE_SPACE);
        nums.forEach(n => {
          expect(n).toBeGreaterThanOrEqual(ranges[c].start);
          expect(n).toBeLessThanOrEqual(ranges[c].end);
        });
        expect(new Set(nums).size).toBe(nums.length);
        expect([...nums].sort((a, b) => a - b)).toEqual(nums);
      });
      const hasFree = rows % 2 !== 0 && rows >= 3;
      expect(card[2][Math.floor(rows / 2)] === FREE_SPACE).toBe(hasFree);
    }
  });
});

describe('Rendering', () => {
  it('renders the printable card row by row so each column holds its own letter range', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Printable Card/i }));
    const cells = Array.from(screen.getByTestId('bingo-card-grid').children) as HTMLElement[];
    const ranges = getColumnRanges(50);
    expect(cells).toHaveLength(25);
    cells.forEach((cell, i) => {
      // DOM order is row-major, so position i is column i % 5.
      expect(cell.dataset.col).toBe(String(i % 5));
      const text = cell.textContent ?? '';
      if (text === FREE_SPACE) return;
      const n = Number(text);
      expect(n).toBeGreaterThanOrEqual(ranges[i % 5].start);
      expect(n).toBeLessThanOrEqual(ranges[i % 5].end);
    });
    // The grid must not override the CSS column flow with an inline style.
    expect(screen.getByTestId('bingo-card-grid').getAttribute('style')).toBeNull();
  });

  it('shows every number 1..max on the board', () => {
    render(<App />);
    const input = screen.getByLabelText(/Max Number:/i);
    for (const max of [10, 53, 90]) {
      fireEvent.change(input, { target: { value: String(max) } });
      fireEvent.blur(input);
      for (let n = 1; n <= max; n++) expect(screen.getByTestId(`board-cell-${n}`)).toHaveTextContent(String(n));
      expect(screen.queryByTestId(`board-cell-${max + 1}`)).toBeNull();
    }
  });

  it('does not reset the game when the max number input is blurred unchanged', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Next Number/i }));
    const shown = screen.getByTestId('current-number').textContent;
    const input = screen.getByLabelText(/Max Number:/i);
    fireEvent.focus(input);
    fireEvent.blur(input);
    expect(screen.getByTestId('current-number').textContent).toBe(shown);
  });

  it('keeps the game and reverts the input when a mid-game max change is cancelled', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Next Number/i }));
    const input = screen.getByLabelText(/Max Number:/i) as HTMLInputElement;
    fireEvent.change(input, { target: { value: '75' } });
    fireEvent.blur(input);
    expect(confirmSpy).toHaveBeenCalled();
    expect(screen.getByTestId('current-number')).toBeInTheDocument();
    expect(input.value).toBe('50');
    confirmSpy.mockRestore();
  });

  it('keeps the same card when switching tabs', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Printable Card/i }));
    const before = screen.getByTestId('bingo-card-grid').textContent;
    fireEvent.click(screen.getByRole('button', { name: /Number Caller/i }));
    fireEvent.click(screen.getByRole('button', { name: /Printable Card/i }));
    expect(screen.getByTestId('bingo-card-grid').textContent).toBe(before);
  });
});

describe('UK ticket', () => {
  it('uses tens bands, merging a short last band, so columns shrink with the max', () => {
    const cols = (max: number) => getUkColumnRanges(max).map(r => `${r.start}-${r.end}`);
    expect(cols(90)).toEqual(['1-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70-79', '80-90']);
    expect(cols(50)).toEqual(['1-9', '10-19', '20-29', '30-39', '40-50']);
    expect(cols(53)).toEqual(['1-9', '10-19', '20-29', '30-39', '40-53']);
    expect(cols(55)).toEqual(['1-9', '10-19', '20-29', '30-39', '40-49', '50-55']);
    expect(cols(29)).toEqual(['1-9', '10-19', '20-29']);
    expect(cols(20)).toEqual(['1-9', '10-20']);
    expect(cols(10)).toEqual(['1-10']);
  });

  it('matches the real ticket at 90: 5 numbers per row over 9 columns', () => {
    expect(getUkNumbersPerRow(9)).toBe(5);
    expect(getUkNumbersPerRow(5)).toBe(3);
    expect(getUkNumbersPerRow(1)).toBe(1);
  });

  it('follows the ticket rules for every max, many times over', () => {
    for (let max = 10; max <= 90; max++) {
      const ranges = getUkColumnRanges(max);
      const perRow = getUkNumbersPerRow(ranges.length);
      for (let trial = 0; trial < 20; trial++) {
        const ticket = generateUkTicket(max);
        expect(ticket).toHaveLength(UK_TICKET_ROWS);
        ticket.forEach(row => {
          expect(row).toHaveLength(ranges.length);
          expect(row.filter(v => v !== null)).toHaveLength(perRow);
        });
        const seen = new Set<number>();
        ranges.forEach((range, c) => {
          const col = ticket.map(row => row[c]).filter((v): v is number => v !== null);
          expect(col.length).toBeGreaterThanOrEqual(1);
          col.forEach(n => {
            expect(n).toBeGreaterThanOrEqual(range.start);
            expect(n).toBeLessThanOrEqual(range.end);
            expect(seen.has(n)).toBe(false);
            seen.add(n);
          });
          expect([...col].sort((a, b) => a - b)).toEqual(col);
        });
      }
    }
  });

  it('shows one sheet of six tickets, kept across tabs and redrawn on New Tickets', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Printable Card/i }));
    fireEvent.click(screen.getByRole('button', { name: /UK ticket/i }));
    const sheets = screen.getAllByTestId('uk-sheet');
    expect(sheets).toHaveLength(1);
    expect(sheets[0]).toHaveTextContent('Sheet 1 of 1');
    const grids = screen.getAllByTestId('uk-ticket-grid');
    expect(grids).toHaveLength(TICKETS_PER_SHEET);
    for (let g = 1; g <= TICKETS_PER_SHEET; g++) expect(sheets[0]).toHaveTextContent(`Game ${g}`);
    grids.forEach(grid => {
      expect(grid.children).toHaveLength(3 * 5);
      expect(grid.querySelectorAll('.uk-ticket-cell:not(.blank)')).toHaveLength(9);
    });
    const before = sheets[0].textContent;

    fireEvent.click(screen.getByRole('button', { name: /Number Caller/i }));
    fireEvent.click(screen.getByRole('button', { name: /Printable Card/i }));
    expect(screen.getByTestId('uk-sheet').textContent).toBe(before);
    expect(screen.getByRole('button', { name: /UK ticket/i })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /New Tickets/i }));
    expect(screen.getByTestId('uk-sheet').textContent).not.toBe(before);
  });

  it('prints as many different sheets as asked, keeping the existing ones', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Printable Card/i }));
    fireEvent.click(screen.getByRole('button', { name: /UK ticket/i }));
    const first = screen.getByTestId('uk-sheet').querySelector('.uk-sheet-tickets')!.textContent;

    const input = screen.getByLabelText(/Sheets:/i);
    fireEvent.change(input, { target: { value: '15' } });
    fireEvent.blur(input);
    const sheets = screen.getAllByTestId('uk-sheet');
    expect(sheets).toHaveLength(15);
    expect(sheets[14]).toHaveTextContent('Sheet 15 of 15');
    expect(screen.getByRole('button', { name: /Print 15 sheets/i })).toBeInTheDocument();
    expect(sheets[0].querySelector('.uk-sheet-tickets')!.textContent).toBe(first);
    const contents = sheets.map(sh => sh.querySelector('.uk-sheet-tickets')!.textContent);
    expect(new Set(contents).size).toBe(15);

    fireEvent.change(input, { target: { value: '3' } });
    fireEvent.blur(input);
    expect(screen.getAllByTestId('uk-sheet')).toHaveLength(3);
    expect(screen.getAllByTestId('uk-sheet')[0].querySelector('.uk-sheet-tickets')!.textContent).toBe(first);

    fireEvent.change(input, { target: { value: '999' } });
    fireEvent.blur(input);
    expect(screen.getAllByTestId('uk-sheet')).toHaveLength(MAX_SHEETS);
  });

  it('narrows the tickets below 30 and lays out wide tickets one per row', () => {
    render(<App />);
    const input = screen.getByLabelText(/Max Number:/i);
    fireEvent.change(input, { target: { value: '20' } });
    fireEvent.blur(input);
    fireEvent.click(screen.getByRole('button', { name: /Printable Card/i }));
    fireEvent.click(screen.getByRole('button', { name: /UK ticket/i }));
    const grid = screen.getAllByTestId('uk-ticket-grid')[0];
    expect(grid.style.gridTemplateColumns).toBe('repeat(2, 1fr)');
    expect(grid.children).toHaveLength(3 * 2);
    expect(document.querySelector('.uk-sheet-tickets')).not.toHaveClass('wide');

    fireEvent.change(input, { target: { value: '90' } });
    fireEvent.blur(input);
    expect(screen.getAllByTestId('uk-ticket-grid')[0].style.gridTemplateColumns).toBe('repeat(9, 1fr)');
    expect(document.querySelector('.uk-sheet-tickets')).toHaveClass('wide');
  });
});

describe('Call styles', () => {
  it('has a distinct, reasonably short name for every number 1-90 in every style', () => {
    for (const { value: style } of CALL_STYLES) {
      const names = Array.from({ length: 90 }, (_, i) => getCallName(i + 1, style));
      names.forEach((name, i) => {
        expect(name, `${style} ${i + 1}`).not.toBe('');
        expect(name.length, `${style} ${i + 1}: ${name}`).toBeLessThanOrEqual(55);
      });
      expect(new Set(names).size, style).toBe(90);
      expect(getCallName(91, style)).toBe('');
    }
  });

  it('includes the requested examples', () => {
    expect(getCallName(6, 'geek')).toMatch(/first two primes/i);
    expect(getCallName(4, 'silly')).toBe('Man squatting doing a poo');
  });

  it('changes the displayed call name when the style changes, keeping the number', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Next Number/i }));
    const n = Number(screen.getByTestId('current-number').textContent);
    expect(screen.getByTestId('call-name')).toHaveTextContent(getCallName(n, 'traditional'));

    const select = screen.getByLabelText(/Calls:/i);
    fireEvent.change(select, { target: { value: 'geek' } });
    expect(screen.getByTestId('current-number')).toHaveTextContent(String(n));
    expect(screen.getByTestId('call-name')).toHaveTextContent(getCallName(n, 'geek'));

    fireEvent.change(select, { target: { value: 'silly' } });
    expect(screen.getByTestId('call-name')).toHaveTextContent(getCallName(n, 'silly'));

    // Changing style is not a game reset.
    expect(screen.getByRole('button', { name: /Reset Game/i })).toBeInTheDocument();
  });
});
