// All system-level actions go through a single, narrow PowerShell gateway.
// Rationale: native Node modules for key-simulation (robotjs et al.) are
// unreliable to compile across Windows/Node/Electron ABI combos. PowerShell
// + .NET (SendKeys, [System.Windows.Forms]) ships with every target Windows
// box, so this is the most "actually works out of the box" option.
import { execFile } from 'node:child_process';

function runPs(script: string, timeoutMs = 5000): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: timeoutMs },
      (err, stdout, stderr) => {
        if (err) return reject(new Error(stderr?.toString() || err.message));
        resolve(stdout.toString());
      }
    );
  });
}

// Virtual-key sender via Add-Type, used for volume/media keys which have no
// SendKeys equivalent.
const VK_SNIPPET = `
Add-Type -Namespace Native -Name KB -MemberDefinition @"
[DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
"@
function Send-Key([byte]$vk) {
  [Native.KB]::keybd_event($vk, 0, 0, [UIntPtr]::Zero)
  Start-Sleep -Milliseconds 30
  [Native.KB]::keybd_event($vk, 0, 2, [UIntPtr]::Zero)
}
`;

const VK = {
  VOLUME_MUTE: 0xAD,
  VOLUME_DOWN: 0xAE,
  VOLUME_UP: 0xAF,
  MEDIA_NEXT_TRACK: 0xB0,
  MEDIA_PREV_TRACK: 0xB1,
  MEDIA_STOP: 0xB2,
  MEDIA_PLAY_PAUSE: 0xB3,
};

export async function volumeUp() { await runPs(`${VK_SNIPPET}\nSend-Key ${VK.VOLUME_UP}`); }
export async function volumeDown() { await runPs(`${VK_SNIPPET}\nSend-Key ${VK.VOLUME_DOWN}`); }
export async function mute() { await runPs(`${VK_SNIPPET}\nSend-Key ${VK.VOLUME_MUTE}`); }
export async function mediaPlayPause() { await runPs(`${VK_SNIPPET}\nSend-Key ${VK.MEDIA_PLAY_PAUSE}`); }
export async function mediaNext() { await runPs(`${VK_SNIPPET}\nSend-Key ${VK.MEDIA_NEXT_TRACK}`); }
export async function mediaPrev() { await runPs(`${VK_SNIPPET}\nSend-Key ${VK.MEDIA_PREV_TRACK}`); }

export async function lockPc() { await runPs('rundll32.exe user32.dll,LockWorkStation'); }

export async function screenshot(savePath: string) {
  const esc = savePath.replace(/'/g, "''");
  await runPs(`
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
$bmp.Save('${esc}', [System.Drawing.Imaging.ImageFormat]::Png)
`);
}

export async function openApp(target: string) {
  const esc = target.replace(/"/g, '`"');
  await runPs(`Start-Process "${esc}"`);
}

export async function closeApp(processName: string) {
  const name = processName.replace(/\.exe$/i, '');
  const esc = name.replace(/'/g, "''");
  await runPs(`Stop-Process -Name '${esc}' -Force -ErrorAction SilentlyContinue`);
}

export async function openUrl(url: string) {
  if (!/^https?:\/\//i.test(url)) throw new Error('openUrl: only http(s) URLs are allowed');
  const esc = url.replace(/"/g, '');
  await runPs(`Start-Process "${esc}"`);
}

/** Simulates a keyboard shortcut, e.g. "^+s" (SendKeys syntax: ^ = Ctrl, + = Shift, % = Alt). */
export async function keyboardShortcut(sendKeysSequence: string) {
  const esc = sendKeysSequence.replace(/'/g, "''");
  await runPs(`
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.SendKeys]::SendWait('${esc}')
`);
}

export async function macro(steps: Array<{ type: 'key'; value: string } | { type: 'wait'; ms: number }>) {
  for (const step of steps) {
    if (step.type === 'wait') await new Promise(r => setTimeout(r, step.ms));
    else await keyboardShortcut(step.value);
  }
}

/** Runs a script the user explicitly saved as an approved custom action (not arbitrary remote input). */
export async function runApprovedScript(script: string) {
  await runPs(script, 15000);
}

export async function cpuRamUsage(): Promise<{ cpu: number; ram: number }> {
  const out = await runPs(
    `$cpu = (Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average;
     $os = Get-CimInstance Win32_OperatingSystem;
     $ram = [math]::Round((($os.TotalVisibleMemorySize - $os.FreePhysicalMemory) / $os.TotalVisibleMemorySize) * 100, 1);
     "$cpu,$ram"`
  );
  const [cpu, ram] = out.trim().split(',').map(Number);
  return { cpu: cpu || 0, ram: ram || 0 };
}
