# Yeweg Chat

A modern real-time chat application built with PERN stack (PostgreSQL, Express, React, Node.js).

## Features

- Real-time messaging with polling
- Private and group chats
- Online/offline status tracking
- Message seen status (✓ sent, ✓✓ seen)
- Modern responsive UI (Discord/Telegram inspired)
- Dark/Light mode
- User search and group member management
- Clear chat functionality

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS
- **Backend**: Node.js, Express
- **Database**: PostgreSQL
- **Authentication**: JWT

## Getting Started

### Prerequisites

- Node.js (v18+)
- PostgreSQL (v14+)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/wubet34/Yeweg-Chat.git
cd Yeweg-Chat
```

2. Install server dependencies:
```bash
cd server
npm install
```

3. Install frontend dependencies:
```bash
cd ../frontend
npm install
```

4. Set up the database:
   - Create a PostgreSQL database
   - Run the SQL in `server/database.sql`
   - Configure environment variables

5. Create `.env` file in the server directory:
```env
JWT_SECRET=your_jwt_secret_here
DATABASE_URL=postgresql://user:password@localhost:5432/yeweg_chat
```

### Running the App

1. Start the server:
```bash
cd server
npm run dev
```

2. Start the frontend:
```bash
cd frontend
npm run dev
```

3. Open http://localhost:5173 in your browser

## Project Structure

```
├── frontend/
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── hooks/         # Custom hooks
│   │   ├── api/           # Axios config
│   │   └── utils/         # Utility functions
│   └── index.html
├── server/
│   ├── routes/            # API routes
│   ├── controllers/       # Route handlers
│   ├── middleware/        # Auth middleware
│   ├── config/            # Database config
│   └── database.sql       # Database schema
└── README.md
```

## API Endpoints

### Auth
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user
- `GET /auth/me` - Get current user
- `GET /auth/search` - Search users by username
- `GET /auth/contacts` - Get users from conversations

### Conversations
- `GET /conversations` - Get all conversations
- `POST /conversations` - Create conversation
- `POST /conversations/:id/add` - Add member to group

### Messages
- `GET /messages/:conversationId` - Get messages
- `POST /messages` - Send message
- `POST /messages/:conversationId/seen` - Mark as seen
- `DELETE /messages/conversation/:id` - Clear chat

## License

MIT
