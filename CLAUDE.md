# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 🎮 Project Overview

**Kama Card Game (卡玛牌)** - A multiplayer card game combining mental math with strategic gameplay, designed as a mobile H5 application.

## 🗂️ Repository Structure

```
C:\Puke2\
├── card-game-backend/     # Next.js backend API server (port 3002)
├── card-game-frontend/    # Next.js frontend client (port 3001)
├── card/                  # Shared card image assets
├── sound/                 # Audio assets
├── logs/                  # Application logs
├── guize9.md             # Current game rules specification
└── test files            # Playwright test files (*-test.js)
```

## 🔧 Development Commands

### Windows PowerShell Environment

**Quick Start (PowerShell):**
```powershell
# Backend
cd card-game-backend
npm install
npm run dev          # Starts on port 3002

# Frontend  
cd card-game-frontend
npm install
npm run dev          # Starts on port 3001
```

**Windows Service Management:**
```powershell
# Restart all services
.\restart-all-services.ps1

# Start services
.\start-all-services.bat

# Kill all services
.\kill-all-services.bat
```

### Backend Commands
```bash
cd card-game-backend
npm run dev          # Development server (port 3002)
npm run build        # Production build
npm run start        # Production server
npm run websocket    # WebSocket server only
npm run dev:all      # Both API and WebSocket
npm run lint         # ESLint checking
npm run type-check   # TypeScript checking
```

### Frontend Commands
```bash
cd card-game-frontend
npm run dev          # Development server (port 3001)
npm run build        # Production build
npm run start        # Production server
npm run lint         # ESLint checking
npm run type-check   # TypeScript checking
```

### Testing Commands
```bash
# Run Playwright tests
npx playwright test

# Run latest automated test
npx playwright test intelligent-game-test.js

# Run with UI
npx playwright test --ui
```

## 🏗️ Architecture

### Backend (card-game-backend/)
- **Framework:** Next.js 14 + TypeScript
- **Database:** MySQL (previously SQLite)
- **Real-time:** Socket.io WebSocket
- **Key Files:**
  - `src/lib/database.ts` - MySQL connection pool
  - `src/app/api/` - REST API endpoints
  - `src/websocket-server.ts` - WebSocket server
  - `src/types/game.ts` - Type definitions

### Frontend (card-game-frontend/)
- **Framework:** Next.js 14 + React 18 + TypeScript
- **Styling:** Tailwind CSS + Framer Motion
- **State:** React hooks + custom game state
- **Key Components:**
  - `src/components/Game/MobileDDZGameBoard.tsx` - Main game board
  - `src/components/Card/` - Card components
  - `src/utils/gameLogic.ts` - Game calculation logic
  - `src/utils/audioManager.ts` - Sound management

## 📊 Database Configuration

**MySQL Connection:**
```javascript
{
  host: 'localhost',
  user: 'card',
  password: 'card123',
  database: 'card'
}
```

**Key Tables:**
- `tool_cards` - 工具牌 (27 cards: 9 each of red/blue/black)
- `target_cards` - 目标牌 (target value cards)
- `users` - Player accounts
- `settings` - Game configuration (timeout, entry fee, etc.)
- `game_records` - Match history

## 🎯 Game Rules (guize9.md)

**Core Mechanics:**
- Players use 2-3 tool cards with math operations (+, -, ×, ÷) to match target card values
- Card priorities: Red > Blue > Black
- King cards (Joker) can transform to any value 2-9
- Time limit per turn: Configurable via settings table
- Entry fee and prize pool: Configurable via settings table

**Game Flow:**
1. Deal 4 target cards to table center
2. Each player gets 1 tool card
3. Players take turns calculating target values
4. If no valid moves, deal new round
5. Game ends when all cards used and no calculations possible

## 🎨 UI Design Principles

### Mobile-First H5 Design
- **Viewport:** 475×950px (mobile portrait)
- **Desktop Layout:** 260×210px with `grid-cols-4 gap-2`
- **Card Scaling:** `scale(0.9)` for better touch targets
- **Critical Rule:** Maintain proper spacing between cards to prevent misclicks

### Current Layout Configuration
```css
/* Desktop container */
.absolute.inset-0.p-3.flex.items-center.justify-center

/* Card grid */
.grid.grid-cols-4.gap-2

/* Desktop size */
width: 260px, height: 210px

/* Card scale */
transform: scale(0.9)
```

## ⚠️ Important Development Notes

### Windows Environment
- Primary development on Windows 11 with PowerShell
- WSL subsystem available but not primary
- Use PowerShell scripts for service management
- Port conflicts: Frontend moved from 3000 to 3001

### Testing Requirements
- All UI changes must be validated with Playwright tests
- Test viewport: 475×950px (mobile)
- Real browser testing required, no mocking
- Screenshot validation for layout issues

### Code Modification Rules
- Only modify task-related code, never touch unrelated parts
- When adjusting UI, only change requested elements
- Preserve all user prompts when compacting conversations
- Save complete work logs with timestamps

### Current Active Components
- **Main Game Board:** `MobileDDZGameBoard.tsx`
- **Game Rules:** `guize9.md` (not guize.md)
- **Port Configuration:**
  - Frontend: 3001 (changed from 3000)
  - Backend: 3002
  - Test Frontend: 3005
  - Test Backend: 3004

## 📌 Recent Stable Version

### Version 1.0 (2025-08-30)
**Status:** ✅ Stable - No major bugs

**Key Features:**
- 4-player multiplayer mode
- WebSocket real-time communication
- Mobile-optimized UI (475×950px)
- Perfect card layout without overlapping
- Symmetric AI opponent positioning

## 🔍 Common Issues & Solutions

### Port Already in Use
```powershell
# Check port usage
netstat -ano | findstr :3001
netstat -ano | findstr :3002

# Kill specific process
Stop-Process -Id <PID> -Force

# Or use restart script
.\restart-all-services.ps1
```

### Database Connection Issues
```sql
-- Check MySQL service
-- Create database if needed
CREATE DATABASE card CHARACTER SET utf8mb4;
CREATE USER 'card'@'localhost' IDENTIFIED BY 'card123';
GRANT ALL PRIVILEGES ON card.* TO 'card'@'localhost';
```

### Frontend Not Loading
1. Check if backend is running on port 3002
2. Verify API_BASE_URL in frontend config
3. Clear browser cache and cookies
4. Check console for CORS errors

## 🚀 Quick Development Workflow

```powershell
# 1. Start services
.\restart-all-services.ps1

# 2. Open browser
# Frontend: http://localhost:3001
# Backend: http://localhost:3002/api/init-db

# 3. Run tests
npx playwright test

# 4. Check logs if issues
cat logs\backend.log
cat logs\frontend.log
```
- 不准创建新的测试脚本，除非用户要求了创建。