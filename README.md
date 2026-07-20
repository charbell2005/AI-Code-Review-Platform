# AI Code Review Platform

A production-quality full-stack AI-powered code review platform that analyzes source code using LLMs and provides professional feedback similar to GitHub Copilot or CodeRabbit.

## Features

- **AI-Powered Code Review** — Analyze code for bugs, security issues, performance, complexity, and code smells
- **Multi-Language Support** — Python, Java, JavaScript, TypeScript, C++, C#, Go, Rust, PHP
- **Multiple AI Providers** — OpenAI GPT-4o (default) and Ollama for local models
- **Interactive Dashboard** — Charts, metrics, and trend analysis
- **Code Explanation** — Highlight and explain any code block
- **Export** — Download reviews as Markdown, JSON, or PDF
- **Admin Panel** — User management, usage stats, and cost tracking
- **JWT Authentication** — Register, login, refresh tokens, password hashing

## Tech Stack

### Frontend
- React 18 + TypeScript
- Vite
- Tailwind CSS + shadcn/ui
- Monaco Editor
- Recharts
- React Router + React Query

### Backend
- FastAPI (Python 3.12)
- SQLAlchemy (async) + PostgreSQL
- Pydantic
- JWT Authentication
- Alembic Migrations

### Infrastructure
- Docker + Docker Compose
- GitHub Actions CI/CD
- PostgreSQL 16

## Quick Start

### Prerequisites
- Docker & Docker Compose
- OpenAI API key (or Ollama running locally)

### 1. Clone & Configure

```bash
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
```

### 2. Start with Docker

```bash
docker compose up --build
```

### 3. Access

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

### 4. Create an Account

1. Navigate to http://localhost:5173/register
2. Register with email, username, and password
3. Login and start reviewing code

## Development Setup

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Set up PostgreSQL database
createdb ai_code_review

# Run the server
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh token |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/me` | Get current user |

### Reviews
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/reviews/` | Create new review |
| GET | `/api/reviews/` | List reviews (paginated) |
| GET | `/api/reviews/{id}` | Get review detail |
| DELETE | `/api/reviews/{id}` | Delete review |
| POST | `/api/reviews/explain` | Explain code |
| GET | `/api/reviews/{id}/export/{format}` | Export (json/markdown) |

### Upload
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload/` | Upload files/folders |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Platform statistics |

## AI Analysis Output

Each review produces structured output including:

- **Overall Score** (0-100)
- **Summary** of the code
- **Bugs** with severity, explanation, and suggested fixes
- **Security Issues** (SQL injection, XSS, hardcoded secrets, etc.)
- **Performance** bottlenecks and optimization suggestions
- **Complexity** metrics (cyclomatic, maintainability, readability)
- **Code Smells** (long methods, duplication, magic numbers, etc.)
- **Best Practices** (SOLID, DRY, KISS, Clean Code)
- **Refactoring Suggestions** with rewritten code
- **Documentation** assessment and generation

## Database Schema

- `users` — User accounts
- `reviews` — Code review sessions
- `review_results` — AI analysis output
- `uploaded_files` — Uploaded source files
- `ai_models` — Available AI models
- `api_usage` — Token usage and cost tracking

## Project Structure

```
AI Code Review Platform/
├── backend/
│   ├── app/
│   │   ├── api/          # Route handlers
│   │   ├── ai/           # AI provider abstraction
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Business logic
│   │   └── utils/        # Security, helpers
│   ├── alembic/          # Database migrations
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── hooks/        # Custom hooks
│   │   ├── services/     # API client
│   │   └── types/        # TypeScript types
│   └── Dockerfile
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## License

MIT
