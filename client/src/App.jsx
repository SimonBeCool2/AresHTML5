// client/src/App.jsx
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import WebSocketService from './services/websocket';
import MessageBuilder from './services/message-builder';
import { setConnected, setUser, setCredits, setDuckets, setDiamonds, setHCDays, setLoading, setError } from './store/slices/gameSlice';
import Game from './components/Game/Game';
import Loader from './components/Common/Loader';
import './styles/apollo.css';
import './styles/clientui.css';
import './styles/loader.css';

function App() {
    const dispatch = useDispatch();
    const { connected, user, loading } = useSelector(state => state.game);
    const [connectionAttempted, setConnectionAttempted] = useState(false);

    useEffect(() => {
        if (!connectionAttempted) {
            setConnectionAttempted(true);
            connectToEmulator();
        }
    }, []);

    const connectToEmulator = () => {
        dispatch(setLoading(true));
        
        WebSocketService.connect('ws://127.0.0.1:8887')
            .then(() => {
                console.log('✅ Mit Emulator verbunden');
                dispatch(setConnected(true));
                
                // Sende SSO Ticket
                const ssoTicket = "TEST123";
                const authMessage = MessageBuilder.authenticate(ssoTicket);
                WebSocketService.sendMessage(authMessage.packetId, authMessage.data);
                console.log('📤 SSO Ticket gesendet:', ssoTicket);
                
                // Emulator sendet KEINE Bestätigung - Client ist sofort frei
                // Wir setzen einen temporären User, bis echte Daten kommen
                const tempUser = {
                    id: 1,
                    username: "Bruno",
                    figure: "ca-3084-96-96.ch-210-92.lg-285-110.cc-3075-110.sh-305-110.hd-3102-1",
                    motto: "Ares User",
                    credits: 0
                };
                
                dispatch(setUser(tempUser));
                dispatch(setLoading(false));
                console.log('🎉 Client freigegeben');
            })
            .catch((error) => {
                console.error('❌ Verbindung fehlgeschlagen:', error);
                dispatch(setError('Keine Verbindung zum Emulator'));
                dispatch(setLoading(false));
            });
    };

    // Empfange User-Daten wenn sie kommen
    useEffect(() => {
        if (!connected) return;

        // Packet 23: User Credits (wird später gesendet)
        WebSocketService.on(23, (data) => {
            console.log('[Packet 23] Credits empfangen:', data);
            if (data && data.length >= 3) {
                dispatch(setCredits(data[0]));
                dispatch(setDuckets(data[1]));
                dispatch(setHCDays(data[2]));
            }
        });

        return () => {
            WebSocketService.off(23);
        };
    }, [connected, dispatch]);

    if (loading) {
        return <Loader message="Verbinde mit Habbo Hotel..." />;
    }
    
    if (user) {
        return <Game />;
    }
    
    return <Loader message="Warte auf Verbindung..." />;
}

export default App;