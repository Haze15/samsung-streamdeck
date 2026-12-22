// Polls the foreground window's process name (via PowerShell + Win32) and
// switches the active profile when it matches a profile's `matchProcess`.
import { execFile } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { listProfiles, getSetting, setSetting } from './db';

function getForegroundProcessName(): Promise<string | null> {
  return new Promise((resolve) => {
    const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
}
"@
$hwnd = [Win32]::GetForegroundWindow()
$procId = 0
[Win32]::GetWindowThreadProcessId($hwnd, [ref]$procId) | Out-Null
(Get-Process -Id $procId).ProcessName
`;
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: 4000 },
      (err, stdout) => resolve(err ? null : stdout.toString().trim())
    );
  });
}

export class ProfileWatcher extends EventEmitter {
  private timer: NodeJS.Timeout | null = null;

  start(intervalMs = 2500) {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick().catch(() => void 0), intervalMs);
  }
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async tick() {
    const procName = await getForegroundProcessName();
    if (!procName) return;
    const profiles = listProfiles();
    const match = profiles.find(
      (p) => p.matchProcess && p.matchProcess.toLowerCase().replace(/\.exe$/, '') === procName.toLowerCase()
    );
    const current = getSetting('activeProfileId');
    if (match && match.id !== current) {
      setSetting('activeProfileId', match.id);
      this.emit('profileSwitched', match.id);
    } else if (!match && current) {
      const def = profiles.find((p) => p.isDefault);
      if (def && def.id !== current) {
        setSetting('activeProfileId', def.id);
        this.emit('profileSwitched', def.id);
      }
    }
  }
}
