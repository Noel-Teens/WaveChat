# WhatsApp-Like Messenger (Learning Project) – Product Requirements Document

## Overview

Build a **WhatsApp-style real-time desktop messaging application** that works on:

- Localhost (LAN testing)
- Internet connections (optional)

The application will use:

- **ElectronJS** for the desktop client
- **NodeJS backend** for APIs and realtime messaging
- **Socket.IO WebSockets** for realtime communication
- **SQLite** as the local database

The system must start with **a single command** that:

1. Starts the backend server
2. Builds the frontend
3. Launches the Electron application

This project is designed primarily for **learning realtime systems and Electron application architecture**.

---

# Tech Stack

## Frontend

- ElectronJS
- React
- TailwindCSS
- Socket.IO Client
- Vite

## Backend

- NodeJS
- ExpressJS
- Socket.IO

## Database

- SQLite (local file database)

## Authentication

- JWT
- bcrypt

## Optional Improvements

- Redis (socket scaling)
- Prisma ORM
- Docker

---

# Core Features

## Authentication

Users can:

- Register
- Login
- Maintain session via JWT

### User Fields

- username
- email
- password

Passwords must be hashed using **bcrypt**.

---

# Real-Time Messaging

Users can send:

- text messages
- emojis
- files

Realtime communication uses **Socket.IO WebSockets**.

### Latency Targets

LAN: `<100ms`  
Internet: `<500ms`

---

# Contacts

Users can:

- search users
- add contacts
- view online/offline status

---

# Chat Features

## 1-to-1 Chat

Direct messaging between two users.

## Group Chat

Users can:

- create group
- add members
- send group messages

---

# Message Status

Each message has a state:

- Sent
- Delivered
- Read

---

# Typing Indicator

When another user is typing, display:

```

User is typing...

```

---

# Media Sharing

Supported files:

- Images
- Videos
- Documents

Files are uploaded via backend API and referenced in messages.

---

# System Architecture

```

Electron Client
│
│ HTTP + WebSocket
│
NodeJS API + Socket.IO Server
│
│
SQLite Database
│
Local File Storage

```

---

# Database Configuration

## Database Choice

The application will use **SQLite**.

SQLite is chosen because:

- zero setup required
- file-based database
- perfect for local development
- easy to inspect

Database location:

```

server/database/chat.db

```

---

## SQLite Benefits

- lightweight
- easy debugging
- no external database server required

---

# Database Schema

## Users

```

id INTEGER PRIMARY KEY AUTOINCREMENT
username TEXT UNIQUE
email TEXT UNIQUE
password_hash TEXT
created_at DATETIME

```

---

## Contacts

```

id INTEGER PRIMARY KEY AUTOINCREMENT
user_id INTEGER
contact_id INTEGER
created_at DATETIME

```

---

## Messages

```

id INTEGER PRIMARY KEY AUTOINCREMENT
sender_id INTEGER
receiver_id INTEGER
group_id INTEGER
message TEXT
type TEXT
status TEXT
timestamp DATETIME

```

### Message Types

```

text
image
video
document

```

### Status Values

```

sent
delivered
read

```

---

## Groups

```

id INTEGER PRIMARY KEY AUTOINCREMENT
group_name TEXT
created_by INTEGER
created_at DATETIME

```

---

## Group Members

```

id INTEGER PRIMARY KEY AUTOINCREMENT
group_id INTEGER
user_id INTEGER
role TEXT

```

Roles:

```

admin
member

```

---

# File Storage

## Local Storage

Files will be stored on the **local filesystem**.

Directory:

```

server/uploads/

```

Example:

```

uploads/
├ images/
├ videos/
└ documents/

```

---

## File Upload Flow

1. User uploads file
2. Backend saves file locally
3. Database stores file path
4. Message references file path

Example:

```

{
id: 42,
sender_id: 1,
receiver_id: 3,
type: "image",
file_url: "/uploads/images/photo1.png"
}

```

---

# Deployment Strategy

This project is intended only for:

- localhost development
- learning realtime messaging architecture

No production deployment is required.

Backend address:

```

[http://localhost:5000](http://localhost:5000)

```

Startup command:

```

npm start

```

Startup flow:

```

1 Backend server starts
2 SQLite database loads
3 Frontend builds
4 Electron launches
5 WebSocket connects to backend

```

---

# Security Considerations

Although this is a learning project, basic security should be implemented.

---

## Password Security

Passwords must be hashed using:

```

bcrypt

````

Example:

```javascript
bcrypt.hash(password, 10)
````

Plain text passwords must never be stored.

---

## JWT Authentication

Authentication uses JSON Web Tokens.

Recommended:

```
Token Expiry: 24 hours
Secret stored in .env
```

Example:

```
JWT_SECRET=super_secure_key
JWT_EXPIRE=24h
```

---

## Input Validation

All API inputs must be validated.

Recommended library:

```
express-validator
```

Validate:

* email format
* password length
* username length
* message size

---

## Rate Limiting

Prevent abuse.

Recommended middleware:

```
express-rate-limit
```

Example configuration:

```
100 requests per 15 minutes per IP
```

---

## CORS Configuration

Allow requests only from local application.

Example:

```javascript
app.use(cors({
  origin: "http://localhost"
}))
```

---

## File Upload Validation

Validate uploads before saving.

Checks:

* file type
* file extension
* file size

Recommended limits:

```
Max file size: 10MB
```

Allowed types:

```
jpg
png
mp4
pdf
```

---

## Basic XSS Protection

Sanitize user input before saving messages.

Backend library:

```
validator
```

Frontend library:

```
DOMPurify
```

---

# Scalability Notes

This project is a **learning replica**, so heavy scaling infrastructure is not required.

Current architecture:

```
Electron Client
      │
      │ WebSocket
      │
NodeJS + Socket.IO
      │
      │
SQLite Database
      │
Local File Storage
```

This setup supports:

* local testing
* small user groups
* LAN messaging

---

# Optional Scaling Improvements

If expanded later:

## Redis Socket Adapter

Allows multiple servers to share socket events.

```
Socket.IO Redis Adapter
```

---

## Message Queue

For large message throughput.

Possible tools:

```
BullMQ
RabbitMQ
Kafka
```

---

## External File Storage

Replace local storage with:

```
AWS S3
Cloudinary
```

---

## Horizontal Scaling

```
Client
  │
Load Balancer
  │
NodeJS Servers
  │
Redis
  │
Database
```

---

# Project Folder Structure

```
whatsapp-clone/

package.json
electron-builder.json
.env

scripts/
 ├ start.js
 └ build.js

server/
 ├ package.json
 └ src/
    ├ index.js
    ├ config/
    ├ controllers/
    ├ middleware/
    ├ models/
    ├ routes/
    ├ socket/
    └ utils/

client/
 ├ package.json
 ├ tailwind.config.js
 └ src/

electron/
 ├ main.js
 ├ preload.js
 └ window.js

dist/
```

---

# Single Command Execution

Run:

```
npm start
```

This will:

```
1 Start backend server
2 Build frontend
3 Launch Electron
4 Load UI
5 Connect WebSockets
```

---

# Final Tech Stack

```
Electron
React
TailwindCSS
NodeJS
Express
Socket.IO
SQLite
JWT
bcrypt
Vite
```

---

# Project Goal

This project focuses on:

* learning realtime messaging systems
* understanding WebSockets
* building Electron desktop apps
* practicing backend architecture

The goal is **simplicity and learning**, not production scale.

```

---
