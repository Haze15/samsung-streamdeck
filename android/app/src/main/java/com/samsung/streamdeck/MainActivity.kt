package com.samsung.streamdeck

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import com.samsung.streamdeck.ui.DeckScreen
import com.samsung.streamdeck.ws.StreamDeckClient

class MainActivity : ComponentActivity() {

    private val client = StreamDeckClient(port = 5595)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            DeckScreen(client = client)
        }
    }

    override fun onResume() {
        super.onResume()
        client.connect()
    }

    override fun onStop() {
        super.onStop()
        // Keep the socket open across brief backgrounding (screen off etc.)
        // only disconnect when the activity is actually destroyed.
    }

    override fun onDestroy() {
        super.onDestroy()
        client.disconnect()
    }
}
