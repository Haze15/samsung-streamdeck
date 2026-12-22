package com.samsung.streamdeck.ui

import android.content.Context
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.samsung.streamdeck.model.ButtonConfig
import com.samsung.streamdeck.model.ConnectionState
import com.samsung.streamdeck.model.ServerToClient
import com.samsung.streamdeck.ws.StreamDeckClient

private const val COLS = 4
private const val ROWS = 3

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun DeckScreen(client: StreamDeckClient) {
    val connectionState by client.connectionState.collectAsState()
    val state by client.state.collectAsState()
    val pcStatus by client.pcStatus.collectAsState()
    val context = LocalContext.current

    var pageIndex by remember { mutableIntStateOf(0) }

    LaunchedEffect(Unit) { client.connect() }

    val pages = state?.pages?.sortedBy { it.index } ?: emptyList()
    val currentPage = pages.getOrNull(pageIndex)
    val buttonsOnPage = state?.buttons?.filter { it.pageId == currentPage?.id } ?: emptyList()

    StreamDeckTheme {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(Charcoal)
                .padding(16.dp)
        ) {
            StatusBar(connectionState, pcStatus)
            Spacer(Modifier.height(12.dp))

            Box(modifier = Modifier.weight(1f)) {
                ButtonGrid(
                    buttons = buttonsOnPage,
                    onPress = { button ->
                        vibrate(context)
                        client.press(button.id)
                    }
                )
            }

            if (pages.size > 1) {
                Spacer(Modifier.height(12.dp))
                PageDots(count = pages.size, selected = pageIndex, onSelect = { pageIndex = it })
            }
        }
    }
}

@Composable
private fun StatusBar(state: ConnectionState, pcStatus: ServerToClient.PcStatus?) {
    val (label, color) = when (state) {
        ConnectionState.CONNECTED -> "Connected" to Success
        ConnectionState.CONNECTING -> "Connecting…" to Color(0xFFF59E0B)
        ConnectionState.ERROR -> "Connection error" to Danger
        ConnectionState.DISCONNECTED -> "Disconnected" to Danger
    }
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
        modifier = Modifier.fillMaxWidth()
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(8.dp)
                    .background(color, shape = RoundedCornerShape(50))
            )
            Spacer(Modifier.width(8.dp))
            Text(label, color = TextPrimary, fontSize = 13.sp, fontWeight = FontWeight.Medium)
        }
        if (pcStatus != null) {
            Text(
                "CPU ${pcStatus.cpu.toInt()}%  ·  RAM ${pcStatus.ram.toInt()}%",
                color = TextSecondary,
                fontSize = 12.sp
            )
        }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun ButtonGrid(buttons: List<ButtonConfig>, onPress: (ButtonConfig) -> Unit) {
    val grid = arrayOfNulls<ButtonConfig>(ROWS * COLS)
    buttons.forEach { b ->
        val idx = b.row * COLS + b.col
        if (idx in grid.indices) grid[idx] = b
    }

    LazyVerticalGrid(
        columns = GridCells.Fixed(COLS),
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
        modifier = Modifier.fillMaxSize()
    ) {
        items(grid.toList()) { button ->
            DeckButton(button, onPress)
        }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun DeckButton(button: ButtonConfig?, onPress: (ButtonConfig) -> Unit) {
    var pressed by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(if (pressed) 0.93f else 1f, label = "press-scale")

    val bg = if (button != null) {
        runCatching { Color(android.graphics.Color.parseColor(button.color)).copy(alpha = 0.16f) }
            .getOrDefault(Surface2)
    } else Surface.copy(alpha = 0.4f)

    Card(
        modifier = Modifier
            .aspectRatio(1f)
            .scale(scale)
            .combinedClickable(
                enabled = button != null,
                onClick = {
                    if (button != null) {
                        pressed = true
                        onPress(button)
                    }
                },
                onLongClick = { /* TODO: open per-button edit sheet, mirrors desktop editor */ }
            ),
        colors = CardDefaults.cardColors(containerColor = bg),
        shape = RoundedCornerShape(16.dp),
    ) {
        LaunchedEffect(pressed) {
            if (pressed) {
                kotlinx.coroutines.delay(120)
                pressed = false
            }
        }
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            if (button != null) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(
                        imageVector = iconFor(button.icon),
                        contentDescription = button.label,
                        tint = runCatching { Color(android.graphics.Color.parseColor(button.color)) }.getOrDefault(TextPrimary),
                        modifier = Modifier.size(26.dp)
                    )
                    Spacer(Modifier.height(6.dp))
                    Text(button.label, color = TextPrimary, fontSize = 11.sp, maxLines = 1)
                }
            }
        }
    }
}

@OptIn(ExperimentalFoundationApi::class)
@Composable
private fun PageDots(count: Int, selected: Int, onSelect: (Int) -> Unit) {
    Row(horizontalArrangement = Arrangement.Center, modifier = Modifier.fillMaxWidth()) {
        repeat(count) { i ->
            Box(
                modifier = Modifier
                    .padding(4.dp)
                    .size(if (i == selected) 8.dp else 6.dp)
                    .background(if (i == selected) AccentBlue else BorderColor, RoundedCornerShape(50))
                    .combinedClickable(onClick = { onSelect(i) }, onLongClick = {})
            )
        }
    }
}

private fun iconFor(name: String) = when (name) {
    "volume-2" -> Icons.Filled.VolumeUp
    "volume-1" -> Icons.Filled.VolumeDown
    "mic-off" -> Icons.Filled.MicOff
    "mic" -> Icons.Filled.Mic
    "camera" -> Icons.Filled.CameraAlt
    "lock" -> Icons.Filled.Lock
    "play" -> Icons.Filled.PlayArrow
    "skip-forward" -> Icons.Filled.SkipNext
    "skip-back" -> Icons.Filled.SkipPrevious
    "globe" -> Icons.Filled.Public
    "folder" -> Icons.Filled.Folder
    "terminal" -> Icons.Filled.Terminal
    "video" -> Icons.Filled.Videocam
    "gamepad-2" -> Icons.Filled.SportsEsports
    "message-circle" -> Icons.Filled.Chat
    else -> Icons.Filled.Square
}

private fun vibrate(context: Context) {
    val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
    vibrator.vibrate(VibrationEffect.createOneShot(25, VibrationEffect.DEFAULT_AMPLITUDE))
}
