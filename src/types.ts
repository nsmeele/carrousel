// Types voor Carrouselproeven App

export type ArenaSize = '40m' | '60m';

export interface Point {
  x: number;
  y: number;
}

// Individueel paard
export interface Horse {
  id: number;
  color: string;
  position: Point;
  rotation: number;
}

// Kolonne (links of rechts)
export type KolonneSide = 'left' | 'right';

// Sectie binnen een kolonne (voorkant of achterkant)
// Bij 8 paarden (4 per kolonne): sectie 1 = paard 0-1, sectie 2 = paard 2-3
export type SectionNumber = 1 | 2;

// Paard in een kolonne met positie en sectie
export interface KolonneHorse {
  horseId: number;
  kolonne: KolonneSide;
  rankPosition: number; // 0 = kopruiter (sectiehoofd), 1 = tweede, etc.
  section: SectionNumber; // 1 = voorkant, 2 = achterkant
  rankInSection: number; // positie binnen de sectie (0 = sectiehoofd)
}

// Formatie types
export type FormationType =
  | 'single_file'    // Kolonne: allemaal achter elkaar (1 breed)
  | 'pairs'          // Setjes: 2 naast elkaar
  | 'triples'        // 3 naast elkaar
  | 'quads'          // 4 naast elkaar
  | 'line';          // Allemaal naast elkaar (hele groep)

export interface Formation {
  type: FormationType;
  spacingLateral: number;  // afstand naast elkaar (meters)
  spacingLongitudinal: number; // afstand achter elkaar (meters)
}

// Figuur types
export type FigureType =
  // Rijbaan figuren
  | 'whole_arena'
  | 'half_arena'
  | 'turn_down_center'
  | 'turn_down_5m'
  | 'turn_down_10m'
  | 'turn_down_15m'
  // Afwenden (recht over middenlijn)
  | 'afwenden'
  // Van hand veranderen
  | 'diagonal_change'
  | 's_change'
  | 's_change_volte'     // S op de volte
  | 's_change_corner'    // S bij hoekletter
  | 'turn_about'
  // Slangevoltes
  | 'serpentine_3'
  | 'serpentine_4'
  | 'serpentine_5'
  // Voltes
  | 'volte_5'
  | 'volte_10'
  | 'volte_15'
  | 'volte_20'
  // Speciale figuren
  | 'cross_pass';       // Door elkaar rijden (kruisen)

// Varianten voor figuren met meerdere richtingen
export type AfwendenVariant = 'A-C' | 'C-A' | 'B-E' | 'E-B';
export type DiagonalVariant = 'K-M' | 'M-K' | 'H-F' | 'F-H';

// Union type voor alle varianten
export type FigureVariant = AfwendenVariant | DiagonalVariant;

// Configuratie voor welke figuren varianten hebben
export const FIGURE_VARIANTS: Partial<Record<FigureType, readonly string[]>> = {
  afwenden: ['A-C', 'C-A', 'B-E', 'E-B'] as const,
  diagonal_change: ['K-M', 'M-K', 'H-F', 'F-H'] as const,
};

// Startpositie voor figuren - kan een letter, X, of een afstand in meters zijn
export type StartPositionType =
  | 'letter'           // Bij een letter (A, K, F, etc.)
  | 'distance_long'    // Afstand op lange zijde (elke 5m)
  | 'distance_short'   // Afstand op korte zijde (elke 5m)
  | 'center';          // Op X (centrum)

export interface StartPosition {
  type: StartPositionType;
  letter?: string;           // Voor letter type
  distance?: number;         // Voor distance types (in meters)
  side?: 'left' | 'right' | 'top' | 'bottom'; // Welke zijde
}

export type Hand = 'left' | 'right';

// Welke kolonnes voeren dit figuur uit
export type KolonneSelection = 'left' | 'right' | 'both';

// Timing mode voor wave effecten
export type TimingMode =
  | 'sync'           // Allemaal tegelijk
  | 'wave'           // Kopruiter eerst, rest volgt met delay
  | 'wave_reverse';  // Achterste eerst

// Passeer mode: hoe kolonnes elkaar passeren
export type PassMode =
  | 'none'           // Geen passeren (parallel rijden)
  | 'through'        // Door elkaar (linkerhand geven)
  | 'alongside';     // Langs elkaar (naast elkaar passeren)

// Welke secties passeren elkaar
export type SectionPassConfig = {
  leftSection: SectionNumber;  // welke sectie van links
  rightSection: SectionNumber; // passeert welke sectie van rechts
};

export interface FigureConfig {
  type: FigureType;
  variant?: FigureVariant;    // richting/variant voor figuren met meerdere opties
  hand?: Hand;
  kolonnes: KolonneSelection;  // welke kolonne(s)
  formation: Formation;
  timing: TimingMode;
  waveDelay?: number;         // seconden delay per paard bij wave
  mirrorKolonnes?: boolean;   // kolonnes doen gespiegeld (L doet links, R doet rechts)
  // Startpositie
  startPosition?: StartPosition; // waar het figuur begint
  // Passeer configuratie
  passMode?: PassMode;        // hoe paarden elkaar passeren
  sectionPasses?: SectionPassConfig[]; // welke secties passeren elkaar
}

export interface ProefStep {
  figureConfig: FigureConfig;
  duration: number;
}

export interface Proef {
  id: string;
  name: string;
  steps: ProefStep[];
}

// Globale carrousel state
export interface CarrouselConfig {
  arenaSize: ArenaSize;
  numHorses: number;          // totaal aantal paarden (2-16)
  horses: Horse[];
  kolonneAssignments: KolonneHorse[]; // welk paard in welke kolonne
}

// Arena letters
export interface ArenaLetter {
  letter: string;
  position: Point;
}

// Default formaties
export const DEFAULT_FORMATIONS: Record<FormationType, Formation> = {
  single_file: { type: 'single_file', spacingLateral: 0, spacingLongitudinal: 4 },
  pairs: { type: 'pairs', spacingLateral: 2, spacingLongitudinal: 4 },
  triples: { type: 'triples', spacingLateral: 2, spacingLongitudinal: 4 },
  quads: { type: 'quads', spacingLateral: 2, spacingLongitudinal: 4 },
  line: { type: 'line', spacingLateral: 2, spacingLongitudinal: 0 },
};
