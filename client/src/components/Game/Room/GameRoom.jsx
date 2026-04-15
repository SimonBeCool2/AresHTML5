// client/src/components/Game/Room/GameRoom.jsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import WebSocketService from '../../../services/websocket';
import MessageBuilder from '../../../services/message-builder';
import { setRoomData } from '../../../store/slices/roomSlice';

// Konstanten
const TILE_WIDTH = 66;
const TILE_HEIGHT = 40;
const TILE_SIZE = 64;
const TILE_HEIGHT_OFFSET = 32;

// Tile zu lokalen Koordinaten (isometrisch)
const tileToLocal = (x, y, z) => {
    return {
        left: (x * TILE_SIZE + y * TILE_SIZE) / 2,
        top: (y * TILE_HEIGHT_OFFSET - x * TILE_HEIGHT_OFFSET) / 2 - (z * 2)
    };
};

const GameRoom = () => {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const dispatch = useDispatch();
    const animationRefs = useRef({});
    const avatarsRef = useRef({});
    
    const [heightmap, setHeightmap] = useState([]);
    const [roomModel, setRoomModel] = useState(null);
    const [avatars, setAvatars] = useState({});
    const [roomInfo, setRoomInfo] = useState({ name: 'Lade Raum...', description: '', likes: 0 });
    const [tileImages, setTileImages] = useState({ normal: null, hover: null });
    const [isLoaded, setIsLoaded] = useState(false);

    // Tile-Bilder laden
    useEffect(() => {
        const normalImg = new Image();
        const hoverImg = new Image();
        
        normalImg.onload = () => {
            hoverImg.onload = () => {
                setTileImages({ normal: normalImg, hover: hoverImg });
                setIsLoaded(true);
            };
            hoverImg.src = '/assets/images/tileHover.png';
        };
        normalImg.src = '/assets/images/tile.png';
    }, []);

    // Kamera zentrieren
    const centerCamera = useCallback((ctx, canvasWidth, canvasHeight, bounds) => {
        if (!bounds) return;
        
        const roomWidth = bounds.maxX - bounds.minX;
        const roomHeight = bounds.maxY - bounds.minY;
        
        const scaleX = canvasWidth / roomWidth;
        const scaleY = canvasHeight / roomHeight;
        const scale = Math.min(scaleX, scaleY, 1) * 0.9;
        
        const offsetX = (canvasWidth - roomWidth * scale) / 2 - bounds.minX * scale;
        const offsetY = (canvasHeight - roomHeight * scale) / 2 - bounds.minY * scale;
        
        return { scale, offsetX, offsetY };
    }, []);

    // Raum zeichnen
    const drawRoom = useCallback(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx || !heightmap.length || !tileImages.normal) return;
        
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        
        // Raum-Grenzen berechnen
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        
        for (let y = 0; y < heightmap.length; y++) {
            for (let x = 0; x < heightmap[y].length; x++) {
                const cellValue = heightmap[y][x];
                if (cellValue !== 0 && cellValue !== 9 && cellValue !== 8) {
                    const pos = tileToLocal(x, y, cellValue);
                    minX = Math.min(minX, pos.left);
                    minY = Math.min(minY, pos.top);
                    maxX = Math.max(maxX, pos.left + TILE_WIDTH);
                    maxY = Math.max(maxY, pos.top + TILE_HEIGHT);
                }
            }
        }
        
        const bounds = { minX, minY, maxX, maxY };
        const { scale, offsetX, offsetY } = centerCamera(ctx, canvasWidth, canvasHeight, bounds);
        
        ctx.save();
        ctx.scale(scale, scale);
        ctx.translate(offsetX / scale, offsetY / scale);
        
        // Tiles zeichnen
        for (let y = 0; y < heightmap.length; y++) {
            for (let x = 0; x < heightmap[y].length; x++) {
                const cellValue = heightmap[y][x];
                if (cellValue !== 0 && cellValue !== 9 && cellValue !== 8) {
                    const pos = tileToLocal(x, y, cellValue);
                    
                    // Welches Bild?
                    const isHover = false; // später für Hover
                    const img = isHover ? tileImages.hover : tileImages.normal;
                    
                    ctx.drawImage(img, pos.left, pos.top, TILE_WIDTH, TILE_HEIGHT);
                    
                    // Koordinaten anzeigen (Debug)
                    ctx.fillStyle = 'white';
                    ctx.font = `${12 / scale}px Arial`;
                    ctx.shadowBlur = 0;
                    ctx.fillText(`${x},${y}`, pos.left + 15, pos.top + 22);
                    ctx.fillStyle = '#ff0';
                    ctx.fillText(`${cellValue}`, pos.left + 45, pos.top + 32);
                }
            }
        }
        
        // Avatare zeichnen
        for (const [uid, avatar] of Object.entries(avatarsRef.current)) {
            const pos = tileToLocal(avatar.x, avatar.y, avatar.z || 0);
            
            if (avatar.image && avatar.image.complete) {
                ctx.drawImage(avatar.image, pos.left - 32, pos.top - 85, 64, 110);
            } else {
                // Fallback: farbiger Kreis
                ctx.beginPath();
                ctx.arc(pos.left, pos.top - 30, 20, 0, 2 * Math.PI);
                ctx.fillStyle = '#3498db';
                ctx.fill();
                ctx.fillStyle = 'white';
                ctx.font = `${14 / scale}px Arial`;
                ctx.fillText(avatar.username || uid, pos.left - 20, pos.top - 35);
            }
            
            // Koordinaten anzeigen
            ctx.fillStyle = 'yellow';
            ctx.font = `${10 / scale}px Arial`;
            ctx.fillText(`${Math.round(avatar.x)},${Math.round(avatar.y)}`, pos.left - 15, pos.top - 10);
        }
        
        ctx.restore();
        
        // Raum-Info
        ctx.fillStyle = 'white';
        ctx.font = '14px Arial';
        ctx.fillText(`${roomInfo.name} | ${roomInfo.description}`, 10, 30);
        ctx.fillText(`Avatar: ${Object.keys(avatars).length}`, 10, 55);
        
    }, [heightmap, tileImages, roomInfo, avatars, centerCamera]);

    // Avatar laden
    const loadAvatar = useCallback((figure, uid) => {
        return new Promise((resolve) => {
            const url = `http://127.0.0.1/avatar/old/avatar.php?figure=${figure}`;
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => {
                console.error(`Failed to load avatar: ${url}`);
                resolve(null);
            };
            img.src = url;
        });
    }, []);

    // Avatar bewegen
    const moveAvatar = useCallback((uid, newX, newY, newDir, time, z = 0) => {
        const avatar = avatarsRef.current[uid];
        if (!avatar) return;
        
        const startX = avatar.x;
        const startY = avatar.y;
        const startTime = Date.now();
        
        const animate = () => {
            const now = Date.now();
            const elapsed = now - startTime;
            const progress = Math.min(1, elapsed / time);
            
            const currentX = startX + (newX - startX) * progress;
            const currentY = startY + (newY - startY) * progress;
            
            setAvatars(prev => ({
                ...prev,
                [uid]: {
                    ...prev[uid],
                    x: currentX,
                    y: currentY,
                    z: z
                }
            }));
            
            if (progress < 1) {
                animationRefs.current[uid] = requestAnimationFrame(animate);
            } else {
                setAvatars(prev => ({
                    ...prev,
                    [uid]: {
                        ...prev[uid],
                        x: newX,
                        y: newY,
                        z: z,
                        isMoving: false
                    }
                }));
                delete animationRefs.current[uid];
            }
        };
        
        if (animationRefs.current[uid]) {
            cancelAnimationFrame(animationRefs.current[uid]);
        }
        animate();
    }, []);

    // Canvas Resize Handler
    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;
        
        const resizeObserver = new ResizeObserver(() => {
            const rect = container.getBoundingClientRect();
            canvas.width = rect.width;
            canvas.height = rect.height;
            drawRoom();
        });
        
        resizeObserver.observe(container);
        
        return () => resizeObserver.disconnect();
    }, [drawRoom]);

    // WebSocket Listener
    useEffect(() => {
        WebSocketService.on(3, (data) => {
            console.log('[Packet 3] Room Data:', data);
            
            setRoomInfo({
                name: data[1] || 'Habbo Raum',
                description: data[2] || '',
                likes: (data[3] || 0) - (data[4] || 0)
            });
            
            dispatch(setRoomData({
                roomName: data[1],
                roomDescription: data[2],
                likes: (data[3] || 0) - (data[4] || 0)
            }));
            
            const heightmapString = data[0];
            if (heightmapString) {
                const rows = heightmapString.split("n");
                rows.splice(-1, 1);
                const parsedHeightmap = rows.map(row => 
                    row.split('').map(cell => parseInt(cell) || 0)
                );
                setHeightmap(parsedHeightmap);
                
                setRoomModel({
                    maxX: parsedHeightmap.length,
                    maxY: parsedHeightmap[0]?.length || 10,
                    heightMap: parsedHeightmap
                });
            }
        });
        
        WebSocketService.on(4, async (data) => {
            const [uid, x, y, dir, figure] = data;
            console.log(`👤 Avatar betritt Raum: ${uid} bei (${x},${y})`);
            
            const avatarImage = await loadAvatar(figure, uid);
            
            setAvatars(prev => ({
                ...prev,
                [uid]: {
                    uid,
                    username: uid,
                    x: parseInt(x),
                    y: parseInt(y),
                    z: 0,
                    direction: dir,
                    image: avatarImage,
                    isMoving: false
                }
            }));
        });
        
        WebSocketService.on(5, (data) => {
            const [uid] = data;
            console.log(`👋 Avatar verlässt Raum: ${uid}`);
            
            if (animationRefs.current[uid]) {
                cancelAnimationFrame(animationRefs.current[uid]);
                delete animationRefs.current[uid];
            }
            
            setAvatars(prev => {
                const newAvatars = { ...prev };
                delete newAvatars[uid];
                return newAvatars;
            });
        });
        
        WebSocketService.on(6, (data) => {
            const [userId, x, y, dir, isWalking, time, moonwalk, z] = data;
            moveAvatar(userId, parseInt(x), parseInt(y), dir, parseInt(time), parseInt(z || 0));
        });
        
        return () => {
            WebSocketService.off(3);
            WebSocketService.off(4);
            WebSocketService.off(5);
            WebSocketService.off(6);
        };
    }, [dispatch, moveAvatar, loadAvatar]);

    // Neu zeichnen bei Änderungen
    useEffect(() => {
        if (isLoaded && heightmap.length) {
            drawRoom();
        }
    }, [drawRoom, heightmap, isLoaded, avatars]);

    // Avatar-Referenz synchron halten
    useEffect(() => {
        avatarsRef.current = avatars;
    }, [avatars]);

    // Tile-Klick Handler
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const handleClick = (e) => {
            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            if (!heightmap.length) return;
            
            // Finde geklicktes Tile (vereinfacht)
            for (let y = 0; y < heightmap.length; y++) {
                for (let x = 0; x < heightmap[y].length; x++) {
                    const cellValue = heightmap[y][x];
                    if (cellValue === 0 || cellValue === 9 || cellValue === 8) continue;
                    
                    const pos = tileToLocal(x, y, cellValue);
                    
                    // Einfache Kollisionserkennung
                    if (mouseX > pos.left && mouseX < pos.left + TILE_WIDTH && 
                        mouseY > pos.top && mouseY < pos.top + TILE_HEIGHT) {
                        console.log(`✅ Tile geklickt: (${x},${y})`);
                        const moveMsg = MessageBuilder.move(x, y);
                        WebSocketService.sendMessage(moveMsg.packetId, moveMsg.data);
                        return;
                    }
                }
            }
        };
        
        canvas.addEventListener('click', handleClick);
        return () => canvas.removeEventListener('click', handleClick);
    }, [heightmap]);

    return (
        <div 
            ref={containerRef} 
            style={{ 
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                overflow: 'hidden',
                background: '#1a1a2e',
                cursor: 'pointer'
            }}
        >
            <canvas 
                ref={canvasRef} 
                style={{ 
                    width: '100%',
                    height: '100%',
                    display: 'block'
                }} 
            />
        </div>
    );
};

export default GameRoom;