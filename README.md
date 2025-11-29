# Pennywise : AI-Powered Trading Simulator & Personal Finance Mentor  

🎥 **Demo Video:** https://drive.google.com/file/d/1p0mrRHZ-XNltI5Gm4tR2_mAafJMwmjdK/view?usp=sharing  

Pennywise is a modern, learning-first trading simulator that blends **real stock market data**,  
**AI-driven financial guidance**, and **gamified learning** to help users understand investing  
without risking real money.

Designed for beginners who want clarity, confidence, and a structured path into personal finance.

---

## What Pennywise Offers

### • Realistic Trading Experience  
Virtual trading powered by live NSE data -  buy, sell, track P/L, and build your portfolio in a safe environment.

### • AI Mentor That Actually Guides  
Not a just chatbot but a financial mentor that analyses your goals, habits, trades, and portfolio to explain:
- how much SIP you need for long-term goals,  
- how to reach a target corpus,  
- whether you’re overexposed in a stock,  
- and what funds or strategies fit your timeline.

### • Learning Through Progression  
XP, levels, streaks, badges, missions, SIP calculator, and personalised suggestions that grow as you do.

### • Designed for Young Investors  
Clear explanations, real data, structured learning paths : without market noise or complexity overload.

---











A full-stack trading simulator application built with React + Vite and Node.js + Express.

## Project Structure

```
pennywise/
├── frontend/          # React + Vite + Tailwind + shadcn UI
│   ├── src/
│   │   ├── pages/     # Page components
│   │   ├── components/ # Reusable components
│   │   ├── hooks/     # Custom React hooks
│   │   ├── context/   # React Context (Auth)
│   │   ├── services/  # API service calls
│   │   └── lib/       # Utility functions
│   └── package.json
│
└── backend/           # Node.js + Express
    ├── routes/        # API route handlers
    ├── controllers/   # Business logic
    ├── utils/         # Utility functions
    └── package.json
```

## Setup Instructions

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (optional, defaults to `http://localhost:3000/api`):
```bash
VITE_API_URL=http://localhost:3000/api
```

4. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173` (or the port Vite assigns).

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```bash
PORT=3000
JWT_SECRET=your-secret-key-here
NODE_ENV=development
```

4. Start the server:
```bash
npm start
```

The backend API will be available at `http://localhost:3000`.

## Features

- **Authentication**: Sign up and sign in functionality
- **Protected Routes**: Authenticated users only can access simulator/mentor/trading
- **Modern UI**: Clean, classy fintech-gamified theme with gradients
- **API Routes**: 
  - `/api/auth` - Authentication
  - `/api/stocks` - Stock data
  - `/api/trade` - Trading operations
  - `/api/portfolio` - Portfolio management
  - `/api/mentor` - Mentor features
  - `/api/learning` - Learning content
  - `/api/health` - Health check

## Tech Stack

### Frontend
- React 18
- Vite
- Tailwind CSS
- shadcn UI (utility classes configured)
- React Router DOM
- Zustand (available, using Context API currently)
- Axios

### Backend
- Node.js
- Express
- CORS
- dotenv
- JWT (jsonwebtoken)
- bcryptjs
- File-based storage (user.json)

## Development

The project is set up with:
- CORS enabled for frontend-backend communication
- Environment variable support
- JWT-based authentication
- Protected route middleware
- Clean folder structure ready for expansion

