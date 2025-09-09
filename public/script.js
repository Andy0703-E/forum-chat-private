// DOM Elements
const loginContainer = document.getElementById('login-container');
const chatContainer = document.querySelector('.chat-container');
const usernameInput = document.getElementById('username-input');
const loginButton = document.getElementById('login-button');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const messageContainer = document.getElementById('message-container');
const emojiBtn = document.getElementById('emoji-btn');
const emojiPicker = document.getElementById('emoji-picker');
const closeEmoji = document.getElementById('close-emoji');
const emojiList = document.querySelector('.emoji-list');
const attachBtn = document.getElementById('attach-btn');
const fileInput = document.getElementById('file-input');
const typingIndicator = document.getElementById('typing-indicator');
const userCount = document.getElementById('user-count');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const imageModal = document.getElementById('image-modal');

// Socket connection dengan konfigurasi untuk Render
const socket = io({
  transports: ['websocket', 'polling'],
  upgrade: false,
  rememberUpgrade: false
});

// Handle connection error
socket.on('connect_error', (error) => {
    console.error('Connection error:', error);
    alert('Koneksi ke server gagal. Silakan coba lagi nanti.');
});

// Theme toggle
themeToggleBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    themeToggleBtn.innerHTML = newTheme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    localStorage.setItem('theme', newTheme);
});

// Load saved theme
const savedTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
themeToggleBtn.innerHTML = savedTheme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';

// Emoji list
const emojis = ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾'];

// Populate emoji picker
emojis.forEach(emoji => {
    const emojiItem = document.createElement('div');
    emojiItem.className = 'emoji-item';
    emojiItem.textContent = emoji;
    emojiItem.addEventListener('click', () => {
        messageInput.value += emoji;
        emojiPicker.style.display = 'none';
        messageInput.focus();
    });
    emojiList.appendChild(emojiItem);
});

// Emoji picker toggle
emojiBtn.addEventListener('click', () => {
    emojiPicker.style.display = emojiPicker.style.display === 'flex' ? 'none' : 'flex';
});

closeEmoji.addEventListener('click', () => {
    emojiPicker.style.display = 'none';
});

// File attachment
attachBtn.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        console.log('File dipilih:', file.name, 'Ukuran:', file.size, 'bytes');
        
        // Check if file is an image
        if (!file.type.startsWith('image/')) {
            alert('Silakan pilih file gambar.');
            return;
        }
        
        // Check file size (limit to 5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('Ukuran gambar terlalu besar. Maksimal 5MB.');
            return;
        }
        
        console.log('Membaca file:', file.name);
        
        const reader = new FileReader();
        reader.onload = (event) => {
            console.log('File berhasil dibaca, ukuran data:', event.target.result.length);
            
            try {
                socket.emit('chat-image', {
                    image: event.target.result,
                    filename: file.name
                });
                console.log('Gambar berhasil dikirim ke server');
            } catch (error) {
                console.error('Error saat mengirim gambar:', error);
                alert('Terjadi kesalahan saat mengirim gambar.');
            }
        };
        
        reader.onerror = (error) => {
            console.error('Error reading file:', error);
            alert('Terjadi kesalahan saat membaca file.');
        };
        
        reader.readAsDataURL(file);
        fileInput.value = '';
    }
});

// Image modal
imageModal.addEventListener('click', () => {
    imageModal.style.display = 'none';
    imageModal.querySelector('img').src = '';
});

// Login functionality
loginButton.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (username) {
        socket.emit('new-user', username);
        loginContainer.style.display = 'none';
        chatContainer.style.display = 'flex';
    }
});

usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        loginButton.click();
    }
});

// Typing indicator
let typingTimer;
messageInput.addEventListener('input', () => {
    socket.emit('typing');
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
        socket.emit('stop-typing');
    }, 1000);
});

// Send message
function sendMessage() {
    const message = messageInput.value.trim();
    if (message) {
        socket.emit('chat-message', { message });
        messageInput.value = '';
        socket.emit('stop-typing');
    }
}

sendButton.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// Format timestamp
function formatTime(dateString) {
    const date = new Date(dateString);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
}

// Play notification sound
function playNotificationSound() {
    const audio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAA');
    audio.play().catch(e => console.log('Audio play failed:', e));
}

// Receive messages
socket.on('chat-message', (data) => {
    console.log('Menerima pesan:', data);
    
    const messageElement = document.createElement('div');
    messageElement.classList.add('message');
    
    // Check if message is from current user
    const isCurrentUser = data.username === usernameInput.value;
    messageElement.classList.add(isCurrentUser ? 'sent' : 'received');
    
    let messageContent;
    if (data.image) {
        messageContent = `<img src="${data.image}" alt="${data.filename || 'Image'}" class="message-image">`;
        console.log('Menampilkan gambar dengan ukuran data:', data.image.length);
    } else {
        messageContent = `<div>${data.message}</div>`;
    }
    
    messageElement.innerHTML = `
        <div class="message-info">
            <span><strong>${data.username}</strong></span>
            <span>${formatTime(data.timestamp)}</span>
        </div>
        ${messageContent}
    `;
    
    messageContainer.appendChild(messageElement);
    messageContainer.scrollTop = messageContainer.scrollHeight;
    
    // Play notification sound for received messages
    if (!isCurrentUser) {
        playNotificationSound();
    }
    
    // Add click event to image
    if (data.image) {
        const img = messageElement.querySelector('.message-image');
        img.addEventListener('click', () => {
            imageModal.querySelector('img').src = data.image;
            imageModal.style.display = 'flex';
        });
    }
});

// User connection notifications
socket.on('user-connected', (username) => {
    const notification = document.createElement('div');
    notification.classList.add('system-message');
    notification.textContent = `${username} bergabung dalam chat`;
    messageContainer.appendChild(notification);
    messageContainer.scrollTop = messageContainer.scrollHeight;
    playNotificationSound();
});

socket.on('user-disconnected', (username) => {
    const notification = document.createElement('div');
    notification.classList.add('system-message');
    notification.textContent = `${username} meninggalkan chat`;
    messageContainer.appendChild(notification);
    messageContainer.scrollTop = messageContainer.scrollHeight();
});

// Update user count
socket.on('user-count', (count) => {
    userCount.textContent = count;
});

// Typing indicator
socket.on('typing', (username) => {
    if (username !== usernameInput.value) {
        typingIndicator.style.display = 'block';
        document.getElementById('typing-text').textContent = `${username} sedang mengetik...`;
    }
});

socket.on('stop-typing', () => {
    typingIndicator.style.display = 'none';
});

// Focus on message input after login
socket.on('login-success', () => {
    messageInput.focus();
});

// Close emoji picker when clicking outside
document.addEventListener('click', (e) => {
    if (!emojiPicker.contains(e.target) && !emojiBtn.contains(e.target)) {
        emojiPicker.style.display = 'none';
    }
});