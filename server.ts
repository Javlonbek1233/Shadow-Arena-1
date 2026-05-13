import express from "express";
import path from "path";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  const PORT = 3000;

  // Game state (in-memory for demo, should be more robust for production)
  const rooms: Record<string, any> = {};
  const players: Record<string, any> = {};

  io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);

    socket.on("join-lobby", (userData) => {
      players[socket.id] = {
        id: socket.id,
        ...userData,
        x: Math.random() * 800,
        y: Math.random() * 600,
        hp: 100,
        score: 0
      };
      socket.emit("lobby-joined", players[socket.id]);
      io.emit("player-updated", Object.values(players));
    });

    socket.on("player-move", (movement) => {
      if (players[socket.id]) {
        players[socket.id].x = movement.x;
        players[socket.id].y = movement.y;
        players[socket.id].rotation = movement.rotation;
        socket.broadcast.emit("player-moved", players[socket.id]);
      }
    });

    socket.on("player-shoot", (bulletData) => {
      socket.broadcast.emit("bullet-fired", {
        ...bulletData,
        playerId: socket.id
      });
    });

    socket.on("player-damage", ({ targetId, damage }) => {
      if (players[targetId]) {
        players[targetId].hp -= damage;
        if (players[targetId].hp <= 0) {
          players[targetId].hp = 100; // Fast respawn for demo
          players[targetId].x = Math.random() * 800;
          players[targetId].y = Math.random() * 600;
          if (players[socket.id]) players[socket.id].score += 1;
        }
        io.emit("player-hit", players[targetId]);
        io.emit("leaderboard-update", Object.values(players).map(p => ({ name: p.displayName, score: p.score })));
      }
    });

    socket.on("chat-message", (msg) => {
      io.emit("chat-message", {
        id: Date.now(),
        sender: players[socket.id]?.displayName || "Unknown",
        text: msg
      });
    });

    socket.on("disconnect", () => {
      console.log("Player disconnected:", socket.id);
      delete players[socket.id];
      io.emit("player-disconnected", socket.id);
    });
  });

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", players: Object.keys(players).length });
  });

  // Vite middleware for development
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

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Shadow Arena server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
