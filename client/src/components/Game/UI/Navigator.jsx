// client/src/components/Game/UI/Navigator.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Draggable from 'react-draggable';
import WebSocketService from '../../../services/websocket';
import MessageBuilder from '../../../services/message-builder';
import { setRoomList, clearRooms } from '../../../store/slices/navigatorSlice';
import CreateRoomDialog from './CreateRoomDialog';  // Import
import './Navigator.css';

const Navigator = ({ onClose, onJoinRoom }) => {
    const dispatch = useDispatch();
    const { rooms, loading } = useSelector(state => state.navigator);
    const [activeTab, setActiveTab] = useState('top');
    const [searchTerm, setSearchTerm] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const pendingRequestRef = useRef(null);
    const [showCreateDialog, setShowCreateDialog] = useState(false); // Neu

    useEffect(() => {
        WebSocketService.on(2, handleRoomList);
        return () => WebSocketService.off(2);
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => loadRoomList(), 50);
        return () => clearTimeout(timer);
    }, [activeTab]);

    const loadRoomList = () => {
        if (isLoading) return;
        setIsLoading(true);
        const type = activeTab === 'top' ? 0 : 1;
        const msg = MessageBuilder.getRoomList(type);
        const reqId = Date.now();
        pendingRequestRef.current = { type, id: reqId };
        WebSocketService.sendMessage(msg.packetId, msg.data);
        setTimeout(() => {
            if (pendingRequestRef.current?.id === reqId) {
                setIsLoading(false);
                pendingRequestRef.current = null;
            }
        }, 5000);
    };

    const handleRoomList = (data) => {
        setIsLoading(false);
        pendingRequestRef.current = null;
        const roomArray = data[0];
        if (roomArray && roomArray.length) {
            const formatted = roomArray.map(r => ({
                id: r[0],
                name: r[1],
                userCount: r[2],
                maxUsers: r[3]
            }));
            dispatch(setRoomList(formatted));
        } else {
            dispatch(setRoomList([]));
        }
    };

    const handleTabChange = (tab) => {
        if (tab === activeTab) return;
        dispatch(clearRooms());
        setActiveTab(tab);
    };

    const getRoomColorClass = (userCount, maxUsers) => {
        if (maxUsers === 0) return 'gray';
        const ratio = userCount / maxUsers;
        if (ratio === 0) return 'gray';
        if (ratio < 0.5) return 'g';
        if (ratio < 0.75) return 'y';
        if (ratio < 1) return 'o';
        return 'r';
    };

    const filteredRooms = rooms.filter(room =>
        room.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return ( <>
            <Draggable handle=".nav h2">
                <div className="nav">
                <button className="close" onClick={onClose}>X</button>
                <h2>Navigator</h2>
                <hr />
                <div className="main_tab_container">
                    <button
                        className={activeTab === 'top' ? 'selected' : ''}
                        onClick={() => handleTabChange('top')}
                    >
                        Top Räume
                    </button>
                    <button
                        className={activeTab === 'my' ? 'selected' : ''}
                        onClick={() => handleTabChange('my')}
                    >
                        Meine Räume
                    </button>
                </div>
                <div className="wrapper">
                    <div className="search_bar">
                        <form onSubmit={(e) => e.preventDefault()}>
                            <input
                                type="text"
                                placeholder="Suche einen Raum..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <button type="submit">🔍</button>
                        </form>
                    </div>
                    <div className="basic_rooms">
                        {isLoading ? (
                            <p>Lade Räume...</p>
                        ) : filteredRooms.length === 0 ? (
                            <p>
                                {searchTerm
                                    ? 'Keine Räume gefunden'
                                    : activeTab === 'top'
                                    ? 'Keine Top-Räume verfügbar'
                                    : 'Du hast noch keine Räume erstellt'}
                            </p>
                        ) : (
                            filteredRooms.map(room => {
                                const colorClass = getRoomColorClass(room.userCount, room.maxUsers);
                                return (
                                    <div
                                        key={room.id}
                                        className="room_button"
                                        onClick={() => {
                                            onJoinRoom(room.id);
                                            onClose();
                                        }}
                                    >
                                        <span>{room.name}</span>
                                        <div className="icons_container">
                                            <button
                                                className="make_favourite"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    console.log('Favorit', room.id);
                                                }}
                                            />
                                            <button
                                                className={`usercount ${colorClass}`}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                {room.userCount}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                    <div className="more_rooms">
                        <div className="info">
                            <img src="/images/navigator/create_room.png" alt="More rooms" />
                            <span>More rooms?</span>
                        </div>
                        <button onClick={() => setShowCreateDialog(true)}>Create room</button>
                    </div>
                </div>
            </div>
        </Draggable>
        {showCreateDialog && (
                <CreateRoomDialog onClose={() => setShowCreateDialog(false)} />
        )}
        </>
    );
};

export default Navigator;