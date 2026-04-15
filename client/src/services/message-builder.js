// client/src/services/message-builder.js
class MessageBuilder {
    constructor() {
        this.packets = {
            AUTHENTICATE: 1,
            ROOM_LIST: 2,
            JOIN_ROOM: 3,
            MOVE: 4,
            CHAT: 5,
            TYPING_START: 6,
            TYPING_STOP: 7,
            GET_INVENTORY: 8,
            PLACE_FURNITURE: 9,
            ROTATE_FURNITURE: 10,
            MOVE_FURNITURE: 11,
            USE_FURNITURE: 12,
            PICKUP_FURNITURE: 13,
            OPEN_CATALOG: 14,
            GET_CATEGORY_ITEMS: 15,
            BUY_ITEM: 16,
            UPDATE_POSITION: 17,
            ROOM_LIKE: 18,
            CREATE_ROOM: 19,
            FURNITURE_UPDATE: 20,
            GET_BADGES: 21,
            ROOM_LIKES_UPDATE: 22,
            USER_CREDITS: 23,
            STAND: 24,
            SIT: 25,
            SOUND: 26,
            LOGOUT: 27
        };
    }

    // ========== MÖBEL-INTERAKTIONEN ==========
    
    placeFurniture(itemId, x, y) {
        console.log(`📦 Packet 9: Platziere Möbel ${itemId} bei (${x},${y})`);
        return {
            packetId: 9,
            data: [itemId, x, y]
        };
    }

    

    moveFurniture(ufid, x, y) {
        console.log(`📦 Packet 11: Bewege Möbel ${ufid} nach (${x},${y})`);
        return {
            packetId: this.packets.MOVE_FURNITURE,
            data: [ufid, x, y]
        };
    }

    useFurniture(ufid, action = "dblclick") {
        console.log(`📦 Packet 12: Benutze Möbel ${ufid}`);
        return {
            packetId: this.packets.USE_FURNITURE,
            data: [ufid, action]
        };
    }

    static rotateFurniture(itemId) {
    return { packetId: 10, data: [itemId] };
}
static pickupFurniture(itemId) {
    return { packetId: 13, data: [itemId] };
}
    // ========== KATALOG ==========
    openCatalog() {
        return {
            packetId: this.packets.OPEN_CATALOG,
            data: []
        };
    }

    getCategoryItems(categoryId) {
        return {
            packetId: this.packets.GET_CATEGORY_ITEMS,
            data: [categoryId]
        };
    }

    buyItem(itemId, amount = 1) {
        return {
            packetId: this.packets.BUY_ITEM,
            data: [itemId, amount]
        };
    }

    // ========== SITZEN (INSTANZ-METHODEN) ==========
    sit() {
        console.log('🪑 Sende Sit-Befehl (Packet 25)');
        return {
            packetId: this.packets.SIT,  // 25
            data: []
        };
    }

    stand() {
        console.log('🚶 Sende Stand-Befehl (Packet 24)');
        return {
            packetId: this.packets.STAND,  // 24
            data: []
        };
    }

    // ========== BEWEGUNG ==========
    move(x, y, direction = "S") {
        return {
            packetId: this.packets.MOVE,
            data: [x, y, direction]
        };
    }

    // ========== CHAT ==========
    chat(message, style = "main", shout = false) {
        return {
            packetId: this.packets.CHAT,
            data: [message, style, shout]
        };
    }

    // ========== USER ==========
    authenticate(ssoTicket) {
        return {
            packetId: this.packets.AUTHENTICATE,
            data: [ssoTicket]
        };
    }

    getInventory() {
        return {
            packetId: this.packets.GET_INVENTORY,
            data: []
        };
    }

    getRoomList(type = 0) {
        return {
            packetId: this.packets.ROOM_LIST,
            data: [type]
        };
    }

    joinRoom(roomId, password = "") {
        return {
            packetId: this.packets.JOIN_ROOM,
            data: [roomId, password]
        };
    }

    startTyping() {
        return {
            packetId: this.packets.TYPING_START,
            data: []
        };
    }

    stopTyping() {
        return {
            packetId: this.packets.TYPING_STOP,
            data: []
        };
    }

    shout(message) {
        return {
            packetId: this.packets.CHAT,
            data: [message, "main", true]
        };
    }

    rateRoom(type) {
        return {
            packetId: this.packets.ROOM_LIKE,
            data: [type]
        };
    }

    logout() {
        return {
            packetId: this.packets.LOGOUT,
            data: []
        };
    }
}

export default new MessageBuilder();