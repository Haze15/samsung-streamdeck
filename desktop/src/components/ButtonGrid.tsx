import type { ButtonConfig } from '@shared/types/protocol';
import ButtonCard from './ButtonCard';

const ROWS = 3;
const COLS = 4;

export default function ButtonGrid({
  buttons, onSelect, onMove, onCreate,
}: {
  buttons: ButtonConfig[];
  onSelect: (b: ButtonConfig) => void;
  onMove: (id: string, row: number, col: number) => void;
  onCreate: (row: number, col: number) => void;
}) {
  const grid: Array<ButtonConfig | null> = Array.from({ length: ROWS * COLS }, () => null);
  buttons.forEach((b) => {
    const idx = b.row * COLS + b.col;
    if (idx >= 0 && idx < grid.length) grid[idx] = b;
  });

  let draggingId: string | null = null;

  return (
    <div className="grid grid-cols-4 gap-3 max-w-xl">
      {grid.map((btn, i) => {
        const row = Math.floor(i / COLS);
        const col = i % COLS;
        return (
          <ButtonCard
            key={i}
            button={btn}
            draggable={!!btn}
            onDragStart={() => { draggingId = btn?.id ?? null; }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (draggingId) onMove(draggingId, row, col); }}
            onClick={() => (btn ? onSelect(btn) : onCreate(row, col))}
          />
        );
      })}
    </div>
  );
}
