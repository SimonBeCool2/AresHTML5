import React, { useState } from 'react';

const Login = ({ onLogin, loading }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!username || !password) {
            setError('Please enter username and password');
            return;
        }
        
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await response.json();
            
            if (data.success) {
                onLogin(data.sso);
            } else {
                setError(data.message || 'Login failed');
            }
        } catch (err) {
            setError('Connection error');
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center'
        }}>
            <div style={{
                background: 'white',
                borderRadius: 10,
                padding: 40,
                width: 400,
                textAlign: 'center'
            }}>
                <h1 style={{ marginBottom: 30, color: '#333' }}>Habbo Hotel</h1>
                <form onSubmit={handleSubmit}>
                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: 12,
                            margin: '10px 0',
                            border: '1px solid #ddd',
                            borderRadius: 5,
                            fontSize: 16
                        }}
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: 12,
                            margin: '10px 0',
                            border: '1px solid #ddd',
                            borderRadius: 5,
                            fontSize: 16
                        }}
                    />
                    {error && <div style={{ color: '#e74c3c', fontSize: 14, marginTop: 5 }}>{error}</div>}
                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: 12,
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: 5,
                            fontSize: 16,
                            cursor: 'pointer',
                            marginTop: 10
                        }}
                    >
                        {loading ? 'Connecting...' : 'Login'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;