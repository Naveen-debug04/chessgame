# CHESSVERSE — Real-Time Online Chess Platform
> *"Every move tells a story."*

CHESSVERSE is a full-stack, real-time online multiplayer chess platform designed with a futuristic dark aesthetic, authoritative game state validation, synchronized digital clocks, interactive analysis, and FIDE-aligned Elo ratings.

---

## ♟️ Architectural Highlights

- **Separate Monorepo Structure**: Independent `/client` and `/server` directories.
- **Authoritative Server Engine**: Every move, clock decrement, check, checkmate, stalemate, and en passant capture is verified on the backend by `chess.js` and synchronized via Socket.IO rooms.
- **Dual Persistence Architecture**: High-speed Mongoose schemas for MongoDB Atlas with automatic, resilient fallback to an in-memory data store for offline development and instant local demonstrations.
- **Dynamic Real-Time Matchmaking**: Rating-bracket expansion queue with support for Bullet (1+0), Blitz (3+0, 5+3), Rapid (10+0, 15+10), and Untimed casual matches.
- **Custom Private Rooms**: Instant 6-character room codes and invite links for private matches with spectators.
- **Interactive Move Review & Analysis**: Step through game move trees, evaluate tactical variations, and export standard PGN records.
- **Audio Synthesizer**: Native HTML5 Web Audio API synthesizer for moves, captures, checks, victory, and defeat (zero external asset loading failures).

---

## 🛠️ Technology Stack

### Frontend (`/client`)
- **Core**: React.js with Vite
- **Styling**: Tailwind CSS with custom futuristic tokens (`#10131F` Midnight Navy, `#171B2B` Deep Charcoal, `#37D6A0` Emerald Accent, `#F3F0E8` Soft Ivory)
- **Routing**: React Router v6
- **Sockets**: `socket.io-client`
- **Chess Engine**: `chess.js` & `react-chessboard`
- **Icons**: Lucide React
- **Celebration Effects**: `canvas-confetti`

### Backend (`/server`)
- **Runtime**: Node.js & Express.js
- **Real-Time Layer**: Socket.IO
- **Database**: MongoDB with Mongoose (with in-memory repository fallback)
- **Security & Auth**: JWT (JSON Web Tokens) & `bcryptjs`
- **Authoritative Rules**: `chess.js`
- **Testing**: Built-in `node:test` runner

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18+)
- npm (v9+)

### 1. Start the Backend Server
```bash
cd server
npm install
npm start
```
The server will boot on `http://localhost:5000`.

### 2. Start the Frontend Client
In a separate terminal:
```bash
cd client
npm install
npm run dev
```
The client will launch on `http://localhost:5173`.

---

## 🧪 Running Unit & Integration Tests

Execute the comprehensive test suite verifying legal moves, castling, en passant, promotion, checkmate, stalemate, JWT auth, and Elo rating adjustments:

```bash
cd server
npm test
```

Build the frontend bundle:
```bash
cd client
npm run build
```

---

## 👥 Demo Accounts (One-Click Instant Login)

CHESSVERSE includes seeded demo Grandmasters for immediate two-browser multiplayer testing:

| Account | Email | Rating | Title |
| :--- | :--- | :--- | :--- |
| **AetherKnight** | `aether@chessverse.io` | 2340 | Grandmaster |
| **ValkyrieGambit** | `valkyrie@chessverse.io` | 2185 | International Master |
| **ShadowBishop** | `shadow@chessverse.io` | 1940 | Candidate Master |
| **ZenithRook** | `zenith@chessverse.io` | 1820 | Master |

*Password for all demo accounts*: `password123`

---

## 🌐 Environment Variables

### Backend (`server/.env`)
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/chessverse
JWT_SECRET=chessverse_super_secret_jwt_key_2026_futuristic_arena
CLIENT_ORIGIN=http://localhost:5173
```

### Frontend (`client/.env`)
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```
