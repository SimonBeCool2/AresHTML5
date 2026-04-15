import React from 'react';

const Loader = ({ message = "Connecting to Habbo Hotel..." }) => {
    return (
        <div className="loader" style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: '#1a1f25',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            color: 'white',
            flexDirection: 'column',
            zIndex: 999999
        }}>
            <div className="spinner" style={{
                width: 50,
                height: 50,
                border: '5px solid rgba(255,255,255,0.3)',
                borderTopColor: 'white',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
                marginBottom: 20
            }} />
            <p>{message}</p>
            <style>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default Loader;