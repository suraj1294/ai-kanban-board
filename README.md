# AI Kanban Board

An intelligent, real-time kanban board application powered by AI. This project combines a modern frontend built with Vue.js/Nuxt with a robust NestJS backend to provide a seamless task management experience enhanced with AI capabilities.

## Features

- **Real-time Updates**: Live collaboration using Socket.io for instant synchronization across clients
- **AI-Powered**: Integration with multiple AI providers (Google Gemini, ZAI) for intelligent task suggestions and assistance
- **Modern Frontend**: Built with Vue.js 3 and Nuxt for a responsive, interactive user experience
- **Secure Authentication**: JWT-based authentication with bcrypt password hashing
- **Database Persistence**: PostgreSQL with TypeORM for robust data management
- **Docker Ready**: Full Docker support for containerized deployment
- **Drag & Drop**: Intuitive kanban board interface with drag-and-drop functionality
- **TypeScript**: End-to-end type safety with TypeScript across frontend and backend

## Project Structure

```
├── backend-nest/              # NestJS backend (primary)
│   ├── src/
│   │   ├── database/         # Database configuration and migrations
│   │   ├── modules/          # Feature modules (boards, auth, etc.)
│   │   └── main.ts           # Application entry point
│   └── package.json
├── frontend/
│   └── AIKanbanBoard-vue/    # Vue.js 3 frontend
│       ├── src/
│       │   ├── components/   # Vue components
│       │   ├── views/        # Page views
│       │   └── App.vue       # Root component
│       └── package.json
├── nuxt-ai-kanban/           # Nuxt 4 frontend (alternative)
│   ├── app.vue
│   ├── components/
│   ├── pages/
│   └── package.json
├── backend/                  # Legacy Express backend (deprecated)
├── docker-compose.yml
├── .env.docker.example       # Docker environment configuration
└── README.md
```

## Tech Stack

### Backend
- **Framework**: NestJS 11.x
- **Database**: PostgreSQL with TypeORM 0.3
- **Authentication**: JWT (via @nestjs/jwt) with Passport.js
- **Real-time**: Socket.io
- **AI Integration**: Google Generative AI SDK
- **Runtime**: Node.js with TypeScript

### Frontend Options

#### Vue.js Option
- **Framework**: Vue 3.5
- **Build Tool**: Vite
- **Styling**: TailwindCSS
- **Real-time**: Socket.io-client
- **Type Safety**: TypeScript

#### Nuxt Option
- **Framework**: Nuxt 4.5 with Vue 3.5
- **Styling**: TailwindCSS 4.x
- **UI Components**: Lucide Vue icons
- **Animations**: Motion-v
- **Real-time**: Socket.io-client
- **Toast Notifications**: Vue Sonner
- **Draggable**: Vue Draggable Plus

## Getting Started

### Prerequisites
- Node.js 18+ and npm/yarn
- PostgreSQL 12+ (local or cloud-hosted)
- Optional: Docker and Docker Compose for containerized setup

### Environment Setup

1. **Copy environment configuration**:
   ```bash
   cp .env.docker.example .env
   ```

2. **Update `.env` with your values**:
   ```env
   # Database
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DB_NAME?sslmode=require
   
   # Authentication
   JWT_SECRET=your-strong-secret-key
   JWT_EXPIRES_IN=7d
   COOKIE_NAME=kanban_token
   COOKIE_SAME_SITE=lax
   
   # AI Provider
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=gemini-2.0-flash
   
   # Alternative AI Provider
   ZAI_API_KEY=your-zai-api-key
   ZAI_MODEL=glm-4.5-flash
   ```

### Backend Setup

1. **Install dependencies**:
   ```bash
   cd backend-nest
   npm install
   ```

2. **Initialize database** (if needed):
   ```bash
   npm run db:init
   ```

3. **Seed sample data** (optional):
   ```bash
   npm run db:seed
   ```

4. **Start development server**:
   ```bash
   npm run start:dev
   ```

   The backend will be available at `http://localhost:3000`

### Frontend Setup

#### Vue.js Option

1. **Install dependencies**:
   ```bash
   cd frontend/AIKanbanBoard-vue
   npm install
   ```

2. **Start development server**:
   ```bash
   npm run dev
   ```

   The frontend will be available at `http://localhost:5173`

#### Nuxt Option

1. **Install dependencies**:
   ```bash
   cd nuxt-ai-kanban
   npm install
   ```

2. **Start development server**:
   ```bash
   npm run dev
   ```

   The frontend will be available at `http://localhost:3000`

### Docker Setup

1. **Ensure PostgreSQL is running** (Docker or local):
   ```bash
   # If using Docker for PostgreSQL
   docker run -d \
     --name postgres-kanban \
     -e POSTGRES_PASSWORD=postgres \
     -p 5432:5432 \
     postgres:16
   ```

2. **Update `.env`** with your database host

3. **Build and run with Docker Compose**:
   ```bash
   docker-compose up --build
   ```

## Available Scripts

### Backend (backend-nest/)

```bash
npm run build              # Build for production
npm run build:full        # Build frontend and backend
npm run start             # Start production server
npm run start:dev         # Start development server with watch
npm run start:debug       # Start with debugging
npm run lint              # Run ESLint
npm run format            # Format code with Prettier
npm run test              # Run unit tests
npm run test:watch       # Run tests in watch mode
npm run test:cov         # Run tests with coverage
npm run test:e2e         # Run end-to-end tests
npm run db:seed          # Seed database with sample data
npm run db:init          # Initialize database schema
npm run db:clear         # Clear all database tables
```

### Frontend (Vue.js)

```bash
npm run dev               # Start development server
npm run build            # Build for production
npm run preview          # Preview production build
npm run type-check       # Type check with TypeScript
```

### Frontend (Nuxt)

```bash
npm run dev              # Start development server
npm run build            # Build for production
npm run generate         # Generate static site
npm run preview          # Preview production build
npm run typecheck        # Type check with TypeScript
```

## API Documentation

The backend exposes REST endpoints and WebSocket connections for real-time updates.

### Key Endpoints
- `GET /api/boards` - List all boards
- `POST /api/boards` - Create new board
- `GET /api/boards/:id` - Get board details
- `PUT /api/boards/:id` - Update board
- `DELETE /api/boards/:id` - Delete board
- `GET /api/auth/profile` - Get current user
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

WebSocket events are emitted for real-time board updates.

## Database Schema

The application uses TypeORM for database management. Key entities include:
- **Users**: User accounts with authentication
- **Boards**: Kanban boards
- **Tasks/Cards**: Individual tasks within boards
- **Activity Log**: Track changes and actions
- **Comments**: Comments on tasks

## Configuration

### Environment Variables

```env
# Server
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL=postgresql://...

# Authentication
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
COOKIE_NAME=kanban_token
COOKIE_SAME_SITE=lax

# Client
CLIENT_URL=http://localhost:5051

# AI Providers
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.0-flash
ZAI_API_KEY=...
ZAI_MODEL=glm-4.5-flash
ZAI_BASE_URL=https://api.z.ai/api/paas/v4
```

## Development Workflow

1. **Backend Changes**: The development server watches for changes in `src/` and auto-recompiles
2. **Frontend Changes**: Vite/Nuxt dev server provides hot module replacement (HMR)
3. **Database Changes**: Use TypeORM migrations and seed scripts
4. **Git Workflow**: Follow conventional commits for better history

## Testing

```bash
# Backend unit tests
cd backend-nest && npm run test

# Backend with coverage
npm run test:cov

# E2E tests
npm run test:e2e
```

## Deployment

### Production Build

```bash
# Build frontend
cd frontend/AIKanbanBoard-vue
npm run build

# Or for Nuxt
cd nuxt-ai-kanban
npm run build

# Build backend
cd backend-nest
npm run build

# Start production server
npm run start:prod
```

### Docker Deployment

```bash
docker-compose -f docker-compose.yml up -d
```

### Environment for Production
- Set `NODE_ENV=production`
- Use strong `JWT_SECRET`
- Enable `COOKIE_SECURE=true` (if using HTTPS)
- Configure proper database SSL
- Set `CLIENT_URL` to your production domain

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check `DATABASE_URL` format
- Ensure database user has proper permissions
- Try `npm run db:init` to initialize schema

### Socket.io Connection Issues
- Ensure backend is running on the correct port
- Check firewall rules for WebSocket connections
- Verify `CLIENT_URL` matches frontend origin

### AI Provider Issues
- Verify API keys are correctly set
- Check rate limits on API providers
- Ensure network connectivity for API calls

## Contributing

When contributing to this project:
1. Follow the existing code style (TypeScript, ESLint, Prettier)
2. Write tests for new features
3. Update documentation as needed
4. Use conventional commits
5. Submit pull requests with clear descriptions

## License

UNLICENSED

## Author

Suraj Patil (suraj.patil@komaxgroup.com)

## Support

For issues, questions, or contributions, please check the project's issue tracker or contact the development team.

---

**Last Updated**: August 30, 2026
