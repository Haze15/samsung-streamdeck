package com.samsung.streamdeck.ws

import android.os.Build
import com.samsung.streamdeck.model.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.encodeToString
import okhttp3.*
import java.util.concurrent.TimeUnit

/**
 * Talks to the Windows desktop app over the USB cable.
 *
 * Physical path: this phone <--USB--> adb daemon on PC <-- `adb forward
 * tcp:PORT tcp:PORT` tunnel the desktop app set up --> the desktop's own
 * WebSocket server, also bound to PORT. From this client's point of view it
 * is just a plain WebSocket to 127.0.0.1:PORT — ADB makes "localhost on the
 * phone" and "localhost on the PC" the same socket.
 *
 * No Wi-Fi or Bluetooth is ever used; if `adb forward` isn't active, this
 * connection simply fails to open, which is the correct behavior (never
 * silently falling back to a wireless transport).
 */
class StreamDeckClient(private val port: Int = 5595) {

    private val client = OkHttpClient.Builder()
        .readTimeout(0, TimeUnit.MILLISECONDS) // WebSocket: no read timeout
        .pingInterval(5, TimeUnit.SECONDS)
        .build()

    private var webSocket: WebSocket? = null
    private var reconnectJobActive = false

    private val _connectionState = MutableStateFlow(ConnectionState.DISCONNECTED)
    val connectionState: StateFlow<ConnectionState> = _connectionState.asStateFlow()

    private val _state = MutableStateFlow<ServerToClient.State?>(null)
    val state: StateFlow<ServerToClient.State?> = _state.asStateFlow()

    private val _lastAck = MutableStateFlow<ServerToClient.Ack?>(null)
    val lastAck: StateFlow<ServerToClient.Ack?> = _lastAck.asStateFlow()

    private val _pcStatus = MutableStateFlow<ServerToClient.PcStatus?>(null)
    val pcStatus: StateFlow<ServerToClient.PcStatus?> = _pcStatus.asStateFlow()

    fun connect() {
        if (_connectionState.value == ConnectionState.CONNECTED || _connectionState.value == ConnectionState.CONNECTING) return
        _connectionState.value = ConnectionState.CONNECTING

        val request = Request.Builder().url("ws://127.0.0.1:$port").build()
        webSocket = client.newWebSocket(request, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                _connectionState.value = ConnectionState.CONNECTED
                send(ClientToServer.Hello(deviceName = Build.MODEL ?: "Samsung device", appVersion = "0.1.0"))
            }

            override fun onMessage(webSocket: WebSocket, text: String) {
                handleMessage(text)
            }

            override fun onClosing(webSocket: WebSocket, code: Int, reason: String) {
                webSocket.close(1000, null)
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                _connectionState.value = ConnectionState.DISCONNECTED
                scheduleReconnect()
            }

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                _connectionState.value = ConnectionState.ERROR
                scheduleReconnect()
            }
        })
    }

    fun disconnect() {
        webSocket?.close(1000, "client disconnect")
        webSocket = null
        _connectionState.value = ConnectionState.DISCONNECTED
    }

    fun press(buttonId: String) {
        send(ClientToServer.Press(buttonId))
    }

    fun requestState() {
        send(ClientToServer.RequestState())
    }

    private fun send(message: ClientToServer) {
        // Encode via the sealed base type so kotlinx.serialization injects the
        // "type" discriminator (classDiscriminator) the desktop server expects.
        val json = protocolJson.encodeToString<ClientToServer>(message)
        webSocket?.send(json)
    }

    private fun handleMessage(text: String) {
        val envelope = protocolJson.parseToJsonElement(text).let { it as? kotlinx.serialization.json.JsonObject }
        val type = envelope?.get("type")?.let { (it as? kotlinx.serialization.json.JsonPrimitive)?.content }
        when (type) {
            "state" -> _state.value = protocolJson.decodeFromString<ServerToClient.State>(text)
            "ack" -> _lastAck.value = protocolJson.decodeFromString<ServerToClient.Ack>(text)
            "pcStatus" -> _pcStatus.value = protocolJson.decodeFromString<ServerToClient.PcStatus>(text)
            else -> { /* ignore unknown */ }
        }
    }

    /** Simple capped backoff; the AdbBridge on the PC side keeps re-forwarding,
     *  so the common case is "USB still plugged in, server came back up". */
    private var backoffMs = 1000L
    private fun scheduleReconnect() {
        if (reconnectJobActive) return
        reconnectJobActive = true
        android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
            reconnectJobActive = false
            backoffMs = (backoffMs * 2).coerceAtMost(8000L)
            connect()
        }, backoffMs)
    }
}
