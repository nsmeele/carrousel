import { useRef, useEffect, useCallback } from 'react';
import type { ArenaSize, Point, Horse } from '../types';
import { ARENA_DIMENSIONS, ARENA_LETTERS, HOEFSLAG_DISTANCE } from '../constants/arena';

interface ArenaProps {
  size: ArenaSize;
  horses: Horse[];
  scale?: number;
  showGrid?: boolean;
  showPath?: Point[];
}

export function Arena({
  size,
  horses,
  scale = 10,
  showGrid = false,
  showPath,
}: ArenaProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dims = ARENA_DIMENSIONS[size];
  const letters = ARENA_LETTERS[size];

  const canvasWidth = dims.width * scale;
  const canvasHeight = dims.length * scale;

  const toCanvas = useCallback(
    (point: Point): Point => ({
      x: point.x * scale,
      y: point.y * scale,
    }),
    [scale]
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      // Clear canvas
      ctx.fillStyle = '#f5e6c8';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);

      // Rand
      ctx.strokeStyle = '#8b4513';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, canvasWidth - 4, canvasHeight - 4);

      // Hoefslag lijn
      ctx.strokeStyle = '#d4c4a8';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      const hoefslagPixels = HOEFSLAG_DISTANCE * scale;
      ctx.strokeRect(
        hoefslagPixels,
        hoefslagPixels,
        canvasWidth - 2 * hoefslagPixels,
        canvasHeight - 2 * hoefslagPixels
      );
      ctx.setLineDash([]);

      // Middenlijn
      ctx.strokeStyle = '#c4b498';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(canvasWidth / 2, 0);
      ctx.lineTo(canvasWidth / 2, canvasHeight);
      ctx.stroke();

      // Grid
      if (showGrid) {
        ctx.strokeStyle = '#e0d5c0';
        ctx.lineWidth = 0.5;
        for (let x = 5; x < dims.width; x += 5) {
          ctx.beginPath();
          ctx.moveTo(x * scale, 0);
          ctx.lineTo(x * scale, canvasHeight);
          ctx.stroke();
        }
        for (let y = 5; y < dims.length; y += 5) {
          ctx.beginPath();
          ctx.moveTo(0, y * scale);
          ctx.lineTo(canvasWidth, y * scale);
          ctx.stroke();
        }
      }

      // Letters
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#333';

      letters.forEach(({ letter, position }) => {
        const pos = toCanvas(position);
        let offsetX = 0;
        let offsetY = 0;

        if (position.x === 0) offsetX = -15;
        else if (position.x === dims.width) offsetX = 15;
        if (position.y === 0) offsetY = -15;
        else if (position.y === dims.length) offsetY = 15;

        ctx.fillText(letter, pos.x + offsetX, pos.y + offsetY);

        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#666';
        ctx.fill();
        ctx.fillStyle = '#333';
      });

      // Pad preview
      if (showPath && showPath.length > 1) {
        ctx.strokeStyle = 'rgba(52, 152, 219, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const start = toCanvas(showPath[0]);
        ctx.moveTo(start.x, start.y);
        showPath.slice(1).forEach((point) => {
          const p = toCanvas(point);
          ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }

      // Paarden
      horses.forEach((horse) => {
        drawHorse(ctx, horse);
      });
    },
    [canvasWidth, canvasHeight, dims, letters, scale, horses, showGrid, showPath, toCanvas]
  );

  const drawHorse = useCallback(
    (ctx: CanvasRenderingContext2D, horse: Horse) => {
      const pos = toCanvas(horse.position);
      const length = 2.5 * scale;
      const width = 1 * scale;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(horse.rotation);

      // Lichaam
      ctx.fillStyle = horse.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, length / 2, width / 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hoofd
      ctx.beginPath();
      ctx.ellipse(length / 2 + 3, 0, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Richting indicator
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.moveTo(length / 2 - 2, 0);
      ctx.lineTo(length / 2 - 6, -3);
      ctx.lineTo(length / 2 - 6, 3);
      ctx.closePath();
      ctx.fill();

      // Nummer
      ctx.fillStyle = 'white';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(horse.id + 1), 0, 0);

      ctx.restore();
    },
    [toCanvas, scale]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;
    ctx.scale(dpr, dpr);

    draw(ctx);
  }, [draw, canvasWidth, canvasHeight]);

  return (
    <canvas
      ref={canvasRef}
      className="border-2 border-[#5d4037] rounded shadow-md"
    />
  );
}
