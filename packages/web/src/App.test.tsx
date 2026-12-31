import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App, { FREE_SPACE, generateCard, generateNextNumber, getBingoCallName, getCardRows, getColumnRanges } from './App';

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
