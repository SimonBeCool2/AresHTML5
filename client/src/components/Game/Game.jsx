// client/src/components/Game/Game.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import WebSocketService from '../../services/websocket';
import MessageBuilder from '../../services/message-builder';
import Room from './Room/Room';
import Navigator from './UI/Navigator';
import Catalog from './UI/Catalog';
import Inventory from './UI/Inventory';
import Chat from './UI/Chat';
import UserData from './UI/UserData';
import FurniInfoBox from './UI/FurniInfoBox';
import LoginScreen from './LoginScreen';
import Notifications from './UI/Notifications/Notifications';

import { 
    setConnected, 
    setUser, 
    setCredits, 
    setDuckets, 
    setDiamonds, 
    setHCDays, 
    setLoading, 
    setError 
} from '../../store/slices/gameSlice';
import './Game.css';

const Game = () => {
    const dispatch = useDispatch();
    const { connected, user, loading, error } = useSelector(state => state.game);
    
    // UI State
    const [showNavigator, setShowNavigator] = useState(false);
    const [showCatalog, setShowCatalog] = useState(false);
    const [showInventory, setShowInventory] = useState(false);
    const [showUserInfo, setShowUserInfo] = useState(false);
    const [showFurniInfo, setShowFurniInfo] = useState(false);  // Nur um Fehler zu vermeiden
    const [selectedFurni, setSelectedFurni] = useState(null);   // Nur um Fehler zu vermeiden
    const [showRoomInfo, setShowRoomInfo] = useState(false);

    const [onlineCount, setOnlineCount] = useState(0);
    const [isConnecting, setIsConnecting] = useState(false);
    const [connectionError, setConnectionError] = useState(null);
    
    // Room State
    const [zoom, setZoom] = useState(100);
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [isCentered, setIsCentered] = useState(true);
    
    // Refs
    const roomRef = useRef(null);
    const roomContainerRef = useRef(null);
    const gameContainerRef = useRef(null);
    const loginAttempted = useRef(false);

    // ========== LOGIN FUNKTION ==========
    const handleLogin = useCallback(async (username, password) => {
        setIsConnecting(true);
        setConnectionError(null);
        dispatch(setLoading(true));
        
        try {
            // 1. REST API Login
            const response = await fetch('http://localhost:8887/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Login fehlgeschlagen');
            }
            
            const data = await response.json();
            const ssoTicket = data.ssoTicket || data.ticket;
            
            if (!ssoTicket) {
                throw new Error('Kein SSO Ticket erhalten');
            }
            
            console.log('✅ SSO Ticket erhalten:', ssoTicket);
            localStorage.setItem('ssoTicket', ssoTicket);
            
            // 2. WebSocket verbinden
            await connectWebSocket(ssoTicket);
            
        } catch (error) {
            console.error('❌ Login fehlgeschlagen:', error);
            setConnectionError(error.message);
            dispatch(setError(error.message));
            setIsConnecting(false);
            dispatch(setLoading(false));
        }
    }, [dispatch]);

    // ========== WEBSOCKET VERBINDEN ==========
    const connectWebSocket = useCallback((ssoTicket) => {
        return new Promise(async (resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('Verbindungs-Timeout nach 10 Sekunden'));
            }, 10000);
            
            try {
                // Verbinde zum Server
                await WebSocketService.connect('ws://127.0.0.1:8887');
                console.log('✅ WebSocket verbunden');
                dispatch(setConnected(true));
                
                // Warte auf User-Daten (Packet 3)
                WebSocketService.once(3, (userData) => {
                    console.log('📦 User-Daten empfangen (Packet 3):', userData);
                    clearTimeout(timeout);
                    
                    if (userData && userData.length >= 2) {
                        // User speichern
                        dispatch(setUser({
                            id: userData[0],
                            username: userData[1],
                            figure: userData[2] || 'hr-115-42.hd-190-1.ch-215-62.lg-285-85.sh-290-62',
                            motto: userData[4] || 'Habbo User'
                        }));
                        
                        // Credits speichern (falls vorhanden)
                        if (userData[3] !== undefined) {
                            dispatch(setCredits(userData[3]));
                        }
                        
                        // Duckets speichern (falls vorhanden)
                        if (userData[5] !== undefined) {
                            dispatch(setDuckets(userData[5]));
                        }
                        
                        // Diamonds speichern (falls vorhanden)
                        if (userData[6] !== undefined) {
                            dispatch(setDiamonds(userData[6]));
                        }
                        
                        dispatch(setLoading(false));
                        setIsConnecting(false);
                        resolve();
                    } else {
                        reject(new Error('Ungültige User-Daten'));
                    }
                });
                
                // Warte auf Fehler (Packet 2)
                WebSocketService.once(2, (errorData) => {
                    if (errorData && errorData[0] === 'error') {
                        clearTimeout(timeout);
                        reject(new Error(errorData[1] || 'Login fehlgeschlagen'));
                    }
                });
                
                // Sende SSO Ticket (Packet 1)
                console.log('📤 Sende SSO Ticket...');
                WebSocketService.sendMessage(1, [ssoTicket]);
                
            } catch (error) {
                clearTimeout(timeout);
                reject(error);
            }
        });
    }, [dispatch]);

    // ========== AUTO-LOGIN ==========
    useEffect(() => {
        const savedTicket = localStorage.getItem('ssoTicket');
        if (savedTicket && !connected && !loginAttempted.current) {
            loginAttempted.current = true;
            connectWebSocket(savedTicket).catch(error => {
                console.error('Auto-Login fehlgeschlagen:', error);
                localStorage.removeItem('ssoTicket');
                loginAttempted.current = false;
                dispatch(setError(error.message));
            });
        }
    }, [connected, connectWebSocket, dispatch]);

    // ========== ONLINE COUNT ==========
    useEffect(() => {
        WebSocketService.on(1, (data) => {
            // Annahme: data[0] enthält die HTML-Nachricht
            let message = data[0] || (data.message || '');
            if (message && window.showHotelNotification) {
                window.showHotelNotification(message);
            }
        });
        WebSocketService.on(10, (data) => {
            setOnlineCount(data[0] || 0);
        });
        
        return () => {
            WebSocketService.off(1);
            WebSocketService.off(10);
        };
    }, []);

    // ========== RAUM ZENTRIEREN ==========
    const centerRoom = useCallback(() => {
        if (!roomContainerRef.current) return;
        
        setDragOffset({ x: 0, y: 0 });
        setIsCentered(true);
        
        roomContainerRef.current.style.position = 'absolute';
        roomContainerRef.current.style.top = '50%';
        roomContainerRef.current.style.left = '50%';
        roomContainerRef.current.style.transform = 'translate(-50%, -50%)';
        roomContainerRef.current.style.margin = '0';
        
        console.log('🏠 Raum zentriert');
    }, []);

    // ========== DRAG LOGIK ==========
    const handleMouseDown = useCallback((e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        
        setIsDragging(true);
        const rect = roomContainerRef.current.getBoundingClientRect();
        setDragStart({ x: e.clientX, y: e.clientY });
        
        if (isCentered) {
            roomContainerRef.current.style.position = 'fixed';
            roomContainerRef.current.style.top = `${rect.top}px`;
            roomContainerRef.current.style.left = `${rect.left}px`;
            roomContainerRef.current.style.transform = 'none';
            setDragOffset({ x: rect.left, y: rect.top });
            setIsCentered(false);
        } else {
            setDragOffset({ x: rect.left, y: rect.top });
        }
        
        document.body.style.cursor = 'grabbing';
        document.body.style.userSelect = 'none';
    }, [isCentered]);

    const handleMouseMove = useCallback((e) => {
        if (!isDragging) return;
        e.preventDefault();
        
        const newX = dragOffset.x + (e.clientX - dragStart.x);
        const newY = dragOffset.y + (e.clientY - dragStart.y);
        
        if (roomContainerRef.current) {
            roomContainerRef.current.style.left = `${newX}px`;
            roomContainerRef.current.style.top = `${newY}px`;
        }
    }, [isDragging, dragOffset, dragStart]);

    const handleMouseUp = useCallback(() => {
        if (!isDragging) return;
        
        setIsDragging(false);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        
        if (roomContainerRef.current) {
            const left = parseFloat(roomContainerRef.current.style.left) || 0;
            const top = parseFloat(roomContainerRef.current.style.top) || 0;
            setDragOffset({ x: left, y: top });
        }
    }, [isDragging]);

    // ========== GLOBALE MOUSE EVENTS ==========
    useEffect(() => {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [handleMouseMove, handleMouseUp]);

    useEffect(() => {
    // Möbel ausgewählt (Klick)
    const handleFurniSelected = (event) => {
        const furni = event.detail;
        console.log('🪑 Möbel ausgewählt:', furni);
        setSelectedFurni(furni);
        setShowFurniInfo(true);
    };
    
    // Möbel doppelgeklickt
    const handleFurniDoubleClicked = (event) => {
        const furni = event.detail;
        console.log('🔄 Möbel doppelgeklickt:', furni);
        // Öffne Katalog oder Aktion
        setSelectedFurni(furni);
        setShowFurniInfo(true);
    };
    
    // Möbel aufheben (Rechtsklick)
    const handleFurniPickup = (event) => {
        const furni = event.detail;
        console.log('📦 Möbel aufheben:', furni);
        
        // Packet 7: Möbel aufheben
        WebSocketService.sendMessage(7, [furni.id]);
        setShowFurniInfo(false);
    };
    
    // Event Listener registrieren
    window.addEventListener('furniSelected', handleFurniSelected);
    window.addEventListener('furniDoubleClicked', handleFurniDoubleClicked);
    window.addEventListener('furniPickup', handleFurniPickup);
    
    return () => {
        window.removeEventListener('furniSelected', handleFurniSelected);
        window.removeEventListener('furniDoubleClicked', handleFurniDoubleClicked);
        window.removeEventListener('furniPickup', handleFurniPickup);
    };
}, []);

    // ========== ZOOM ==========
    const toggleZoom = useCallback(() => {
        setZoom(prev => prev === 100 ? 50 : 100);
        setTimeout(() => centerRoom(), 50);
    }, [centerRoom]);

    // ========== RAUM LADEN ==========
    const loadRoom = useCallback((roomId) => {
        console.log(`🏠 Betrete Raum ${roomId}`);
        WebSocketService.sendMessage(3, [roomId, '']);
        setTimeout(() => centerRoom(), 500);
    }, [centerRoom]);

    useEffect(() => {
    const handleStartMoving = (event) => {
        const furni = event.detail;
        console.log('📐 Starte Bewegungsmodus für:', furni);
        
        // Aktiviere Bewegungsmodus in Room
        if (window.roomComponent && window.roomComponent.startMovingMode) {
            window.roomComponent.startMovingMode(furni);
        } else {
            // Fallback: Event an Room senden
            window.dispatchEvent(new CustomEvent('activateMoveMode', { detail: furni }));
        }
        
        setShowFurniInfo(false);
    };
    
    window.addEventListener('startMovingFurniture', handleStartMoving);
    
    return () => {
        window.removeEventListener('startMovingFurniture', handleStartMoving);
    };
}, []);

    // ========== RAUM LADEN EVENT ==========
    useEffect(() => {
        const handleRoomLoaded = () => {
            setTimeout(() => centerRoom(), 100);
        };
        
        window.addEventListener('roomLoaded', handleRoomLoaded);
        return () => window.removeEventListener('roomLoaded', handleRoomLoaded);
    }, [centerRoom]);

    // ========== INITIAL ZENTRIEREN ==========
    useEffect(() => {
        setTimeout(() => centerRoom(), 100);
    }, [centerRoom]);

    // ========== ZOOM STYLE ==========
    useEffect(() => {
        if (roomContainerRef.current && isCentered) {
            roomContainerRef.current.style.zoom = `${zoom}%`;
        }
    }, [zoom, isCentered]);

    // ========== RENDER LOGIN ==========
    if (!connected && !isConnecting) {
        return <LoginScreen onLogin={handleLogin} error={connectionError || error} />;
    }
    
    if (isConnecting || loading) {
        return (
            <div className="loading-screen">
                <div className="loading-spinner"></div>
                <p>Verbinde mit Habbo...</p>
            </div>
        );
    }

    // ========== RENDER GAME ==========
    return (
        <div ref={gameContainerRef} id="game" className="game-container">
            {/* Drag Layer */}
            <div 
                className="drag-layer"
                onMouseDown={handleMouseDown}
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    zIndex: 5,
                    cursor: isDragging ? 'grabbing' : 'grab',
                }}
            />
            
            {/* Room Container */}
            <div 
                ref={roomContainerRef}
                className="room-draggable"
                style={{ 
                    position: isCentered ? 'absolute' : 'fixed',
                    top: isCentered ? '50%' : `${dragOffset.y}px`,
                    left: isCentered ? '50%' : `${dragOffset.x}px`,
                    transform: isCentered ? 'translate(-50%, -50%)' : 'none',
                    cursor: 'default',
                    transition: isDragging ? 'none' : 'all 0.2s ease-out',
                    zoom: `${zoom}%`,
                    zIndex: 10,
                    pointerEvents: 'auto'
                }}
            >
                <Room ref={roomRef} />
            </div>

            {/* Center Room Button */}
            <button 
                onClick={centerRoom}
                className="center-room-btn"
                style={{
                    position: 'fixed',
                    bottom: 100,
                    right: 20,
                    zIndex: 999999,
                    background: 'rgba(0,0,0,0.7)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '10px 15px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontFamily: 'Roboto',
                    fontWeight: 'bold',
                    backdropFilter: 'blur(5px)',
                }}
            >
                🎯 Raum zentrieren
            </button>

            {/* UI Windows */}
            {showNavigator && (
                <Navigator 
                    onClose={() => setShowNavigator(false)}
                    onJoinRoom={loadRoom}
                />
            )}

            {showCatalog && (
                <Catalog onClose={() => setShowCatalog(false)} />
            )}

            {showInventory && (
                <Inventory onClose={() => setShowInventory(false)} />
            )}
            
            {showFurniInfo && selectedFurni && (
                <FurniInfoBox
                    furni={selectedFurni}
                    onClose={() => setShowFurniInfo(false)}
                    onPickup={() => {
                        WebSocketService.sendMessage(13, [selectedFurni.id]);
                        setShowFurniInfo(false);
                    }}
                    onRotate={() => {
                        WebSocketService.sendMessage(10, [selectedFurni.id]);
                        setShowFurniInfo(false);
                    }}
                    onMove={() => {
                        window.dispatchEvent(new CustomEvent('startMovingFurniture', { detail: selectedFurni }));
                        setShowFurniInfo(false);
                    }}
                />
            )}

            {/* Chat */}
            <Chat />

            {/* Navigation Bar */}
            <div id="nav">
                <div className="left">
                    <div className="tab home" onClick={() => window.location.href = '/'} />
                    <div className="tab rooms" onClick={() => setShowNavigator(true)} />
                    <div className="tab kata" onClick={() => setShowCatalog(true)} />
                    <div className="tab bc" onClick={() => setShowInventory(true)} />
                    <div 
                        className="tab user" 
                        style={{ 
                            backgroundImage: `url(https://www.habbo.com/habbo-imaging/avatarimage?figure=${user?.figure}&size=m&headonly=1)` 
                        }}
                        onClick={() => setShowUserInfo(true)}
                    />
                </div>
                <div className="beforeright"><div className="arrowin" /></div>
                <div className="right"><div className="tab addnewfriend" /></div>
                <div className="nextright">
                    <div className="tab friendsearch" />
                    <div className="tab friendview" />
                </div>
            </div>

            {/* Online Counter */}
            <div className="onlinecounter">
                {onlineCount} Online
            </div>

            {/* User Data */}
            <UserData />

            {/* Room Info Button */}
            <div className="settings" onClick={() => setShowRoomInfo(true)} />

            {/* Chat Log Button */}
            <div className="chatlog" />

            {/* Zoom Button */}
            <div id="Zoomouts">
                <div className="label" onClick={toggleZoom}>
                    {zoom === 100 ? '🔍 Rauszoomen' : '🔍 Reinzoomen'}
                </div>
            </div>
            <Notifications />
        </div>
    );
};

export default Game;