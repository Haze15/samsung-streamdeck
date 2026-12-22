import Database from 'better-sqlite3';
import path from 'node:path';
import { app } from 'electron';
import { randomUUID } from 'node:crypto';
import type { ButtonConfig, FolderConfig, PageConfig, ProfileConfig, ActionConfig } from './protocolTypes';

const dbPath = path.join(app.getPath('userData'), 'streamdeck.db');
export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS profiles (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, matchProcess TEXT, isDefault INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY, profileId TEXT NOT NULL, idx INTEGER NOT NULL, name TEXT NOT NULL,
  FOREIGN KEY(profileId) REFERENCES profiles(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS folders (
  id TEXT PRIMARY KEY, pageId TEXT NOT NULL, name TEXT NOT NULL, icon TEXT NOT NULL,
  FOREIGN KEY(pageId) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS actions (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, params TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS buttons (
  id TEXT PRIMARY KEY, pageId TEXT NOT NULL, row INTEGER NOT NULL, col INTEGER NOT NULL,
  label TEXT NOT NULL, icon TEXT NOT NULL, color TEXT NOT NULL,
  actionId TEXT, folderId TEXT,
  FOREIGN KEY(pageId) REFERENCES pages(id) ON DELETE CASCADE,
  FOREIGN KEY(actionId) REFERENCES actions(id) ON DELETE SET NULL,
  FOREIGN KEY(folderId) REFERENCES folders(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`);

function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) as c FROM profiles').get() as { c: number };
  if (count.c > 0) return;
  const profileId = randomUUID();
  const pageId = randomUUID();
  db.prepare('INSERT INTO profiles (id, name, matchProcess, isDefault) VALUES (?,?,?,1)').run(profileId, 'Default', null);
  db.prepare('INSERT INTO pages (id, profileId, idx, name) VALUES (?,?,0,?)').run(pageId, profileId, 'Main');
  db.prepare("INSERT INTO settings (key, value) VALUES ('activeProfileId', ?)").run(profileId);

  const defaults: Array<[string, string, string, Record<string, unknown>]> = [
    ['Mute', 'mic-off', 'mute', {}],
    ['Vol +', 'volume-2', 'volume_up', {}],
    ['Vol -', 'volume-1', 'volume_down', {}],
    ['Screenshot', 'camera', 'screenshot', {}],
    ['Lock PC', 'lock', 'lock_pc', {}],
    ['Play/Pause', 'play', 'media_play_pause', {}],
    ['Next', 'skip-forward', 'media_next', {}],
    ['Prev', 'skip-back', 'media_prev', {}],
  ];
  const insertAction = db.prepare('INSERT INTO actions (id, kind, params) VALUES (?,?,?)');
  const insertButton = db.prepare(
    'INSERT INTO buttons (id, pageId, row, col, label, icon, color, actionId) VALUES (?,?,?,?,?,?,?,?)'
  );
  defaults.forEach(([label, icon, kind, params], i) => {
    const actionId = randomUUID();
    insertAction.run(actionId, kind, JSON.stringify(params));
    insertButton.run(randomUUID(), pageId, Math.floor(i / 4), i % 4, label, icon, '#4f7bff', actionId);
  });
}
seedIfEmpty();

export function getSetting(key: string): string | null {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? null;
}
export function setSetting(key: string, value: string) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, value);
}

export function listProfiles(): ProfileConfig[] {
  return (db.prepare('SELECT * FROM profiles').all() as any[]).map(r => ({
    id: r.id, name: r.name, matchProcess: r.matchProcess, isDefault: !!r.isDefault
  }));
}
export function listPages(profileId?: string): PageConfig[] {
  const rows = profileId
    ? db.prepare('SELECT * FROM pages WHERE profileId = ? ORDER BY idx').all(profileId)
    : db.prepare('SELECT * FROM pages ORDER BY idx').all();
  return (rows as any[]).map(r => ({ id: r.id, profileId: r.profileId, index: r.idx, name: r.name }));
}
export function listFolders(): FolderConfig[] {
  return (db.prepare('SELECT * FROM folders').all() as any[]).map(r => ({ id: r.id, pageId: r.pageId, name: r.name, icon: r.icon }));
}
export function listButtons(): ButtonConfig[] {
  return (db.prepare('SELECT * FROM buttons').all() as any[]).map(r => ({
    id: r.id, pageId: r.pageId, row: r.row, col: r.col, label: r.label, icon: r.icon,
    color: r.color, actionId: r.actionId, folderId: r.folderId
  }));
}
export function getAction(actionId: string): ActionConfig | null {
  const r = db.prepare('SELECT * FROM actions WHERE id = ?').get(actionId) as any;
  if (!r) return null;
  return { id: r.id, kind: r.kind, params: JSON.parse(r.params) };
}

export function upsertButton(btn: ButtonConfig) {
  db.prepare(`
    INSERT INTO buttons (id, pageId, row, col, label, icon, color, actionId, folderId)
    VALUES (@id,@pageId,@row,@col,@label,@icon,@color,@actionId,@folderId)
    ON CONFLICT(id) DO UPDATE SET pageId=excluded.pageId, row=excluded.row, col=excluded.col,
      label=excluded.label, icon=excluded.icon, color=excluded.color,
      actionId=excluded.actionId, folderId=excluded.folderId
  `).run(btn as any);
}
export function deleteButton(id: string) {
  db.prepare('DELETE FROM buttons WHERE id = ?').run(id);
}
export function upsertAction(action: ActionConfig) {
  db.prepare(`
    INSERT INTO actions (id, kind, params) VALUES (?,?,?)
    ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, params=excluded.params
  `).run(action.id, action.kind, JSON.stringify(action.params));
}
export function createProfile(name: string, matchProcess: string | null): ProfileConfig {
  const id = randomUUID();
  db.prepare('INSERT INTO profiles (id, name, matchProcess, isDefault) VALUES (?,?,?,0)').run(id, name, matchProcess);
  const pageId = randomUUID();
  db.prepare('INSERT INTO pages (id, profileId, idx, name) VALUES (?,?,0,?)').run(pageId, id, 'Main');
  return { id, name, matchProcess, isDefault: false };
}
export function deleteProfile(id: string) {
  db.prepare('DELETE FROM profiles WHERE id = ?').run(id);
}
