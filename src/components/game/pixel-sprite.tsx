import { hashSeed, seededRandom } from "@/lib/core/drill";

const SIZE = 9;

/** A mirrored pixel creature grown from a seed, so each boss has its own face without any image files. */
export function PixelSprite({ seed, className, style }: { seed: string; className?: string; style?: React.CSSProperties }) {
  const rand = seededRandom(hashSeed(seed));
  const half = Math.ceil(SIZE / 2);
  const cells: [x: number, y: number][] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < half; x++) {
      const eye = y === 3 && x === 2;
      const core = y > 1 && y < 7 && x > 1;
      if (eye || rand() > (core ? 0.9 : 0.48)) continue;
      cells.push([x, y]);
      if (x !== SIZE - 1 - x) cells.push([SIZE - 1 - x, y]);
    }
  }
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden shapeRendering="crispEdges" className={className} style={style} fill="currentColor">
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />)}
    </svg>
  );
}
