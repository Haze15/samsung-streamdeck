import { WebSocketServer, WebSocket } from 'ws';
import { EventEmitter } from 'node:events';
import type { ClientToServer, ServerToClient } from './protocolTypes';
import { listProfiles, listPages, listButtons, listFolders, getAction, getSetting } from './db';
import { executeAction } from './actions';

export class StreamDeckServer extends EventEmitter {
  private wss: WebSocketServer | null = null;
  private sockets = new Set<WebSocket>();
  private port: number;

  constructor(port = 5595) {
    super();
    this.port = port;
  }

  start() {
    if (this.wss) return;
    this.wss = new WebSocketServer({ port: this.port });
    this.wss.on('connection', (socket) => {
      this.sockets.add(socket);
      this.emit('clientConnected');
      socket.on('close', () => {
        this.sockets.delete(socket);
        if (this.sockets.size === 0) this.emit('clientDisconnected');
      });
      socket.on('message', (raw) => this.handleMessage(socket, raw.toString()));
      this.sendState(socket);
    });
    this.wss.on('error', (e) => this.emit('error', e));
  }

  stop() {
    this.sockets.forEach((s) => s.close());
    this.sockets.clear();
    this.wss?.close();
    this.wss = null;
  }

  isClientConnected() { return this.sockets.size > 0; }

  broadcastState() {
    this.sockets.forEach((s) => this.sendState(s));
  }

  broadcastPcStatus(cpu: number, ram: number) {
    const msg: ServerToClient = { type: 'pcStatus', cpu, ram };
    const data = JSON.stringify(msg);
    this.sockets.forEach((s) => s.readyState === WebSocket.OPEN && s.send(data));
  }

  private sendState(socket: WebSocket) {
    const activeProfileId = getSetting('activeProfileId') ?? '';
    const msg: ServerToClient = {
      type: 'state',
      profiles: listProfiles(),
      activeProfileId,
      pages: listPages(),
      buttons: listButtons(),
      folders: listFolders(),
    };
    socket.send(JSON.stringify(msg));
  }

  private async handleMessage(socket: WebSocket, raw: string) {
    let msg: ClientToServer;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    switch (msg.type) {
      case 'hello':
        this.emit('deviceHello', msg);
        break;
      case 'requestState':
        this.sendState(socket);
        break;
      case 'press': {
        const buttons = listButtons();
        const button = buttons.find((b) => b.id === msg.buttonId);
        if (!button || !button.actionId) {
          this.ack(socket, msg.buttonId, false, 'Button has no action assigned');
          return;
        }
        const action = getAction(button.actionId);
        if (!action) {
          this.ack(socket, msg.buttonId, false, 'Action not found');
          return;
        }
        try {
          await executeAction(action);
          this.ack(socket, msg.buttonId, true);
        } catch (e: any) {
          this.ack(socket, msg.buttonId, false, e?.message ?? String(e));
        }
        break;
      }
    }
  }

  private ack(socket: WebSocket, buttonId: string, ok: boolean, error?: string) {
    const msg: ServerToClient = { type: 'ack', buttonId, ok, error };
    socket.send(JSON.stringify(msg));
  }
}
