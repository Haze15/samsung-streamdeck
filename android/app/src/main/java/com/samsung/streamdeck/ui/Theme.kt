package com.samsung.streamdeck.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Charcoal = Color(0xFF15171C)
val Surface = Color(0xFF1B1E25)
val Surface2 = Color(0xFF22252E)
val BorderColor = Color(0xFF2A2E38)
val AccentBlue = Color(0xFF4F7BFF)
val AccentViolet = Color(0xFF8B5CF6)
val TextPrimary = Color(0xFFE6E8EC)
val TextSecondary = Color(0xFF8A90A0)
val Danger = Color(0xFFEF4444)
val Success = Color(0xFF34D399)

private val DarkColors = darkColorScheme(
    background = Charcoal,
    surface = Surface,
    primary = AccentBlue,
    secondary = AccentViolet,
    error = Danger,
    onBackground = TextPrimary,
    onSurface = TextPrimary,
)

@Composable
fun StreamDeckTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = DarkColors, content = content)
}
