// client/src/components/Game/Room/Avatar.jsx
import React, { useEffect, useRef, useState, useCallback, forwardRef, useImperativeHandle } from 'react';

class Sprite {
    constructor(width, height, lineWidth, url, offset) {
        this.width = width;
        this.height = height;
        this.lineWidth = lineWidth;
        this.url = url;
        this.offset = offset;
    }

    getDimensions(count, x) {
        const offset = this.offset * this.width + count * this.lineWidth * this.width;
        return {
            topLeft: { x: offset + x * this.width, y: 0 },
            topRight: { x: offset + (x + 1) * this.width, y: 0 },
            bottomLeft: { x: offset + x * this.width, y: this.height },
            bottomRight: { x: offset + (x + 1) * this.width, y: this.height }
        };
    }
}

const Avatar = forwardRef(({ uid, username, figure, x, y, direction, inDoor = false, onMoveComplete }, ref) => {
    const avatarRef = useRef(null);
    const elementRef = useRef(null);
    const [directionNumber, setDirectionNumber] = useState(0);
    const [isWalking, setIsWalking] = useState(false);
    const [isSitting, setIsSitting] = useState(false);
    const [showWriting, setShowWriting] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    
    const positionRef = useRef({ x, y });
    const walkIntervalRef = useRef(null);
    const stepTimeoutRef = useRef(null);
    const spriteXRef = useRef(null);
    const spriteSitRef = useRef(null);
    const currentSpriteRef = useRef(null);
    const cbsRef = useRef([]);
    const isMountedRef = useRef(true);
    const isMovingRef = useRef(false);

    // ORIGINAL: Richtung in Number umwandeln (8 Richtungen)
    const getDirectionNumber = (dir, moonwalk = false) => {
        switch (dir) {
            case "O": return !moonwalk ? 0 : 4;
            case "SO": return !moonwalk ? 1 : 5;
            case "S": return !moonwalk ? 2 : 6;
            case "SW": return !moonwalk ? 3 : 7;
            case "W": return !moonwalk ? 4 : 0;
            case "NW": return !moonwalk ? 5 : 1;
            case "N": return !moonwalk ? 6 : 2;
            case "NO": return !moonwalk ? 7 : 3;
            default: return 2;
        }
    };

    // Bild setzen
    const setImage = useCallback((direction, frame, isSit = false) => {
        const spriteVar = isSit ? spriteSitRef.current : spriteXRef.current;
        if (!spriteVar) return;
        
        const dimensions = spriteVar.getDimensions(direction, frame);
        const corner = dimensions.topLeft;
        
        if (elementRef.current) {
            const avaimg = elementRef.current.querySelector('.avaimg');
            if (avaimg) {
                avaimg.style.backgroundPosition = `-${corner.x}px -${corner.y}px`;
                avaimg.style.backgroundImage = `url(${spriteVar.url})`;
                
                if (isSit) {
                    avaimg.style.backgroundPositionY = `${-corner.y + 14}px`;
                }
            }
        }
        
        cbsRef.current.forEach(cb => {
            cb(spriteVar.url, -corner.x, -corner.y);
        });
    }, []);

    // ========== SITZEN FUNKTION ==========
    const sit = useCallback(() => {
        if (directionNumber === 1 || directionNumber === 3 || directionNumber === 5 || directionNumber === 7) {
            setIsSitting(true);
            currentSpriteRef.current = spriteSitRef.current;
            
            const sitFrame = Math.ceil(directionNumber / 2) - 1;
            console.log(`🪑 ${username} setzt sich hin - Richtung: ${directionNumber}, SitFrame: ${sitFrame}`);
            
            setImage(sitFrame, 0, true);
            
            if (elementRef.current) {
                const avaimg = elementRef.current.querySelector('.avaimg');
                if (avaimg) {
                    avaimg.style.backgroundPositionY = `14px`;
                    avaimg.style.backgroundRepeat = 'no-repeat';
                }
            }
        } else {
            console.log(`🪑 ${username} kann sich nicht in Richtung ${directionNumber} setzen`);
        }
    }, [directionNumber, setImage, username]);

    // ========== AUFSTEHEN FUNKTION ==========
    const stand = useCallback(() => {
        if (!isSitting) return;
        
        console.log(`🚶 ${username} steht auf`);
        setIsSitting(false);
        currentSpriteRef.current = spriteXRef.current;
        setImage(directionNumber, 0, false);
        
        if (elementRef.current) {
            const avaimg = elementRef.current.querySelector('.avaimg');
            if (avaimg) {
                avaimg.style.backgroundPositionY = `0px`;
                avaimg.style.backgroundRepeat = '';
            }
        }
    }, [directionNumber, setImage, isSitting, username]);

    // ========== WALKING FUNKTIONEN ==========
    const startWalkingAnimation = useCallback(() => {
        if (isSitting) {
            stand();
        }
        
        if (walkIntervalRef.current) return;
        
        isMovingRef.current = true;
        let frame = 0;
        
        walkIntervalRef.current = setInterval(() => {
            if (isMountedRef.current && isMovingRef.current && !isSitting) {
                setImage(directionNumber, frame);
                frame++;
                if (frame >= 5) frame = 0;
            }
        }, 80);
    }, [directionNumber, setImage, isSitting, stand]);

    const stopWalkingAnimation = useCallback(() => {
        if (walkIntervalRef.current) {
            clearInterval(walkIntervalRef.current);
            walkIntervalRef.current = null;
        }
        setIsWalking(false);
        if (!isSitting) {
            setImage(directionNumber, 0);
        }
    }, [directionNumber, setImage, isSitting]);

    const setDirectionImmediate = useCallback((dir, moonwalk = false) => {
        const num = getDirectionNumber(dir, moonwalk);
        setDirectionNumber(num);
        if (!isSitting) {
            setImage(num, 0);
        } else {
            const sitFrame = Math.ceil(num / 2) - 1;
            setImage(sitFrame, 0, true);
        }
    }, [setImage, isSitting]);

    // ========== SCHRITT-FÜR-SCHRITT BEWEGUNG ==========
    const moveOneStep = useCallback((newX, newY, newDir, time, z = 0, moonwalk = false) => {
        if (!elementRef.current) return false;
        
        if (isSitting) {
            stand();
        }
        
        const currentPos = positionRef.current;
        const newDirNum = getDirectionNumber(newDir, moonwalk);
        const directionChanged = newDirNum !== directionNumber;
        
        if (directionChanged) {
            if (walkIntervalRef.current) {
                clearInterval(walkIntervalRef.current);
                walkIntervalRef.current = null;
            }
            isMovingRef.current = false;
        }
        
        setDirectionNumber(newDirNum);
        setImage(newDirNum, 0);
        
        if (!walkIntervalRef.current) {
            isMovingRef.current = true;
            let frame = 0;
            walkIntervalRef.current = setInterval(() => {
                if (isMountedRef.current && isMovingRef.current && !isSitting) {
                    setImage(newDirNum, frame);
                    frame++;
                    if (frame >= 5) frame = 0;
                }
            }, 80);
        }
        
        const endTop = ((newY * 32 - newX * 32) / 2) - 85 - z;
        const endLeft = (newX * 64 + newY * 64) / 2;
        
        elementRef.current.style.transition = `all ${time}ms linear`;
        elementRef.current.style.top = `${endTop}px`;
        elementRef.current.style.left = `${endLeft}px`;
        
        positionRef.current = { x: newX, y: newY };
        
        if (stepTimeoutRef.current) clearTimeout(stepTimeoutRef.current);
        stepTimeoutRef.current = setTimeout(() => {
            if (!isMountedRef.current) return;
            
            if (elementRef.current) {
                const newZIndex = inDoor ? 998 + newY - newX : 1500000 + (newY * 10000) - (newX * 10000) + z;
                elementRef.current.style.zIndex = newZIndex;
                elementRef.current.style.transition = '';
            }
            
            stepTimeoutRef.current = null;
            
            if (onMoveComplete) onMoveComplete(newX, newY);
        }, time);
        
        return true;
    }, [inDoor, setImage, onMoveComplete, directionNumber, isSitting, stand]);

    const moveTo = useCallback((targetX, targetY, dir, time, z = 0, moonwalk = false) => {
        moveOneStep(targetX, targetY, dir, time, z, moonwalk);
    }, [moveOneStep]);

    const setPositionImmediate = useCallback((newX, newY, newDir, z = 0) => {
        setDirectionImmediate(newDir, false);
        positionRef.current = { x: newX, y: newY };
        
        if (elementRef.current) {
            const top = ((newY * 32 - newX * 32) / 2) - 85 - z;
            const left = (newX * 64 + newY * 64) / 2;
            elementRef.current.style.top = `${top}px`;
            elementRef.current.style.left = `${left}px`;
            elementRef.current.style.zIndex = inDoor ? 998 + newY - newX : 1500000 + (newY * 10000) - (newX * 10000) + z;
        }
        
        isMovingRef.current = false;
        stopWalkingAnimation();
    }, [inDoor, setDirectionImmediate, stopWalkingAnimation]);

    const currentImageData = useCallback((callback) => {
        const spriteVar = currentSpriteRef.current || spriteXRef.current;
        if (!spriteVar) return;
        
        const dimensions = spriteVar.getDimensions(1, 0);
        const corner = dimensions.topLeft;
        callback(spriteVar.url, -corner.x, -corner.y);
    }, []);

    const getElement = useCallback(() => elementRef.current, []);
    
    const stopMoving = useCallback(() => {
        console.log(`🛑 Stoppe Bewegung für ${username}`);
        isMovingRef.current = false;
        if (walkIntervalRef.current) {
            clearInterval(walkIntervalRef.current);
            walkIntervalRef.current = null;
        }
        if (!isSitting) {
            setImage(directionNumber, 0);
        }
    }, [directionNumber, setImage, username, isSitting]);

    // Expose methods
    useImperativeHandle(ref, () => ({
    moveTo,
    setPositionImmediate,
    stopMoving,
    stopWalking: stopMoving,
    startWalking: startWalkingAnimation,
    standing: () => {
        isMovingRef.current = false;
        stopWalkingAnimation();
    },
    setDirection: setDirectionImmediate,
    update: () => setImage(directionNumber, 0),
    currentImageData,
    getElement,
    getCurrentPosition: () => positionRef.current,
    getMenu: () => ({ getElement: () => ({ hide: () => setShowMenu(false) }) }),
    getUsername: () => username,  // <-- Für bessere Identifikation
    sit,      // <-- Wichtig!
    stand,    // <-- Wichtig!
    //toggleSit // <-- Optional
}), [moveTo, setPositionImmediate, stopMoving, startWalkingAnimation, stopWalkingAnimation, setDirectionImmediate, currentImageData, getElement, directionNumber, setImage, sit, stand, username]);

    // Avatar HTML erstellen
    useEffect(() => {
        isMountedRef.current = true;
        
        if (!avatarRef.current) return;
        
        console.log(`🎨 Erstelle Avatar für ${username}`);
        
        const avatarHtml = `
            <div class="avatar">
                <div style="display:inline-block;position:absolute;" class="username-data">${username}</div>
                <div class="writing"></div>
                <div class="avaimg" style="height:100%;width:100%;"></div>
            </div>
        `;
        
        avatarRef.current.innerHTML = avatarHtml;
        elementRef.current = avatarRef.current.querySelector('.avatar');
        
        const imageUrl = `http://127.0.0.1/avatar/old/avatar.php?figure=${figure}`;
        const image = new Image();
        image.src = imageUrl;
        
        const ghostSrc = "http://127.0.0.1/avatar/old/images/ghost.gif";
        const spriteX = new Sprite(64, 110, 5, ghostSrc, 0);
        const spriteSit = new Sprite(64, 110, 1, ghostSrc, 40);
        
        spriteXRef.current = spriteX;
        spriteSitRef.current = spriteSit;
        currentSpriteRef.current = spriteX;
        
        const avaimg = elementRef.current.querySelector('.avaimg');
        if (avaimg) {
            avaimg.classList.add('ghost');
            avaimg.style.backgroundImage = `url(${spriteX.url})`;
        }
        
        image.onload = () => {
            if (isMountedRef.current) {
                const newUrl = image.src;
                spriteXRef.current.url = newUrl;
                spriteSitRef.current.url = newUrl;
                if (avaimg) avaimg.classList.remove('ghost');
                setImage(getDirectionNumber(direction, false), 0);
                console.log(`✅ Avatar Bild geladen für ${username}`);
            }
        };
        
        // Username anzeigen
        const usernameData = elementRef.current.querySelector('.username-data');
        if (usernameData) {
            usernameData.style.display = 'none';
            avaimg?.addEventListener('mouseenter', () => {
                if (!showMenu && !inDoor) usernameData.style.display = 'block';
            });
            avaimg?.addEventListener('mouseleave', () => {
                usernameData.style.display = 'none';
            });
        }
        
        // Klick auf Avatar
        avaimg?.addEventListener('click', () => {
            if (!inDoor) {
                setShowMenu(true);
                currentImageData((url, x, y) => {
                    const userInfoBox = document.getElementById('userInfoBox');
                    if (userInfoBox) {
                        const userAvaimg = userInfoBox.querySelector('.avaimg');
                        if (userAvaimg) {
                            userAvaimg.style.backgroundImage = `url(${url})`;
                            userAvaimg.style.backgroundPosition = `${x}px ${y}px`;
                        }
                    }
                });
                
                const userInfoBox = document.getElementById('userInfoBox');
                if (userInfoBox) {
                    const usernameSpan = userInfoBox.querySelector('.username');
                    if (usernameSpan) usernameSpan.textContent = username;
                    userInfoBox.style.display = 'block';
                }
            }
        });
        
        // Position setzen
        const top = ((y * 32 - x * 32) / 2) - 85;
        const left = (x * 64 + y * 64) / 2;
        elementRef.current.style.position = 'absolute';
        elementRef.current.style.top = `${top}px`;
        elementRef.current.style.left = `${left}px`;
        elementRef.current.style.zIndex = inDoor ? 998 + y - x : 1500000 + (y * 10000) - (x * 10000);
        
        positionRef.current = { x, y };
        
        return () => {
            isMountedRef.current = false;
            if (walkIntervalRef.current) clearInterval(walkIntervalRef.current);
            if (stepTimeoutRef.current) clearTimeout(stepTimeoutRef.current);
        };
    }, []);

    // Avatar-Menü
    const AvatarMenu = () => {
        if (!showMenu) return null;
        
        return (
            <div 
                className="game ui avatarmenu"
                style={{
                    width: '100px',
                    background: '#2a2725',
                    borderRadius: '3px',
                    border: '#000000 solid 1px',
                    position: 'absolute',
                    left: '50%',
                    marginLeft: '-50px',
                    top: '-20px',
                    boxShadow: 'inset 0px 1px 0px 0px rgba(256,256,256,0.2)',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: '#fff',
                    fontFamily: 'Open Sans',
                    zIndex: 700000000
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="avatar_name" style={{ padding: '5px', textAlign: 'center' }}>
                    {username}
                </div>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                    <li onClick={() => { alert("HI"); setShowMenu(false); }} style={{
                        backgroundColor: 'rgba(256,256,256,0.1)',
                        borderBottom: '1px solid rgba(0,0,0,0.1)',
                        height: '20px',
                        lineHeight: '20px',
                        padding: '0px 5px',
                        textAlign: 'center',
                        cursor: 'pointer'
                    }}>Test</li>
                    <li onClick={() => { console.log("Winken"); setShowMenu(false); }} style={{
                        backgroundColor: 'rgba(256,256,256,0.1)',
                        height: '20px',
                        lineHeight: '20px',
                        padding: '0px 5px',
                        textAlign: 'center',
                        cursor: 'pointer',
                        borderBottomRightRadius: '4px',
                        borderBottomLeftRadius: '4px'
                    }}>Winken</li>
                </ul>
            </div>
        );
    };

    return (
        <>
            <div ref={avatarRef} style={{ position: 'absolute' }} />
            <AvatarMenu />
        </>
    );
});

Avatar.displayName = 'Avatar';

export default Avatar;