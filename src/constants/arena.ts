import type { ArenaLetter, ArenaSize, Point } from '../types';

// Arena afmetingen in meters
export const ARENA_DIMENSIONS: Record<ArenaSize, { width: number; length: number }> = {
  '40m': { width: 20, length: 40 },
  '60m': { width: 20, length: 60 },
};

// Letters posities voor 60m bak (x, y in meters)
// Breedte = 20m (x-as), Lengte = 60m (y-as)
// A is bovenaan (y=0), C is onderaan (y=60)
const LETTERS_60M: ArenaLetter[] = [
  // Korte kanten
  { letter: 'A', position: { x: 10, y: 0 } },
  { letter: 'C', position: { x: 10, y: 60 } },

  // Lange kanten midden
  { letter: 'B', position: { x: 0, y: 30 } },
  { letter: 'E', position: { x: 20, y: 30 } },

  // Centrum
  { letter: 'X', position: { x: 10, y: 30 } },

  // Middenlijn extra punten
  { letter: 'D', position: { x: 10, y: 10 } },
  { letter: 'G', position: { x: 10, y: 50 } },

  // Linker lange kant (van A naar C)
  { letter: 'F', position: { x: 0, y: 6 } },
  { letter: 'P', position: { x: 0, y: 18 } },
  { letter: 'R', position: { x: 0, y: 42 } },
  { letter: 'M', position: { x: 0, y: 54 } },

  // Rechter lange kant (van A naar C)
  { letter: 'K', position: { x: 20, y: 6 } },
  { letter: 'V', position: { x: 20, y: 18 } },
  { letter: 'S', position: { x: 20, y: 42 } },
  { letter: 'H', position: { x: 20, y: 54 } },
];

// Letters posities voor 40m bak
const LETTERS_40M: ArenaLetter[] = [
  // Korte kanten
  { letter: 'A', position: { x: 10, y: 0 } },
  { letter: 'C', position: { x: 10, y: 40 } },

  // Lange kanten midden
  { letter: 'B', position: { x: 0, y: 20 } },
  { letter: 'E', position: { x: 20, y: 20 } },

  // Centrum
  { letter: 'X', position: { x: 10, y: 20 } },

  // Linker lange kant
  { letter: 'F', position: { x: 0, y: 6 } },
  { letter: 'M', position: { x: 0, y: 34 } },

  // Rechter lange kant
  { letter: 'K', position: { x: 20, y: 6 } },
  { letter: 'H', position: { x: 20, y: 34 } },
];

export const ARENA_LETTERS: Record<ArenaSize, ArenaLetter[]> = {
  '40m': LETTERS_40M,
  '60m': LETTERS_60M,
};

// Helper om letter positie te krijgen
export function getLetterPosition(arenaSize: ArenaSize, letter: string): Point | null {
  const letters = ARENA_LETTERS[arenaSize];
  const found = letters.find(l => l.letter === letter);
  return found?.position ?? null;
}

// Hoefslag afstand vanaf de rand (waar paarden normaal rijden)
export const HOEFSLAG_DISTANCE = 1.5; // meter

// Paard afmetingen (voor visualisatie)
export const HORSE_LENGTH = 2.5; // meter
export const HORSE_WIDTH = 0.8;  // meter

// Standaard afstand tussen paarden in een setje
export const DEFAULT_SETJE_SPACING = 2; // meter

// Standaard afstand tussen setjes (achter elkaar)
export const DEFAULT_SETJE_DISTANCE = 4; // meter (van staart tot neus)

// Kleuren voor de setjes
export const SETJE_COLORS = [
  ['#e74c3c', '#c0392b'], // Rood
  ['#3498db', '#2980b9'], // Blauw
  ['#2ecc71', '#27ae60'], // Groen
  ['#f39c12', '#d68910'], // Oranje
  ['#9b59b6', '#8e44ad'], // Paars
  ['#1abc9c', '#16a085'], // Turquoise
  ['#e91e63', '#c2185b'], // Roze
  ['#795548', '#5d4037'], // Bruin
];
