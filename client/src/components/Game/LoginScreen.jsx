// client/src/components/Game/LoginScreen.jsx
import React, { useState } from 'react';
import './LoginScreen.css';

const LoginScreen = ({ onLogin, error }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!username || !password) return;
        
        setIsLoading(true);
        await onLogin(username, password);
        setIsLoading(false);
    };

    return (
        <div className="login-screen">
            <div className="login-container">
                <div className="login-logo">
                    <img src="/assets/images/habbo-logo.png" alt="Habbo" />
                </div>
                
                <form onSubmit={handleSubmit} className="login-form">
                    <div className="input-group">
                        <input
                            type="text"
                            placeholder="Benutzername"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            disabled={isLoading}
                            autoFocus
                        />
                    </div>
                    
                    <div className="input-group">
                        <input
                            type="password"
                            placeholder="Passwort"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isLoading}
                        />
                    </div>
                    
                    {error && (
                        <div className="error-message">
                            ❌ {error}
                        </div>
                    )}
                    
                    <button type="submit" disabled={isLoading}>
                        {isLoading ? 'Verbinde...' : 'Einloggen'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default LoginScreen;