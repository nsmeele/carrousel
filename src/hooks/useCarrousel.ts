import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import type {
  Horse,
  Point,
  ArenaSize,
  ProefStep,
} from '../types';
import { generateFigure } from '../math/figures';
import {
  getFormationOffset,
  getTimingOffset,
  applyFormationOffset,
  createDefaultKolonneAssignments,
  getHorsesInKolonne,
  getPassingOffset,
} from '../math/formations';
import { ARENA_DIMENSIONS, HOEFSLAG_DISTANCE } from '../constants/arena';

// Kleuren voor paarden
const HORSE_COLORS = [
  '#e74c3c', '#3498db', '#2ecc71', '#f39c12',
  '#9b59b6', '#1abc9c', '#e91e63', '#795548',
  '#c0392b', '#2980b9', '#27ae60', '#d68910',
  '#8e44ad', '#16a085', '#c2185b', '#5d4037',
];

interface CarrouselState {
  horses: Horse[];
  isPlaying: boolean;
  currentTime: number;
  speed: number;
}

interface UseCarrouselOptions {
  arenaSize: ArenaSize;
  numHorses: number;
  proefSteps: ProefStep[];
}

export function useCarrousel({
  arenaSize,
  numHorses,
  proefSteps,
}: UseCarrouselOptions) {
  const dims = ARENA_DIMENSIONS[arenaSize];

  // Initiële paarden posities
  const createInitialHorses = useCallback((): Horse[] => {
    return Array.from({ length: numHorses }, (_, i) => ({
      id: i,
      color: HORSE_COLORS[i % HORSE_COLORS.length],
      position: {
        x: dims.width / 2 + (i % 2 === 0 ? -2 : 2),
        y: HOEFSLAG_DISTANCE + Math.floor(i / 2) * 4,
      },
      rotation: Math.PI / 2,
    }));
  }, [numHorses, dims]);

  // Kolonne assignments
  const kolonneAssignments = useMemo(
    () => createDefaultKolonneAssignments(numHorses),
    [numHorses]
  );

  const [state, setState] = useState<CarrouselState>(() => ({
    horses: createInitialHorses(),
    isPlaying: false,
    currentTime: 0,
    speed: 1,
  }));

  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Reset horses when numHorses changes
  useEffect(() => {
    setState(prev => ({
      ...prev,
      horses: createInitialHorses(),
      currentTime: 0,
    }));
  }, [createInitialHorses]);

  // Bereken paden voor alle figuren
  const stepPaths = useMemo(() => {
    return proefSteps.map(step => {
      try {
        const result = generateFigure(step.figureConfig.type, arenaSize, {
          hand: step.figureConfig.hand,
        });
        return result.path;
      } catch (e) {
        console.error('Pad generatie fout:', e);
        return [];
      }
    });
  }, [proefSteps, arenaSize]);

  // Bereken totale proef duratie
  const totalDuration = useMemo(() => {
    return proefSteps.reduce((sum, step) => sum + step.duration, 0);
  }, [proefSteps]);

  // Vind de huidige stap en positie in die stap
  const getCurrentStepInfo = useCallback((time: number) => {
    if (proefSteps.length === 0) return null;

    const loopedTime = totalDuration > 0 ? time % totalDuration : 0;
    let elapsed = 0;

    for (let i = 0; i < proefSteps.length; i++) {
      const step = proefSteps[i];
      if (loopedTime < elapsed + step.duration) {
        const stepProgress = (loopedTime - elapsed) / step.duration;
        return { stepIndex: i, step, stepProgress, path: stepPaths[i] };
      }
      elapsed += step.duration;
    }

    // Fallback naar laatste stap
    const lastIndex = proefSteps.length - 1;
    return {
      stepIndex: lastIndex,
      step: proefSteps[lastIndex],
      stepProgress: 1,
      path: stepPaths[lastIndex],
    };
  }, [proefSteps, stepPaths, totalDuration]);

  // Bereken positie op pad
  const getPositionOnPath = useCallback((
    path: Point[],
    progress: number
  ): { position: Point; rotation: number } | null => {
    if (path.length < 2) return null;

    const clampedProgress = Math.max(0, Math.min(1, progress));
    const pathIndex = clampedProgress * (path.length - 1);
    const index = Math.floor(pathIndex);
    const t = pathIndex - index;
    const safeIndex = Math.min(index, path.length - 2);

    const p1 = path[safeIndex];
    const p2 = path[safeIndex + 1];

    return {
      position: {
        x: p1.x + (p2.x - p1.x) * t,
        y: p1.y + (p2.y - p1.y) * t,
      },
      rotation: Math.atan2(p2.y - p1.y, p2.x - p1.x),
    };
  }, []);

  // Update alle paard posities
  const updateHorses = useCallback((time: number) => {
    const stepInfo = getCurrentStepInfo(time);
    if (!stepInfo || stepInfo.path.length < 2) return;

    const { step, stepProgress, path } = stepInfo;
    const config = step.figureConfig;
    const formation = config.formation;
    const timing = config.timing;
    const waveDelay = config.waveDelay ?? 0.5;

    // Haal paarden per kolonne
    const leftHorses = getHorsesInKolonne(kolonneAssignments, 'left');
    const rightHorses = getHorsesInKolonne(kolonneAssignments, 'right');

    setState(prev => {
      const newHorses = prev.horses.map(horse => {
        const assignment = kolonneAssignments.find(a => a.horseId === horse.id);
        if (!assignment) return horse;

        const kolonne = assignment.kolonne;
        const horsesInKolonne = kolonne === 'left' ? leftHorses : rightHorses;
        const totalInKolonne = horsesInKolonne.length;

        // Check of deze kolonne meedoet
        if (config.kolonnes !== 'both' && config.kolonnes !== kolonne) {
          return horse; // Deze kolonne doet niet mee
        }

        // Bereken timing offset
        const timingOffset = getTimingOffset(
          assignment.rankPosition,
          timing,
          waveDelay,
          totalInKolonne
        );

        // Pas timing offset toe op progress
        const effectiveProgress = Math.max(0, stepProgress - (timingOffset / step.duration));

        // Haal basis positie op pad
        const pathResult = getPositionOnPath(path, effectiveProgress);
        if (!pathResult) return horse;

        // Bereken formatie offset
        const formationOffset = getFormationOffset(
          assignment.rankPosition,
          formation,
          totalInKolonne,
          kolonne
        );

        // Pas formatie offset toe
        let finalPosition = applyFormationOffset(
          pathResult.position,
          formationOffset,
          pathResult.rotation
        );

        // Bereken passeer offset als passMode is ingesteld
        const passMode = config.passMode ?? 'none';
        if (passMode !== 'none') {
          const passingOffset = getPassingOffset(
            assignment,
            effectiveProgress,
            passMode
          );
          // Pas passeer offset toe (in wereld-coordinaten, niet geroteerd)
          finalPosition = {
            x: finalPosition.x + passingOffset.x,
            y: finalPosition.y + passingOffset.y,
          };
        }

        // Spiegel voor rechter kolonne bij mirrorKolonnes
        let adjustedPosition = finalPosition;
        let adjustedRotation = pathResult.rotation;

        if (config.mirrorKolonnes && kolonne === 'right') {
          adjustedPosition = {
            x: dims.width - finalPosition.x,
            y: finalPosition.y,
          };
          adjustedRotation = Math.PI - pathResult.rotation;
        }

        return {
          ...horse,
          position: adjustedPosition,
          rotation: adjustedRotation,
        };
      });

      return { ...prev, horses: newHorses };
    });
  }, [
    getCurrentStepInfo,
    getPositionOnPath,
    kolonneAssignments,
    dims.width,
  ]);

  // Animatie loop
  const animate = useCallback((timestamp: number) => {
    if (lastTimeRef.current === 0) {
      lastTimeRef.current = timestamp;
    }

    const deltaTime = (timestamp - lastTimeRef.current) / 1000;
    lastTimeRef.current = timestamp;

    setState(prev => {
      const newTime = prev.currentTime + deltaTime * prev.speed;
      return { ...prev, currentTime: newTime };
    });

    animationRef.current = requestAnimationFrame(animate);
  }, []);

  // Update horses when time changes
  useEffect(() => {
    if (state.isPlaying || state.currentTime > 0) {
      updateHorses(state.currentTime);
    }
  }, [state.currentTime, state.isPlaying, updateHorses]);

  const play = useCallback(() => {
    if (animationRef.current) return;
    if (proefSteps.length === 0) {
      console.warn('Geen proef stappen om af te spelen');
      return;
    }

    lastTimeRef.current = 0;
    setState(prev => ({ ...prev, isPlaying: true }));
    animationRef.current = requestAnimationFrame(animate);
  }, [animate, proefSteps.length]);

  const pause = useCallback(() => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    setState(prev => ({ ...prev, isPlaying: false }));
  }, []);

  const reset = useCallback(() => {
    pause();
    setState(prev => ({
      ...prev,
      horses: createInitialHorses(),
      currentTime: 0,
    }));
  }, [pause, createInitialHorses]);

  const setSpeed = useCallback((speed: number) => {
    setState(prev => ({ ...prev, speed }));
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  return {
    horses: state.horses,
    isPlaying: state.isPlaying,
    currentTime: state.currentTime,
    speed: state.speed,
    totalDuration,
    kolonneAssignments,
    play,
    pause,
    reset,
    setSpeed,
  };
}
