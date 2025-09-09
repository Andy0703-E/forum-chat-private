const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const app = express();
const server = http.createServer(app);

// Konfigurasi Socket.IO untuk Render
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  },
  maxHttpBufferSize: 10 * 1024 * 1024 // 10MB
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Track connected users
const connectedUsers = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    
    // Handle new user
    socket.on('new-user', (username) => {
        if (!username) return;
        
        // Store user information
        connectedUsers.set(socket.id, {
            id: socket.id,
            username: username,
            isTyping: false
        });
        
        // Set username on socket
        socket.username = username;
        
        // Notify all clients
        io.emit('user-connected', username);
        io.emit('user-count', connectedUsers.size);
        
        // Confirm login to client
        socket.emit('login-success');
    });
    
    // Handle chat messages
    socket.on('chat-message', (data) => {
        if (!data.message || !socket.username) return;
        
        io.emit('chat-message', {
            username: socket.username,
            message: data.message,
            timestamp: new Date().toISOString()
        });
    });
    
    // Handle image messages
    socket.on('chat-image', (data) => {
        console.log('Menerima gambar dari:', socket.username);
        
        if (!data.image || !socket.username) {
            console.log('Data gambar tidak lengkap');
            return;
        }
        
        try {
            io.emit('chat-message', {
                username: socket.username,
                image: data.image,
                filename: data.filename || 'Image',
                timestamp: new Date().toISOString()
            });
            console.log('Gambar berhasil dikirim ke semua klien');
        } catch (error) {
            console.error('Error saat mengirim gambar:', error);
        }
    });
    
    // Handle typing indicators
    socket.on('typing', () => {
        if (!socket.username) return;
        
        const user = connectedUsers.get(socket.id);
        if (user && !user.isTyping) {
            user.isTyping = true;
            socket.broadcast.emit('typing', socket.username);
        }
    });
    
    socket.on('stop-typing', () => {
        if (!socket.username) return;
        
        const user = connectedUsers.get(socket.id);
        if (user && user.isTyping) {
            user.isTyping = false;
            socket.broadcast.emit('stop-typing');
        }
    });
    
    // Handle disconnection
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        
        if (socket.username) {
            connectedUsers.delete(socket.id);
            io.emit('user-disconnected', socket.username);
            io.emit('user-count', connectedUsers.size);
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});