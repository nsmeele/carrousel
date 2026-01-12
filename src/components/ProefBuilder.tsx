import { useState } from 'react';
import type {
  FigureType,
  FigureVariant,
  Hand,
  Point,
  ProefStep,
  FigureConfig,
  FormationType,
  TimingMode,
  KolonneSelection,
  PassMode,
  StartPosition,
} from '../types';
import { DEFAULT_FORMATIONS, FIGURE_VARIANTS } from '../types';
import {
  FIGURE_LABELS,
  FIGURE_GROUPS,
  generateFigure,
  FIGURES_WITH_START_POSITION,
  formatStartPosition,
  VARIANT_LABELS,
} from '../math/figures';
import { FORMATION_LABELS, TIMING_LABELS, PASS_MODE_LABELS } from '../math/formations';
import type { ArenaSize } from '../types';

// Voorgedefinieerde startposities voor de UI (vereenvoudigd)
const COMMON_START_POSITIONS: { label: string; position: StartPosition }[] = [
  { label: 'X (centrum)', position: { type: 'center' } },
  { label: 'A', position: { type: 'letter', letter: 'A' } },
  { label: 'C', position: { type: 'letter', letter: 'C' } },
  { label: 'B', position: { type: 'letter', letter: 'B' } },
  { label: 'E', position: { type: 'letter', letter: 'E' } },
  { label: 'F', position: { type: 'letter', letter: 'F' } },
  { label: 'K', position: { type: 'letter', letter: 'K' } },
  { label: 'H', position: { type: 'letter', letter: 'H' } },
  { label: 'M', position: { type: 'letter', letter: 'M' } },
  // Lange zijde afstanden
  { label: 'Links 5m', position: { type: 'distance_long', distance: 5, side: 'left' } },
  { label: 'Links 10m', position: { type: 'distance_long', distance: 10, side: 'left' } },
  { label: 'Links 15m', position: { type: 'distance_long', distance: 15, side: 'left' } },
  { label: 'Links 20m', position: { type: 'distance_long', distance: 20, side: 'left' } },
  { label: 'Links 25m', position: { type: 'distance_long', distance: 25, side: 'left' } },
  { label: 'Links 30m', position: { type: 'distance_long', distance: 30, side: 'left' } },
  { label: 'Rechts 5m', position: { type: 'distance_long', distance: 5, side: 'right' } },
  { label: 'Rechts 10m', position: { type: 'distance_long', distance: 10, side: 'right' } },
  { label: 'Rechts 15m', position: { type: 'distance_long', distance: 15, side: 'right' } },
  { label: 'Rechts 20m', position: { type: 'distance_long', distance: 20, side: 'right' } },
  { label: 'Rechts 25m', position: { type: 'distance_long', distance: 25, side: 'right' } },
  { label: 'Rechts 30m', position: { type: 'distance_long', distance: 30, side: 'right' } },
  // Korte zijde afstanden
  { label: 'A-zijde 5m', position: { type: 'distance_short', distance: 5, side: 'top' } },
  { label: 'A-zijde 10m', position: { type: 'distance_short', distance: 10, side: 'top' } },
  { label: 'A-zijde 15m', position: { type: 'distance_short', distance: 15, side: 'top' } },
  { label: 'C-zijde 5m', position: { type: 'distance_short', distance: 5, side: 'bottom' } },
  { label: 'C-zijde 10m', position: { type: 'distance_short', distance: 10, side: 'bottom' } },
  { label: 'C-zijde 15m', position: { type: 'distance_short', distance: 15, side: 'bottom' } },
];

interface ProefBuilderProps {
  arenaSize: ArenaSize;
  steps: ProefStep[];
  onStepsChange: (steps: ProefStep[]) => void;
  onPathPreview: (path: Point[] | undefined) => void;
}

export function ProefBuilder({
  arenaSize,
  steps,
  onStepsChange,
  onPathPreview,
}: ProefBuilderProps) {
  const [selectedFigure, setSelectedFigure] = useState<FigureType | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<FigureVariant | null>(null);
  const [selectedHand, setSelectedHand] = useState<Hand>('right');
  const [selectedFormation, setSelectedFormation] = useState<FormationType>('pairs');
  const [selectedTiming, setSelectedTiming] = useState<TimingMode>('sync');
  const [waveDelay, setWaveDelay] = useState(0.5);
  const [selectedKolonnes, setSelectedKolonnes] = useState<KolonneSelection>('both');
  const [mirrorKolonnes, setMirrorKolonnes] = useState(false);
  const [selectedPassMode, setSelectedPassMode] = useState<PassMode>('none');
  const [selectedStartPositionIndex, setSelectedStartPositionIndex] = useState(0); // Index in COMMON_START_POSITIONS
  const [duration, setDuration] = useState(5);

  // Check of geselecteerd figuur startpositie ondersteunt
  const supportsStartPosition = selectedFigure && FIGURES_WITH_START_POSITION.includes(selectedFigure);

  // Check of geselecteerd figuur varianten heeft
  const figureVariants = selectedFigure ? FIGURE_VARIANTS[selectedFigure] : null;
  const hasVariants = figureVariants && figureVariants.length > 0;
  const needsVariant = hasVariants && !selectedVariant;

  const handleAddFigure = () => {
    if (!selectedFigure) return;
    // Als figuur varianten heeft maar geen variant is gekozen, niet toevoegen
    if (needsVariant) return;

    const startPosition = supportsStartPosition
      ? COMMON_START_POSITIONS[selectedStartPositionIndex]?.position
      : undefined;

    const config: FigureConfig = {
      type: selectedFigure,
      variant: selectedVariant || undefined,
      hand: selectedHand,
      kolonnes: selectedKolonnes,
      formation: DEFAULT_FORMATIONS[selectedFormation],
      timing: selectedTiming,
      waveDelay: selectedTiming !== 'sync' ? waveDelay : undefined,
      mirrorKolonnes,
      passMode: selectedPassMode,
      startPosition,
    };

    const newStep: ProefStep = {
      figureConfig: config,
      duration,
    };

    onStepsChange([...steps, newStep]);
    setSelectedFigure(null);
    setSelectedVariant(null);
  };

  const handleRemoveStep = (index: number) => {
    onStepsChange(steps.filter((_, i) => i !== index));
  };

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= steps.length) return;
    const newSteps = [...steps];
    [newSteps[index], newSteps[newIndex]] = [newSteps[newIndex], newSteps[index]];
    onStepsChange(newSteps);
  };

  const handlePreview = (type: FigureType, variant?: string) => {
    setSelectedFigure(type);
    // Reset variant als nieuw figuur wordt geselecteerd (tenzij variant meegegeven)
    if (!variant) {
      setSelectedVariant(null);
    }

    // Alleen preview tonen als figuur geen varianten heeft OF variant is meegegeven
    const typeVariants = FIGURE_VARIANTS[type];
    if (typeVariants && typeVariants.length > 0 && !variant) {
      // Figuur heeft varianten maar geen variant gekozen, geen preview
      onPathPreview(undefined);
      return;
    }

    try {
      const figureSupportsStartPos = FIGURES_WITH_START_POSITION.includes(type);
      const startPosition = figureSupportsStartPos
        ? COMMON_START_POSITIONS[selectedStartPositionIndex]?.position
        : undefined;

      const result = generateFigure(type, arenaSize, {
        hand: selectedHand,
        startPosition,
        variant,
      });
      onPathPreview(result.path);
    } catch (e) {
      console.error('Preview fout:', e);
    }
  };

  const handleVariantSelect = (variant: string) => {
    setSelectedVariant(variant as FigureVariant);
    if (selectedFigure) {
      handlePreview(selectedFigure, variant);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Proef stappen */}
      <div className="bg-[#f8f9fa] rounded-md p-2.5">
        <h4 className="m-0 mb-2 text-xs font-semibold text-[#2c3e50]">Proef ({steps.length} figuren)</h4>
        {steps.length === 0 ? (
          <p className="text-[11px] text-[#999] italic m-0">Voeg figuren toe om een proef te maken</p>
        ) : (
          <div className="flex flex-col gap-1 max-h-[150px] overflow-y-auto">
            {steps.map((step, index) => (
              <div key={index} className="flex items-center gap-1.5 py-1.5 px-2 bg-white rounded border border-[#e0e0e0] text-[11px]">
                <span className="font-bold text-[#3498db] min-w-[18px]">{index + 1}.</span>
                <div className="flex-1 flex flex-col gap-0.5">
                  <span className="font-medium">
                    {FIGURE_LABELS[step.figureConfig.type]}
                    {step.figureConfig.variant && ` (${step.figureConfig.variant})`}
                  </span>
                  <span className="text-[9px] text-[#888]">
                    {FORMATION_LABELS[step.figureConfig.formation.type]} |{' '}
                    {step.figureConfig.kolonnes === 'both' ? 'Beide' : step.figureConfig.kolonnes === 'left' ? 'Links' : 'Rechts'}
                    {step.figureConfig.startPosition && ` | ${formatStartPosition(step.figureConfig.startPosition)}`}
                    {step.figureConfig.timing !== 'sync' && ` | Wave ${step.figureConfig.waveDelay}s`}
                    {step.figureConfig.mirrorKolonnes && ' | Gespiegeld'}
                    {step.figureConfig.passMode && step.figureConfig.passMode !== 'none' && ` | ${PASS_MODE_LABELS[step.figureConfig.passMode]}`}
                  </span>
                </div>
                <div className="flex gap-0.5">
                  <button
                    onClick={() => handleMoveStep(index, 'up')}
                    disabled={index === 0}
                    className="w-5 h-5 border border-[#ddd] rounded-sm bg-white cursor-pointer text-[11px] flex items-center justify-center p-0 disabled:opacity-50"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => handleMoveStep(index, 'down')}
                    disabled={index === steps.length - 1}
                    className="w-5 h-5 border border-[#ddd] rounded-sm bg-white cursor-pointer text-[11px] flex items-center justify-center p-0 disabled:opacity-50"
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => handleRemoveStep(index)}
                    className="w-5 h-5 border border-[#e74c3c] rounded-sm bg-white cursor-pointer text-[11px] flex items-center justify-center p-0 text-[#e74c3c]"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Figuur toevoegen */}
      <div className="bg-[#f8f9fa] rounded-md p-2.5">
        <h4 className="m-0 mb-2 text-xs font-semibold text-[#2c3e50]">Figuur toevoegen</h4>

        {/* Hand */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[11px] text-[#666] min-w-[60px]">Hand:</span>
          <div className="flex gap-1">
            {(['left', 'right'] as Hand[]).map(h => (
              <button
                key={h}
                onClick={() => setSelectedHand(h)}
                className={`py-1 px-2 rounded border text-[10px] cursor-pointer ${
                  selectedHand === h
                    ? 'bg-[#3498db] text-white border-[#3498db]'
                    : 'bg-white border-[#ddd]'
                }`}
              >
                {h === 'left' ? 'Links' : 'Rechts'}
              </button>
            ))}
          </div>
        </div>

        {/* Kolonnes */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[11px] text-[#666] min-w-[60px]">Kolonne:</span>
          <div className="flex gap-1">
            {(['both', 'left', 'right'] as KolonneSelection[]).map(k => (
              <button
                key={k}
                onClick={() => setSelectedKolonnes(k)}
                className={`py-1 px-2 rounded border text-[10px] cursor-pointer ${
                  selectedKolonnes === k
                    ? 'bg-[#3498db] text-white border-[#3498db]'
                    : 'bg-white border-[#ddd]'
                }`}
              >
                {k === 'both' ? 'Beide' : k === 'left' ? 'Links' : 'Rechts'}
              </button>
            ))}
          </div>
        </div>

        {/* Startpositie - alleen tonen als figuur dit ondersteunt */}
        {supportsStartPosition && (
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] text-[#666] min-w-[60px]">Startpunt:</span>
            <select
              value={selectedStartPositionIndex}
              onChange={(e) => {
                setSelectedStartPositionIndex(Number(e.target.value));
                // Update preview als figuur geselecteerd
                if (selectedFigure) {
                  const pos = COMMON_START_POSITIONS[Number(e.target.value)]?.position;
                  try {
                    const result = generateFigure(selectedFigure, arenaSize, {
                      hand: selectedHand,
                      startPosition: pos,
                    });
                    onPathPreview(result.path);
                  } catch (err) {
                    console.error('Preview update fout:', err);
                  }
                }
              }}
              className="py-1 px-2 rounded border border-[#ddd] text-[10px] flex-1"
            >
              {COMMON_START_POSITIONS.map((sp, index) => (
                <option key={index} value={index}>{sp.label}</option>
              ))}
            </select>
          </div>
        )}

        {/* Formatie */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[11px] text-[#666] min-w-[60px]">Formatie:</span>
          <select
            value={selectedFormation}
            onChange={(e) => setSelectedFormation(e.target.value as FormationType)}
            className="py-1 px-2 rounded border border-[#ddd] text-[10px] flex-1"
          >
            {(Object.keys(FORMATION_LABELS) as FormationType[]).map(f => (
              <option key={f} value={f}>{FORMATION_LABELS[f]}</option>
            ))}
          </select>
        </div>

        {/* Timing */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[11px] text-[#666] min-w-[60px]">Timing:</span>
          <select
            value={selectedTiming}
            onChange={(e) => setSelectedTiming(e.target.value as TimingMode)}
            className="py-1 px-2 rounded border border-[#ddd] text-[10px] flex-1"
          >
            {(Object.keys(TIMING_LABELS) as TimingMode[]).map(t => (
              <option key={t} value={t}>{TIMING_LABELS[t]}</option>
            ))}
          </select>
        </div>

        {/* Wave delay */}
        {selectedTiming !== 'sync' && (
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] text-[#666] min-w-[60px]">Wave delay:</span>
            <input
              type="number"
              value={waveDelay}
              onChange={(e) => setWaveDelay(Number(e.target.value))}
              className="py-1 px-2 rounded border border-[#ddd] text-[10px] w-[60px]"
              step={0.1}
              min={0.1}
              max={3}
            />
            <span className="text-[10px] text-[#888]">sec</span>
          </div>
        )}

        {/* Mirror */}
        <div className="flex items-center gap-2 mb-1.5">
          <label className="text-[11px] flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={mirrorKolonnes}
              onChange={(e) => setMirrorKolonnes(e.target.checked)}
            />
            Kolonnes gespiegeld (L vs R tegenover)
          </label>
        </div>

        {/* Pass mode - alleen tonen als beide kolonnes geselecteerd */}
        {selectedKolonnes === 'both' && (
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] text-[#666] min-w-[60px]">Passeren:</span>
            <select
              value={selectedPassMode}
              onChange={(e) => setSelectedPassMode(e.target.value as PassMode)}
              className="py-1 px-2 rounded border border-[#ddd] text-[10px] flex-1"
            >
              {(Object.keys(PASS_MODE_LABELS) as PassMode[]).map(p => (
                <option key={p} value={p}>{PASS_MODE_LABELS[p]}</option>
              ))}
            </select>
          </div>
        )}

        {/* Duur */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[11px] text-[#666] min-w-[60px]">Duur:</span>
          <input
            type="number"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="py-1 px-2 rounded border border-[#ddd] text-[10px] w-[60px]"
            step={1}
            min={1}
            max={60}
          />
          <span className="text-[10px] text-[#888]">sec</span>
        </div>

        {/* Figuren */}
        <div className="flex flex-col gap-1.5 max-h-[180px] overflow-y-auto mb-2">
          {FIGURE_GROUPS.map((group) => (
            <div key={group.label} className="border-b border-[#eee] pb-1">
              <div className="text-[9px] font-semibold text-[#888] mb-1 uppercase">{group.label}</div>
              <div className="flex flex-wrap gap-0.5">
                {group.figures.map((type) => (
                  <button
                    key={type}
                    onClick={() => handlePreview(type)}
                    onDoubleClick={() => {
                      // Alleen dubbelklik toevoegen als geen varianten nodig
                      if (!FIGURE_VARIANTS[type]) {
                        handlePreview(type);
                        setTimeout(handleAddFigure, 50);
                      }
                    }}
                    className={`py-1 px-1.5 rounded border cursor-pointer text-[9px] text-left ${
                      selectedFigure === type
                        ? 'bg-[#e8f4fc] border-[#3498db] text-[#2980b9]'
                        : 'bg-white border-[#ddd]'
                    }`}
                  >
                    {FIGURE_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Variant selectie - stap 2 voor figuren met varianten */}
        {hasVariants && figureVariants && (
          <div className="bg-white rounded-md p-2 mb-2 border border-[#3498db]">
            <div className="text-[10px] font-semibold text-[#2c3e50] mb-1.5">
              Kies richting voor {FIGURE_LABELS[selectedFigure!]}:
            </div>
            <div className="flex flex-wrap gap-1">
              {figureVariants.map((variant) => (
                <button
                  key={variant}
                  onClick={() => handleVariantSelect(variant)}
                  className={`py-1.5 px-3 rounded border cursor-pointer text-[10px] font-medium ${
                    selectedVariant === variant
                      ? 'bg-[#3498db] text-white border-[#3498db]'
                      : 'bg-[#f8f9fa] border-[#ddd] hover:border-[#3498db]'
                  }`}
                >
                  {VARIANT_LABELS[variant] || variant}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={handleAddFigure}
          disabled={!selectedFigure || !!needsVariant}
          className={`w-full py-2 rounded border-none text-white cursor-pointer text-xs font-medium ${
            selectedFigure && !needsVariant
              ? 'bg-[#27ae60]'
              : 'bg-[#bdc3c7] cursor-not-allowed'
          }`}
        >
          + Toevoegen aan proef
        </button>
      </div>
    </div>
  );
}
