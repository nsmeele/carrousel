import { useState, useCallback } from 'react';
import { Arena } from './components/Arena';
import { Controls } from './components/Controls';
import { ProefBuilder } from './components/ProefBuilder';
import { useCarrousel } from './hooks/useCarrousel';
import type { ArenaSize, ProefStep, Point } from './types';

const KOLONNE_COLORS = ['#e74c3c', '#3498db'];

export default function App() {
  const [arenaSize, setArenaSize] = useState<ArenaSize>('60m');
  const [numHorses, setNumHorses] = useState(8);
  const [proefSteps, setProefSteps] = useState<ProefStep[]>([]);
  const [previewPath, setPreviewPath] = useState<Point[] | undefined>();

  // Nieuwe carrousel hook met individuele paarden
  const carrousel = useCarrousel({
    arenaSize,
    numHorses,
    proefSteps,
  });

  // Handlers
  const handleNumHorsesChange = useCallback((num: number) => {
    setNumHorses(num);
    setProefSteps([]);
    setPreviewPath(undefined);
  }, []);

  const handleStepsChange = useCallback((steps: ProefStep[]) => {
    setProefSteps(steps);
  }, []);

  // Bereken kolonne info voor display
  const leftKolonneCount = carrousel.kolonneAssignments.filter(a => a.kolonne === 'left').length;
  const rightKolonneCount = carrousel.kolonneAssignments.filter(a => a.kolonne === 'right').length;

  return (
    <div className="min-h-screen bg-[#ecf0f1] font-sans">
      <header className="bg-[#2c3e50] text-white py-4 px-5 text-center">
        <h1 className="m-0 text-2xl">Carrouselproeven</h1>
        <p className="mt-1 mb-0 opacity-80 text-sm">Visualisatie en planning voor KNHS carrousel</p>
      </header>

      <div className="flex p-4 gap-4 max-w-[1400px] mx-auto">
        <aside className="w-[360px] shrink-0 flex flex-col gap-3 max-h-[calc(100vh-100px)] overflow-y-auto">
          {/* Instellingen */}
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <h3 className="m-0 mb-3 text-sm font-semibold text-[#2c3e50]">Instellingen</h3>

            <label className="flex flex-col gap-1 mb-2.5 text-xs text-[#555]">
              Arena:
              <select
                value={arenaSize}
                onChange={(e) => setArenaSize(e.target.value as ArenaSize)}
                className="p-2 rounded border border-[#ddd] text-sm"
              >
                <option value="40m">40m x 20m</option>
                <option value="60m">60m x 20m</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 mb-2.5 text-xs text-[#555]">
              Aantal paarden:
              <select
                value={numHorses}
                onChange={(e) => handleNumHorsesChange(Number(e.target.value))}
                className="p-2 rounded border border-[#ddd] text-sm"
              >
                {[2, 4, 6, 8, 10, 12, 14, 16].map((n) => (
                  <option key={n} value={n}>
                    {n} paarden
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Kolonne overzicht */}
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <h3 className="m-0 mb-3 text-sm font-semibold text-[#2c3e50]">Kolonnes</h3>
            <div className="flex gap-3 mb-2">
              <div className="flex-1 flex items-center gap-2 p-2 bg-[#f8f9fa] rounded">
                <span className="w-4 h-4 rounded-full" style={{ backgroundColor: KOLONNE_COLORS[0] }} />
                <div>
                  <div className="text-xs font-semibold text-[#333]">Links</div>
                  <div className="text-[11px] text-[#888]">{leftKolonneCount} paarden</div>
                </div>
              </div>
              <div className="flex-1 flex items-center gap-2 p-2 bg-[#f8f9fa] rounded">
                <span className="w-4 h-4 rounded-full" style={{ backgroundColor: KOLONNE_COLORS[1] }} />
                <div>
                  <div className="text-xs font-semibold text-[#333]">Rechts</div>
                  <div className="text-[11px] text-[#888]">{rightKolonneCount} paarden</div>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-[#999] m-0 italic">
              Paarden worden automatisch verdeeld over linker en rechter kolonne.
            </p>
          </div>

          {/* Proef builder */}
          <div className="bg-white rounded-lg p-3 shadow-sm">
            <h3 className="m-0 mb-3 text-sm font-semibold text-[#2c3e50]">Proef Builder</h3>
            <ProefBuilder
              arenaSize={arenaSize}
              steps={proefSteps}
              onStepsChange={handleStepsChange}
              onPathPreview={setPreviewPath}
            />
          </div>
        </aside>

        <div className="flex-1 flex flex-col items-center gap-4">
          <Arena
            size={arenaSize}
            horses={carrousel.horses}
            scale={10}
            showGrid
            showPath={previewPath}
          />

          <Controls
            isPlaying={carrousel.isPlaying}
            speed={carrousel.speed}
            currentTime={carrousel.currentTime}
            totalDuration={carrousel.totalDuration}
            onPlay={carrousel.play}
            onPause={carrousel.pause}
            onReset={carrousel.reset}
            onSpeedChange={carrousel.setSpeed}
          />

          {/* Status */}
          {carrousel.totalDuration > 0 && (
            <div className="flex gap-3 text-xs text-[#666] bg-white py-2 px-4 rounded shadow-sm">
              <span>Proef: {proefSteps.length} figuren</span>
              <span>|</span>
              <span>Totale duur: {carrousel.totalDuration.toFixed(1)}s</span>
              <span>|</span>
              <span>Tijd: {carrousel.currentTime.toFixed(1)}s</span>
            </div>
          )}

          {/* Instructies */}
          <div className="bg-white rounded-lg p-4 text-xs text-[#666] max-w-[450px]">
            <p><strong>Hoe te gebruiken:</strong></p>
            <ol>
              <li>Kies arena grootte en aantal paarden</li>
              <li>Stel formatie in (kolonne, setjes, 3 of 4 naast elkaar)</li>
              <li>Kies timing (synchroon of wave)</li>
              <li>Klik op een figuur om preview te zien</li>
              <li>Dubbelklik of klik "+ Toevoegen" om toe te voegen</li>
              <li>Druk op Play om de animatie te starten</li>
            </ol>
            <p className="mt-2.5 p-2 bg-[#e8f4fc] rounded text-[11px]">
              <strong>Tip:</strong> Met "Kolonnes gespiegeld" rijden L en R kolonne tegenover elkaar.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
