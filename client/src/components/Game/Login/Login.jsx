// client/src/components/Login/Login.jsx
import React, { useState } from 'react';
import './Login.css';

const Login = ({ onLogin, loading }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        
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
                setError(data.message);
            }
        } catch (err) {
            setError('Connection error');
        }
    };

    return (
        <div className="hotelview">
            <div className="welcome"></div>
            <div id="overlay">
                <div className="container">
                    <div className="logo"></div>
                    <form onSubmit={handleSubmit}>
                        <input
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            disabled={loading}
                        />
                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                        />
                        {error && <div className="error">{error}</div>}
                        <button type="submit" disabled={loading}>
                            {loading ? 'Loading...' : 'Login'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;