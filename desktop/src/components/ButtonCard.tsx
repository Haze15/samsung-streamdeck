import * as Icons from 'lucide-react';
import type { ButtonConfig } from '@shared/types/protocol';

const FALLBACK = Icons.Square;

export default function ButtonCard({
  button, onClick, draggable, onDragStart, onDrop, onDragOver,
}: {
  button: ButtonConfig | null;
  onClick: () => void;
  draggable?: boolean;
  onDragStart?: () => void;
  onDrop?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
}) {
  const IconComp = button ? ((Icons as any)[toPascal(button.icon)] ?? FALLBACK) : Icons.Plus;

  return (
    <button
      draggable={draggable}
      onDragStart={onDragStart}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onClick={onClick}
      className={`aspect-square rounded-xl border flex flex-col items-center justify-center gap-2 transition-all
        ${button ? 'border-border hover:border-accent/60' : 'border-dashed border-border/70 hover:border-neutral-500'}
      `}
      style={{ background: button ? `${button.color}1a` : 'transparent' }}
    >
      <IconComp size={22} strokeWidth={1.6} color={button ? button.color : '#555b68'} />
      {button && <span className="text-[11px] text-neutral-300 px-1 text-center line-clamp-1">{button.label}</span>}
    </button>
  );
}

function toPascal(kebab: string) {
  return kebab.split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
}
