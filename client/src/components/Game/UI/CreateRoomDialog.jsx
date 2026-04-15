// client/src/components/Game/UI/CreateRoomDialog.jsx
import React, { useState } from 'react';
import Draggable from 'react-draggable';
import WebSocketService from '../../../services/websocket';

const roomModels = [
    { id: 'model_a', name: 'Model A', tiles: 104, img: '/images/navigator/model_a.png' },
    { id: 'model_b', name: 'Model B', tiles: 94, img: '/images/navigator/model_b.png' },
    { id: 'model_c', name: 'Model C', tiles: 36, img: '/images/navigator/model_c.png' },
    { id: 'model_d', name: 'Model D', tiles: 84, img: '/images/navigator/model_d.png' },
    { id: 'model_e', name: 'Model E', tiles: 80, img: '/images/navigator/model_e.png' },
    { id: 'model_f', name: 'Model F', tiles: 80, img: '/images/navigator/model_f.png' },
    { id: 'model_i', name: 'Model I', tiles: 416, img: '/images/navigator/model_i.png' },
    { id: 'model_j', name: 'Model J', tiles: 320, img: '/images/navigator/model_j.png' },
    { id: 'model_k', name: 'Model K', tiles: 448, img: '/images/navigator/model_k.png' },
    { id: 'model_l', name: 'Model L', tiles: 352, img: '/images/navigator/model_l.png' },
    { id: 'model_m', name: 'Model M', tiles: 384, img: '/images/navigator/model_m.png' },
    { id: 'model_n', name: 'Model N', tiles: 372, img: '/images/navigator/model_n.png' },
    { id: 'model_g', name: 'Model G', tiles: 80, img: '/images/navigator/model_g.png' },
    { id: 'model_h', name: 'Model H', tiles: 74, img: '/images/navigator/model_h.png' },
    { id: 'model_o', name: 'Model O', tiles: 416, img: '/images/navigator/model_o.png' },
    { id: 'model_p', name: 'Model P', tiles: 352, img: '/images/navigator/model_p.png' },
    { id: 'model_q', name: 'Model Q', tiles: 304, img: '/images/navigator/model_q.png' },
    { id: 'model_r', name: 'Model R', tiles: 336, img: '/images/navigator/model_r.png' },
    { id: 'model_u', name: 'Model U', tiles: 748, img: '/images/navigator/model_u.png' },
    { id: 'model_v', name: 'Model V', tiles: 438, img: '/images/navigator/model_v.png' },
    { id: 'model_t', name: 'Model T', tiles: 540, img: '/images/navigator/model_t.png' },
    { id: 'model_w', name: 'Model W', tiles: 512, img: '/images/navigator/model_w.png' },
    { id: 'model_x', name: 'Model X', tiles: 396, img: '/images/navigator/model_x.png' },
    { id: 'model_y', name: 'Model Y', tiles: 440, img: '/images/navigator/model_y.png' },
    { id: 'model_z', name: 'Model Z', tiles: 456, img: '/images/navigator/model_z.png' },
    { id: 'model_0', name: 'Model 0', tiles: 208, img: '/images/navigator/model_0.png' },
];

const CreateRoomDialog = ({ onClose }) => {
    const [selectedModel, setSelectedModel] = useState('model_a');
    const [roomName, setRoomName] = useState('');
    const [roomDesc, setRoomDesc] = useState('');
    const [errors, setErrors] = useState({ name: false, desc: false });

    const handleSubmit = (e) => {
        e.preventDefault();
        const newErrors = {
            name: roomName.trim().length === 0,
            desc: roomDesc.trim().length === 0,
        };
        setErrors(newErrors);
        if (newErrors.name || newErrors.desc) return;

        // Packet 19: CreateRoomEvent
        // Laut Server: erwartet Name und Beschreibung (und optional das Modell)
        // Wir senden hier auch das Modell als drittes Argument (muss ggf. server-seitig ergänzt werden)
        WebSocketService.sendMessage(19, [roomName, roomDesc, selectedModel]);
        onClose();
    };

    return (
        <Draggable handle=".createroom h2.title">
            <div className="createroom" style={{ top: 100, left: 200, zIndex: 1000000 }}>
                <button className="close" onClick={onClose}>X</button>
                <h2 className="title">Create a room</h2>
                <hr />
                <div className="wrapper">
                    <h2>Choose style</h2>
                    <div className="grid">
                        {roomModels.map(model => (
                            <button
                                key={model.id}
                                className={selectedModel === model.id ? 'selected' : ''}
                                onClick={() => setSelectedModel(model.id)}
                            >
                                <img src={model.img} alt={model.name} />
                                <div className="tile_count">
                                    <img src="/images/navigator/tile_icon_black.png" alt="tiles" />
                                    <span>{model.tiles} tiles</span>
                                </div>
                            </button>
                        ))}
                    </div>
                    <form onSubmit={handleSubmit}>
                        <h2>Room name</h2>
                        <input
                            type="text"
                            maxLength="33"
                            placeholder="Room name"
                            value={roomName}
                            onChange={(e) => setRoomName(e.target.value)}
                            style={{ borderColor: errors.name ? 'red' : '#7f7f7f' }}
                        />
                        <h2>Description</h2>
                        <input
                            type="text"
                            maxLength="100"
                            placeholder="Description"
                            value={roomDesc}
                            onChange={(e) => setRoomDesc(e.target.value)}
                            style={{ borderColor: errors.desc ? 'red' : '#7f7f7f' }}
                        />
                        <div className="button_container">
                            <button type="submit">Create room</button>
                            <button type="button" onClick={onClose}>Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        </Draggable>
    );
};

export default CreateRoomDialog;