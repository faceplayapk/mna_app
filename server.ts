import express from "express";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";
import multer from "multer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";

const JWT_SECRET = process.env.JWT_SECRET || "mna-secret-key-786";
const PORT = 3000;

// Database Mocking
const isServerless = !!(process.env.VERCEL || process.env.NETLIFY || process.env.LAMBDA_TASK_ROOT);
const DB_PATH = isServerless ? "/tmp/db" : path.join(process.cwd(), "db");
const UPLOADS_PATH = isServerless ? "/tmp/uploads" : path.join(process.cwd(), "uploads");

if (!fs.existsSync(DB_PATH)) fs.mkdirSync(DB_PATH);
if (!fs.existsSync(UPLOADS_PATH)) fs.mkdirSync(UPLOADS_PATH);

const USERS_FILE = path.join(DB_PATH, "users.json");
const MESSAGES_FILE = path.join(DB_PATH, "messages.json");
const STATUS_FILE = path.join(DB_PATH, "status.json");

const loadJson = (file: string, defaultData: any) => {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(defaultData));
    return defaultData;
  }
  return JSON.parse(fs.readFileSync(file, "utf-8"));
};

const saveJson = (file: string, data: any) => {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
};

let users = loadJson(USERS_FILE, []);
let messages = loadJson(MESSAGES_FILE, []);
let statusUpdates = loadJson(STATUS_FILE, []);

// Constants for tracking
const clients = new Map<string, WebSocket>();

// Seed default admin
if (!users.find((u: any) => u.username === "MNA")) {
  const hashedPassword = bcrypt.hashSync("786_N@sir", 10);
  users.push({
    id: uuidv4(),
    chatId: "MNA-ADMIN",
    username: "MNA",
    password: hashedPassword,
    isAdmin: true,
    avatar: null,
    isBlocked: false,
    friends: [],
    createdAt: new Date().toISOString(),
  });
  saveJson(USERS_FILE, users);
} else {
  // Ensure existing admin also has friends array and other fields
  let updated = false;
  users = users.map((u: any) => {
    if (!u.friends) { u.friends = []; updated = true; }
    if (u.isBlocked === undefined) { u.isBlocked = false; updated = true; }
    if (!u.blockedFriends) { u.blockedFriends = []; updated = true; }
    return u;
  });
  if (updated) saveJson(USERS_FILE, users);
}

export const app = express();
const server = createServer(app);
let wss: WebSocketServer | null = null;
if (!isServerless) {
  wss = new WebSocketServer({ server });
}

app.use(express.json());
app.use("/uploads", express.static(UPLOADS_PATH));

// Multer config
const storage = multer.diskStorage({
  destination: UPLOADS_PATH,
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({ storage });

// JWT Middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: "Forbidden" });
    req.user = user;
    next();
  });
};

// API Routes
app.post("/api/auth/signup", (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password required" });
    }
    if (users.find((u: any) => u.username === username)) {
      return res.status(400).json({ error: "Username already exists" });
    }
    const hashedPassword = bcrypt.hashSync(password, 10);
    const newUser = {
      id: uuidv4(),
      chatId: Math.random().toString(36).substring(2, 8).toUpperCase(),
      username,
      password: hashedPassword,
      isAdmin: false,
      avatar: null,
      isBlocked: false,
      friends: [],
      blockedFriends: [],
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveJson(USERS_FILE, users);
    const { password: _, ...userWithoutPass } = newUser;
    const token = jwt.sign(userWithoutPass, JWT_SECRET);
    console.log(`New user signed up: ${username}`);
    res.json({ user: userWithoutPass, token });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ error: "Internal server error during signup" });
  }
});

app.post("/api/auth/login", (req, res) => {
  try {
    const { username, password } = req.body;
    const user = users.find((u: any) => u.username === username);
    if (!user || user.isBlocked || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: "Invalid credentials or account blocked" });
    }
    const { password: _, ...userWithoutPass } = user;
    const token = jwt.sign(userWithoutPass, JWT_SECRET);
    console.log(`User logged in: ${username}`);
    res.json({ user: userWithoutPass, token });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Internal server error during login" });
  }
});

app.get("/api/users/find/:chatId", authenticateToken, (req: any, res) => {
  const foundUser = users.find((u: any) => u.chatId === req.params.chatId);
  if (!foundUser) return res.status(404).json({ error: "User not found" });
  const { password, ...u } = foundUser;
  res.json(u);
});

app.post("/api/friends/add", authenticateToken, (req: any, res) => {
  const { friendId } = req.body;
  const user = users.find((u: any) => u.id === req.user.id);
  const friend = users.find((u: any) => u.id === friendId);
  
  if (!user || !friend) return res.status(404).json({ error: "User not found" });
  
  if (!user.friends) user.friends = [];
  if (!friend.friends) friend.friends = [];

  if (user.friends.includes(friendId)) return res.status(400).json({ error: "Already friends" });
  
  user.friends.push(friendId);
  if (!friend.friends.includes(user.id)) {
    friend.friends.push(user.id);
  }
  
  saveJson(USERS_FILE, users);
  res.json({ success: true });
});

app.post("/api/friends/toggle-block", authenticateToken, (req: any, res) => {
  const { friendId } = req.body;
  const user = users.find((u: any) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  
  if (!user.blockedFriends) user.blockedFriends = [];
  
  const index = user.blockedFriends.indexOf(friendId);
  if (index === -1) {
    user.blockedFriends.push(friendId);
  } else {
    user.blockedFriends.splice(index, 1);
  }
  
  saveJson(USERS_FILE, users);
  res.json({ blockedFriends: user.blockedFriends });
});

app.get("/api/friends", authenticateToken, (req: any, res) => {
  const user = users.find((u: any) => u.id === req.user.id);
  if (!user) return res.sendStatus(404);
  const userFriends = user.friends || [];
  const blockedFriends = user.blockedFriends || [];
  const myFriends = users
    .filter((u: any) => userFriends.includes(u.id))
    .map(({ password, ...f }: any) => {
      const chatMessages = messages.filter(m => 
        (m.from === f.id && m.to === user.id) || 
        (m.from === user.id && m.to === f.id)
      );
      const unreadCount = chatMessages.filter(m => m.to === user.id && m.status !== 'seen').length;
      return {
        ...f,
        isOnline: clients.has(f.id),
        lastSeen: f.lastSeen,
        unreadCount,
        isBlockedByMe: blockedFriends.includes(f.id),
        chatColor: user.preferences?.chatColors?.[f.id] || '#ffffff'
      };
    });
  res.json(myFriends);
});

app.post("/api/friends/set-color", authenticateToken, (req: any, res) => {
  const { friendId, color } = req.body;
  const user = users.find((u: any) => u.id === req.user.id);
  if (!user) return res.sendStatus(404);
  if (!user.preferences) user.preferences = { chatColors: {} };
  user.preferences.chatColors[friendId] = color;
  saveJson(USERS_FILE, users);
  res.json({ success: true });
});

app.post("/api/messages/read-all", authenticateToken, (req: any, res) => {
  const { partnerId } = req.body;
  let updated = false;
  messages = messages.map(m => {
    if (m.from === partnerId && m.to === req.user.id && m.status !== 'seen') {
      m.status = 'seen';
      updated = true;
    }
    return m;
  });
  if (updated) {
    saveJson(MESSAGES_FILE, messages);
    // Notify sender that messages were seen
    const senderWs = clients.get(partnerId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({ type: "messages_seen", from: req.user.id }));
    }
  }
  res.json({ success: true });
});

app.get("/api/messages/:partnerId", authenticateToken, (req: any, res) => {
  const history = messages.filter((m: any) => 
    (m.from === req.user.id && m.to === req.params.partnerId) ||
    (m.from === req.params.partnerId && m.to === req.user.id)
  );
  res.json(history);
});

app.post("/api/users/profile", authenticateToken, upload.single("avatar"), (req: any, res) => {
  const userIndex = users.findIndex((u: any) => u.id === req.user.id);
  if (userIndex === -1) return res.status(404).json({ error: "User not found" });
  
  if (req.file) {
    users[userIndex].avatar = `/uploads/${req.file.filename}`;
  }
  if (req.body.password) {
    users[userIndex].password = bcrypt.hashSync(req.body.password, 10);
  }
  
  saveJson(USERS_FILE, users);
  const { password: _, ...u } = users[userIndex];
  res.json(u);
});

app.post("/api/upload", authenticateToken, upload.single("file"), (req: any, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  res.json({ url: `/uploads/${req.file.filename}`, type: req.file.mimetype });
});

// Admin API
app.get("/api/admin/stats", authenticateToken, (req: any, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: "Forbidden" });
  res.json({
    totalUsers: users.length,
    totalMessages: messages.length,
    totalStatuses: statusUpdates.length,
    onlineUsers: clients.size
  });
});

app.get("/api/admin/users", authenticateToken, (req: any, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: "Forbidden" });
  res.json(users.map(({ password, ...u }: any) => u));
});

app.post("/api/admin/users/:id/toggle-block", authenticateToken, (req: any, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: "Forbidden" });
  const user = users.find((u: any) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.isBlocked = !user.isBlocked;
  saveJson(USERS_FILE, users);
  
  if (user.isBlocked) {
    const ws = clients.get(user.id);
    if (ws) {
      ws.send(JSON.stringify({ type: "blocked_notification" }));
      ws.close();
    }
  }
  res.json(user);
});

app.post("/api/admin/users/:id/change-password", authenticateToken, (req: any, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ error: "Forbidden" });
  const user = users.find((u: any) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  user.password = bcrypt.hashSync(req.body.password, 10);
  saveJson(USERS_FILE, users);
  res.json({ success: true });
});

// Status API
app.post("/api/status", authenticateToken, upload.single("file"), (req: any, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const status = {
    id: uuidv4(),
    userId: req.user.id,
    username: req.user.username,
    avatar: req.user.avatar,
    mediaUrl: `/uploads/${req.file.filename}`,
    mediaType: req.file.mimetype.split("/")[0], // image, video, audio
    createdAt: new Date().toISOString(),
  };
  statusUpdates.push(status);
  saveJson(STATUS_FILE, statusUpdates);
  res.json(status);
});

app.get("/api/status", authenticateToken, (req: any, res) => {
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const activeStatuses = statusUpdates.filter((s: any) => s.createdAt > oneDayAgo);
  res.json(activeStatuses);
});

// WebSockets
if (wss) {
  wss.on("connection", (ws, req) => {
  let userId: string | null = null;

  const broadcastStatus = (status: boolean) => {
    if (!userId) return;
    const user = users.find(u => u.id === userId);
    if (!user) return;
    
    if (!status) {
      user.lastSeen = new Date().toISOString();
      saveJson(USERS_FILE, users);
    }

    const userFriends = user.friends || [];
    userFriends.forEach(friendId => {
      const friendWs = clients.get(friendId);
      if (friendWs && friendWs.readyState === WebSocket.OPEN) {
        friendWs.send(JSON.stringify({ 
          type: "friend_status", 
          userId, 
          isOnline: status,
          lastSeen: user.lastSeen 
        }));
      }
    });
  };

  ws.on("message", (message) => {
    const data = JSON.parse(message.toString());

    if (data.type === "auth") {
      userId = data.userId;
      if (userId) {
        clients.set(userId, ws);
        
        // Mark pending messages as delivered
        let updated = false;
        messages = messages.map(m => {
          if (m.to === userId && m.status === 'sent') {
            m.status = 'delivered';
            updated = true;
            const senderWs = clients.get(m.from);
            if (senderWs && senderWs.readyState === WebSocket.OPEN) {
              senderWs.send(JSON.stringify({ type: "message_delivered", messageId: m.id, from: userId }));
            }
          }
          return m;
        });
        if (updated) saveJson(MESSAGES_FILE, messages);
        
        broadcastStatus(true);
      }
    }

    if (data.type === "message") {
      const { to, content, mediaUrl, mediaType, disappearingAfter, replyToId, replyToContent, isForwarded } = data;
      
      const sender = users.find(u => u.id === userId);
      const recipient = users.find(u => u.id === to);

      if (!sender || !recipient) return;

      // Check if recipient has blocked sender
      if (recipient.blockedFriends?.includes(userId)) {
        ws.send(JSON.stringify({ type: "error", message: "Recipient has blocked you." }));
        return;
      }
      
      // Check if sender has blocked recipient
      if (sender.blockedFriends?.includes(to)) {
        ws.send(JSON.stringify({ type: "error", message: "You have blocked this recipient." }));
        return;
      }

      const isRecipientOnline = clients.has(to);
      
      const msg = {
        id: uuidv4(),
        from: userId,
        to,
        content,
        mediaUrl,
        mediaType,
        timestamp: new Date().toISOString(),
        disappearingAfter,
        status: isRecipientOnline ? 'delivered' : 'sent',
        reactions: {},
        replyToId,
        replyToContent,
        isForwarded,
      };
      messages.push(msg);
      saveJson(MESSAGES_FILE, messages);

      const recipientWs = clients.get(to);
      if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
        recipientWs.send(JSON.stringify({ type: "message", message: msg }));
      }
      ws.send(JSON.stringify({ type: "message_sent", message: msg }));
    }

    if (data.type === "seen_all") {
      const { partnerId } = data;
      let updated = false;
      messages = messages.map(m => {
        if (m.from === partnerId && m.to === userId && m.status !== 'seen') {
          m.status = 'seen';
          updated = true;
        }
        return m;
      });
      if (updated) {
        saveJson(MESSAGES_FILE, messages);
        const senderWs = clients.get(partnerId);
        if (senderWs && senderWs.readyState === WebSocket.OPEN) {
          senderWs.send(JSON.stringify({ type: "messages_seen", from: userId }));
        }
      }
    }

    if (data.type === "reaction") {
      const { messageId, emoji } = data;
      const msgIndex = messages.findIndex(m => m.id === messageId);
      if (msgIndex !== -1) {
        if (!messages[msgIndex].reactions) {
          messages[msgIndex].reactions = {};
        }
        
        const emojiReactions = messages[msgIndex].reactions[emoji] || [];
        const userIndex = emojiReactions.indexOf(userId);
        
        if (userIndex === -1) {
          emojiReactions.push(userId);
        } else {
          emojiReactions.splice(userIndex, 1);
        }
        
        if (emojiReactions.length === 0) {
          delete messages[msgIndex].reactions[emoji];
        } else {
          messages[msgIndex].reactions[emoji] = emojiReactions;
        }
        
        saveJson(MESSAGES_FILE, messages);
        
        const msg = messages[msgIndex];
        const recipientWs = clients.get(msg.to === userId ? msg.from : msg.to);
        if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
          recipientWs.send(JSON.stringify({ type: "reaction", messageId, emoji, reactions: msg.reactions }));
        }
        ws.send(JSON.stringify({ type: "reaction", messageId, emoji, reactions: msg.reactions }));
      }
    }

    if (data.type === "delete_message") {
      const { messageId } = data;
      const msgIndex = messages.findIndex(m => m.id === messageId);
      if (msgIndex !== -1) {
        const msg = messages[msgIndex];
        messages.splice(msgIndex, 1);
        saveJson(MESSAGES_FILE, messages);
        
        // Notify both parties
        const senderWs = clients.get(msg.from);
        if (senderWs && senderWs.readyState === WebSocket.OPEN) {
          senderWs.send(JSON.stringify({ type: "message_deleted", messageId }));
        }
        const recipientWs = clients.get(msg.to);
        if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
          recipientWs.send(JSON.stringify({ type: "message_deleted", messageId }));
        }
      }
    }

    if (data.type === "typing") {
      const recipientWs = clients.get(data.to);
      if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
        recipientWs.send(JSON.stringify({ type: "typing", from: userId, isTyping: data.isTyping }));
      }
    }

    if (data.type === "call_signal") {
      const recipientWs = clients.get(data.to);
      if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
        recipientWs.send(JSON.stringify({ 
          type: "call_signal", 
          from: userId, 
          signal: data.signal,
          callType: data.callType 
        }));
      }
    }
  });

  ws.on("close", () => {
    if (userId) {
      broadcastStatus(false);
      clients.delete(userId);
    }
  });
});
}

// Periodic cleanup for disappearing messages
setInterval(() => {
  const now = new Date();
  let updated = false;
  messages = messages.filter((m: any) => {
    if (m.disappearingAfter > 0) {
      const sentTime = new Date(m.timestamp).getTime();
      const expiresAt = sentTime + (m.disappearingAfter * 60 * 1000);
      if (now.getTime() > expiresAt) {
        updated = true;
        return false;
      }
    }
    return true;
  });
  if (updated) saveJson(MESSAGES_FILE, messages);
}, 60000); // Check every minute

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`MNA Server running on http://localhost:${PORT}`);
  });
}

if (!isServerless) {
  startServer();
}
