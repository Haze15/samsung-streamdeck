// Mirrors ../../shared/types/protocol.ts. Duplicated (not imported) so the
// Electron main-process build stays a single-rootDir TS project — it has no
// bundler, unlike the Vite renderer, so it can't cross outside its own tree.
// Keep in sync with shared/types/protocol.ts if the wire format changes.
export type ActionKind =
  | 'volume_up' | 'volume_down' | 'mute'
  | 'screenshot' | 'open_app' | 'close_app' | 'open_url' | 'lock_pc'
  | 'run_script'
  | 'launch_steam' | 'open_discord' | 'keyboard_shortcut' | 'macro'
  | 'obs_scene' | 'obs_toggle_record' | 'obs_toggle_stream' | 'obs_toggle_mic' | 'obs_toggle_cam'
  | 'media_play_pause' | 'media_next' | 'media_prev' | 'media_volume'
  | 'http_request';

export interface ButtonConfig {
  id: string;
  pageId: string;
  row: number;
  col: number;
  label: string;
  icon: string;
  color: string;
  actionId: string | null;
  folderId?: string | null;
}
export interface FolderConfig { id: string; pageId: string; name: string; icon: string; }
export interface PageConfig { id: string; profileId: string; index: number; name: string; }
export interface ProfileConfig { id: string; name: string; matchProcess?: string | null; isDefault: boolean; }
export interface ActionConfig { id: string; kind: ActionKind; params: Record<string, unknown>; }

export type ClientToServer =
  | { type: 'hello'; deviceName: string; appVersion: string }
  | { type: 'press'; buttonId: string }
  | { type: 'requestState' };

export type ServerToClient =
  | { type: 'state'; profiles: ProfileConfig[]; activeProfileId: string; pages: PageConfig[]; buttons: ButtonConfig[]; folders: FolderConfig[] }
  | { type: 'ack'; buttonId: string; ok: boolean; error?: string }
  | { type: 'pong' }
  | { type: 'pcStatus'; cpu: number; ram: number };
