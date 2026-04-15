// client/src/components/Game/UI/FurniInfo.jsx
import React from 'react';

const FurniInfo = ({ furni, onPickup, onMove, onRotate, onClose }) => {
    return (
        <div className="furniBottomInfo" style={{
            position: 'absolute',
            bottom: '420px',
            right: '10px',
            width: '250px',
            zIndex: 1000000
        }}>
            <div className="fbi-container" style={{
                backgroundColor: '#1d1c17',
                borderRadius: '5px',
                height: '129px',
                border: '2px solid rgb(31, 32, 33)',
                padding: '5px',
                color: '#fff',
                fontFamily: 'Roboto'
            }}>
                <div className="furni-name" style={{
                    padding: '5px',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    float: 'left'
                }}>
                    {furni?.name || 'Möbel'}
                </div>
                <div className="furni-image" style={{
                    float: 'left',
                    width: '75px',
                    height: '104px',
                    backgroundImage: `url(${furni?.image})`,
                    backgroundSize: 'contain',
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: 'center',
                    marginTop: '6px'
                }} />
                <div className="furni-desc" style={{
                    fontSize: '12px',
                    padding: '5px',
                    color: 'rgba(256,256,256,0.8)',
                    marginLeft: '85px'
                }}>
                    {furni?.description || 'Keine Beschreibung'}
                </div>
            </div>
            <div className="fbi-button" onClick={onPickup} style={{
                background: 'url(/assets/images/take.png)',
                width: '21px',
                height: '21px',
                float: 'right',
                marginTop: '-31px',
                marginRight: '70px',
                cursor: 'pointer'
            }} />
            <div className="fbi-button" onClick={onMove} style={{
                background: 'url(/assets/images/replace.png)',
                width: '21px',
                height: '21px',
                float: 'right',
                marginTop: '-31px',
                marginRight: '40px',
                cursor: 'pointer'
            }} />
            <div className="fbi-button" onClick={onRotate} style={{
                background: 'url(/assets/images/draw.png)',
                width: '21px',
                height: '21px',
                float: 'right',
                marginTop: '-31px',
                marginRight: '10px',
                cursor: 'pointer'
            }} />
            <div className="close" onClick={onClose} style={{
                position: 'absolute',
                top: '-10px',
                right: '-10px',
                width: '20px',
                height: '20px',
                background: 'url(/assets/images/illumina_closes.png)',
                cursor: 'pointer'
            }} />
        </div>
    );
};

export default FurniInfo;