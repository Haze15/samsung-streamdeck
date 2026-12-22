"use strict";
// Shared wire protocol between the Windows desktop app and the Android app.
// Sent as JSON lines over the WebSocket tunnel (which itself runs over
// `adb forward`, i.e. physically over the USB cable).
Object.defineProperty(exports, "__esModule", { value: true });
