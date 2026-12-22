// Shared wire protocol between the Windows desktop app and the Android app.
// Sent as JSON lines over the WebSocket tunnel (which itself runs over
// `adb forward`, i.e. physically over the USB cable).

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface ButtonConfig {
  id: string;
  pageId: string;
  row: number;
  col: number;
  label: string;
  icon: string;       // lucide icon name
  color: string;       // hex
  actionId: string | null;
  folderId?: string | null;
}

export interface FolderConfig {
  id: string;
  pageId: string;
  name: string;
  icon: string;
}

export interface PageConfig {
  id: string;
  profileId: string;
  index: number;
  name: string;
}

export interface ProfileConfig {
  id: string;
  name: string;
  matchProcess?: string | null; // e.g. "obs64.exe" for auto-switching
  isDefault: boolean;
}

export type ActionKind =
  | 'volume_up' | 'volume_down' | 'mute'
  | 'screenshot' | 'open_app' | 'close_app' | 'open_url' | 'lock_pc'
  | 'run_script'
  | 'launch_steam' | 'open_discord' | 'keyboard_shortcut' | 'macro'
  | 'obs_scene' | 'obs_toggle_record' | 'obs_toggle_stream' | 'obs_toggle_mic' | 'obs_toggle_cam'
  | 'media_play_pause' | 'media_next' | 'media_prev' | 'media_volume'
  | 'http_request';

export interface ActionConfig {
  id: string;
  kind: ActionKind;
  params: Record<string, unknown>;
}

// ---- WebSocket messages -----------------------------------------------

export type ClientToServer =
  | { type: 'hello'; deviceName: string; appVersion: string }
  | { type: 'press'; buttonId: string }
  | { type: 'requestState' };

export type ServerToClient =
  | { type: 'state'; profiles: ProfileConfig[]; activeProfileId: string; pages: PageConfig[]; buttons: ButtonConfig[]; folders: FolderConfig[] }
  | { type: 'ack'; buttonId: string; ok: boolean; error?: string }
  | { type: 'pong' }
  | { type: 'pcStatus'; cpu: number; ram: number };
