import { LayoutGrid, SlidersHorizontal, Users } from 'lucide-react';
import type { Route } from '../App';

const items: Array<{ id: Route; label: string; icon: typeof LayoutGrid }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'editor', label: 'Button Editor', icon: SlidersHorizontal },
  { id: 'profiles', label: 'Profiles', icon: Users },
];

export default function Sidebar({ route, onNavigate }: { route: Route; onNavigate: (r: Route) => void }) {
  return (
    <nav className="w-56 shrink-0 border-r border-border bg-surface flex flex-col py-6 px-3 gap-1">
      <div className="px-3 pb-6 text-sm font-semibold tracking-wide text-neutral-300">
        STREAM DECK
      </div>
      {items.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onNavigate(id)}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
            route === id ? 'bg-surface2 text-white' : 'text-neutral-400 hover:text-neutral-200 hover:bg-surface2/60'
          }`}
        >
          <Icon size={17} strokeWidth={1.75} />
          {label}
        </button>
      ))}
    </nav>
  );
}
