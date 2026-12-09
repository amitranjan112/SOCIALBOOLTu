const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const multer = require('multer');
const bcrypt = require('bcryptjs');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());

// ==========================================
// MONGODB ONLINE DATABASE CONNECTION
// ==========================================
const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://amitranjan6768_db_user:Amit1234@amitranjan112.17cyj3n.mongodb.net/connectsphere?retryWrites=true&w=majority';

mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB Online Database Connected!'))
    .catch(err => console.error('MongoDB Connection Error:', err));

// Database Schemas (Tables)
const userSchema = new mongoose.Schema({
    username: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    bio: { type: String, default: 'New User' },
    role: { type: String, default: 'user' }
});

const postSchema = new mongoose.Schema({
    username: String,
    caption: String,
    image: String,
    created_at: { type: Date, default: Date.now }
});

const messageSchema = new mongoose.Schema({
    sender: String,
    text: String,
    created_at: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Post = mongoose.model('Post', postSchema);
const Message = mongoose.model('Message', messageSchema);

// Photo Upload Configuration
const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }
});

// ==========================================
// 1. FRONTEND (HTML + CSS + JS COMBINED)
// ==========================================
const frontendHTML = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ConnectSphere - Social, Chat & Video</title>
    <style>
        * { box-sizing: border-box; font-family: system-ui, sans-serif; }
        body { background: #f0f2f5; margin: 0; padding: 20px; color: #1c1e21; }
        .hidden { display: none !important; }
        .card { background: #fff; padding: 20px; border-radius: 10px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); margin-bottom: 20px; }
        #auth-container { max-width: 400px; margin: 60px auto; text-align: center; }
        .tabs { display: flex; gap: 10px; margin-bottom: 15px; }
        .tabs button { flex: 1; background: #e4e6eb; color: #000; }
        .tabs button.active { background: #1877f2; color: #fff; }
        input { width: 100%; padding: 10px; margin: 8px 0; border: 1px solid #ddd; border-radius: 6px; }
        button { width: 100%; padding: 10px; background: #1877f2; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: bold; }
        button:hover { opacity: 0.9; }
        button.secondary { background: #65676b; }
        button.danger { background: #e41e3f; }
        .error { color: red; font-size: 14px; }

        header { display: flex; justify-content: space-between; align-items: center; background: #fff; padding: 15px 20px; border-radius: 10px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
        header button { width: auto; padding: 8px 16px; }
        .badge { background: #e41e3f; color: #fff; padding: 2px 6px; border-radius: 4px; font-size: 12px; }

        .grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; }
        @media (max-width: 768px) { .grid { grid-template-columns: 1fr; } }

        .post-card img { width: 100%; border-radius: 8px; margin-top: 10px; max-height: 400px; object-fit: cover; }
        .video-box { display: flex; gap: 10px; background: #000; padding: 10px; border-radius: 8px; margin-bottom: 10px; }
        video { width: 50%; border-radius: 6px; background: #222; min-height: 140px; }
        .btn-group { display: flex; gap: 10px; }

        .chat-box { height: 250px; overflow-y: auto; border: 1px solid #ddd; padding: 10px; border-radius: 6px; margin-bottom: 10px; background: #fafafa; }
        .chat-input { display: flex; gap: 8px; }
        .chat-input button { width: auto; padding: 0 20px; }
        .msg { margin-bottom: 8px; padding: 6px 10px; background: #e4e6eb; border-radius: 6px; }

        .modal { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 999; }
        .modal-content { background: #fff; padding: 25px; border-radius: 10px; width: 320px; display: flex; flex-direction: column; gap: 10px; }
    </style>
</head>
<body>

    <!-- AUTH SECTION (Login & Create Profile) -->
    <div id="auth-container" class="card">
        <h2>ConnectSphere</h2>
        <div class="tabs">
            <button onclick="toggleAuth('login')" id="tab-login" class="active">Login</button>
            <button onclick="toggleAuth('register')" id="tab-register">Create Profile</button>
        </div>

        <form id="login-form">
            <input type="text" id="login-user" placeholder="Username" required>
            <input type="password" id="login-pass" placeholder="Password" required>
            <button type="submit">Login</button>
        </form>

        <form id="register-form" class="hidden">
            <input type="text" id="reg-user" placeholder="Choose Username" required>
            <input type="password" id="reg-pass" placeholder="Create Password" required>
            <input type="text" id="reg-bio" placeholder="Short Bio (e.g. Student, Coder)">
            <button type="submit">Create Profile</button>
        </form>
        <p id="auth-error" class="error"></p>
    </div>

    <!-- HIDDEN DEVELOPER LOGIN MODAL (Press Ctrl + Shift + D to open) -->
    <div id="dev-modal" class="modal hidden">
        <div class="modal-content">
            <h3>Developer Root Access</h3>
            <input type="password" id="dev-key" placeholder="Enter Secret Key">
            <button onclick="devLogin()">Access System</button>
            <button onclick="closeDevModal()" class="secondary">Close</button>
        </div>
    </div>

    <!-- MAIN APP DASHBOARD -->
    <div id="app-container" class="hidden">
        <header>
            <div>
                <strong id="display-user"></strong> <span id="dev-badge" class="badge hidden">DEV</span>
                <small id="display-bio"></small>
            </div>
            <button onclick="logout()" class="secondary">Logout</button>
        </header>

        <!-- DEVELOPER CONTROL PANEL (Visible only to Developer) -->
        <div id="dev-panel" class="card hidden">
            <h3>Developer Control Panel</h3>
            <button onclick="loadAllUsers()">View All Registered Users</button>
            <div id="dev-users-list"></div>
        </div>

        <div class="grid">
            <!-- LEFT: PHOTO POSTING & FEED -->
            <div class="section">
                <div class="card">
                    <h3>Post a Photo</h3>
                    <form id="post-form">
                        <input type="file" id="post-photo" accept="image/*" required>
                        <input type="text" id="post-caption" placeholder="Write a caption..." required>
                        <button type="submit">Upload Post</button>
                    </form>
                </div>
                <div id="feed"></div>
            </div>

            <!-- RIGHT: REAL-TIME VIDEO CALL & CHAT -->
            <div class="section">
                <div class="card">
                    <h3>Real-Time Video Call</h3>
                    <div class="video-box">
                        <video id="localVideo" autoplay muted playsinline></video>
                        <video id="remoteVideo" autoplay playsinline></video>
                    </div>
                    <div class="btn-group">
                        <button onclick="startCall()">Start Video Call</button>
                        <button onclick="endCall()" class="danger">End Call</button>
                    </div>
                </div>

                <div class="card">
                    <h3>Live Global Chat</h3>
                    <div id="chat-box" class="chat-box"></div>
                    <form id="chat-form" class="chat-input">
                        <input type="text" id="chat-msg" placeholder="Type a message..." required>
                        <button type="submit">Send</button>
                    </form>
                </div>
            </div>
        </div>
    </div>

    <script src="/socket.io/socket.io.js"></script>
    <script>
        const socket = io();
        let currentUser = null;
        let peerConnection = null;
        let localStream = null;
        const servers = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

        // HIDDEN DEVELOPER SHORTCUT (Ctrl + Shift + D)
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
                document.getElementById('dev-modal').classList.remove('hidden');
            }
        });

        function closeDevModal() {
            document.getElementById('dev-modal').classList.add('hidden');
        }

        async function devLogin() {
            const secretKey = document.getElementById('dev-key').value;
            const res = await fetch('/api/dev-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ secretKey })
            });
            const data = await res.json();
            if (data.success) {
                closeDevModal();
                enterApp(data);
            } else {
                alert(data.error);
            }
        }

        // AUTH LOGIC
        function toggleAuth(type) {
            document.getElementById('login-form').classList.toggle('hidden', type !== 'login');
            document.getElementById('register-form').classList.toggle('hidden', type !== 'register');
            document.getElementById('tab-login').classList.toggle('active', type === 'login');
            document.getElementById('tab-register').classList.toggle('active', type === 'register');
        }

        document.getElementById('register-form').onsubmit = async (e) => {
            e.preventDefault();
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: document.getElementById('reg-user').value,
                    password: document.getElementById('reg-pass').value,
                    bio: document.getElementById('reg-bio').value
                })
            });
            const data = await res.json();
            if (data.success) enterApp(data);
            else document.getElementById('auth-error').innerText = data.error;
        };

        document.getElementById('login-form').onsubmit = async (e) => {
            e.preventDefault();
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    username: document.getElementById('login-user').value,
                    password: document.getElementById('login-pass').value
                })
            });
            const data = await res.json();
            if (data.success) enterApp(data);
            else document.getElementById('auth-error').innerText = data.error;
        };

        function enterApp(user) {
            currentUser = user;
            document.getElementById('auth-container').classList.add('hidden');
            document.getElementById('app-container').classList.remove('hidden');
            document.getElementById('display-user').innerText = user.username;
            document.getElementById('display-bio').innerText = '(' + user.bio + ')';

            if (user.role === 'developer') {
                document.getElementById('dev-badge').classList.remove('hidden');
                document.getElementById('dev-panel').classList.remove('hidden');
            }
            loadPosts();
        }

        function logout() {
            location.reload();
        }

        // PHOTO POSTING & FEED
        document.getElementById('post-form').onsubmit = async (e) => {
            e.preventDefault();
            const formData = new FormData();
            formData.append('username', currentUser.username);
            formData.append('caption', document.getElementById('post-caption').value);
            formData.append('photo', document.getElementById('post-photo').files[0]);

            await fetch('/api/posts', { method: 'POST', body: formData });
            document.getElementById('post-form').reset();
        };

        async function loadPosts() {
            const res = await fetch('/api/posts');
            const posts = await res.json();
            document.getElementById('feed').innerHTML = '';
            posts.forEach(renderPost);
        }

        function renderPost(post) {
            const div = document.createElement('div');
            div.className = 'card post-card';
            div.id = 'post-' + post._id;
            const delBtn = currentUser && currentUser.role === 'developer' 
                ? '<button onclick="deletePost(\\'' + post._id + '\\')" class="danger" style="width:auto;float:right;padding:4px 8px;">Delete</button>' 
                : '';
            div.innerHTML = delBtn + '<strong>@' + post.username + '</strong><p>' + post.caption + '</p><img src="' + post.image + '">';
            document.getElementById('feed').prepend(div);
        }

        socket.on('new_post', renderPost);
        socket.on('delete_post', (id) => {
            const el = document.getElementById('post-' + id);
            if (el) el.remove();
        });

        async function deletePost(id) {
            await fetch('/api/posts/' + id, { method: 'DELETE' });
        }

        async function loadAllUsers() {
            const res = await fetch('/api/dev/users');
            const users = await res.json();
            document.getElementById('dev-users-list').innerHTML = users
                .map(u => '<p>• <b>' + u.username + '</b> (' + u.role + ') - ' + u.bio + '</p>').join('');
        }

        // REAL-TIME CHAT
        document.getElementById('chat-form').onsubmit = (e) => {
            e.preventDefault();
            const input = document.getElementById('chat-msg');
            socket.emit('send_message', { sender: currentUser.username, text: input.value });
            input.value = '';
        };

        socket.on('chat_history', (msgs) => {
            const box = document.getElementById('chat-box');
            box.innerHTML = '';
            msgs.forEach(appendMsg);
        });

        socket.on('receive_message', appendMsg);

        function appendMsg(m) {
            const box = document.getElementById('chat-box');
            box.innerHTML += '<div class="msg"><strong>' + m.sender + ':</strong> ' + m.text + '</div>';
            box.scrollTop = box.scrollHeight;
        }

        // REAL-TIME VIDEO CALL (WEBRTC)
        async function initMedia() {
            localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            document.getElementById('localVideo').srcObject = localStream;
            peerConnection = new RTCPeerConnection(servers);

            localStream.getTracks().forEach(track => peerConnection.addTrack(track, localStream));

            peerConnection.ontrack = (e) => {
                document.getElementById('remoteVideo').srcObject = e.streams[0];
            };

            peerConnection.onicecandidate = (e) => {
                if (e.candidate) socket.emit('webrtc_ice', e.candidate);
            };
        }

        async function startCall() {
            await initMedia();
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            socket.emit('webrtc_offer', offer);
        }

        socket.on('webrtc_offer', async (offer) => {
            if (!currentUser) return;
            if (confirm('Incoming Video Call! Accept karein?')) {
                await initMedia();
                await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
                const answer = await peerConnection.createAnswer();
                await peerConnection.setLocalDescription(answer);
                socket.emit('webrtc_answer', answer);
            }
        });

        socket.on('webrtc_answer', async (answer) => {
            await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
        });

        socket.on('webrtc_ice', async (candidate) => {
            if (peerConnection) await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        });

        function endCall() {
            if (peerConnection) peerConnection.close();
            if (localStream) localStream.getTracks().forEach(t => t.stop());
            document.getElementById('localVideo').srcObject = null;
            document.getElementById('remoteVideo').srcObject = null;
            socket.emit('end_call');
        }
        socket.on('end_call', () => {
            if (peerConnection) peerConnection.close();
            document.getElementById('remoteVideo').srcObject = null;
        });
    </script>
</body>
</html>`;

// Serve Frontend on Root URL
app.get('/', (req, res) => {
    res.send(frontendHTML);
});

// ==========================================
// 2. BACKEND API ROUTES (MONGODB)
// ==========================================

// Create Profile
app.post('/api/register', async (req, res) => {
    try {
        const { username, password, bio } = req.body;
        const hashed = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            username,
            password: hashed,
            bio: bio || 'New User',
            role: 'user'
        });
        res.json({ success: true, username: newUser.username, bio: newUser.bio, role: newUser.role });
    } catch (err) {
        res.status(400).json({ error: 'Username pehle se maujood hai ya koi error aaya!' });
    }
});

// User Login
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Galat username ya password!' });
        }
        res.json({ success: true, username: user.username, bio: user.bio, role: user.role });
    } catch (err) {
        res.status(500).json({ error: 'Login failed!' });
    }
});

// Hidden Developer Login (Shortcut: Ctrl + Shift + D | Key: DEV_MASTER_2026)
app.post('/api/dev-login', (req, res) => {
    const { secretKey } = req.body;
    if (secretKey === 'DEV_MASTER_2026') {
        res.json({ success: true, username: 'Developer_Admin', bio: 'System Root Access', role: 'developer' });
    } else {
        res.status(403).json({ error: 'Invalid Developer Key!' });
    }
});

// Upload Photo Post
app.post('/api/posts', upload.single('photo'), async (req, res) => {
    try {
        const { username, caption } = req.body;
        if (!req.file) return res.status(400).json({ error: 'Photo zaroori hai!' });

        const base64Image = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;

        const newPost = await Post.create({
            username,
            caption,
            image: base64Image
        });

        io.emit('new_post', newPost);
        res.json(newPost);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get All Posts
app.get('/api/posts', async (req, res) => {
    try {
        const posts = await Post.find().sort({ _id: 1 });
        res.json(posts || []);
    } catch (err) {
        res.json([]);
    }
});

// Developer Only: Delete Any Post
app.delete('/api/posts/:id', async (req, res) => {
    try {
        await Post.findByIdAndDelete(req.params.id);
        io.emit('delete_post', req.params.id);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Developer Only: View All Users
app.get('/api/dev/users', async (req, res) => {
    try {
        const users = await User.find({}, 'username bio role');
        res.json(users || []);
    } catch (err) {
        res.json([]);
    }
});

// ==========================================
// 3. SOCKET.IO (REAL-TIME CHAT & VIDEO CALL)
// ==========================================
io.on('connection', async (socket) => {
    try {
        const messages = await Message.find().sort({ _id: 1 }).limit(50);
        socket.emit('chat_history', messages || []);
    } catch (err) {
        socket.emit('chat_history', []);
    }

    socket.on('send_message', async (data) => {
        try {
            await Message.create({ sender: data.sender, text: data.text });
            io.emit('receive_message', data);
        } catch (err) {
            console.error(err);
        }
    });

    socket.on('webrtc_offer', (data) => socket.broadcast.emit('webrtc_offer', data));
    socket.on('webrtc_answer', (data) => socket.broadcast.emit('webrtc_answer', data));
    socket.on('webrtc_ice', (data) => socket.broadcast.emit('webrtc_ice', data));
    socket.on('end_call', () => socket.broadcast.emit('end_call'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server chal raha hai port ${PORT} par`);
});
