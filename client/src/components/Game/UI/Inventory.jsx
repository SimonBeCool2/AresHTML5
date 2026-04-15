// client/src/components/Game/UI/Inventory.jsx
import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Draggable from 'react-draggable';
import axios from 'axios';
import WebSocketService from '../../../services/websocket';
import MessageBuilder from '../../../services/message-builder';
import { FD } from '../../../services/furnidata';
import './Inventory.css';

const Inventory = ({ onClose }) => {
    const [items, setItems] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);
    const [loading, setLoading] = useState(true);
    const user = useSelector(state => state.game.user);

    // Inventar aus Datenbank laden
    const loadInventory = async () => {
        if (!user?.id) return;
        
        setLoading(true);
        try {
            const response = await axios.get(`/api/inventory/${user.id}`);
            if (response.data.success) {
                // Furni-Daten für jedes Item hinzufügen
                const itemsWithFurni = response.data.items.map(item => {
                    const furni = FD.getFurni(item.itemId);
                    return {
                        ...item,
                        name: furni?.data?.name || `Möbel ${item.itemId}`,
                        description: furni?.data?.desc || 'Ein tolles Möbelstück',
                        image: furni?.data?.prev || '/assets/images/furni.png',
                        furniData: furni
                    };
                });
                setItems(itemsWithFurni);
                console.log(`✅ Inventar geladen: ${itemsWithFurni.length} Items`);
            } else {
                setItems([]);
            }
        } catch (error) {
            console.error('Fehler beim Laden des Inventars:', error);
            setItems([]);
        }
        setLoading(false);
    };

    // Item platzieren (wie im Original)
    const handlePlaceItem = () => {
        if (!selectedItem) return;
        
        console.log(`🏠 Platziere Item: ${selectedItem.name} (ID: ${selectedItem.id})`);
        
        // Platzierungs-Modus im Room starten
        if (window.roomComponent && window.roomComponent.startPlaceMode) {
            window.roomComponent.startPlaceMode(selectedItem);
        } else {
            console.error('Room Component nicht gefunden!');
            alert('Fehler: Kann Möbel nicht platzieren');
        }
        
        setSelectedItem(null);
        onClose();
    };

    // Item aus Inventar entfernen
    const handleRemoveItem = async () => {
        if (!selectedItem) return;
        
        if (window.confirm(`Möchtest du ${selectedItem.name} wirklich aus dem Inventar entfernen?`)) {
            try {
                await axios.delete(`/api/inventory/${user.id}/${selectedItem.id}`);
                setItems(items.filter(i => i.id !== selectedItem.id));
                setSelectedItem(null);
                alert(`${selectedItem.name} wurde aus dem Inventar entfernt.`);
            } catch (error) {
                console.error('Fehler beim Entfernen:', error);
                alert('Entfernen fehlgeschlagen!');
            }
        }
    };

    useEffect(() => {
        loadInventory();
        
        // Packet 12: Inventar-Item vom Emulator
        WebSocketService.on(12, (data) => {
            console.log('[Packet 12] Inventar-Item empfangen:', data);
            const [furniId, ufid] = data;
            const furni = FD.getFurni(furniId);
            
            const newItem = {
                id: ufid,
                itemId: furniId,
                name: furni?.data?.name || `Möbel ${furniId}`,
                description: furni?.data?.desc || 'Ein tolles Möbelstück',
                image: furni?.data?.prev || '/assets/images/furni.png',
                furniData: furni
            };
            
            setItems(prev => [...prev, newItem]);
        });
        
        return () => {
            WebSocketService.off(12);
        };
    }, [user?.id]);

    const handleItemClick = (item) => {
        setSelectedItem(item);
    };
    const handleInventoryItemClick = (item) => {
    console.log('📦 Inventar-Item geklickt:', item);
    if (window.roomComponent && window.roomComponent.startPlaceMode) {
        window.roomComponent.startPlaceMode(item);
    } else {
        console.error('❌ window.roomComponent.startPlaceMode nicht verfügbar');
    }
};

    return (
        <Draggable handle=".title">
            <div id="myInventory" className="game ui alert" style={{
                position: 'absolute',
                top: 100,
                left: 100,
                width: 500,
                height: 316,
                zIndex: 1000000,
                backgroundColor: '#1d1c17',
                borderRadius: '5px',
                border: '2px solid #2a2923',
                boxShadow: 'inset 0px 3px 0px rgba(0, 0, 0, 0.08), 0px 3px 5px rgba(0, 0, 0, 0.37)'
            }}>
                <div className="close" onClick={onClose} style={{
                    position: 'absolute',
                    top: 15,
                    right: 15,
                    width: 20,
                    height: 20,
                    backgroundImage: 'url(/assets/images/illumina_closes.png)',
                    cursor: 'pointer',
                    zIndex: 80
                }} />
                <div className="title" style={{ height: 20 }} />
                <div className="inv-realtitle" style={{
                    height: 34,
                    width: 215,
                    background: 'url(/assets/images/inv-realtitle.png)',
                    position: 'relative',
                    zIndex: 79,
                    marginTop: -20,
                    marginBottom: 15,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: '17px -1px'
                }} />
                <div className="inv-titles" style={{
                    height: 34,
                    background: 'url(/assets/images/inv-title.png)',
                    position: 'relative',
                    zIndex: 79,
                    marginTop: 0,
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: '17px -1px'
                }} />
                
                {/* Items Liste */}
                <div className="items" style={{
                    backgroundColor: '#6b645e',
                    borderRadius: '1px',
                    border: '2px solid #dcdcdc',
                    borderRight: 0,
                    borderTop: 0,
                    boxShadow: 'inset 1px -1px 0px rgb(72, 67, 63)',
                    padding: 5,
                    overflow: 'auto',
                    width: 279,
                    float: 'left',
                    marginTop: 0,
                    marginLeft: 19,
                    marginBottom: 1,
                    borderBottomLeftRadius: 3,
                    height: 200
                }}>
                    {loading ? (
                        <div style={{ padding: 20, textAlign: 'center', color: '#fff' }}>Lade Inventar...</div>
                    ) : items.length === 0 ? (
                        <div style={{ padding: 20, textAlign: 'center', color: '#fff' }}>
                            Keine Gegenstände im Inventar
                            <div style={{ fontSize: 10, marginTop: 5, color: '#aaa' }}>
                                Kaufe Möbel im Katalog!
                            </div>
                        </div>
                    ) : (
                        items.map((item) => (
                            <div key={item.id} className="item-container" style={{
                                padding: 5,
                                width: '18.6%',
                                height: 50,
                                float: 'left'
                            }}>
                                <div 
                                    className="item" 
                                    onClick={() => handleItemClick(item)}
                                    style={{
                                        height: '100%',
                                        borderRadius: 5,
                                        border: selectedItem?.id === item.id ? '2px solid #ff0' : '2px solid #dcdcdc',
                                        background: `url(${item.image}) center no-repeat`,
                                        backgroundSize: 'contain',
                                        cursor: 'pointer'
                                    }}
                                    title={item.name}
                                />
                            </div>
                        ))
                    )}
                </div>
                
                {/* Info Bereich */}
                <div className="data" style={{
                    backgroundColor: '#6b645e',
                    borderRadius: '1px',
                    border: '2px solid #dcdcdc',
                    borderLeft: 0,
                    borderTop: 0,
                    boxShadow: 'inset -1px -1px 0px rgb(72, 67, 63)',
                    padding: 10,
                    width: 160,
                    float: 'left',
                    borderBottomRightRadius: 3,
                    height: 200
                }}>
                    {!selectedItem ? (
                        <div className="data-no-data" style={{
                            fontSize: 11,
                            textAlign: 'center',
                            paddingTop: '50%',
                            lineHeight: '150%',
                            color: '#fff',
                            fontFamily: 'Roboto'
                        }}>
                            Klicke auf ein Möbelstück <br />um mehr Infos zu erhalten.
                        </div>
                    ) : (
                        <div className="data-furni" style={{ textAlign: 'center' }}>
                            <div className="furni-image" style={{
                                height: 92,
                                backgroundImage: `url(${selectedItem.image})`,
                                backgroundPosition: 'center',
                                backgroundRepeat: 'no-repeat',
                                backgroundSize: 'contain'
                            }} />
                            <div className="furni-name" style={{
                                fontWeight: 'bold',
                                fontSize: 14,
                                color: '#fff',
                                fontFamily: 'Roboto',
                                marginTop: 5
                            }}>
                                {selectedItem.name}
                            </div>
                            <div className="furni-desc" style={{
                                fontSize: 11,
                                color: '#ddd',
                                marginTop: 5
                            }}>
                                {selectedItem.description}
                            </div>
                            <div 
                                className="button placeFurni" 
                                onClick={handlePlaceItem}
                                style={{
                                    background: 'linear-gradient(to bottom, #4b9a2e 50%, #418827 50%)',
                                    borderRadius: 5,
                                    color: '#fff',
                                    lineHeight: '26px',
                                    textAlign: 'center',
                                    height: 26,
                                    marginTop: 10,
                                    cursor: 'pointer',
                                    fontSize: 12,
                                    fontWeight: 'bold'
                                }}
                            >
                                Platzieren
                            </div>
                            <div 
                                className="button removeFurni" 
                                onClick={handleRemoveItem}
                                style={{
                                    background: 'linear-gradient(to bottom, #9e2e2e 50%, #872727 50%)',
                                    borderRadius: 5,
                                    color: '#fff',
                                    lineHeight: '26px',
                                    textAlign: 'center',
                                    height: 26,
                                    marginTop: 5,
                                    cursor: 'pointer',
                                    fontSize: 12,
                                    fontWeight: 'bold'
                                }}
                            >
                                Entfernen
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </Draggable>
    );
};

export default Inventory;