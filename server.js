import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8080;

const onlinePlayers = new Map(); // id -> { id, username, nickname, game, lastSeen }
const pendingInvites = []; // { toId, fromId, fromUsername, fromNickname, ts }
const acceptedByHost = new Map(); // hostId -> [ { id, username, nickname } ]
const rooms = new Map(); // roomId -> { hostId, game, state, actions: [], updatedAt }
const globalChat = []; // { id, sender, nickname, text, ts }

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      try {
        resolve(JSON.parse(raw || "{}"));
      } catch {
        resolve({});
      }
    });
  });
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/lobby") {
    const now = Date.now();
    for (const [id, p] of onlinePlayers.entries()) {
      if (now - p.lastSeen > 12000) onlinePlayers.delete(id);
    }

    if (req.method === "POST") {
      const body = await readJsonBody(req);
      if (body.action === "heartbeat" && body.id && body.username) {
        onlinePlayers.set(body.id, {
          id: body.id,
          username: String(body.username).slice(0, 20),
          nickname: String(body.nickname || body.username).slice(0, 20),
          game: String(body.game || "In Lobby").slice(0, 28),
          lastSeen: now,
        });
      } else if (body.action === "invite" && body.toId && body.fromId) {
        pendingInvites.push({
          toId: body.toId,
          fromId: body.fromId,
          fromUsername: body.fromUsername,
          fromNickname: body.fromNickname,
          ts: now,
        });
      } else if (body.action === "accept" && body.fromId && body.toId) {
        const idx = pendingInvites.findIndex((i) => i.fromId === body.fromId && i.toId === body.toId);
        if (idx !== -1) pendingInvites.splice(idx, 1);
        if (body.member && body.member.id) {
          const list = acceptedByHost.get(body.fromId) || [];
          if (!list.some((m) => m.id === body.member.id)) list.push(body.member);
          acceptedByHost.set(body.fromId, list);
        }
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    const query = new URL(req.url, `http://127.0.0.1:${PORT}`).searchParams;
    const myId = query.get("id") || "";
    const myInvites = pendingInvites.filter((inv) => inv.toId === myId && now - inv.ts < 30000);
    const acceptedMembers = acceptedByHost.get(myId) || [];
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ players: [...onlinePlayers.values()], invites: myInvites, acceptedMembers }));
    return;
  }

  if (urlPath === "/api/room") {
    const now = Date.now();
    const query = new URL(req.url, `http://127.0.0.1:${PORT}`).searchParams;
    const roomId = query.get("roomId") || "default";

    if (req.method === "POST") {
      const body = await readJsonBody(req);
      let room = rooms.get(roomId);
      if (!room) {
        room = { hostId: body.hostId || "", game: body.game || "", launchId: null, state: null, playerStates: {}, actions: [], updatedAt: now };
        rooms.set(roomId, room);
      }
      if (body.type === "launch") {
        room.hostId = body.hostId;
        room.game = body.game;
        room.launchId = body.launchId || String(now);
        if (body.state !== undefined) room.state = body.state;
        room.actions = [];
        room.updatedAt = now;
      } else if (body.type === "menu") {
        room.hostId = body.hostId || room.hostId;
        room.game = null;
        room.launchId = null;
        if (body.state !== undefined) room.state = body.state;
        room.updatedAt = now;
      } else if (body.type === "pstate" && body.id) {
        if (!room.playerStates) room.playerStates = {};
        room.playerStates[body.id] = {
          id: body.id,
          name: String(body.name || "Player").slice(0, 20),
          game: String(body.game || ""),
          state: body.state || {},
          ts: now,
        };
        room.updatedAt = now;
      } else if (body.type === "state") {
        room.state = body.state;
        room.updatedAt = now;
      } else if (body.type === "action" && body.action) {
        room.actions.push({ ...body.action, ts: now });
        if (room.actions.length > 60) room.actions.shift();
        room.updatedAt = now;
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    const room = rooms.get(roomId);
    const actions = room ? [...room.actions] : [];
    if (room && room.playerStates) {
      for (const [pid, ps] of Object.entries(room.playerStates)) {
        if (now - (ps.ts || 0) > 6000) delete room.playerStates[pid];
      }
    }
    if (room && query.get("consume") === "1") {
      room.actions = [];
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ room: room ? { hostId: room.hostId, game: room.game, launchId: room.launchId || null, state: room.state, playerStates: room.playerStates || {}, actions } : null }));
    return;
  }

  if (urlPath === "/api/chat") {
    if (req.method === "POST") {
      const body = await readJsonBody(req);
      const text = String(body.text || "").trim().slice(0, 180);
      if (text) {
        globalChat.push({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sender: String(body.sender || "Player").slice(0, 20),
          nickname: String(body.nickname || "").slice(0, 20),
          text,
          ts: Date.now(),
        });
        if (globalChat.length > 60) globalChat.shift();
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, messages: globalChat }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ messages: globalChat }));
    return;
  }

  const relPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(__dirname, relPath);

  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Epic Battlegrounds running at http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === "IPv4" && !net.internal) {
        console.log(`Share with friends on Wi-Fi/LAN: http://${net.address}:${PORT}`);
      }
    }
  }
});
