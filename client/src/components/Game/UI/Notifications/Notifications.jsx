// client/src/components/Game/UI/Notifications/Notifications.jsx
import React, { useState, useEffect } from 'react';
import Notif from './Notif';

const Notifications = () => {
    const [notifications, setNotifications] = useState([]);

    useEffect(() => {
        // Definiere eine globale Funktion, die vom WebSocket-Listener aufgerufen werden kann
        window.showHotelNotification = (text) => {
            setNotifications(prev => [...prev, text]);
        };

        return () => {
            delete window.showHotelNotification;
        };
    }, []);

    const removeNotification = (index) => {
        setNotifications(prev => prev.filter((_, i) => i !== index));
    };

    return (
        <div className="notifications-container">
            {notifications.map((text, index) => (
                <Notif key={index} text={text} onClose={() => removeNotification(index)} />
            ))}
        </div>
    );
};

export default Notifications;