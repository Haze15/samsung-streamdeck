import OBSWebSocket from 'obs-websocket-js';

const obs = new OBSWebSocket();
let connected = false;

export async function ensureObsConnected(url = 'ws://127.0.0.1:4455', password = '') {
  if (connected) return;
  try {
    await obs.connect(url, password || undefined);
    connected = true;
    obs.on('ConnectionClosed', () => { connected = false; });
  } catch {
    connected = false;
    throw new Error('Could not reach OBS WebSocket (enable it in OBS > Tools > WebSocket Server Settings)');
  }
}

export async function setScene(sceneName: string) {
  await ensureObsConnected();
  await obs.call('SetCurrentProgramScene', { sceneName });
}
export async function toggleRecording() {
  await ensureObsConnected();
  await obs.call('ToggleRecord');
}
export async function toggleStreaming() {
  await ensureObsConnected();
  await obs.call('ToggleStream');
}
export async function toggleMicMute(inputName = 'Mic/Aux') {
  await ensureObsConnected();
  await obs.call('ToggleInputMute', { inputName });
}
