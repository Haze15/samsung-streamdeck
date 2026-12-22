import { app } from 'electron';
import path from 'node:path';
import type { ActionConfig } from '../protocolTypes';
import * as ps from './powershell';
import * as obs from './obs';

const ALLOWED_SCRIPT_IDS = new Set<string>(); // populate with action ids the user has explicitly approved in the editor

export async function executeAction(action: ActionConfig): Promise<void> {
  const p = action.params as any;
  switch (action.kind) {
    case 'volume_up': return ps.volumeUp();
    case 'volume_down': return ps.volumeDown();
    case 'mute': return ps.mute();
    case 'lock_pc': return ps.lockPc();
    case 'screenshot': {
      const dir = path.join(app.getPath('pictures'), 'StreamDeck');
      const file = path.join(dir, `shot-${Date.now()}.png`);
      await import('node:fs/promises').then(fs => fs.mkdir(dir, { recursive: true }));
      return ps.screenshot(file);
    }
    case 'open_app': return ps.openApp(String(p.target));
    case 'close_app': return ps.closeApp(String(p.processName));
    case 'open_url': return ps.openUrl(String(p.url));
    case 'keyboard_shortcut': return ps.keyboardShortcut(String(p.keys));
    case 'macro': return ps.macro(p.steps ?? []);
    case 'launch_steam': return ps.openApp(p.appId ? `steam://rungameid/${p.appId}` : 'steam://open/main');
    case 'open_discord': return ps.openApp('discord://');
    case 'media_play_pause': return ps.mediaPlayPause();
    case 'media_next': return ps.mediaNext();
    case 'media_prev': return ps.mediaPrev();
    case 'obs_scene': return obs.setScene(String(p.sceneName));
    case 'obs_toggle_record': return obs.toggleRecording();
    case 'obs_toggle_stream': return obs.toggleStreaming();
    case 'obs_toggle_mic': return obs.toggleMicMute(p.inputName);
    case 'obs_toggle_cam': return obs.toggleMicMute(p.inputName ?? 'Camera');
    case 'http_request': {
      const res = await fetch(String(p.url), {
        method: p.method ?? 'GET',
        headers: p.headers ?? {},
        body: p.body ? JSON.stringify(p.body) : undefined,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return;
    }
    case 'run_script': {
      // Only ever run a script the user explicitly created and saved via the
      // Button Editor's "Custom PowerShell" action — never raw text arriving
      // over the wire from the phone. The phone only ever sends a buttonId;
      // the script text itself always comes from this machine's own DB.
      if (!ALLOWED_SCRIPT_IDS.has(action.id) && !p.approved) {
        throw new Error('Script action is not marked approved. Re-save it in the Button Editor.');
      }
      return ps.runApprovedScript(String(p.script));
    }
    default:
      throw new Error(`Unknown action kind: ${action.kind}`);
  }
}
