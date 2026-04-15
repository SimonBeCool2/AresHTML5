// client/src/components/Game/UI/UserInfo.jsx
import React, { useState, useEffect } from 'react';
import WebSocketService from '../../../services/websocket';
import MessageBuilder from '../../../services/message-builder';

const UserInfo = ({ user, onClose }) => {
    const [badges, setBadges] = useState([]);

    useEffect(() => {
        // Request user badges
        const badgeMsg = MessageBuilder.getUserBadges(user.id);
        WebSocketService.sendMessage(badgeMsg.packetId, badgeMsg.data);
        
        WebSocketService.on(21, handleBadges);
        
        return () => {
            WebSocketService.off(21);
        };
    }, [user.id]);

    const handleBadges = (data) => {
        setBadges(data);
    };

    const avatarUrl = `https://www.habbo.com/habbo-imaging/avatarimage?figure=${user.figure}&size=l&direction=2`;

    return (
        <div id="userInfoBox" style={{ display: 'block', zIndex: 1000000 }}>
            <div className="username">{user.username}</div>
            <div style={{ height: '130px', marginTop: '5px' }}>
                <div className="column" style={{ width: '80px' }}>
                    <div className="avaimg-container">
                        <div 
                            className="avaimg" 
                            style={{ 
                                backgroundImage: `url(${avatarUrl})`,
                                backgroundPosition: 'center',
                                backgroundRepeat: 'no-repeat',
                                width: 56,
                                height: 110
                            }} 
                        />
                    </div>
                </div>
                <div className="column" style={{ width: '105px' }}>
                    <div className="badges">
                        {badges.map((badge, index) => (
                            <div 
                                key={index}
                                className="badge"
                                style={{ 
                                    backgroundImage: `url(${badge.image})`,
                                    backgroundPosition: 'center',
                                    backgroundRepeat: 'no-repeat',
                                    width: 50,
                                    height: 50,
                                    float: 'left'
                                }}
                            />
                        ))}
                    </div>
                </div>
            </div>
            <div className="close" onClick={onClose} style={{ 
                position: 'absolute', 
                top: 5, 
                right: 5, 
                cursor: 'pointer',
                width: 21,
                height: 21,
                backgroundImage: 'url(/assets/images/illumina_closes.png)'
            }} />
        </div>
    );
};

export default UserInfo;