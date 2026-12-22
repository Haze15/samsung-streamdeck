// Manages the USB transport leg: finds an attached Samsung device via ADB,
// then opens `adb forward tcp:<port> tcp:<port>` so the phone's WebSocket
// client can reach `localhost:<port>` on the phone, which ADB tunnels over
// the USB cable to the same port on this PC, where wsServer.ts listens.
//
// Requires `adb` (Android Platform Tools) to be installed and on PATH, or
// its path set via SETTINGS.adbPath.
import { spawn, execFile } from 'node:child_process';
import { EventEmitter } from 'node:events';

export type AdbStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface AdbDevice { serial: string; model: string; }

export class AdbBridge extends EventEmitter {
  private adbPath: string;
  private port: number;
  private pollTimer: NodeJS.Timeout | null = null;
  private status: AdbStatus = 'disconnected';
  private currentSerial: string | null = null;

  constructor(adbPath = 'adb', port = 5595) {
    super();
    this.adbPath = adbPath;
    this.port = port;
  }

  private run(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      execFile(this.adbPath, args, { timeout: 8000 }, (err, stdout, stderr) => {
        if (err) return reject(stderr || err.message);
        resolve(stdout.toString());
      });
    });
  }

  private async listDevices(): Promise<AdbDevice[]> {
    const out = await this.run(['devices', '-l']);
    const lines = out.split('\n').slice(1).map(l => l.trim()).filter(Boolean);
    return lines
      .filter(l => l.includes('device') && !l.includes('unauthorized') && !l.includes('offline'))
      .map(l => {
        const serial = l.split(/\s+/)[0];
        const modelMatch = l.match(/model:(\S+)/);
        return { serial, model: modelMatch ? modelMatch[1] : 'Unknown' };
      });
  }

  private setStatus(s: AdbStatus) {
    this.status = s;
    this.emit('status', s);
  }

  getStatus() { return this.status; }

  /** Start polling for a device and (re)establish the forward tunnel. */
  start() {
    if (this.pollTimer) return;
    this.setStatus('connecting');
    this.pollTimer = setInterval(() => this.tick().catch(() => void 0), 2000);
    this.tick().catch(() => void 0);
  }

  stop() {
    if (this.pollTimer) clearInterval(this.pollTimer);
    this.pollTimer = null;
    this.setStatus('disconnected');
  }

  private async tick() {
    try {
      const devices = await this.listDevices();
      if (devices.length === 0) {
        if (this.status === 'connected') this.emit('deviceLost', this.currentSerial);
        this.currentSerial = null;
        this.setStatus('connecting');
        return;
      }
      const dev = devices[0];
      if (dev.serial !== this.currentSerial || this.status !== 'connected') {
        await this.run(['-s', dev.serial, 'forward', `tcp:${this.port}`, `tcp:${this.port}`]);
        this.currentSerial = dev.serial;
        this.setStatus('connected');
        this.emit('deviceReady', dev);
      }
    } catch (e) {
      this.setStatus('error');
      this.emit('error', e);
    }
  }
}
