import { useState } from 'react';
import { useStore } from '../store/useStore';
import { sd } from '../services/ipc';

export default function Profiles() {
  const { profiles, activeProfileId, refresh } = useStore();
  const [name, setName] = useState('');
  const [matchProcess, setMatchProcess] = useState('');

  async function handleCreate() {
    if (!name.trim()) return;
    await sd.createProfile(name.trim(), matchProcess.trim() || null);
    setName(''); setMatchProcess('');
    await refresh();
  }

  async function handleActivate(id: string) {
    await sd.setActiveProfile(id);
    await refresh();
  }

  async function handleDelete(id: string) {
    await sd.deleteProfile(id);
    await refresh();
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-lg font-semibold text-neutral-100">Profiles</h1>

      <div className="space-y-2">
        {profiles.map((p) => (
          <div key={p.id} className="glass rounded-xl p-4 flex items-center justify-between">
            <div>
              <div className="text-sm text-neutral-200 font-medium">
                {p.name} {p.id === activeProfileId && <span className="text-accent text-xs ml-2">● active</span>}
              </div>
              {p.matchProcess && (
                <div className="text-xs text-neutral-500">auto-switch when {p.matchProcess} is focused</div>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleActivate(p.id)} className="text-xs text-neutral-300 hover:text-white px-3 py-1.5 bg-surface2 rounded-lg">
                Activate
              </button>
              {!p.isDefault && (
                <button onClick={() => handleDelete(p.id)} className="text-xs text-red-400 hover:text-red-300 px-3 py-1.5 bg-surface2 rounded-lg">
                  Delete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="glass rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-medium text-neutral-200">New Profile</h2>
        <input
          placeholder="Name (e.g. Streaming)"
          className="w-full bg-surface2 border border-border rounded-lg px-3 py-2 text-sm"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          placeholder="Auto-switch process (e.g. obs64.exe) — optional"
          className="w-full bg-surface2 border border-border rounded-lg px-3 py-2 text-sm"
          value={matchProcess}
          onChange={(e) => setMatchProcess(e.target.value)}
        />
        <button onClick={handleCreate} className="bg-accent text-white text-sm rounded-lg px-4 py-2 hover:brightness-110">
          Create Profile
        </button>
      </div>
    </div>
  );
}
