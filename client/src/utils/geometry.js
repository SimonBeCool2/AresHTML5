// client/src/utils/geometry.js
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;
export const AVATAR_HEIGHT_OFFSET = 85;

export const calculateTilePosition = (x, y, z = 0) => {
    return {
        left: (x * TILE_WIDTH + y * TILE_WIDTH) / 2,
        top: (y * TILE_HEIGHT - x * TILE_HEIGHT) / 2 - z
    };
};

export const calculateZIndex = (x, y, z = 0) => {
    return 1500000 + (y * 10000) - (x * 10000) + z;
};

export const parseHeightmap = (heightmapString) => {
    const rows = heightmapString.split('\n');
    return rows.map(row => row.split('').map(cell => parseInt(cell) || 0));
};

export const getDirectionNumber = (direction, moonwalk = false) => {
    const directions = {
        'N': [6, 2],
        'NO': [7, 3],
        'O': [0, 4],
        'SO': [1, 5],
        'S': [2, 6],
        'SW': [3, 7],
        'W': [4, 0],
        'NW': [5, 1]
    };
    
    const dir = directions[direction];
    return dir ? dir[moonwalk ? 1 : 0] : 2;
};