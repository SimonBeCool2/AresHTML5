// server/index.js
const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const session = require('express-session');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/build')));

// Session handling
app.use(session({
    secret: 'habbo-secret-key-2024',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

// Database connection
const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'mysql',
    database: 'ares',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// ========== HILFSFUNKTIONEN ==========
const getItemName = (itemId) => {
    const names = {
        1: 'Thron',
        2: 'ModeTable',
        3: 'Wiese',
        4: 'Baren',
        5: 'Z-Regal',
        6: 'Neue Wiese',
        7: 'Pura-links',
        8: 'Pura-mitte',
        9: 'HC Club',
        10: 'Sitzkissen Rot',
        11: 'Sitzkissen Schwarz'
    };
    return names[itemId] || `Möbel ${itemId}`;
};

const getItemDesc = (itemId) => {
    const descs = {
        1: 'Ein königlicher Thron!',
        2: 'Ein moderner Modetisch',
        3: 'Eine grüne Wiese',
        4: 'Baren zum Tauschen',
        5: 'Ein cooles Z-Regal',
        6: 'Frisches grünes Gras',
        7: 'Pura Möbelstück (links)',
        8: 'Pura Möbelstück (mitte)',
        9: 'Exklusives HC-Möbel',
        10: 'Gemütliches rotes Sitzkissen',
        11: 'Gemütliches schwarzes Sitzkissen'
    };
    return descs[itemId] || 'Ein tolles Möbelstück';
};

const getItemImage = (itemId) => {
    const images = {
        1: '/furni/throne/prev.png',
        2: '/furni/modetable/prev.png',
        3: '/furni/wiese/prev.png',
        4: '/furni/baren/prev.png',
        5: '/furni/zshelf/zshelf_sw.png',
        6: '/furni/newgras/prev.png',
        7: '/furni/pura/prev.png',
        8: '/furni/pura/prev.png',
        9: '/furni/hc/prev.png',
        10: '/furni/sitzkissen/prev.png',
        11: '/furni/sitzkissen/prev.png'
    };
    return images[itemId] || '/assets/images/furni.png';
};

const getItemSprite = (itemId) => {
    const sprites = {
        1: 'throne',
        2: 'modetable',
        3: 'wiese',
        4: 'baren',
        5: 'zshelf',
        6: 'newgras',
        7: 'pura',
        8: 'pura',
        9: 'hc',
        10: 'sitzkissen',
        11: 'sitzkissen'
    };
    return sprites[itemId] || 'default';
};

// ========== INVENTAR ENDPUNKTE ==========

// Inventar abrufen (Items mit room_id = 0 sind im Inventar)
app.get('/api/inventory/:userId', async (req, res) => {
    const { userId } = req.params;
    
    try {
        const [rows] = await db.execute(
            `SELECT id, item_id, room_id, room_x, room_y, room_z, room_dir, item_extra_unique 
             FROM items 
             WHERE user_id = ? AND room_id = 0
             ORDER BY id DESC`,
            [userId]
        );
        
        const items = rows.map((item) => {
            return {
                id: item.id,
                itemId: item.item_id,
                ufid: item.id,
                roomId: item.room_id,
                x: item.room_x,
                y: item.room_y,
                z: item.room_z,
                dir: item.room_dir,
                extraData: item.item_extra_unique,
                name: getItemName(item.item_id),
                description: getItemDesc(item.item_id),
                image: getItemImage(item.item_id)
            };
        });
        
        res.json({ success: true, items });
    } catch (error) {
        console.error('Error fetching inventory:', error);
        res.json({ success: false, items: [] });
    }
});

// Item zum Inventar hinzufügen
app.post('/api/inventory/add', async (req, res) => {
    const { userId, itemId, extraData = 'test' } = req.body;
    
    try {
        const [result] = await db.execute(
            `INSERT INTO items (user_id, item_id, room_id, room_x, room_y, room_z, room_dir, item_extra_unique, action_unique) 
             VALUES (?, ?, 0, 0, 0, 0, 'SW', ?, 0)`,
            [userId, itemId, extraData]
        );
        
        res.json({ success: true, id: result.insertId });
    } catch (error) {
        console.error('Error adding to inventory:', error);
        res.json({ success: false });
    }
});

// Item aus Inventar entfernen
app.delete('/api/inventory/:userId/:itemId', async (req, res) => {
    const { userId, itemId } = req.params;
    
    try {
        await db.execute(
            'DELETE FROM items WHERE user_id = ? AND id = ? AND room_id = 0',
            [userId, itemId]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Error removing from inventory:', error);
        res.json({ success: false });
    }
});

// ========== RAUM-MÖBEL ENDPUNKTE ==========

// Raum-Möbel abrufen
app.get('/api/room/:roomId/furniture', async (req, res) => {
    const { roomId } = req.params;
    
    try {
        const [rows] = await db.execute(
            `SELECT id, item_id, user_id, room_x, room_y, room_z, room_dir, item_extra_unique 
             FROM items 
             WHERE room_id = ?
             ORDER BY room_z DESC, id ASC`,
            [roomId]
        );
        
        const furniture = rows.map((item) => {
            return {
                id: item.id,
                itemId: item.item_id,
                userId: item.user_id,
                x: item.room_x,
                y: item.room_y,
                z: item.room_z,
                dir: item.room_dir,
                extraData: item.item_extra_unique,
                name: getItemName(item.item_id),
                description: getItemDesc(item.item_id),
                image: getItemImage(item.item_id),
                sprite: getItemSprite(item.item_id)
            };
        });
        
        res.json({ success: true, furniture });
    } catch (error) {
        console.error('Error fetching room furniture:', error);
        res.json({ success: false, furniture: [] });
    }
});

// Möbel im Raum platzieren
app.post('/api/room/place-furniture', async (req, res) => {
    const { itemId, userId, roomId, x, y, z, dir } = req.body;
    
    try {
        await db.execute(
            `UPDATE items 
             SET room_id = ?, room_x = ?, room_y = ?, room_z = ?, room_dir = ?
             WHERE id = ? AND user_id = ?`,
            [roomId, x, y, z, dir, itemId, userId]
        );
        
        // Das platzierte Möbel zurückgeben
        const [rows] = await db.execute(
            `SELECT id, item_id, user_id, room_x, room_y, room_z, room_dir, item_extra_unique 
             FROM items 
             WHERE id = ?`,
            [itemId]
        );
        
        if (rows.length > 0) {
            const furniture = {
                id: rows[0].id,
                itemId: rows[0].item_id,
                userId: rows[0].user_id,
                x: rows[0].room_x,
                y: rows[0].room_y,
                z: rows[0].room_z,
                dir: rows[0].room_dir,
                extraData: rows[0].item_extra_unique,
                name: getItemName(rows[0].item_id),
                image: getItemImage(rows[0].item_id),
                sprite: getItemSprite(rows[0].item_id)
            };
            res.json({ success: true, furniture });
        } else {
            res.json({ success: false });
        }
    } catch (error) {
        console.error('Error placing furniture:', error);
        res.json({ success: false });
    }
});

// Möbel aufheben (in Inventar zurück)
app.post('/api/room/pickup-furniture', async (req, res) => {
    const { itemId, userId } = req.body;
    
    try {
        await db.execute(
            `UPDATE items 
             SET room_id = 0, room_x = 0, room_y = 0, room_z = 0, room_dir = 'SW'
             WHERE id = ? AND user_id = ?`,
            [itemId, userId]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Error picking up furniture:', error);
        res.json({ success: false });
    }
});

// Möbel bewegen
app.post('/api/room/move-furniture', async (req, res) => {
    const { itemId, userId, x, y, z, dir } = req.body;
    
    try {
        await db.execute(
            `UPDATE items 
             SET room_x = ?, room_y = ?, room_z = ?, room_dir = ?
             WHERE id = ? AND user_id = ?`,
            [x, y, z, dir, itemId, userId]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Error moving furniture:', error);
        res.json({ success: false });
    }
});

// Möbel drehen
app.post('/api/room/rotate-furniture', async (req, res) => {
    const { itemId, userId, dir } = req.body;
    
    try {
        await db.execute(
            `UPDATE items SET room_dir = ? WHERE id = ? AND user_id = ?`,
            [dir, itemId, userId]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Error rotating furniture:', error);
        res.json({ success: false });
    }
});

// ========== USER ENDPUNKTE ==========

// User-Daten abrufen
app.get('/api/user/:userId', async (req, res) => {
    const { userId } = req.params;
    
    try {
        const [rows] = await db.execute(
            'SELECT id, username, look, motto, credits, duckets, premium_currency as diamonds, hc_days FROM users WHERE id = ?',
            [userId]
        );
        
        if (rows.length > 0) {
            res.json({ success: true, user: rows[0] });
        } else {
            res.json({ success: false, message: 'User not found' });
        }
    } catch (error) {
        console.error('Error fetching user:', error);
        res.json({ success: false, message: 'Database error' });
    }
});

// User-Guthaben aktualisieren
app.post('/api/user/update-credits', async (req, res) => {
    const { userId, credits, duckets, diamonds } = req.body;
    
    try {
        await db.execute(
            'UPDATE users SET credits = ?, duckets = ?, premium_currency = ? WHERE id = ?',
            [credits, duckets, diamonds, userId]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Error updating credits:', error);
        res.json({ success: false });
    }
});

// ========== LOGIN ENDPUNKTE ==========

app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const [rows] = await db.execute(
            'SELECT id, username, password, look FROM users WHERE username = ?',
            [username]
        );
        
        if (rows.length > 0) {
            if (rows[0].password === password) {
                const ssoTicket = generateSSOTicket();
                
                await db.execute(
                    'UPDATE users SET sso_ticket = ? WHERE id = ?',
                    [ssoTicket, rows[0].id]
                );
                
                req.session.sso = ssoTicket;
                req.session.userId = rows[0].id;
                
                res.json({ 
                    success: true, 
                    sso: ssoTicket,
                    user: {
                        id: rows[0].id,
                        username: rows[0].username,
                        look: rows[0].look
                    }
                });
            } else {
                res.json({ success: false, message: 'Invalid password' });
            }
        } else {
            res.json({ success: false, message: 'User not found' });
        }
    } catch (error) {
        console.error('Login error:', error);
        res.json({ success: false, message: 'Server error' });
    }
});

app.get('/api/sso', async (req, res) => {
    if (req.session.sso) {
        res.json({ sso: req.session.sso });
    } else {
        res.json({ sso: null });
    }
});

// ========== WEBSOCKET PROXY ==========
wss.on('connection', (ws) => {
    console.log('Client connected to proxy');
    
    const emulatorWs = new WebSocket('ws://127.0.0.1:8887');
    
    emulatorWs.on('open', () => {
        console.log('Connected to Habbo emulator');
    });
    
    emulatorWs.on('message', (data) => {
        ws.send(data);
    });
    
    ws.on('message', (data) => {
        emulatorWs.send(data);
    });
    
    ws.on('close', () => {
        console.log('Client disconnected');
        emulatorWs.close();
    });
    
    emulatorWs.on('error', (error) => {
        console.error('Emulator WebSocket error:', error);
    });
});

// ========== HILFSFUNKTIONEN ==========
function generateSSOTicket() {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
}

// ========== STATIC FILES ==========
// Serve React app for all other routes
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
});

// ========== SERVER START ==========
const PORT = 3001;
server.listen(PORT, () => {
    console.log(`Proxy server running on http://localhost:${PORT}`);
});