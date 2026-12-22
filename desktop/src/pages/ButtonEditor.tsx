import { useState } from 'react';
import { randomUUID } from '../utils/uuid';
import { useStore } from '../store/useStore';
import { sd } from '../services/ipc';
import ButtonGrid from '../components/ButtonGrid';
import type { ActionConfig, ActionKind, ButtonConfig } from '@shared/types/protocol';

const ACTION_KINDS: Array<{ kind: ActionKind; label: string; fields: string[] }> = [
  { kind: 'volume_up', label: 'Volume Up', fields: [] },
  { kind: 'volume_down', label: 'Volume Down', fields: [] },
  { kind: 'mute', label: 'Mute', fields: [] },
  { kind: 'screenshot', label: 'Screenshot', fields: [] },
  { kind: 'lock_pc', label: 'Lock PC', fields: [] },
  { kind: 'open_app', label: 'Open Application', fields: ['target'] },
  { kind: 'close_app', label: 'Close Application', fields: ['processName'] },
  { kind: 'open_url', label: 'Open Website', fields: ['url'] },
  { kind: 'keyboard_shortcut', label: 'Keyboard Shortcut', fields: ['keys'] },
  { kind: 'launch_steam', label: 'Launch Steam Game', fields: ['appId'] },
  { kind: 'open_discord', label: 'Open Discord', fields: [] },
  { kind: 'media_play_pause', label: 'Media Play/Pause', fields: [] },
  { kind: 'media_next', label: 'Media Next', fields: [] },
  { kind: 'media_prev', label: 'Media Previous', fields: [] },
  { kind: 'obs_scene', label: 'OBS: Switch Scene', fields: ['sceneName'] },
  { kind: 'obs_toggle_record', label: 'OBS: Toggle Recording', fields: [] },
  { kind: 'obs_toggle_stream', label: 'OBS: Toggle Streaming', fields: [] },
  { kind: 'obs_toggle_mic', label: 'OBS: Toggle Mic Mute', fields: ['inputName'] },
  { kind: 'http_request', label: 'Custom HTTP Request', fields: ['url', 'method'] },
  { kind: 'run_script', label: 'Custom PowerShell Script (approved)', fields: ['script'] },
];

const ICONS = ['square', 'volume-2', 'volume-1', 'mic-off', 'camera', 'lock', 'play', 'skip-forward',
  'skip-back', 'globe', 'folder', 'terminal', 'video', 'mic', 'gamepad-2', 'message-circle'];

export default function ButtonEditor() {
  const { pages, buttons, refresh } = useStore();
  const pageId = pages[0]?.id;
  const pageButtons = buttons.filter((b) => b.pageId === pageId);
  const [selected, setSelected] = useState<ButtonConfig | null>(null);
  const [draft, setDraft] = useState<{ label: string; icon: string; color: string; kind: ActionKind; params: Record<string, string> } | null>(null);

  function openEditor(b: ButtonConfig) {
    setSelected(b);
    setDraft({
      label: b.label, icon: b.icon, color: b.color,
      kind: 'open_app', params: {},
    });
  }

  async function handleCreate(row: number, col: number) {
    if (!pageId) return;
    const btn = await sd.createButton(pageId, row, col);
    await refresh();
    openEditor(btn);
  }

  async function handleMove(id: string, row: number, col: number) {
    await sd.moveButton(id, row, col);
    await refresh();
  }

  async function handleSave() {
    if (!selected || !draft) return;
    const action: ActionConfig = { id: selected.actionId ?? randomUUID(), kind: draft.kind, params: draft.params };
    await sd.saveButton({ ...selected, label: draft.label, icon: draft.icon, color: draft.color }, action);
    await refresh();
    setSelected(null);
  }

  async function handleDelete() {
    if (!selected) return;
    await sd.deleteButton(selected.id);
    await refresh();
    setSelected(null);
  }

  const activeKindDef = draft ? ACTION_KINDS.find((a) => a.kind === draft.kind) : null;

  return (
    <div className="flex gap-8">
      <div>
        <h1 className="text-lg font-semibold text-neutral-100 mb-4">Button Editor</h1>
        <ButtonGrid buttons={pageButtons} onSelect={openEditor} onMove={handleMove} onCreate={handleCreate} />
      </div>

      {selected && draft && (
        <div className="glass rounded-xl p-5 w-80 h-fit space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-neutral-200">Edit Button</h2>
            <button onClick={handleDelete} className="text-xs text-red-400 hover:text-red-300">Delete</button>
          </div>

          <label className="block text-xs text-neutral-500">Label</label>
          <input
            className="w-full bg-surface2 border border-border rounded-lg px-3 py-2 text-sm"
            value={draft.label}
            onChange={(e) => setDraft({ ...draft, label: e.target.value })}
          />

          <label className="block text-xs text-neutral-500">Icon</label>
          <select
            className="w-full bg-surface2 border border-border rounded-lg px-3 py-2 text-sm"
            value={draft.icon}
            onChange={(e) => setDraft({ ...draft, icon: e.target.value })}
          >
            {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>

          <label className="block text-xs text-neutral-500">Color</label>
          <input
            type="color"
            className="w-full h-9 bg-surface2 border border-border rounded-lg"
            value={draft.color}
            onChange={(e) => setDraft({ ...draft, color: e.target.value })}
          />

          <label className="block text-xs text-neutral-500">Action</label>
          <select
            className="w-full bg-surface2 border border-border rounded-lg px-3 py-2 text-sm"
            value={draft.kind}
            onChange={(e) => setDraft({ ...draft, kind: e.target.value as ActionKind, params: {} })}
          >
            {ACTION_KINDS.map((a) => <option key={a.kind} value={a.kind}>{a.label}</option>)}
          </select>

          {activeKindDef?.fields.map((field) => (
            <div key={field}>
              <label className="block text-xs text-neutral-500 mb-1">{field}</label>
              <input
                className="w-full bg-surface2 border border-border rounded-lg px-3 py-2 text-sm"
                value={draft.params[field] ?? ''}
                onChange={(e) => setDraft({ ...draft, params: { ...draft.params, [field]: e.target.value } })}
              />
            </div>
          ))}

          <div className="flex gap-2 pt-2">
            <button onClick={handleSave} className="flex-1 bg-accent text-white text-sm rounded-lg py-2 hover:brightness-110">
              Save
            </button>
            <button onClick={() => setSelected(null)} className="flex-1 bg-surface2 text-neutral-300 text-sm rounded-lg py-2 hover:bg-surface2/80">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
