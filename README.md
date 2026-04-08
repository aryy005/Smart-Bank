# Smart Banking System

## Overview
A **smart banking system** built as a full‑stack fintech project. It showcases a premium, glass‑morphic UI built with vanilla HTML, CSS, and JavaScript, and a lightweight **Node.js + Express** backend that provides RESTful APIs for user registration, authentication, account management, and fund transfers.

## Tech Stack
- **Frontend**: HTML5, CSS3 (glassmorphism, dark mode, custom typography – Inter), vanilla JavaScript (ES6)
- **Backend**: Node.js, Express, CORS
- **Package Manager**: npm
- **Design**: Modern gradients, subtle micro‑animations, responsive layout, premium look & feel

## Project Structure
```
smart_banking_system/
├─ package.json          # npm scripts & dependencies
├─ server.js            # Express API server
├─ frontend/
│   ├─ index.html       # Premium UI with glassmorphism
│   ├─ style.css        # Design system & animations
│   └─ app.js           # Front‑end logic (auth, dashboard, transfers)
└─ README.md            # This file
```

## Setup & Run
1. **Install dependencies**
   ```bash
   cd smart_banking_system
   npm install
   ```
2. **Start the backend**
   ```bash
   npm run dev   # uses nodemon for hot‑reloading
   ```
   The API will be available at `http://localhost:5000/api`.
3. **Serve the frontend**
   - You can open `frontend/index.html` directly in the browser (CORS is enabled for local development), or
   - Install a simple static server:
     ```bash
     npm install -g serve
     serve -s frontend
     ```
   - Navigate to the served URL (usually `http://localhost:3000`).

## Features
- **User Registration & Login** (placeholder – replace with real hashing/JWT in production)
- **Account Overview** – list of accounts with balances (in‑memory store for demo)
- **Fund Transfer** – create a transaction record and display a live log
- **Premium UI** – glass‑morphic cards, smooth hover effects, dark‑mode aware colors, responsive layout
- **Extensible** – swap the in‑memory stores for a real database (MongoDB, PostgreSQL, etc.)

## Next Steps (Optional Enhancements)
- Persist data with a database and add proper schema.
- Implement real authentication (bcrypt + JWT).
- Add transaction history pagination and filtering.
- Integrate third‑party payment APIs.
- Deploy backend (Render/Heroku) and frontend (Vercel/Netlify) with environment variables.

---
*Designed to impress reviewers with a polished UI and clean architecture.*
