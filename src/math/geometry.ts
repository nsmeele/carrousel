import type { Point } from '../types';

// Basis vector wiskunde

export function add(a: Point, b: Point): Point {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function subtract(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function multiply(p: Point, scalar: number): Point {
  return { x: p.x * scalar, y: p.y * scalar };
}

export function distance(a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function normalize(p: Point): Point {
  const len = Math.sqrt(p.x * p.x + p.y * p.y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: p.x / len, y: p.y / len };
}

export function rotate(p: Point, angle: number, origin: Point = { x: 0, y: 0 }): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = p.x - origin.x;
  const dy = p.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}

export function lerp(a: Point, b: Point, t: number): Point {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  };
}

export function angle(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

// Bereken de hoek/richting van een punt op een pad
export function pathDirection(path: Point[], index: number): number {
  if (path.length < 2) return 0;

  const i = Math.min(index, path.length - 2);
  return angle(path[i], path[i + 1]);
}

// Cirkel punten genereren
export function circlePoints(
  center: Point,
  radius: number,
  startAngle: number,
  endAngle: number,
  segments: number,
  clockwise: boolean = true
): Point[] {
  const points: Point[] = [];

  let angleDiff = endAngle - startAngle;
  if (clockwise && angleDiff > 0) angleDiff -= Math.PI * 2;
  if (!clockwise && angleDiff < 0) angleDiff += Math.PI * 2;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const currentAngle = startAngle + angleDiff * t;
    points.push({
      x: center.x + Math.cos(currentAngle) * radius,
      y: center.y + Math.sin(currentAngle) * radius,
    });
  }

  return points;
}

// Bézier curve (kubisch)
export function cubicBezier(p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;

  return {
    x: mt3 * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t3 * p3.x,
    y: mt3 * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t3 * p3.y,
  };
}

// Genereer punten langs een kubische Bézier curve
export function cubicBezierPoints(
  p0: Point,
  p1: Point,
  p2: Point,
  p3: Point,
  segments: number
): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= segments; i++) {
    points.push(cubicBezier(p0, p1, p2, p3, i / segments));
  }
  return points;
}

// Bereken de totale lengte van een pad
export function pathLength(points: Point[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += distance(points[i - 1], points[i]);
  }
  return length;
}

// Resample pad naar gelijke afstanden
export function resamplePath(points: Point[], numPoints: number): Point[] {
  if (points.length < 2) return points;

  const totalLength = pathLength(points);
  const segmentLength = totalLength / (numPoints - 1);

  const resampled: Point[] = [points[0]];
  let currentDist = 0;
  let targetDist = segmentLength;
  let pointIndex = 0;

  while (resampled.length < numPoints && pointIndex < points.length - 1) {
    const segDist = distance(points[pointIndex], points[pointIndex + 1]);

    if (currentDist + segDist >= targetDist) {
      const t = (targetDist - currentDist) / segDist;
      resampled.push(lerp(points[pointIndex], points[pointIndex + 1], t));
      targetDist += segmentLength;
    } else {
      currentDist += segDist;
      pointIndex++;
    }
  }

  // Zorg dat we eindigen op het laatste punt
  if (resampled.length < numPoints) {
    resampled.push(points[points.length - 1]);
  }

  return resampled;
}

// Offset een pad (voor parallel rijden)
export function offsetPath(points: Point[], offset: number): Point[] {
  if (points.length < 2) return points;

  const offsetPoints: Point[] = [];

  for (let i = 0; i < points.length; i++) {
    let normal: Point;

    if (i === 0) {
      const dir = normalize(subtract(points[1], points[0]));
      normal = { x: -dir.y, y: dir.x };
    } else if (i === points.length - 1) {
      const dir = normalize(subtract(points[i], points[i - 1]));
      normal = { x: -dir.y, y: dir.x };
    } else {
      const dir1 = normalize(subtract(points[i], points[i - 1]));
      const dir2 = normalize(subtract(points[i + 1], points[i]));
      const avgDir = normalize(add(dir1, dir2));
      normal = { x: -avgDir.y, y: avgDir.x };
    }

    offsetPoints.push(add(points[i], multiply(normal, offset)));
  }

  return offsetPoints;
}
