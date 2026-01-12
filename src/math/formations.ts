import type {
  Point,
  Formation,
  FormationType,
  KolonneHorse,
  KolonneSide,
  TimingMode,
  SectionNumber,
} from '../types';

/**
 * Berekent de offset positie van een paard binnen een formatie
 *
 * @param rankPosition - positie in de kolonne (0 = kopruiter)
 * @param formation - de formatie configuratie
 * @param totalInKolonne - totaal aantal paarden in deze kolonne
 * @param kolonneSide - links of rechts kolonne
 * @returns offset ten opzichte van het referentiepunt
 */
export function getFormationOffset(
  rankPosition: number,
  formation: Formation,
  totalInKolonne: number,
  kolonneSide: KolonneSide
): Point {
  const { type, spacingLateral, spacingLongitudinal } = formation;

  // Bereken rij en kolom positie binnen de formatie
  let row: number;
  let col: number;
  let numCols: number;

  switch (type) {
    case 'single_file':
      // Allemaal achter elkaar
      row = rankPosition;
      col = 0;
      numCols = 1;
      break;

    case 'pairs':
      // 2 naast elkaar
      row = Math.floor(rankPosition / 2);
      col = rankPosition % 2;
      numCols = 2;
      break;

    case 'triples':
      // 3 naast elkaar
      row = Math.floor(rankPosition / 3);
      col = rankPosition % 3;
      numCols = 3;
      break;

    case 'quads':
      // 4 naast elkaar
      row = Math.floor(rankPosition / 4);
      col = rankPosition % 4;
      numCols = 4;
      break;

    case 'line':
      // Allemaal naast elkaar
      row = 0;
      col = rankPosition;
      numCols = totalInKolonne;
      break;

    default:
      row = rankPosition;
      col = 0;
      numCols = 1;
  }

  // Bereken laterale offset (centreren rond de middenlijn)
  const lateralOffset = (col - (numCols - 1) / 2) * spacingLateral;

  // Longitudinale offset (achter de kopruiter)
  const longitudinalOffset = row * spacingLongitudinal;

  // Bij rechter kolonne spiegelen we de laterale offset
  const finalLateralOffset = kolonneSide === 'right' ? -lateralOffset : lateralOffset;

  return {
    x: finalLateralOffset,
    y: longitudinalOffset,
  };
}

/**
 * Berekent de timing offset voor een paard bij wave effecten
 *
 * @param rankPosition - positie in de kolonne (0 = kopruiter)
 * @param timing - timing mode
 * @param waveDelay - delay per positie in seconden
 * @param totalInKolonne - totaal aantal in kolonne
 * @returns timing offset in seconden
 */
export function getTimingOffset(
  rankPosition: number,
  timing: TimingMode,
  waveDelay: number,
  totalInKolonne: number
): number {
  switch (timing) {
    case 'sync':
      return 0;

    case 'wave':
      // Kopruiter eerst, rest volgt
      return rankPosition * waveDelay;

    case 'wave_reverse':
      // Achterste eerst
      return (totalInKolonne - 1 - rankPosition) * waveDelay;

    default:
      return 0;
  }
}

/**
 * Past de formatie offset toe op een punt, rekening houdend met de rijrichting
 *
 * @param basePoint - het basispunt op het pad
 * @param offset - de formatie offset
 * @param rotation - de rijrichting in radialen
 * @returns het getransformeerde punt
 */
export function applyFormationOffset(
  basePoint: Point,
  offset: Point,
  rotation: number
): Point {
  // Roteer de offset zodat het relatief is aan de rijrichting
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);

  // x offset is lateraal (loodrecht op rijrichting)
  // y offset is longitudinaal (in rijrichting, naar achteren)
  const rotatedX = -offset.x * sin - offset.y * cos;
  const rotatedY = offset.x * cos - offset.y * sin;

  return {
    x: basePoint.x + rotatedX,
    y: basePoint.y + rotatedY,
  };
}

/**
 * Berekent sectie en positie binnen sectie voor een paard
 * Sectie 1 = voorkant (eerste helft), Sectie 2 = achterkant (tweede helft)
 */
export function calculateSection(
  rankPosition: number,
  totalInKolonne: number
): { section: SectionNumber; rankInSection: number } {
  // Bij oneven aantal gaat de extra naar sectie 1
  const section1Size = Math.ceil(totalInKolonne / 2);

  if (rankPosition < section1Size) {
    return {
      section: 1,
      rankInSection: rankPosition,
    };
  } else {
    return {
      section: 2,
      rankInSection: rankPosition - section1Size,
    };
  }
}

/**
 * Genereert standaard kolonne assignments voor een aantal paarden
 * Verdeelt paarden gelijk over linker en rechter kolonne
 * Wijst secties toe binnen elke kolonne (voorkant/achterkant)
 */
export function createDefaultKolonneAssignments(numHorses: number): KolonneHorse[] {
  const assignments: KolonneHorse[] = [];
  const halfCount = Math.ceil(numHorses / 2);

  for (let i = 0; i < numHorses; i++) {
    const isLeftKolonne = i < halfCount;
    const rankPosition = isLeftKolonne ? i : i - halfCount;
    const totalInKolonne = isLeftKolonne ? halfCount : numHorses - halfCount;
    const { section, rankInSection } = calculateSection(rankPosition, totalInKolonne);

    assignments.push({
      horseId: i,
      kolonne: isLeftKolonne ? 'left' : 'right',
      rankPosition,
      section,
      rankInSection,
    });
  }

  return assignments;
}

/**
 * Haalt paarden op voor een specifieke kolonne
 */
export function getHorsesInKolonne(
  assignments: KolonneHorse[],
  kolonne: KolonneSide
): KolonneHorse[] {
  return assignments
    .filter(a => a.kolonne === kolonne)
    .sort((a, b) => a.rankPosition - b.rankPosition);
}

/**
 * Haalt paarden op voor een specifieke sectie binnen een kolonne
 */
export function getHorsesInSection(
  assignments: KolonneHorse[],
  kolonne: KolonneSide,
  section: SectionNumber
): KolonneHorse[] {
  return assignments
    .filter(a => a.kolonne === kolonne && a.section === section)
    .sort((a, b) => a.rankInSection - b.rankInSection);
}

/**
 * Vindt het tegenoverliggende paard voor passeren
 * Bij door elkaar rijden: sectie 1 links passeert sectie 1 rechts
 */
export function findPassingPartner(
  horse: KolonneHorse,
  assignments: KolonneHorse[],
  mirrorSections: boolean = false
): KolonneHorse | null {
  const oppositeKolonne: KolonneSide = horse.kolonne === 'left' ? 'right' : 'left';

  // Bij mirrored secties: sectie 1 links <-> sectie 2 rechts
  // Normaal: sectie 1 links <-> sectie 1 rechts
  const targetSection: SectionNumber = mirrorSections
    ? (horse.section === 1 ? 2 : 1)
    : horse.section;

  const oppositeSection = getHorsesInSection(assignments, oppositeKolonne, targetSection);

  // Match op rankInSection (kopruiter met kopruiter, etc.)
  return oppositeSection.find(h => h.rankInSection === horse.rankInSection) ?? null;
}

/**
 * Berekent de laterale offset bij passeren (uitwijken naar links/rechts)
 * Bij 'through': paarden geven linkerhand, dus wijken naar rechts uit
 * Bij 'alongside': paarden blijven op hun eigen baan
 */
export function getPassingOffset(
  horse: KolonneHorse,
  passProgress: number, // 0-1, waar 0.5 = kruispunt
  passMode: 'through' | 'alongside' | 'none',
  passingDistance: number = 1.5 // meter uitwijken
): Point {
  if (passMode === 'none') {
    return { x: 0, y: 0 };
  }

  // Sinusvormige uitwijking: maximaal bij passProgress = 0.5
  const offsetMagnitude = Math.sin(passProgress * Math.PI) * passingDistance;

  if (passMode === 'through') {
    // Door elkaar: linkerhand geven = naar rechts uitwijken
    // Linker kolonne wijkt naar links uit (negatieve x)
    // Rechter kolonne wijkt naar rechts uit (positieve x)
    const direction = horse.kolonne === 'left' ? -1 : 1;
    return { x: direction * offsetMagnitude, y: 0 };
  }

  if (passMode === 'alongside') {
    // Langs elkaar: beide kolonnes wijken iets uit naar hun eigen kant
    const direction = horse.kolonne === 'left' ? -1 : 1;
    return { x: direction * offsetMagnitude * 0.5, y: 0 };
  }

  return { x: 0, y: 0 };
}

/**
 * Formatie labels voor UI
 */
export const FORMATION_LABELS: Record<FormationType, string> = {
  single_file: 'Kolonne (achter elkaar)',
  pairs: 'Setjes (2 naast elkaar)',
  triples: '3 naast elkaar',
  quads: '4 naast elkaar',
  line: 'Lijn (allemaal naast elkaar)',
};

/**
 * Timing labels voor UI
 */
export const TIMING_LABELS: Record<TimingMode, string> = {
  sync: 'Synchroon',
  wave: 'Wave (kopruiter eerst)',
  wave_reverse: 'Wave (achterste eerst)',
};

/**
 * Pass mode labels voor UI
 */
export const PASS_MODE_LABELS: Record<'none' | 'through' | 'alongside', string> = {
  none: 'Geen passeren',
  through: 'Door elkaar (linkerhand)',
  alongside: 'Langs elkaar',
};
