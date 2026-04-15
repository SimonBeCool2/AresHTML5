// client/src/services/websocket.js
class WebSocketService {
    constructor() {
        this.ws = null;
        this.listeners = new Map();      // Dauerhafte Listener
        this.onceListeners = new Map();  // Einmalige Listener
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 3000;
        this.isConnected = false;
    }

    connect(host = 'ws://127.0.0.1:8887') {
        return new Promise((resolve, reject) => {
            // Hot Reload WebSocket ignorieren
            if (host.includes('localhost:3000') && !host.includes('8887')) {
                console.log('[WebSocket] Ignoriere Hot Reload WebSocket');
                return;
            }
            
            this.ws = new WebSocket(host);
            
            this.ws.onopen = () => {
                console.log('[WebSocket] Verbindung hergestellt zu:', host);
                this.isConnected = true;
                this.reconnectAttempts = 0;
                resolve();
            };
            
            this.ws.onmessage = (event) => {
                this.handleMessage(event.data);
            };
            
            this.ws.onerror = (error) => {
                console.error('[WebSocket] Fehler:', error);
                reject(error);
            };
            
            this.ws.onclose = () => {
                console.log('[WebSocket] Verbindung geschlossen');
                this.isConnected = false;
                this.reconnect();
            };
        });
    }

    handleMessage(data) {
        // Hot Reload Nachrichten ignorieren
        if (typeof data === 'string') {
            // Prüfe auf Hot Reload Nachrichten
            if (data.includes('"type":"hot"') || 
                data.includes('"type":"liveReload"') ||
                data.includes('"type":"reconnect"') ||
                data.includes('"type":"overlay"') ||
                data.includes('"type":"hash"') ||
                data === '{"type":"ok"}') {
                console.log('🔥 Hot Reload Nachricht ignoriert');
                return;
            }
            
            // Prüfe auf Webpack HMR
            if (data.startsWith('e":"') || data.includes('webpack')) {
                console.log('📦 Webpack HMR ignoriert');
                return;
            }
        }
        
        // Original Logik
        try {
            // Extrahiere Packet ID (erste 5 Zeichen)
            const packetIdStr = data.substring(0, 5);
            const packetId = parseInt(packetIdStr);
            const jsonData = data.substring(5);
            
            // Prüfe ob es eine gültige Packet ID ist
            if (isNaN(packetId)) {
                console.log('[WebSocket] Ungültige Packet ID, ignoriere:', data);
                return;
            }
            
            console.log(`📦 [ALL] Packet ${packetId} empfangen:`, jsonData);
            
            const parsedData = JSON.parse(jsonData);
            console.log(`[WebSocket] Packet ${packetId} verarbeitet:`, parsedData);
            
            // Dauerhafte Listener aufrufen
            this.notifyListeners(packetId, parsedData);
            
            // Einmalige Listener aufrufen
            this.notifyOnceListeners(packetId, parsedData);
            
        } catch (error) {
            console.error('[WebSocket] Parse-Fehler:', error, data);
        }
    }

    sendMessage(packetId, data) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            const packetIdStr = packetId.toString().padStart(5, '0');
            const jsonStr = JSON.stringify(data);
            const fullPacket = packetIdStr + jsonStr;
            console.log(`📤 [SEND] Packet ${packetId}: ${fullPacket}`);
            this.ws.send(fullPacket);
        } else {
            console.warn('[WebSocket] Nicht verbunden, kann nicht senden');
        }
    }

    // Dauerhafter Listener
    on(packetId, callback) {
        if (!this.listeners.has(packetId)) {
            this.listeners.set(packetId, []);
        }
        this.listeners.get(packetId).push(callback);
    }

    // Einmaliger Listener - DAS WAR DER FEHLER!
    once(packetId, callback) {
        if (!this.onceListeners.has(packetId)) {
            this.onceListeners.set(packetId, []);
        }
        this.onceListeners.get(packetId).push(callback);
    }

    // Listener entfernen
    off(packetId, callback) {
        if (this.listeners.has(packetId)) {
            if (callback) {
                const callbacks = this.listeners.get(packetId);
                const index = callbacks.indexOf(callback);
                if (index !== -1) callbacks.splice(index, 1);
            } else {
                this.listeners.delete(packetId);
            }
        }
        
        // Auch aus onceListeners entfernen
        if (this.onceListeners.has(packetId)) {
            if (callback) {
                const callbacks = this.onceListeners.get(packetId);
                const index = callbacks.indexOf(callback);
                if (index !== -1) callbacks.splice(index, 1);
            } else {
                this.onceListeners.delete(packetId);
            }
        }
    }

    // Dauerhafte Listener benachrichtigen
    notifyListeners(packetId, data) {
        const callbacks = this.listeners.get(packetId);
        if (callbacks) {
            callbacks.forEach(callback => {
                try {
                    callback(data);
                } catch (e) {
                    console.error(`Fehler in Listener für Packet ${packetId}:`, e);
                }
            });
        }
    }
    
    // Einmalige Listener benachrichtigen und danach löschen
    notifyOnceListeners(packetId, data) {
        const callbacks = this.onceListeners.get(packetId);
        if (callbacks && callbacks.length > 0) {
            // Listener löschen bevor sie aufgerufen werden
            this.onceListeners.delete(packetId);
            
            callbacks.forEach(callback => {
                try {
                    callback(data);
                } catch (e) {
                    console.error(`Fehler in once-Listener für Packet ${packetId}:`, e);
                }
            });
        }
    }

    reconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts && !this.isConnected) {
            this.reconnectAttempts++;
            console.log(`[WebSocket] Reconnect Versuch ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${this.reconnectDelay}ms`);
            setTimeout(() => {
                this.connect().catch(err => {
                    console.error('Reconnect fehlgeschlagen:', err);
                });
            }, this.reconnectDelay);
        }
    }

    disconnect() {
        if (this.ws) {
            this.isConnected = false;
            this.ws.close();
            this.ws = null;
        }
        this.listeners.clear();
        this.onceListeners.clear();
    }
    
    isConnected() {
        return this.ws && this.ws.readyState === WebSocket.OPEN;
    }
}

export default new WebSocketService();