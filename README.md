# Bangmod Hackathon Discord Verification System

## Warning Before Use

This project is the result of combining several of my personal projects through rebasing and merging them together. It includes code I wrote myself + some AI-generated parts (mainly simple queries, small modules, and repetitive data fetching functions that don't require much effort to implement). Most of it is rebased from existing code, so it may not be perfect. Please use with caution.

## What is this system?

A Discord Verification system for **Bangmod Hackathon 2025** that helps students verify their identity and join the Discord Server safely.

### Main Features
- **Discord Bot** - Handles `/verify` commands in Discord
- **Web Dashboard** - For admins to manage the system
- **Student Management** - Manage student and team data
- **Verification Flow** - Step-by-step identity verification system
- **Analytics** - Track usage statistics

## Architecture

```
├── backend/          # Node.js + Express + TypeScript
├── frontend/         # React + Vite + Tailwind CSS
├── database/         # PostgreSQL migrations & seeds
└── docker-compose.yml # Docker setup
```

### Tech Stack
- **Backend**: Node.js, Express, TypeScript, PostgreSQL
- **Frontend**: React, Vite, Tailwind CSS, TypeScript
- **Database**: PostgreSQL
- **Discord**: discord.js
- **Deployment**: Docker

## Installation and Setup

### Method 1: Docker (Recommended)
```bash
# Clone the project
git clone <repo-url>
cd BangModHackathon2025-discord-verify

# Copy environment files
cp backend/env.example backend/.env
cp frontend/env.example frontend/.env

# Edit environment variables in .env files
# Then run
docker-compose up -d
```

### Method 2: Manual Setup
```bash
# 1. Setup Database
cd database
npm install
npm run setup  # migrate + seed

# 2. Setup Backend
cd ../backend
npm install
npm run dev

# 3. Setup Frontend
cd ../frontend
npm install
npm run dev
```

## Environment Variables

### Backend (.env)
```env
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/bangmodhackathon
DB_HOST=localhost
DB_PORT=5432
DB_NAME=bangmodhackathon
DB_USER=postgres
DB_PASSWORD=postgres

# Discord Bot
DISCORD_BOT_TOKEN=your_discord_bot_token
DISCORD_CLIENT_ID=your_discord_client_id
DISCORD_GUILD_ID=your_discord_server_id

# JWT
JWT_SECRET=your_jwt_secret

# Server
PORT=3000
NODE_ENV=development
```

### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_NODE_ENV=development
```

## Usage

### For Students
1. Join the Bangmod Hackathon Discord Server
2. Use the `/verify` command in Discord
3. The system will send a verification link
4. Fill in the required information
5. Wait for admin approval

### For Admins
1. Access the Web Dashboard
2. View the list of students waiting for verification
3. Review information and approve/reject
4. Manage school and team data

## Database Schema

### Main Tables
- `users` - Discord user data
- `students` - Student data
- `schools` - School data
- `teams` - Team data
- `admin_users` - Admin user data
- `verification_logs` - Verification records

## Security Assessment

**This project has basic security measures in place but can be improved for production use:**

### Current Security Features:
✅ **JWT Authentication** - Properly implemented with token validation  
✅ **Password Hashing** - Using bcrypt for secure password storage  
✅ **SQL Injection Protection** - Using parameterized queries  
✅ **Role-based Access Control** - Admin and super_admin roles  
✅ **CORS Configuration** - Properly configured with specific origins  
✅ **Input Validation** - Basic validation exists in most endpoints  

### Areas for Improvement:
1. **Rate Limiting** - Some API endpoints skip rate limiting (can be improved)
2. **Security Headers** - Missing helmet middleware (recommended for production)
3. **Environment Variables** - Default values should be changed in production

### Production Recommendations:
```bash
# Install additional security packages
npm install helmet joi

# Update environment variables for production
JWT_SECRET=your-very-strong-secret-key-here
DB_PASSWORD=your-strong-database-password
CORS_ORIGIN=https://yourdomain.com
```

**The system is secure for development and testing. For production deployment, consider implementing the recommended improvements.**

## Potential Issues

Since this project combines multiple projects, you may encounter these issues:

1. **Environment Variables** - Make sure .env files are configured correctly
2. **Database Connection** - Check PostgreSQL connection
3. **Discord Bot Permissions** - Verify bot permissions in Discord
4. **Port Conflicts** - Ensure ports 3000, 5173 are available
5. **Dependencies** - Run `npm install` in all folders

## Contributing

If you find bugs or want to add features:
1. Create a new issue
2. Fork the project
3. Create a feature branch
4. Submit a pull request

## License

MIT License

## Author

Created by tikpoptv for Bangmod Hackathon 2025

---

**Note**: This project is still in development and may have bugs or incomplete features. Please report any issues you encounter.
