import React, { useState } from 'react';

const Tile = ({ data, onClick }) => {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <div 
            className="tile"
            style={{
                left: data.left,
                top: data.top,
                zIndex: data.zIndex,
                position: 'absolute',
                width: '66px',
                height: '40px',
                cursor: 'pointer'
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={onClick}
        >
            <img 
                src={isHovered ? '/assets/images/tilesHover.png' : '/assets/images/tiles.png'} 
                style={{ width: '100%', height: '100%' }}
                alt="tile"
            />
            <div className="tile-coord" style={{
                position: 'absolute',
                top: '10px',
                left: '10px',
                fontSize: '9px',
                color: 'white',
                backgroundColor: 'rgba(0,0,0,0.5)',
                pointerEvents: 'none' // Damit das Label den Klick nicht blockiert
            }}>
                {data.x},{data.y}
            </div>
        </div>
    );
};

export default Tile; // <--- Das hier hat vermutlich gefehlt!