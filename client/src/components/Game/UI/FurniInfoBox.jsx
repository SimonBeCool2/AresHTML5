// client/src/components/Game/UI/FurniInfoBox.jsx
import React from 'react';
import './FurniInfoBox.css';

const FurniInfoBox = ({ furni, onClose, onPickup, onMove, onRotate }) => {
    if (!furni) return null;

    const hasButtons = !!(onPickup || onMove || onRotate);

    return (
        <>
            <div className={`item_info ${!hasButtons ? 'no_buttons' : ''}`}>
                <button className="close" onClick={onClose}>X</button>
                <div className="title">{furni.name || 'Möbel'}</div>
                <hr />
                {furni.previewImage && (
                    <div className="image_container">
                        <img src={furni.previewImage} alt={furni.name} />
                    </div>
                )}
                <p>{furni.description || 'Keine Beschreibung verfügbar.'}</p>
                <p>ID: {furni.id}</p>
                <p>Position: ({furni.x}, {furni.y}) | Höhe: {furni.z}</p>
            </div>
            {hasButtons && (
                <div className="item_info_button_container">
                    {onMove && <button onClick={onMove}>Bewegen</button>}
                    {onRotate && <button onClick={onRotate}>Rotieren</button>}
                    {onPickup && <button onClick={onPickup}>Aufheben</button>}
                </div>
            )}
        </>
    );
};

export default FurniInfoBox;