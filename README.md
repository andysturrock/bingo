# Bingo Number Caller

A modern, professional Bingo Number Caller application built with React, Vite, and TypeScript. This application provides a beautiful interface for calling numbers and generating printable Bingo cards.

Live at **https://bingo.sturrock.org** (deployed from `main` by the `Deploy` workflow; the domain is the `DOMAIN_NAME` repository secret).

## Features

-   **Bingo Number Caller**: Call random numbers, each exactly once, with a call name in one of three styles, chosen from the "Calls" menu: Traditional (the classic English calls), Geek (a maths, science or computing fact, e.g. 6 is "Product of the first two primes (2 × 3)") or Silly (daft, family-friendly jokes, e.g. 4 is "Man squatting doing a poo"). Switching style mid-game just changes how the current number is announced.
-   **Configurable Range**: Set the maximum number for your game, from 10 to 90 (default 50). Changing it mid-game asks for confirmation, because it resets the game.
-   **B/I/N/G/O Columns**: Numbers 1 to max are split into five columns as evenly as possible (for example, 53 splits as 1-11, 12-22, 23-33, 34-43, 44-53). The Numbers Board and the printable card use the same split.
-   **Printable Cards**: Generate and print Bingo cards with five columns and one row per ten numbers (max 50 gives a 5x5 card, max 90 gives 9 rows). Cards with an odd number of rows (3 or more) have a "FREE" space in the centre. The card stays the same when you switch tabs; "New Card" draws another.
-   **UK-Style Tickets**: Switch the Printable Card tab to "UK ticket" for a ticket scaled from the UK 90-ball format: 3 rows, one column per tens band (1-9, 10-19, ...; a final band of fewer than 5 numbers joins the one before, as 90 joins 80-89), each row about 5/9 full, every column used, and numbers sorted down each column. Max 90 gives the real 9-column ticket with 5 numbers per row; max 50 gives 5 columns with 3 per row; the ticket narrows below 30 (max 20 gives 2 columns).
-   **Printable Ticket Sheets**: UK tickets print as A4 sheets, one per player, each with a different ticket for each of 6 games (two across at up to 6 columns, one per row for wider tickets). Set "Sheets" to the number of players to print that many different sheets in one go; don't use the print dialog's copies setting, which would give everyone identical tickets.
-   **Modern Design**: Vibrant, glassmorphism-inspired UI with smooth animations and responsive layout.
-   **TypeScript Driven**: Fully typed codebase for reliability and maintainability.
-   **WSL2 Integration**: Supports advanced agentic coding via the [wsl2-browser-bridge](https://github.com/andysturrock/wsl2-browser-bridge).

## Tech Stack

-   **Frontend**: React 19, TypeScript
-   **Build Tool**: Vite
-   **Styling**: Vanilla CSS with modern features (Gradients, Glassmorphism, CSS Variables)

## Getting Started

### Prerequisites

-   Node.js (v18 or higher recommended)
-   npm

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/andysturrock/bingo.git
    cd bingo
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

### Running the App

Start the development server:
```bash
npm run dev
```
The application will be available at `http://localhost:5173`.

### Building for Production

To create an optimized production build:
```bash
npm run build
```
The output will be in `packages/web/dist`.

## Git Workflow

The project uses the `main` branch as the primary branch. Make changes on a branch and open a pull request; CI runs lint, build and tests on it. Merging to `main` triggers the `Deploy` workflow.

## License

MIT
