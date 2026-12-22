package com.samsung.streamdeck.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

// Mirrors /shared/types/protocol.ts — keep the two in sync when the wire
// format changes. JSON-over-WebSocket, tunnelled through `adb forward` on
// the USB cable.

@Serializable
data class ButtonConfig(
    val id: String,
    val pageId: String,
    val row: Int,
    val col: Int,
    val label: String,
    val icon: String,
    val color: String,
    val actionId: String? = null,
    val folderId: String? = null,
)

@Serializable
data class FolderConfig(val id: String, val pageId: String, val name: String, val icon: String)

@Serializable
data class PageConfig(val id: String, val profileId: String, val index: Int, val name: String)

@Serializable
data class ProfileConfig(
    val id: String,
    val name: String,
    val matchProcess: String? = null,
    val isDefault: Boolean = false,
)

enum class ConnectionState { DISCONNECTED, CONNECTING, CONNECTED, ERROR }

@Serializable
sealed class ClientToServer {
    @Serializable
    @SerialName("hello")
    data class Hello(val deviceName: String, val appVersion: String) : ClientToServer()

    @Serializable
    @SerialName("press")
    data class Press(val buttonId: String) : ClientToServer()

    @Serializable
    @SerialName("requestState")
    class RequestState : ClientToServer()
}

@Serializable
sealed class ServerToClient {
    @Serializable
    @SerialName("state")
    data class State(
        val profiles: List<ProfileConfig>,
        val activeProfileId: String,
        val pages: List<PageConfig>,
        val buttons: List<ButtonConfig>,
        val folders: List<FolderConfig>,
    ) : ServerToClient()

    @Serializable
    @SerialName("ack")
    data class Ack(val buttonId: String, val ok: Boolean, val error: String? = null) : ServerToClient()

    @Serializable
    @SerialName("pong")
    class Pong : ServerToClient()

    @Serializable
    @SerialName("pcStatus")
    data class PcStatus(val cpu: Double, val ram: Double) : ServerToClient()
}

val protocolJson = Json {
    ignoreUnknownKeys = true
    classDiscriminator = "type"
}
