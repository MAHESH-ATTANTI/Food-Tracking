document.addEventListener('DOMContentLoaded', () => {
    const socket = io.connect('http://localhost:5000');
    const chatToggle = document.getElementById('chatbotToggle');
    const chatWindow = document.getElementById('chatWindow');
    const closeChat = document.getElementById('closeChat');
    const chatMessages = document.getElementById('chatMessages');
    const chatInput = document.getElementById('chatInput');
    const sendMessage = document.getElementById('sendMessage');
    const orderId = 'FT-8527'; // Match with your order ID

    chatToggle.addEventListener('click', () => {
        chatWindow.style.display = chatWindow.style.display === 'none' ? 'flex' : 'none';
        if (chatWindow.style.display === 'flex') loadChatHistory();
    });

    closeChat.addEventListener('click', () => {
        chatWindow.style.display = 'none';
    });

    sendMessage.addEventListener('click', sendChatMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendChatMessage();
    });

    function sendChatMessage() {
        const message = chatInput.value.trim();
        if (message) {
            console.log(`Sending message for ${orderId}: ${message}`);
            fetch(`/api/chat/${orderId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sender: 'user', message: message })
            })
            .then(response => {
                if (!response.ok) throw new Error(`Server returned ${response.status}`);
                return response.json();
            })
            .then(data => {
                if (data.success) {
                    console.log('Message sent successfully:', data);
                    loadChatHistory(); // Reload to show bot response
                } else {
                    console.error('Server error:', data.error);
                    alert(`Failed to send message: ${data.error || 'Unknown error'}`);
                }
            })
            .catch(error => {
                console.error('Fetch error:', error);
                alert(`Error sending message: ${error.message}. Check server status.`);
            });
            chatInput.value = '';
        }
    }

    function loadChatHistory() {
        fetch(`/api/chat/${orderId}`)
            .then(response => {
                if (!response.ok) throw new Error(`Server returned ${response.status}`);
                return response.json();
            })
            .then(data => {
                chatMessages.innerHTML = data.messages.map(msg => `
                    <div class="${msg.sender}-message message">
                        ${msg.message}
                        <div class="message-time">${new Date(msg.timestamp).toLocaleTimeString()}</div>
                    </div>
                `).join('');
                chatMessages.scrollTop = chatMessages.scrollHeight;
            })
            .catch(error => {
                console.error('History fetch error:', error);
                chatMessages.innerHTML = '<div class="bot-message message">Error loading chat history. Check server status.</div>';
                chatMessages.scrollTop = chatMessages.scrollHeight;
            });
    }

    socket.on(`chat_message_${orderId}`, (msg) => {
        console.log(`Received message for ${orderId}:`, msg);
        chatMessages.innerHTML += `
            <div class="${msg.sender}-message message">
                ${msg.message}
                <div class="message-time">${new Date(msg.timestamp).toLocaleTimeString()}</div>
            </div>
        `;
        chatMessages.scrollTop = chatMessages.scrollHeight;
    });

    socket.on('connect', () => console.log('Socket.IO connected'));
    socket.on('disconnect', () => console.log('Socket.IO disconnected'));
    socket.on('connect_error', (error) => {
        console.error('Socket.IO connection error:', error);
        alert('Socket.IO connection failed. Check server status.');
    });

    // Initial greeting with delay
    setTimeout(() => {
        fetch(`/api/chat/${orderId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sender: 'bot', message: 'Hey! How can I assist you today?' })
        })
        .then(response => {
            if (!response.ok) throw new Error(`Server returned ${response.status}`);
            return response.json();
        })
        .then(data => {
            console.log('Initial greeting response:', data);
            loadChatHistory(); // Update UI with greeting
        })
        .catch(error => {
            console.error('Initial greeting error:', error);
            alert(`Failed to send initial greeting: ${error.message}. Check server status.`);
        });
    }, 1000); // Delay by 1 second
});