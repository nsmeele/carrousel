import type { Point, ArenaSize, Hand, FigureType, StartPosition } from '../types';
import { ARENA_DIMENSIONS, getLetterPosition, HOEFSLAG_DISTANCE } from '../constants/arena';
import {
  circlePoints,
  cubicBezierPoints,
  resamplePath,
  pathLength,
} from './geometry';

const SEGMENTS_PER_METER = 10; // Resolutie van de paden

/**
 * Converteert een StartPosition naar een Point in de arena
 */
export function startPositionToPoint(
  startPosition: StartPosition,
  arenaSize: ArenaSize
): Point {
  const dims = ARENA_DIMENSIONS[arenaSize];
  const h = HOEFSLAG_DISTANCE;

  switch (startPosition.type) {
    case 'letter': {
      const letterPos = getLetterPosition(arenaSize, startPosition.letter || 'A');
      if (letterPos) return letterPos;
      return { x: dims.width / 2, y: h }; // Fallback naar A
    }

    case 'center':
      return { x: dims.width / 2, y: dims.length / 2 }; // X

    case 'distance_long': {
      // Afstand op de lange zijde (y-as)
      const distance = startPosition.distance ?? 0;
      const side = startPosition.side ?? 'left';
      const x = side === 'left' ? h : dims.width - h;
      // Distance is vanaf A (y=0)
      const y = Math.min(Math.max(h, distance), dims.length - h);
      return { x, y };
    }

    case 'distance_short': {
      // Afstand op de korte zijde (x-as)
      const distance = startPosition.distance ?? 0;
      const side = startPosition.side ?? 'top';
      const y = side === 'top' ? h : dims.length - h;
      // Distance is vanaf linkerkant
      const x = Math.min(Math.max(h, distance), dims.width - h);
      return { x, y };
    }

    default:
      return { x: dims.width / 2, y: dims.length / 2 };
  }
}

/**
 * Genereer beschikbare startposities voor een arena
 * Elke 5 meter langs lange en korte zijden + letters + X
 */
export function getAvailableStartPositions(arenaSize: ArenaSize): StartPosition[] {
  const dims = ARENA_DIMENSIONS[arenaSize];
  const positions: StartPosition[] = [];

  // Letters
  const letters = arenaSize === '60m'
    ? ['A', 'K', 'V', 'E', 'S', 'H', 'C', 'M', 'R', 'B', 'P', 'F', 'D', 'X', 'G']
    : ['A', 'K', 'E', 'H', 'C', 'M', 'B', 'F', 'X'];

  for (const letter of letters) {
    positions.push({ type: 'letter', letter });
  }

  // Lange zijde posities (elke 5m)
  for (let y = 0; y <= dims.length; y += 5) {
    positions.push({ type: 'distance_long', distance: y, side: 'left' });
    positions.push({ type: 'distance_long', distance: y, side: 'right' });
  }

  // Korte zijde posities (elke 5m)
  for (let x = 0; x <= dims.width; x += 5) {
    positions.push({ type: 'distance_short', distance: x, side: 'top' });
    positions.push({ type: 'distance_short', distance: x, side: 'bottom' });
  }

  return positions;
}

/**
 * Format startpositie voor weergave
 */
export function formatStartPosition(pos: StartPosition): string {
  switch (pos.type) {
    case 'letter':
      return pos.letter || 'A';
    case 'center':
      return 'X';
    case 'distance_long':
      return `${pos.side === 'left' ? 'L' : 'R'}${pos.distance}m`;
    case 'distance_short':
      return `${pos.side === 'top' ? 'A' : 'C'}+${pos.distance}m`;
    default:
      return '?';
  }
}

interface FigureResult {
  path: Point[];
  duration: number; // Geschatte duur in seconden bij normale snelheid
}

// Helper: krijg arena dimensies
function getDimensions(arenaSize: ArenaSize) {
  return ARENA_DIMENSIONS[arenaSize];
}

// Bereken duur op basis van padlengte (gemiddelde snelheid ~4 m/s in draf)
function calculateDuration(path: Point[], speed: number = 4): number {
  return pathLength(path) / speed;
}

/**
 * Hele baan - rijdt de hoefslag rond
 */
export function wholeArena(
  arenaSize: ArenaSize,
  hand: Hand,
  startCorner: 'A' | 'C' = 'A'
): FigureResult {
  const dims = getDimensions(arenaSize);
  const h = HOEFSLAG_DISTANCE;
  const clockwise = hand === 'right';

  // Hoekpunten van de hoefslag (binnen de rand)
  // A = boven, C = onder, linker kant = x klein, rechter kant = x groot
  const corners = [
    { x: h, y: h },                          // Hoek bij A links (F kant)
    { x: dims.width - h, y: h },             // Hoek bij A rechts (K kant)
    { x: dims.width - h, y: dims.length - h }, // Hoek bij C rechts (H kant)
    { x: h, y: dims.length - h },            // Hoek bij C links (M kant)
  ];

  // Bepaal startpunt en richting
  let path: Point[] = [];
  const cornerRadius = 3; // Afgeronde hoeken

  if (clockwise) {
    // Rechterhand: A -> K -> H -> C -> M -> F -> A
    if (startCorner === 'A') {
      path = generateRoundedRectPath(corners, cornerRadius, true);
    } else {
      // Start bij C
      const reordered = [corners[2], corners[3], corners[0], corners[1]];
      path = generateRoundedRectPath(reordered, cornerRadius, true);
    }
  } else {
    // Linkerhand: A -> F -> M -> C -> H -> K -> A
    if (startCorner === 'A') {
      path = generateRoundedRectPath(corners, cornerRadius, false);
    } else {
      const reordered = [corners[2], corners[1], corners[0], corners[3]];
      path = generateRoundedRectPath(reordered, cornerRadius, false);
    }
  }

  return { path, duration: calculateDuration(path) };
}

/**
 * Halve baan - rijdt een halve hoefslag
 */
export function halfArena(
  arenaSize: ArenaSize,
  hand: Hand,
  half: 'top' | 'bottom' = 'top'
): FigureResult {
  const dims = getDimensions(arenaSize);
  const h = HOEFSLAG_DISTANCE;
  const midY = dims.length / 2;

  let corners: Point[];
  if (half === 'top') {
    corners = [
      { x: h, y: h },
      { x: dims.width - h, y: h },
      { x: dims.width - h, y: midY },
      { x: h, y: midY },
    ];
  } else {
    corners = [
      { x: h, y: midY },
      { x: dims.width - h, y: midY },
      { x: dims.width - h, y: dims.length - h },
      { x: h, y: dims.length - h },
    ];
  }

  const clockwise = hand === 'right';
  const path = generateRoundedRectPath(corners, 3, clockwise);

  return { path, duration: calculateDuration(path) };
}

/**
 * Afwenden - draai naar binnen op een bepaalde lijn
 * @param lineDistance - afstand vanaf de lange zijde (5, 10, 15 meter)
 * @param startY - waar op de lange zijde je afwendt (Y positie)
 */
export function turnDown(
  arenaSize: ArenaSize,
  hand: Hand,
  lineDistance: number,
  startY?: number
): FigureResult {
  const dims = getDimensions(arenaSize);
  const h = HOEFSLAG_DISTANCE;

  // Bepaal X positie van de lijn (vanaf linker- of rechterkant)
  const lineX = hand === 'left'
    ? h + lineDistance  // Vanaf linkerkant naar binnen
    : dims.width - h - lineDistance; // Vanaf rechterkant naar binnen

  // Startpositie op de hoefslag
  const startX = hand === 'left' ? h : dims.width - h;
  const y = startY ?? dims.length / 2;

  // Pad: bocht naar de lijn, dan rechtdoor
  const turnRadius = Math.min(lineDistance, 3);
  const clockwise = hand === 'right';

  const path: Point[] = [];

  // Start op hoefslag
  path.push({ x: startX, y });

  // Kwart cirkel bocht naar de lijn
  const centerX = hand === 'left' ? startX + turnRadius : startX - turnRadius;
  const centerY = y + turnRadius;

  const startAngle = hand === 'left' ? Math.PI : 0;
  const endAngle = Math.PI / 2;

  const turnPoints = circlePoints(
    { x: centerX, y: centerY },
    turnRadius,
    startAngle,
    endAngle,
    15,
    !clockwise
  );
  path.push(...turnPoints.slice(1));

  // Rechtdoor op de lijn naar het einde
  const endY = dims.length - h;
  const numPoints = Math.ceil((endY - (y + turnRadius)) * SEGMENTS_PER_METER / 3);
  for (let i = 1; i <= numPoints; i++) {
    const t = i / numPoints;
    path.push({
      x: lineX,
      y: (y + turnRadius) + t * (endY - (y + turnRadius)),
    });
  }

  return { path, duration: calculateDuration(path) };
}

/**
 * Helper: genereer afgeronde rechthoek pad
 */
function generateRoundedRectPath(
  corners: Point[],
  radius: number,
  clockwise: boolean
): Point[] {
  const path: Point[] = [];
  const n = corners.length;

  const order = clockwise ? [0, 1, 2, 3] : [0, 3, 2, 1];

  for (let i = 0; i < n; i++) {
    const idx = order[i];
    const nextIdx = order[(i + 1) % n];
    const corner = corners[idx];
    const nextCorner = corners[nextIdx];

    // Rechte lijn naar de hoek (minus radius)
    const dx = nextCorner.x - corner.x;
    const dy = nextCorner.y - corner.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    const nx = dx / len;
    const ny = dy / len;

    // Punten langs de rechte lijn
    const lineEnd = {
      x: nextCorner.x - nx * radius,
      y: nextCorner.y - ny * radius,
    };

    const numLinePoints = Math.ceil(len * SEGMENTS_PER_METER / 5);
    for (let j = 0; j <= numLinePoints; j++) {
      const t = j / numLinePoints;
      path.push({
        x: corner.x + nx * radius + t * (lineEnd.x - corner.x - nx * radius),
        y: corner.y + ny * radius + t * (lineEnd.y - corner.y - ny * radius),
      });
    }

    // Afgeronde hoek (kwart cirkel)
    // Dit is vereenvoudigd - voor echte ronde hoeken zou je bezier curves gebruiken
  }

  return path;
}

/**
 * Van hand veranderen diagonaal
 */
export function diagonalChange(
  arenaSize: ArenaSize,
  startLetter: string,
  endLetter: string
): FigureResult {
  const start = getLetterPosition(arenaSize, startLetter);
  const end = getLetterPosition(arenaSize, endLetter);

  if (!start || !end) {
    throw new Error(`Ongeldige letters: ${startLetter} -> ${endLetter}`);
  }

  const numPoints = Math.ceil(pathLength([start, end]) * SEGMENTS_PER_METER);
  const path = resamplePath([start, end], numPoints);

  return { path, duration: calculateDuration(path) };
}

/**
 * Van hand veranderen recht over de middenlijn (A-C of B-E)
 */
export function straightChange(
  arenaSize: ArenaSize,
  axis: 'ac' | 'be'
): FigureResult {
  const dims = getDimensions(arenaSize);
  let start: Point, end: Point;

  if (axis === 'ac') {
    start = { x: dims.width / 2, y: HOEFSLAG_DISTANCE };
    end = { x: dims.width / 2, y: dims.length - HOEFSLAG_DISTANCE };
  } else {
    start = { x: HOEFSLAG_DISTANCE, y: dims.length / 2 };
    end = { x: dims.width - HOEFSLAG_DISTANCE, y: dims.length / 2 };
  }

  const numPoints = Math.ceil(pathLength([start, end]) * SEGMENTS_PER_METER);
  const path = resamplePath([start, end], numPoints);

  return { path, duration: calculateDuration(path) };
}

/**
 * Door een S van hand veranderen - recht over het midden
 */
export function sChange(
  arenaSize: ArenaSize,
  startHand: Hand,
  startY: number
): FigureResult {
  const dims = getDimensions(arenaSize);
  const midX = dims.width / 2;
  const sHeight = 20;

  const startX = startHand === 'left' ? HOEFSLAG_DISTANCE : dims.width - HOEFSLAG_DISTANCE;
  const endX = startHand === 'left' ? dims.width - HOEFSLAG_DISTANCE : HOEFSLAG_DISTANCE;

  const start: Point = { x: startX, y: startY };
  const end: Point = { x: endX, y: startY + sHeight };

  const cp1: Point = { x: startX, y: startY + sHeight * 0.4 };
  const cp2: Point = { x: midX, y: startY + sHeight * 0.3 };
  const mid: Point = { x: midX, y: startY + sHeight * 0.5 };
  const cp3: Point = { x: midX, y: startY + sHeight * 0.7 };
  const cp4: Point = { x: endX, y: startY + sHeight * 0.6 };

  const firstHalf = cubicBezierPoints(start, cp1, cp2, mid, 30);
  const secondHalf = cubicBezierPoints(mid, cp3, cp4, end, 30);

  const path = [...firstHalf, ...secondHalf.slice(1)];

  return { path, duration: calculateDuration(path) };
}

/**
 * Door een S van hand veranderen - op de volte
 * Kleinere S-beweging binnen een volte cirkel
 */
export function sChangeOnVolte(
  _arenaSize: ArenaSize,
  center: Point,
  diameter: number,
  startHand: Hand
): FigureResult {
  const radius = diameter / 2;
  const sRadius = radius * 0.4; // S-boog is kleiner dan de volte

  // Start en eind op de volte cirkel
  const clockwise = startHand === 'right';
  const startAngle = clockwise ? 0 : Math.PI;

  const startPoint: Point = {
    x: center.x + radius * Math.cos(startAngle),
    y: center.y + radius * Math.sin(startAngle),
  };

  // S-vorm: twee halve cirkels tegengesteld
  const path: Point[] = [startPoint];

  // Eerste boog (naar binnen)
  const center1: Point = {
    x: startPoint.x + (clockwise ? -sRadius : sRadius),
    y: startPoint.y,
  };
  const arc1 = circlePoints(center1, sRadius, startAngle, startAngle + Math.PI, 20, !clockwise);
  path.push(...arc1.slice(1));

  // Tweede boog (naar buiten)
  const midPoint = path[path.length - 1];
  const center2: Point = {
    x: midPoint.x + (clockwise ? -sRadius : sRadius),
    y: midPoint.y,
  };
  const arc2 = circlePoints(center2, sRadius, startAngle + Math.PI, startAngle + Math.PI * 2, 20, !clockwise);
  path.push(...arc2.slice(1));

  return { path, duration: calculateDuration(path, 3) };
}

/**
 * Door een S van hand veranderen - bij een hoekletter
 * Kleinere S-beweging in de hoek
 */
export function sChangeAtCorner(
  arenaSize: ArenaSize,
  cornerLetter: string,
  startHand: Hand
): FigureResult {
  const dims = getDimensions(arenaSize);
  const h = HOEFSLAG_DISTANCE;
  const sSize = 8; // Grootte van de S in meters

  // Bepaal hoekpositie
  let cornerPos = getLetterPosition(arenaSize, cornerLetter);
  if (!cornerPos) {
    // Fallback naar F hoek
    cornerPos = { x: h, y: 6 };
  }

  // Bepaal richting op basis van welke hoek en hand
  const isLeftSide = cornerPos.x < dims.width / 2;
  const isTopHalf = cornerPos.y < dims.length / 2;

  // Bij linkerhand wordt de S gespiegeld
  const handFactor = startHand === 'left' ? -1 : 1;

  const startX = isLeftSide ? h : dims.width - h;
  const endX = isLeftSide ? h + sSize : dims.width - h - sSize;
  const direction = (isTopHalf ? 1 : -1) * handFactor; // Naar beneden of boven, afhankelijk van hand

  const start: Point = { x: startX, y: cornerPos.y };
  const end: Point = { x: endX, y: cornerPos.y + direction * sSize };

  const midX = (startX + endX) / 2;
  const midY = cornerPos.y + direction * sSize / 2;

  const cp1: Point = { x: startX, y: cornerPos.y + direction * sSize * 0.3 };
  const cp2: Point = { x: midX, y: midY - direction * sSize * 0.2 };
  const mid: Point = { x: midX, y: midY };
  const cp3: Point = { x: midX, y: midY + direction * sSize * 0.2 };
  const cp4: Point = { x: endX, y: end.y - direction * sSize * 0.3 };

  const firstHalf = cubicBezierPoints(start, cp1, cp2, mid, 20);
  const secondHalf = cubicBezierPoints(mid, cp3, cp4, end, 20);

  const path = [...firstHalf, ...secondHalf.slice(1)];

  return { path, duration: calculateDuration(path, 3) };
}

/**
 * Rechtsomkeert (180 graden draai)
 */
export function turnAbout(
  _arenaSize: ArenaSize,
  position: Point,
  hand: Hand
): FigureResult {
  const radius = 3;
  const clockwise = hand === 'right';

  const centerOffset = clockwise ? radius : -radius;
  const center: Point = { x: position.x + centerOffset, y: position.y };

  const startAngle = clockwise ? Math.PI : 0;
  const endAngle = clockwise ? 0 : Math.PI;

  const path = circlePoints(center, radius, startAngle, endAngle, 30, clockwise);

  return { path, duration: calculateDuration(path, 2) };
}

/**
 * Volte (cirkel)
 */
export function volte(
  _arenaSize: ArenaSize,
  center: Point,
  diameter: number,
  hand: Hand
): FigureResult {
  const radius = diameter / 2;
  const clockwise = hand === 'right';

  const startAngle = clockwise ? -Math.PI / 2 : Math.PI / 2;
  const endAngle = startAngle + (clockwise ? -Math.PI * 2 : Math.PI * 2);

  const segments = Math.ceil(Math.PI * diameter * SEGMENTS_PER_METER);
  const path = circlePoints(center, radius, startAngle, endAngle, segments, clockwise);

  return { path, duration: calculateDuration(path) };
}

/**
 * Slangevolte (serpentine)
 */
export function serpentine(
  arenaSize: ArenaSize,
  loops: 3 | 4 | 5,
  startHand: Hand
): FigureResult {
  const dims = getDimensions(arenaSize);
  const usableLength = dims.length - 2 * HOEFSLAG_DISTANCE;
  const loopHeight = usableLength / loops;
  const amplitude = (dims.width - 2 * HOEFSLAG_DISTANCE) / 2;
  const midX = dims.width / 2;

  const path: Point[] = [];
  const pointsPerLoop = 40;

  let direction = startHand === 'left' ? 1 : -1;

  for (let loop = 0; loop < loops; loop++) {
    const loopStartY = HOEFSLAG_DISTANCE + loop * loopHeight;

    for (let i = 0; i <= pointsPerLoop; i++) {
      const t = i / pointsPerLoop;
      const y = loopStartY + t * loopHeight;
      const phase = Math.PI * t;
      const x = midX + direction * amplitude * Math.sin(phase);

      path.push({ x, y });
    }

    direction *= -1;
  }

  return { path, duration: calculateDuration(path) };
}

// Hoofdfunctie om een figuur te genereren
export function generateFigure(
  type: FigureType,
  arenaSize: ArenaSize,
  options: {
    startLetter?: string;
    endLetter?: string;
    hand?: Hand;
    position?: Point;
    startY?: number;
    startPosition?: StartPosition;
    variant?: string;
  } = {}
): FigureResult {
  const { startLetter, endLetter, hand = 'right', startPosition, variant } = options;
  const dims = getDimensions(arenaSize);

  // Bepaal positie uit startPosition of fallback naar options.position/startY
  let position = options.position;
  let startY = options.startY ?? 10;

  if (startPosition) {
    const pos = startPositionToPoint(startPosition, arenaSize);
    position = pos;
    startY = pos.y;
  }

  switch (type) {
    // Rijbaan figuren
    case 'whole_arena':
      return wholeArena(arenaSize, hand);

    case 'half_arena':
      return halfArena(arenaSize, hand);

    case 'turn_down_center':
      return turnDown(arenaSize, hand, 10, startY); // 10m = middenlijn

    case 'turn_down_5m':
      return turnDown(arenaSize, hand, 5, startY); // 5m = kwartlijn

    case 'turn_down_10m':
      return turnDown(arenaSize, hand, 10, startY);

    case 'turn_down_15m':
      return turnDown(arenaSize, hand, 15, startY);

    // Afwenden (recht over middenlijn)
    case 'afwenden': {
      // Variant bepaalt richting: A-C, C-A, B-E, E-B
      if (variant === 'B-E' || variant === 'E-B') {
        return straightChange(arenaSize, 'be');
      }
      // Default en A-C/C-A varianten
      return straightChange(arenaSize, 'ac');
    }

    // Hand veranderen
    case 'diagonal_change': {
      // Variant bepaalt de letters: K-M, M-K, H-F, F-H
      if (variant) {
        const [from, to] = variant.split('-');
        return diagonalChange(arenaSize, from, to);
      }
      return diagonalChange(arenaSize, startLetter || 'K', endLetter || 'M');
    }

    case 's_change':
      return sChange(arenaSize, hand, startY);

    case 's_change_volte':
      return sChangeOnVolte(
        arenaSize,
        position || { x: dims.width / 2, y: dims.length / 2 },
        10, // Standaard volte diameter
        hand
      );

    case 's_change_corner':
      return sChangeAtCorner(
        arenaSize,
        startLetter || 'F',
        hand
      );

    case 'turn_about':
      return turnAbout(
        arenaSize,
        position || { x: dims.width / 2, y: dims.length / 2 },
        hand
      );

    // Voltes - nu met startPosition ondersteuning
    case 'volte_5':
      return volte(arenaSize, position || { x: dims.width / 2, y: dims.length / 2 }, 5, hand);

    case 'volte_10':
      return volte(arenaSize, position || { x: dims.width / 2, y: dims.length / 2 }, 10, hand);

    case 'volte_15':
      return volte(arenaSize, position || { x: dims.width / 2, y: dims.length / 2 }, 15, hand);

    case 'volte_20':
      return volte(arenaSize, position || { x: dims.width / 2, y: dims.length / 2 }, 20, hand);

    // Slangevoltes
    case 'serpentine_3':
      return serpentine(arenaSize, 3, hand);

    case 'serpentine_4':
      return serpentine(arenaSize, 4, hand);

    case 'serpentine_5':
      return serpentine(arenaSize, 5, hand);

    case 'cross_pass':
      // Door elkaar rijden - basis pad is een rechte lijn over B-E
      return straightChange(arenaSize, 'be');

    default:
      throw new Error(`Onbekend figuur type: ${type}`);
  }
}

// Labels voor de UI - gegroepeerd
export const FIGURE_LABELS: Record<FigureType, string> = {
  // Rijbaan
  whole_arena: 'Hele baan',
  half_arena: 'Halve baan',
  turn_down_center: 'Afwenden middenlijn',
  turn_down_5m: 'Afwenden 5m lijn',
  turn_down_10m: 'Afwenden 10m lijn',
  turn_down_15m: 'Afwenden 15m lijn',
  // Afwenden
  afwenden: 'Afwenden',
  // Hand veranderen
  diagonal_change: 'Van hand veranderen diagonaal',
  s_change: 'Door een S (midden)',
  s_change_volte: 'Door een S (op volte)',
  s_change_corner: 'Door een S (hoekletter)',
  turn_about: 'Rechtsomkeert',
  // Slangevoltes
  serpentine_3: 'Slangevolte (3 bogen)',
  serpentine_4: 'Slangevolte (4 bogen)',
  serpentine_5: 'Slangevolte (5 bogen)',
  // Voltes
  volte_5: 'Volte 5 meter',
  volte_10: 'Volte 10 meter',
  volte_15: 'Volte 15 meter',
  volte_20: 'Volte 20 meter',
  // Speciaal
  cross_pass: 'Door elkaar rijden',
};

// Labels voor varianten
export const VARIANT_LABELS: Record<string, string> = {
  // Afwenden varianten
  'A-C': 'A naar C',
  'C-A': 'C naar A',
  'B-E': 'B naar E',
  'E-B': 'E naar B',
  // Diagonaal varianten
  'K-M': 'K naar M',
  'M-K': 'M naar K',
  'H-F': 'H naar F',
  'F-H': 'F naar H',
};

// Groepering voor UI
export const FIGURE_GROUPS: { label: string; figures: FigureType[] }[] = [
  {
    label: 'Rijbaan',
    figures: ['whole_arena', 'half_arena', 'turn_down_5m', 'turn_down_center', 'turn_down_10m', 'turn_down_15m'],
  },
  {
    label: 'Afwenden',
    figures: ['afwenden'],
  },
  {
    label: 'Van hand veranderen',
    figures: ['diagonal_change', 's_change', 's_change_volte', 's_change_corner', 'turn_about'],
  },
  {
    label: 'Slangevoltes',
    figures: ['serpentine_3', 'serpentine_4', 'serpentine_5'],
  },
  {
    label: 'Voltes',
    figures: ['volte_5', 'volte_10', 'volte_15', 'volte_20'],
  },
  {
    label: 'Speciaal',
    figures: ['cross_pass'],
  },
];

// Figuren die startpositie ondersteunen
export const FIGURES_WITH_START_POSITION: FigureType[] = [
  'turn_down_5m',
  'turn_down_center',
  'turn_down_10m',
  'turn_down_15m',
  'volte_5',
  'volte_10',
  'volte_15',
  'volte_20',
  's_change',
  's_change_volte',
  'turn_about',
];
