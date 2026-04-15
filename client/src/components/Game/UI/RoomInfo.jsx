// client/src/components/Game/UI/RoomInfo.jsx
import React from 'react';

const RoomInfo = ({ roomName, roomDescription, likes, dislikes, onClose, onLike, onDislike }) => {
    const likeMinusDislike = likes - dislikes;
    const state = likeMinusDislike > 0 ? 'pos' : likeMinusDislike < 0 ? 'neg' : 'neu';
    const likePre = state === 'pos' ? '+' : '';

    return (
        <div id="currentRoomData" style={{
            position: 'absolute',
            top: '100px',
            right: '20px',
            backgroundColor: 'rgb(23, 24, 26)',
            border: '2px solid rgba(47, 47, 47, 0.35)',
            borderRadius: '3px',
            padding: '15px',
            width: '250px',
            color: '#fff',
            fontSize: '12px',
            fontFamily: 'Roboto',
            zIndex: 1000000
        }}>
            <div className="close" onClick={onClose} style={{
                position: 'absolute',
                top: '-3px',
                right: '-11px',
                cursor: 'pointer',
                backgroundImage: 'url(/assets/images/illumina_closes.png)',
                height: '21px',
                width: '21px'
            }} />
            
            <div className="descs" style={{
                fontSize: '12px',
                color: 'rgba(256,256,256,0.7)',
                lineHeight: '130%',
                float: 'left',
                width: '100%'
            }}>
                Raumname & Beschreibung
            </div>
            
            <div className="caption" style={{
                fontSize: '13px',
                fontWeight: '500',
                marginTop: '5px',
                float: 'left',
                width: '100%'
            }}>
                {roomName}
            </div>
            
            <div className="desc" style={{
                fontSize: '12px',
                color: 'rgba(256,256,256,0.7)',
                lineHeight: '130%',
                float: 'left',
                width: '100%',
                marginBottom: '10px'
            }}>
                {roomDescription}
            </div>
            
            <div className="descs" style={{
                fontSize: '12px',
                color: 'rgba(256,256,256,0.7)',
                lineHeight: '130%',
                float: 'left',
                width: '100%',
                marginTop: '10px'
            }}>
                Raumbewertung
            </div>
            
            <div className="ctn" style={{
                position: 'relative',
                height: '42px',
                padding: '5px',
                borderRadius: '3px',
                width: '100%'
            }}>
                <div 
                    className="btn-ctn roomLikeButton" 
                    onClick={onLike}
                    style={{
                        position: 'absolute',
                        top: '5px',
                        left: '5px',
                        backgroundImage: 'url(/assets/images/heart.png)',
                        height: '20px',
                        width: '20px',
                        backgroundSize: 'contain',
                        cursor: 'pointer'
                    }} 
                />
                <div 
                    className={`likes ${state}`} 
                    style={{
                        width: '50px',
                        marginLeft: '39px',
                        backgroundColor: state === 'pos' ? '#c30242' : state === 'neg' ? '#cf2c00' : '#adadad',
                        borderRadius: '3px',
                        border: '1px solid rgba(39, 39, 39, 0.6)',
                        height: '20px',
                        fontWeight: '500',
                        fontSize: '11px',
                        marginTop: '0px',
                        textAlign: 'center',
                        lineHeight: '20px'
                    }}
                >
                    {likePre}{likeMinusDislike}
                </div>
            </div>
        </div>
    );
};

export default RoomInfo;