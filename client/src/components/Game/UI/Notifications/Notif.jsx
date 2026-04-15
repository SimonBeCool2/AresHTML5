// Notif.jsx
import React, { useState } from 'react';
import Draggable from 'react-draggable';
import './Notif.css';

const Notif = ({ text, onClose }) => {
    const [visible, setVisible] = useState(true);
    const [zIndex, setZIndex] = useState(1000000);

    const handleClose = () => {
        setVisible(false);
        onClose();
    };

    const handleFocus = () => {
        setZIndex(prev => prev + 1);
    };

    if (!visible) return null;

    return (
        <Draggable handle=".notif-header">
            <div className="notif" style={{ zIndex }} onMouseDown={handleFocus}>
                <div className="notif-header">
                    <span>Hotel Benachrichtigung</span>
                    <button onClick={handleClose}>X</button>
                </div>
                <div className="notif-content">
                    <div dangerouslySetInnerHTML={{ __html: text }} />
                </div>
                <div className="notif-footer">
                    <button onClick={handleClose}>Ok</button>
                </div>
            </div>
        </Draggable>
    );
};

export default Notif;