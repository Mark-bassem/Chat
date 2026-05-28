# WhopAI Chat (MERN Stack)

A full-stack real-time chat application built with **React + TypeScript (Vite)**, **Express + Socket.IO**, and **MongoDB (Mongoose)**.

## Features

- **Authentication** (JWT in an HttpOnly cookie via `passport-jwt`)
- **1:1 and group chats**
- **Real-time updates** using **Socket.IO**
  - online user tracking
  - new chats pushed to participants
  - new messages pushed to chat rooms
  - last message updates to participants
- **Messages with support for**:
  - text content
  - image uploads (stored via **Cloudinary**)
  - message **replies** (`replyTo`)
- Backend can serve the built React app in **production** mode

## Tech Stack

- **Client:** React, TypeScript, Vite, Socket.IO client, Axios, Zustand
- **Server:** Express, TypeScript, Socket.IO, Passport JWT, Mongoose
- **Storage:** MongoDB
- **Media:** Cloudinary

## Project Structure

- `client/` – React frontend
- `backend/` – Express + Socket.IO backend

## Prerequisites

- Node.js (LTS recommended)
- MongoDB (local or Atlas)
- Cloudinary account (for image uploads)

## Environment Variables

### Backend
Create `backend/.env`:

```env
NODE_ENV=development
PORT=8000

MONGO_URI=your_mongo_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=15m

# Used for CORS + Socket.IO
FRONTEND_ORIGIN=http://localhost:5173

# Cloudinary
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

### Client
Create `client/.env`:

```env
# Optional. If not set, client defaults to http://localhost:3000
VITE_API_URL=http://localhost:8000
```

> Note: Backend endpoints are mounted under `/api`.

## Setup & Run Locally

### 1) Start the Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on `PORT` (default: `8000`).

### 2) Start the Client

```bash
cd ../client
npm install
npm run dev
```

Client runs on Vite dev server (default: `5173`).

### 3) Open the app

Open the URL shown by the Vite dev server.

## API Reference

Base URL: 
- Backend uses: `http://localhost:<PORT>/api`

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET  /api/auth/status` (**requires JWT cookie**)

### Chats
- `POST /api/chat/create` (**requires JWT cookie**)
- `GET  /api/chat/all` (**requires JWT cookie**)
- `GET  /api/chat/:id` (**requires JWT cookie**)

### Messages
- `POST /api/chat/message/send` (**requires JWT cookie**)

### Users
- `GET /api/user/all` (**requires JWT cookie**)

## Socket.IO Events

### Client → Server
- `chat:join` `(chatId)`
- `chat:leave` `(chatId)`

### Server → Client
- `online:users` `(userIds: string[])`
- `chat:new` `(chat)`
- `message:new` `(message)`
- `chat:update` `({ chatId, lastMessage })`

## Notes / Production Deployment

- When `NODE_ENV=production`, the backend serves React static files from `client/dist` and falls back to `index.html` for non-API routes.

## License

This project is for educational use.

