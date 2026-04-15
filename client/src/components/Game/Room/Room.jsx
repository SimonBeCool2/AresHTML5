// client/src/components/Game/Room/Room.jsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import ReactDOM from 'react-dom/client';
import WebSocketService from '../../../services/websocket';
import MessageBuilder from '../../../services/message-builder';
import { FD } from '../../../services/furnidata';
import Avatar from './Avatar';
import './Room.css';

const Room = () => {
    const dispatch = useDispatch();
    const imagesRef = useRef(null);
    const roomContainerRef = useRef(null);
    const avatarInstancesRef = useRef({});
    
    // States
    const [currentTile, setCurrentTile] = useState(null);
    const [dragged, setDragged] = useState(false);
    const [placingMode, setPlacingMode] = useState(false);
    const [pendingItem, setPendingItem] = useState(null);
    const [draggedFurniture, setDraggedFurniture] = useState(null);
    const [validPosition, setValidPosition] = useState(false);
    
    // Refs für sofortigen Zugriff (ohne Rerender)
    const placingModeRef = useRef(false);
    const pendingItemRef = useRef(null);
    const isDraggingFurnitureRef = useRef(false);
    const isMovingFurnitureRef = useRef(false);
    const moveRef = useRef(false);
    const dragStartRef = useRef({ x: 0, y: 0 });
    
    const user = useSelector(state => state.game.user);

    // ========== MODIFIER TASTEN (Shift / Alt) ==========
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.altKey) window.altPressed = true;
            if (e.shiftKey) window.shiftPressed = true;
            updateInteractionAreas();
        };
        const handleKeyUp = (e) => {
            if (!e.altKey) window.altPressed = false;
            if (!e.shiftKey) window.shiftPressed = false;
            updateInteractionAreas();
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            delete window.altPressed;
            delete window.shiftPressed;
        };
    }, []);

    const updateInteractionAreas = () => {
        if (isDraggingFurnitureRef.current || isMovingFurnitureRef.current) return;
        const areas = document.querySelectorAll('.furniture-interaction-area');
        areas.forEach(area => {
            if (window.shiftPressed && !placingModeRef.current) {
                area.style.pointerEvents = 'auto';
                area.style.cursor = 'move';
            } else if (window.altPressed && !placingModeRef.current) {
                area.style.pointerEvents = 'auto';
                area.style.cursor = 'pointer';
            } else {
                area.style.pointerEvents = 'none';
                area.style.cursor = 'default';
            }
        });
    };

    // ========== STAPELHÖHE BERECHNEN ==========
    const calculateStackHeight = (x, y, newHeight, excludeElement = null) => {
        const furnitureAtPos = document.querySelectorAll(`[data-x="${x}"][data-y="${y}"]`);
        let highestTopZ = 0;
        furnitureAtPos.forEach(f => {
            if (f !== excludeElement) {
                const z = parseInt(f.getAttribute('data-z')) || 0;
                const height = parseInt(f.getAttribute('data-height')) || 0;
                highestTopZ = Math.max(highestTopZ, z + height);
            }
        });
        return highestTopZ + newHeight;
    };

    // ========== MÖBEL PLATZIEREN (aus Inventar) ==========
    const startPlaceMode = (item) => {
        console.log('🏠 Start PlaceMode:', item);
        placingModeRef.current = true;
        pendingItemRef.current = item;
        moveRef.current = true;
        setPlacingMode(true);
        setPendingItem(item);
        
        const furniInf = FD.getFurni(item.itemId);
        if (!furniInf) {
            cancelPlaceMode();
            return;
        }
        
        for (let part in furniInf.data.parts) {
            const partData = furniInf.data.parts[part];
            const imgUrl = partData["sw"].image;
            const width = partData["sw"].width;
            const height = partData["sw"].height;
            
            const preview = document.createElement('div');
            preview.className = 'furniture placeFurniPreview';
            preview.style.position = 'absolute';
            preview.style.cursor = 'crosshair';
            preview.style.opacity = '0.7';
            preview.style.pointerEvents = 'none';
            preview.style.zIndex = '999999';
            preview.style.width = `${width}px`;
            preview.style.height = `${height}px`;
            
            const img = document.createElement('img');
            img.src = imgUrl;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'contain';
            preview.appendChild(img);
            preview.style.marginTop = `${furniInf.getMarginTop(part, "sw")}px`;
            
            if (imagesRef.current) {
                imagesRef.current.appendChild(preview);
                setDraggedFurniture(preview);
                isDraggingFurnitureRef.current = true;
                // Zentrieren
                const container = document.getElementById('roomContainer');
                if (container) {
                    const rect = container.getBoundingClientRect();
                    preview.style.left = `${rect.width / 2 - width / 2}px`;
                    preview.style.top = `${rect.height / 2 - height / 2}px`;
                }
            }
            break;
        }
    };
    
    const cancelPlaceMode = () => {
        if (draggedFurniture?.parentNode) draggedFurniture.remove();
        placingModeRef.current = false;
        pendingItemRef.current = null;
        moveRef.current = false;
        setPlacingMode(false);
        setPendingItem(null);
        setDraggedFurniture(null);
        isDraggingFurnitureRef.current = false;
        setValidPosition(false);
    };
    
    const finishPlaceFurniture = (x, y) => {
        if (!placingModeRef.current || !pendingItemRef.current) return;
        const itemId = pendingItemRef.current.id;
        const furniInf = FD.getFurni(pendingItemRef.current.itemId);
        const partData = furniInf.getPartData("0_0", "sw");
        const newHeight = partData.height || 1;
        const stackZ = calculateStackHeight(x, y, newHeight, null);
        WebSocketService.sendMessage(9, [itemId, x, y, stackZ]);
        cancelPlaceMode();
        resetDragState();
    };

    // ========== MÖBEL BEWEGEN (Shift + Klick) ==========
    const startMoveFurniture = (furnitureElement, furniId, startX, startY) => {
        console.log('🖱️ StartMoveFurniture:', furniId);
        moveRef.current = true;
        setDraggedFurniture(furnitureElement);
        isMovingFurnitureRef.current = true;
        isDraggingFurnitureRef.current = true;
        
        furnitureElement.style.opacity = '0.7';
        furnitureElement.style.cursor = 'grabbing';
        furnitureElement.style.filter = 'drop-shadow(0 0 5px gold)';
        
        // Avatare ausblenden
        document.querySelectorAll('.avatar').forEach(a => a.classList.add('invis'));
        // Andere Möbel abdunkeln
        document.querySelectorAll('.furniture').forEach(f => {
            if (f !== furnitureElement) f.style.opacity = '0.5';
        });
        
        const originalHeight = parseInt(furnitureElement.getAttribute('data-height')) || 1;
        window.movingFurniture = {
            element: furnitureElement,
            id: furniId,
            startX, startY,
            targetX: undefined,
            targetY: undefined,
            originalHeight: originalHeight
        };
        document.body.style.cursor = 'grabbing';
    };
    
    const resetDragState = () => {
        moveRef.current = false;
        setDraggedFurniture(null);
        isDraggingFurnitureRef.current = false;
        isMovingFurnitureRef.current = false;
        setValidPosition(false);
        setDragged(false);
        document.querySelectorAll('.avatar').forEach(a => a.classList.remove('invis'));
        document.querySelectorAll('.furniture').forEach(f => {
            f.style.opacity = '1';
            f.style.filter = '';
            f.style.cursor = '';
        });
        document.body.style.cursor = '';
        window.movingFurniture = null;
    };

    // ========== TILE KLICK (Avatar Bewegung) ==========
    const handleTileClick = (x, y) => {
        if (moveRef.current || isDraggingFurnitureRef.current || isMovingFurnitureRef.current) return;
        if (placingModeRef.current && pendingItemRef.current) {
            finishPlaceFurniture(x, y);
            return;
        }
        WebSocketService.sendMessage(4, [x, y, "S"]);
    };

    // ========== AVATAR FUNKTIONEN ==========
    const createAvatar = (uid, x, y, dir, figure) => {
        const container = document.createElement('div');
        container.style.position = 'absolute';
        container.style.width = '64px';
        container.style.height = '110px';
        container.setAttribute('data-uid', uid);
        if (!imagesRef.current) return;
        imagesRef.current.appendChild(container);
        const root = ReactDOM.createRoot(container);
        root.render(<Avatar ref={ref => {
            if (ref) {
                window.avatars = window.avatars || {};
                window.avatars[uid] = {
                    moveTo: ref.moveTo,
                    stopMoving: ref.stopMoving,
                    sit: ref.sit,
                    stand: ref.stand
                };
                avatarInstancesRef.current[uid] = ref;
            }
        }} uid={uid} username={uid} figure={figure} x={parseInt(x)} y={parseInt(y)} direction={dir} inDoor={false} />);
        avatarInstancesRef.current[uid] = { root, container, uid };
    };
    
    const removeAvatar = (uid) => {
        const avatar = avatarInstancesRef.current[uid];
        if (avatar) {
            avatar.root?.unmount();
            avatar.container?.remove();
            delete avatarInstancesRef.current[uid];
        }
        delete window.avatars?.[uid];
    };
    
    const moveAvatar = useCallback((userId, x, y, dir, time, z = 0) => {
        window.avatars?.[userId]?.moveTo(parseInt(x), parseInt(y), dir, parseInt(time), parseInt(z));
    }, []);

    // ========== RAUM LADEN (Heightmap & Tiles) ==========
    const handleRoomData = async (data) => {
        if (!imagesRef.current) return;
        imagesRef.current.innerHTML = '';
        const heightmapString = data[0];
        const rows = heightmapString.split("n").filter(r => r.length > 0);
        const TILE_SIZE = 64, TILE_HEIGHT = 32, HEIGHT_FACTOR = 4;
        let maxX = 0, maxY = 0;
        
        for (let y = 0; y < rows.length; y++) {
            const cols = rows[y].split('');
            for (let x = 0; x < cols.length; x++) {
                const cellValue = parseInt(cols[x]);
                if (isNaN(cellValue)) continue;
                const isBlocked = cellValue === 9;
                const isDoor = cellValue === 8;
                const height = (!isBlocked && !isDoor) ? cellValue : 0;
                const left = (x * TILE_SIZE + y * TILE_SIZE) / 2;
                const top = (y * TILE_HEIGHT - x * TILE_HEIGHT) / 2 - (height * HEIGHT_FACTOR);
                
                const tile = document.createElement('div');
                tile.className = `tile roomTile${x}x${y}`;
                tile.style.cssText = `position:absolute; left:${left}px; top:${top}px; width:66px; height:40px; cursor:${isBlocked ? 'default' : 'pointer'}; z-index:${1000 + y - x + (height * 10)}`;
                tile.setAttribute('data-x', x);
                tile.setAttribute('data-y', y);
                tile.setAttribute('data-height', height);
                
                if (!isBlocked) {
                    const img = document.createElement('img');
                    img.src = '/assets/images/tile.png';
                    img.style.cssText = 'width:100%; height:100%; position:absolute; top:0; left:0';
                    tile.appendChild(img);
                    const label = document.createElement('div');
                    label.textContent = isDoor ? `${x},${y} 🚪` : `${x},${y} (${height})`;
                    label.style.cssText = 'position:absolute; top:10px; left:10px; font-size:9px; color:white; text-shadow:1px 1px 0 black; background:rgba(0,0,0,0.5); padding:2px; border-radius:2px; z-index:20';
                    tile.appendChild(label);
                    
                    // Hover Effekte
                    tile.addEventListener('mouseenter', () => {
                        img.src = '/assets/images/tileHover.png';
                        setCurrentTile(tile);
                        label.textContent = `${x},${y} H:${height}`;
                        if (window.movingFurniture || placingModeRef.current) {
                            const blocked = tile.style.cursor === 'default';
                            tile.style.outline = blocked ? '2px solid red' : '2px solid green';
                            tile.style.outlineOffset = '-2px';
                            if (!blocked) {
                                if (window.movingFurniture) {
                                    window.movingFurniture.targetX = x;
                                    window.movingFurniture.targetY = y;
                                    setValidPosition(true);
                                }
                                if (placingModeRef.current) {
                                    window.pendingPlacement = { x, y };
                                    setValidPosition(true);
                                }
                            }
                        }
                    });
                    tile.addEventListener('mouseleave', () => {
                        img.src = '/assets/images/tile.png';
                        setCurrentTile(null);
                        label.textContent = isDoor ? `${x},${y} 🚪` : `${x},${y} (${height})`;
                        tile.style.outline = '';
                    });
                    tile.addEventListener('mousedown', (e) => {
                        dragStartRef.current = { x: e.clientX, y: e.clientY };
                        setDragged(false);
                        if (moveRef.current || isDraggingFurnitureRef.current || isMovingFurnitureRef.current) {
                            e.stopPropagation();
                        }
                    });
                    tile.addEventListener('mouseup', (e) => {
                        e.stopPropagation();
                        // Möbel verschieben (Shift-Modus)
                        if (window.movingFurniture && !isBlocked) {
                            const targetX = x, targetY = y;
                            // Stapelhöhe berechnen
                            const existing = document.querySelectorAll(`[data-x="${targetX}"][data-y="${targetY}"]`);
                            let highest = 0;
                            existing.forEach(f => {
                                if (f !== window.movingFurniture.element) {
                                    const fZ = parseInt(f.getAttribute('data-z')) || 0;
                                    const fH = parseInt(f.getAttribute('data-height')) || 0;
                                    highest = Math.max(highest, fZ + fH);
                                }
                            });
                            const newZ = highest + (window.movingFurniture.originalHeight || 1);
                            // Packet 11 (oder 20) – hier benutzt du Packet 11 für Bewegung
                            WebSocketService.sendMessage(11, [window.movingFurniture.id, targetX, targetY]);
                            // Wichtig: Element NICHT entfernen – Server sendet Packet 15 + 13
                            resetDragState();
                            window.movingFurniture = null;
                            tile.style.outline = '';
                            return;
                        }
                        // Platzierungsmodus
                        if (placingModeRef.current && !isBlocked) {
                            finishPlaceFurniture(x, y);
                            return;
                        }
                        // Avatar Bewegung
                        const deltaX = Math.abs(e.clientX - dragStartRef.current.x);
                        const deltaY = Math.abs(e.clientY - dragStartRef.current.y);
                        if (deltaX <= 5 && deltaY <= 5 && !moveRef.current && !isDraggingFurnitureRef.current && !isMovingFurnitureRef.current) {
                            handleTileClick(x, y);
                        }
                    });
                }
                imagesRef.current.appendChild(tile);
                maxX = Math.max(maxX, left + 66);
                maxY = Math.max(maxY, top + 40);
            }
        }
        if (roomContainerRef.current) {
            roomContainerRef.current.style.width = `${maxX}px`;
            roomContainerRef.current.style.display = 'block';
        }
        window.dispatchEvent(new Event('roomLoaded'));
    };

    // ========== WEBSOCKET LISTENER ==========
    useEffect(() => {
        window.roomComponent = { startPlaceMode };
        
        WebSocketService.on(3, handleRoomData);
        WebSocketService.on(4, (data) => createAvatar(data[0], data[1], data[2], data[3], data[4]));
        WebSocketService.on(5, (data) => removeAvatar(data[0]));
        WebSocketService.on(6, (data) => moveAvatar(data[0], data[1], data[2], data[3], data[5], data[7]));
        WebSocketService.on(10, (data) => {
            const userId = data[0];
            let avatar = window.avatars?.[userId];
            if (!avatar) {
                const clean = userId.replace('@', '');
                avatar = window.avatars?.[clean];
            }
            if (!avatar && window.avatars) {
                for (const key in window.avatars) {
                    const a = window.avatars[key];
                    if (a.getUsername?.() === userId || a.uid === userId || a.username === userId) {
                        avatar = a; break;
                    }
                }
            }
            avatar?.sit?.();
        });
        WebSocketService.on(112, (data) => {
            const userId = data[0];
            let avatar = window.avatars?.[userId];
            if (!avatar) {
                const clean = userId.replace('@', '');
                avatar = window.avatars?.[clean];
            }
            if (!avatar && window.avatars) {
                for (const key in window.avatars) {
                    const a = window.avatars[key];
                    if (a.getUsername?.() === userId || a.uid === userId || a.username === userId) {
                        avatar = a; break;
                    }
                }
            }
            avatar?.stand?.();
        });
        WebSocketService.on(11, (data) => window.avatars?.[data[0]]?.stopMoving?.());
        WebSocketService.on(24, (data) => window.avatars?.[data[0]]?.stand?.());
        WebSocketService.on(25, (data) => window.avatars?.[data[0]]?.sit?.());
        
        // Packet 13: Möbel platzieren / neu erstellen
        WebSocketService.on(13, (data) => {
            const [parentUId, parentId, , furnitureData] = data;
            furnitureData?.forEach(f => {
                const [partId, x, y, z, dir] = f;
                const furniInf = FD.getFurni(parentId);
                if (!furniInf) return;
                const partData = furniInf.getPartData(partId, dir);
                const finalZ = parseInt(z) || 0;
                const left = (x * 64 + y * 64) / 2;
                const top = (y * 32 - x * 32) / 2 - finalZ;
                const div = document.createElement('div');
                div.className = 'furniture';
                div.style.cssText = `position:absolute; left:${left}px; top:${top}px; width:${partData.width}px; height:${partData.height}px; z-index:${1500000 + y * 10000 - x * 10000 + finalZ}; margin-top:${furniInf.getMarginTop(partId, dir) + (partData.oy || 0)}px; margin-left:${partData.ox || 0}px; overflow:hidden; pointer-events:none`;
                div.setAttribute('data-furni-id', parentUId);
                div.setAttribute('data-furni-type', parentId);
                div.setAttribute('data-x', x);
                div.setAttribute('data-y', y);
                div.setAttribute('data-z', finalZ);
                div.setAttribute('data-dir', dir);
                div.setAttribute('data-height', partData.height || 1);
                const img = document.createElement('img');
                img.src = partData.image;
                img.style.cssText = 'width:100%; height:100%; object-fit:contain; position:absolute; top:0; left:0; pointer-events:none';
                div.appendChild(img);
                // Interaktionsbereich
                const area = document.createElement('div');
                area.className = 'furniture-interaction-area';
                area.style.cssText = 'position:absolute; top:0; left:0; width:100%; height:100%; z-index:1';
                const updateArea = () => {
                    if (window.shiftPressed && !placingModeRef.current && !isDraggingFurnitureRef.current) {
                        area.style.pointerEvents = 'auto';
                        area.style.cursor = 'move';
                    } else if ( !placingModeRef.current && !isDraggingFurnitureRef.current) {
                        area.style.pointerEvents = 'auto';
                        area.style.cursor = 'pointer';
                    } else {
                        area.style.pointerEvents = 'none';
                    }
                };
                area.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (window.shiftPressed && !placingModeRef.current && !isDraggingFurnitureRef.current) {
                        startMoveFurniture(div, parentUId, x, y);
                    } else if (!placingModeRef.current && !isDraggingFurnitureRef.current) {
                        window.dispatchEvent(new CustomEvent('furniSelected', {
                            detail: {
                                name: furniInf.data.name,
                                description: furniInf.data.desc,
                                previewImage: furniInf.data.prev,
                                id: parentUId,
                                itemId: parentId,
                                x, y, z: finalZ, dir
                                // ownerId wird nicht benötigt
                            }
                        }));
                    }
                });
                div.appendChild(area);
                imagesRef.current?.appendChild(div);
                updateArea();
                const keyHandler = () => updateArea();
                window.addEventListener('keydown', keyHandler);
                window.addEventListener('keyup', keyHandler);
            });
        });
        
        WebSocketService.on(15, (data) => {
            document.querySelector(`[data-furni-id="${data[0]}"]`)?.remove();
        });
        
        // Packet 20: Möbel bewegen / rotieren (falls genutzt)
        WebSocketService.on(20, (data) => {
            const [partId, parentId, parentUId, dir, x, y, zOffset] = data;
            const elem = document.querySelector(`[data-furni-id="${parentUId}"]`);
            if (!elem) return;
            const furniInf = FD.getFurni(parentId);
            const partData = furniInf.getPartData(partId, dir);
            const newZ = parseInt(zOffset) || 0;
            const left = (x * 64 + y * 64) / 2;
            const top = (y * 32 - x * 32) / 2 - newZ;
            elem.style.left = `${left}px`;
            elem.style.top = `${top}px`;
            elem.style.zIndex = 1500000 + y * 10000 - x * 10000 + newZ;
            elem.style.marginTop = `${furniInf.getMarginTop(partId, dir) + (partData.oy || 0)}px`;
            elem.style.marginLeft = `${partData.ox || 0}px`;
            elem.setAttribute('data-x', x);
            elem.setAttribute('data-y', y);
            elem.setAttribute('data-z', newZ);
            elem.setAttribute('data-dir', dir);
            const img = elem.querySelector('img');
            if (img) img.src = partData.image;
        });
        
        return () => {
            [3,4,5,6,10,11,13,15,20,24,25,112].forEach(id => WebSocketService.off(id));
            Object.values(avatarInstancesRef.current).forEach(a => { a.root?.unmount(); a.container?.remove(); });
            avatarInstancesRef.current = {};
            window.avatars = {};
            delete window.roomComponent;
        };
    }, [moveAvatar]);

    return (
        <div ref={roomContainerRef} id="roomContainer" style={{ display: 'none', position: 'absolute', top: '50%', left: '50%' }}>
            <div ref={imagesRef} id="images"></div>
        </div>
    );
};

export default Room;