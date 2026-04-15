// client/src/components/Game/UI/Chat.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import WebSocketService from '../../../services/websocket';
import MessageBuilder from '../../../services/message-builder';

const Chat = () => {
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [bubbleStyle, setBubbleStyle] = useState('main');
    const [showStyleSelect, setShowStyleSelect] = useState(false);
    const messagesEndRef = useRef(null);
    const user = useSelector(state => state.game.user);
    const typingTimeoutRef = useRef(null);
    const floatingIntervalsRef = useRef({});

    useEffect(() => {
        WebSocketService.on(7, (data) => {
            console.log('[Packet 7] Chat:', data);
            const [username, message, style, shout, figure] = data;
            addChatMessage(username, message, shout, style, figure);
        });

        WebSocketService.on(8, (data) => {
            const [userId] = data;
            showTypingIndicator(userId, true);
        });

        WebSocketService.on(9, (data) => {
            const [userId] = data;
            showTypingIndicator(userId, false);
        });

        return () => {
            WebSocketService.off(7);
            WebSocketService.off(8);
            WebSocketService.off(9);
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
            Object.values(floatingIntervalsRef.current).forEach(clearInterval);
        };
    }, []);

    const addChatMessage = (username, message, isShout, style, figure) => {
        const newMessage = {
            id: Date.now(),
            username,
            message,
            isShout,
            style: style || bubbleStyle,
            figure,
            timestamp: new Date()
        };
        
        setMessages(prev => [...prev, newMessage]);
        scrollToBottom();
        createFloatingBubble(username, message, isShout, style, figure);
    };

    const createFloatingBubble = (username, message, isShout, style, figure) => {
        const chatContainer = document.getElementById('chatContainer');
        if (!chatContainer) return;
        
        let avatar = document.querySelector(`.avatar[data-uid="${username}"]`);
        if (!avatar) {
            avatar = document.querySelector(`.avatar[data-username="${username}"]`);
        }
        
        const bubble = createBubbleElement(username, message, isShout, style, figure);
        
        let startTop, startLeft;
        
        if (avatar) {
            const rect = avatar.getBoundingClientRect();
            const bubbleWidth = bubble.offsetWidth;
            startLeft = rect.left + rect.width / 2 - bubbleWidth / 2;
            startTop = rect.top - 50;
        } else {
            startLeft = window.innerWidth / 2 - bubble.offsetWidth / 2;
            startTop = window.innerHeight - 150;
        }
        
        bubble.style.position = 'fixed';
        bubble.style.left = `${startLeft}px`;
        bubble.style.top = `${startTop}px`;
        bubble.style.zIndex = '10000000';
        bubble.style.opacity = '1';
        bubble.style.transition = 'top 0.1s linear, opacity 0.5s';
        
        chatContainer.appendChild(bubble);
        
        let currentTop = startTop;
        const floatSpeed = 1;
        const disappearTop = -100;
        
        const floatInterval = setInterval(() => {
            currentTop -= floatSpeed;
            bubble.style.top = `${currentTop}px`;
            
            if (currentTop < disappearTop) {
                clearInterval(floatInterval);
                delete floatingIntervalsRef.current[bubble.id];
                if (bubble.parentNode) bubble.remove();
            }
        }, 16);
        
        floatingIntervalsRef.current[bubble.id] = floatInterval;
        
        setTimeout(() => {
            if (bubble.parentNode) {
                bubble.style.opacity = '0';
                setTimeout(() => {
                    clearInterval(floatInterval);
                    delete floatingIntervalsRef.current[bubble.id];
                    if (bubble.parentNode) bubble.remove();
                }, 500);
            }
        }, 8000);
    };

    const createBubbleElement = (username, message, isShout, style, figure) => {
        const bubble = document.createElement('div');
        bubble.className = `chatBubble ${style || 'main'}`;
        bubble.id = `bubble_${Date.now()}_${Math.random()}`;
        
        const avatarUrl = figure 
            ? `https://www.habbo.com/habbo-imaging/avatarimage?figure=${figure}&size=s`
            : '/assets/images/default_avatar.png';
        
        bubble.innerHTML = `
            <div class="arrow"></div>
            <div class="left"></div>
            <div class="ava_left">
                <div class="mini_avatar" style="background: url(${avatarUrl}) center/cover no-repeat; width: 26px; height: 34px; border-radius: 4px;"></div>
            </div>
            <div class="ava_mid username">${escapeHtml(username)}</div>
            <div class="ava_right"></div>
            <div class="mid">
                <span class="chatContent">${escapeHtml(message)}</span>
            </div>
            <div class="right"></div>
        `;
        
        if (isShout) {
            const content = bubble.querySelector('.chatContent');
            if (content) content.style.fontWeight = 'bold';
        }
        
        return bubble;
    };

    const showTypingIndicator = (userId, isTyping) => {
        let avatar = document.querySelector(`.avatar[data-uid="${userId}"]`);
        if (!avatar) {
            avatar = document.querySelector(`.avatar[data-username="${userId}"]`);
        }
        if (!avatar) return;
        
        let writing = avatar.querySelector('.writing');
        
        if (isTyping) {
            if (!writing) {
                writing = document.createElement('div');
                writing.className = 'writing';
                writing.style.position = 'absolute';
                writing.style.top = '18px';
                writing.style.right = '-8px';
                writing.style.width = '40px';
                writing.style.height = '18px';
                writing.style.backgroundImage = 'url(/assets/images/writings.png)';
                writing.style.backgroundRepeat = 'no-repeat';
                writing.style.backgroundSize = 'contain';
                writing.style.display = 'block';
                avatar.appendChild(writing);
            } else {
                writing.style.display = 'block';
            }
        } else {
            if (writing) writing.style.display = 'none';
        }
    };

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    // ========== HANDLE SEND MESSAGE MIT SIT BEFEHL ==========
    const handleSendMessage = () => {
        const message = inputMessage.trim();
        if (!message) return;
        
        // ========== SIT BEFEHL ==========
    if (message === ':sit' || message === '/sit') {
        console.log('🪑 Sende Sit-Befehl an Server');
        // Sende als normale Chat-Nachricht, der Server erkennt den Befehl
        const chatMsg = MessageBuilder.chat(message, bubbleStyle, false);
        WebSocketService.sendMessage(chatMsg.packetId, chatMsg.data);
        setInputMessage('');
        return;
    }
    
    // ========== STAND BEFEHL ==========
    if (message === ':stand' || message === '/stand') {
        console.log('🚶 Sende Stand-Befehl an Server');
        const chatMsg = MessageBuilder.chat(message, bubbleStyle, false);
        WebSocketService.sendMessage(chatMsg.packetId, chatMsg.data);
        setInputMessage('');
        return;
    }
        
        // Normale Chat-Nachricht
        const chatMsg = MessageBuilder.chat(message, bubbleStyle, false);
        WebSocketService.sendMessage(chatMsg.packetId, chatMsg.data);
        
        setInputMessage('');
        setIsTyping(false);
        
        const stopTypingMsg = MessageBuilder.stopTyping();
        WebSocketService.sendMessage(stopTypingMsg.packetId, stopTypingMsg.data);
        
        const ownAvatar = document.querySelector(`.avatar[data-uid="${user?.username}"]`);
        if (ownAvatar) {
            const writing = ownAvatar.querySelector('.writing');
            if (writing) writing.style.display = 'none';
        }
    };

    const handleShout = () => {
        const message = inputMessage.trim();
        if (!message) return;
        
        const shoutMsg = MessageBuilder.shout(message);
        WebSocketService.sendMessage(shoutMsg.packetId, shoutMsg.data);
        
        setInputMessage('');
        setIsTyping(false);
        
        const stopTypingMsg = MessageBuilder.stopTyping();
        WebSocketService.sendMessage(stopTypingMsg.packetId, stopTypingMsg.data);
        
        const ownAvatar = document.querySelector(`.avatar[data-uid="${user?.username}"]`);
        if (ownAvatar) {
            const writing = ownAvatar.querySelector('.writing');
            if (writing) writing.style.display = 'none';
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (e.ctrlKey) {
                handleShout();
            } else {
                handleSendMessage();
            }
        }
    };

    const handleTyping = () => {
        if (!isTyping && inputMessage.length > 0) {
            setIsTyping(true);
            const typingMsg = MessageBuilder.startTyping();
            WebSocketService.sendMessage(typingMsg.packetId, typingMsg.data);
            
            const ownAvatar = document.querySelector(`.avatar[data-uid="${user?.username}"]`);
            if (ownAvatar) {
                let writing = ownAvatar.querySelector('.writing');
                if (!writing) {
                    writing = document.createElement('div');
                    writing.className = 'writing';
                    writing.style.position = 'absolute';
                    writing.style.top = '18px';
                    writing.style.right = '-8px';
                    writing.style.width = '40px';
                    writing.style.height = '18px';
                    writing.style.backgroundImage = 'url(/assets/images/writings.png)';
                    writing.style.backgroundRepeat = 'no-repeat';
                    writing.style.backgroundSize = 'contain';
                    writing.style.display = 'block';
                    ownAvatar.appendChild(writing);
                } else {
                    writing.style.display = 'block';
                }
            }
        } else if (isTyping && inputMessage.length === 0) {
            setIsTyping(false);
            const stopTypingMsg = MessageBuilder.stopTyping();
            WebSocketService.sendMessage(stopTypingMsg.packetId, stopTypingMsg.data);
            
            const ownAvatar = document.querySelector(`.avatar[data-uid="${user?.username}"]`);
            if (ownAvatar) {
                const writing = ownAvatar.querySelector('.writing');
                if (writing) writing.style.display = 'none';
            }
        }
        
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            if (isTyping && inputMessage.length === 0) {
                setIsTyping(false);
                const stopTypingMsg = MessageBuilder.stopTyping();
                WebSocketService.sendMessage(stopTypingMsg.packetId, stopTypingMsg.data);
                
                const ownAvatar = document.querySelector(`.avatar[data-uid="${user?.username}"]`);
                if (ownAvatar) {
                    const writing = ownAvatar.querySelector('.writing');
                    if (writing) writing.style.display = 'none';
                }
            }
        }, 3000);
    };

    const escapeHtml = (text) => {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    };

    return (
        <>
            {/* Chat Container für Bubbles */}
            <div id="chatContainer" style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                overflow: 'visible',
                pointerEvents: 'none',
                zIndex: 50000000
            }} />
            
            {/* Chat Input Area */}
            <div className="chat" id="writeChat" style={{
                position: 'fixed',
                bottom: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(0,0,0,0.7)',
                borderRadius: '10px',
                padding: '10px',
                display: 'flex',
                zIndex: 1000000,
                backdropFilter: 'blur(5px)',
                minWidth: '300px'
            }}>
                {/* Bubble Style Selector */}
                <div className="chatBubbleStyleSelect" style={{
                    display: showStyleSelect ? 'block' : 'none',
                    position: 'absolute',
                    bottom: '60px',
                    left: '0',
                    width: '100px',
                    padding: '5px',
                    background: '#17181a',
                    borderRadius: '7px',
                    border: '#2a2c2d solid 2px',
                    boxShadow: 'inset 1px 1px 1px #00000057, 0px 0px 4px #0000005e',
                    zIndex: 1000001
                }}>
                    <div 
                        className="chatBubblePreview main" 
                        onClick={() => {
                            setBubbleStyle('main');
                            setShowStyleSelect(false);
                        }}
                        style={{
                            height: '40px',
                            backgroundImage: 'url(/assets/images/bubbles/main/preview.png)',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat',
                            cursor: 'pointer'
                        }}
                    />
                    <div 
                        className="chatBubblePreview orange" 
                        onClick={() => {
                            setBubbleStyle('orange');
                            setShowStyleSelect(false);
                        }}
                        style={{
                            height: '40px',
                            backgroundImage: 'url(/assets/images/bubbles/orange/preview.png)',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat',
                            cursor: 'pointer'
                        }}
                    />
                    <div 
                        className="chatBubblePreview blue" 
                        onClick={() => {
                            setBubbleStyle('blue');
                            setShowStyleSelect(false);
                        }}
                        style={{
                            height: '40px',
                            backgroundImage: 'url(/assets/images/bubbles/blue/preview.png)',
                            backgroundPosition: 'center',
                            backgroundRepeat: 'no-repeat',
                            cursor: 'pointer'
                        }}
                    />
                </div>
                
                {/* Bubble Style Button */}
                <div 
                    className="chatBubbleStyle" 
                    onClick={() => setShowStyleSelect(!showStyleSelect)}
                    style={{
                        backgroundColor: bubbleStyle === 'main' ? '#a0a0a0' : bubbleStyle === 'orange' ? '#DFAD10' : '#5DCCFF',
                        width: '60px',
                        height: '35px',
                        borderTopLeftRadius: '5px',
                        borderBottomLeftRadius: '5px',
                        cursor: 'pointer',
                        backgroundImage: 'url(/assets/images/a_chat.png)',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                        float: 'left'
                    }}
                />
                
                {/* Chat Input */}
                <input
                    type="text"
                    className="chatTextbox"
                    placeholder="Schreibe etwas... (Strg+Enter = Shout) | :sit = Hinsetzen"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onInput={handleTyping}
                    style={{
                        flex: 1,
                        padding: '8px 12px',
                        border: 'none',
                        borderRadius: '0px 5px 5px 0px',
                        background: '#eeeeee',
                        fontSize: '12px',
                        fontFamily: 'Open Sans',
                        fontWeight: 600,
                        outline: 'none',
                        width: '250px'
                    }}
                />
                
                {/* Send Button */}
                <div 
                    className="chatButton" 
                    onClick={handleSendMessage}
                    style={{
                        width: '30px',
                        height: '35px',
                        marginLeft: '10px',
                        background: '#1d1c17',
                        borderRadius: '5px',
                        cursor: 'pointer',
                        backgroundImage: 'url(/assets/images/send.png)',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat'
                    }}
                />
            </div>
        </>
    );
};

export default Chat;