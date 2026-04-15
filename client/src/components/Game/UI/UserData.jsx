// client/src/components/Game/UI/UserData.jsx
import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axios from 'axios';
import WebSocketService from '../../../services/websocket';

const UserData = () => {
    const [credits, setCredits] = useState(0);
    const [duckets, setDuckets] = useState(0);
    const [diamonds, setDiamonds] = useState(0);
    const [hcDays, setHcDays] = useState(0);
    const [username, setUsername] = useState('');
    const [look, setLook] = useState('');
    const [motto, setMotto] = useState('');
    
    const user = useSelector(state => state.game.user);

    // ========== USER-DATEN AUS DATENBANK LADEN ==========
    const loadUserData = async () => {
        if (!user?.id) return;
        
        try {
            const response = await axios.get(`/api/user/${user.id}`);
            if (response.data.success) {
                const userData = response.data.user;
                setUsername(userData.username);
                setLook(userData.look);
                setMotto(userData.motto);
                setCredits(userData.credits || 0);
                setDuckets(userData.duckets || 0);
                setDiamonds(userData.diamonds || 0);
                setHcDays(userData.hc_days || 0);
                console.log(`✅ User-Daten geladen: ${userData.credits} Credits`);
            }
        } catch (error) {
            console.error('Fehler beim Laden der User-Daten:', error);
        }
    };

    // ========== WÄHRUNGEN AKTUALISIEREN (nach Kauf) ==========
    const updateCredits = async (newCredits, newDuckets, newDiamonds) => {
        if (!user?.id) return;
        
        try {
            await axios.post('/api/user/update-credits', {
                userId: user.id,
                credits: newCredits,
                duckets: newDuckets,
                diamonds: newDiamonds
            });
            setCredits(newCredits);
            setDuckets(newDuckets);
            setDiamonds(newDiamonds);
        } catch (error) {
            console.error('Fehler beim Aktualisieren der Währungen:', error);
        }
    };

    // ========== BEIM LOGIN UND BEI ÄNDERUNGEN LADEN ==========
    useEffect(() => {
        loadUserData();
        
        // Bei Packet 23 (vom Emulator) auch aktualisieren
        WebSocketService.on(23, (data) => {
            console.log('[Packet 23] Währungs-Update vom Emulator:', data);
            if (data && data.length >= 3) {
                setCredits(data[0] || 0);
                setDuckets(data[1] || 0);
                setHcDays(data[2] || 0);
            }
        });
        
        return () => {
            WebSocketService.off(23);
        };
    }, [user?.id]);

    const formatNumber = (num) => {
        return num.toLocaleString('de-DE');
    };

    return (
        <div id="myUserData" className="rightBox" style={{
            position: 'absolute',
            top: 50,
            right: -5,
            width: 224,
            zIndex: 1000000
        }}>
            {/* Credits */}
            <div className="c-container talercr" style={{
                background: 'url(/assets/images/currency_tal.png) no-repeat',
                height: 31,
                width: 205,
                position: 'relative',
                marginBottom: 5
            }}>
                <div className="label" style={{
                    fontWeight: 'bold',
                    fontSize: 11,
                    color: '#c7981a',
                    padding: '9px 10px',
                    fontFamily: 'Open Sans',
                    float: 'left'
                }}>
                    Credits
                </div>
                <div className="count">
                    {formatNumber(credits)}
                </div>
            </div>

            {/* Duckets */}
            <div className="c-container ducketcr" style={{
                background: 'url(/assets/images/currency_duc.png) no-repeat',
                height: 31,
                width: 205,
                position: 'relative',
                marginBottom: 5
            }}>
                <div className="label" style={{
                    fontWeight: 'bold',
                    fontSize: 11,
                    color: '#c7981a',
                    padding: '9px 10px',
                    fontFamily: 'Open Sans',
                    float: 'left'
                }}>
                    Duckets
                </div>
                <div className="count">
                    {formatNumber(duckets)}
                </div>
            </div>

            {/* Diamanten */}
            <div className="c-container diamondcr" style={{
                background: 'url(/assets/images/currency_dia.png) no-repeat',
                height: 31,
                width: 205,
                position: 'relative',
                marginBottom: 5
            }}>
                <div className="label" style={{
                    fontWeight: 'bold',
                    fontSize: 11,
                    color: '#c7981a',
                    padding: '9px 10px',
                    fontFamily: 'Open Sans',
                    float: 'left'
                }}>
                    Diamanten
                </div>
                <div className="count">
                    {formatNumber(diamonds)}
                </div>
            </div>

            {/* HC-Tage */}
            <div className="c-container hccr" style={{
                background: 'url(/assets/images/currency_hcs.png) no-repeat',
                height: 31,
                width: 205,
                position: 'relative'
            }}>
                <div className="label" style={{
                    fontWeight: 'bold',
                    fontSize: 11,
                    color: '#c7981a',
                    padding: '9px 10px',
                    fontFamily: 'Open Sans',
                    float: 'left'
                }}>
                    HC-Tage
                </div>
                <div className="count">
                    {hcDays}
                </div>
            </div>
        </div>
    );
};

export default UserData;