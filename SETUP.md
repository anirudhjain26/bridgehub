# BridgeHub Setup Guide 🚀

This guide will walk you through setting up the complete BridgeHub application on your local machine.

## Prerequisites

Before you begin, make sure you have the following installed:

- **Python 3.8+** - [Download Python](https://www.python.org/downloads/)
- **Node.js 18+** - [Download Node.js](https://nodejs.org/)
- **PostgreSQL** - [Download PostgreSQL](https://www.postgresql.org/download/)

### Installing PostgreSQL

#### macOS (using Homebrew)
```bash
brew install postgresql
brew services start postgresql
```

#### Ubuntu/Debian
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

#### Windows
Download and install from [PostgreSQL official website](https://www.postgresql.org/download/windows/)

## Quick Start (Recommended)

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd bridgehub
   ```

2. **Run the startup script**
   ```bash
   ./start.sh
   ```

   This script will:
   - Check PostgreSQL status
   - Create the database
   - Set up Python virtual environment
   - Install all dependencies
   - Start both backend and frontend services

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

## Manual Setup

If you prefer to set up manually or the startup script doesn't work:

### 1. Database Setup

```bash
# Create the database
createdb bridgehub

# Or connect to PostgreSQL and create manually
psql postgres
CREATE DATABASE bridgehub;
\q
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create environment file
cp env.example .env

# Edit .env with your database credentials
# DATABASE_URL=postgresql://username:password@localhost:5432/bridgehub

# Start the backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the frontend
npm run dev
```

## Environment Configuration

### Backend (.env file)

Create a `.env` file in the `backend/` directory:

```env
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/bridgehub

# JWT Configuration
SECRET_KEY=your-secret-key-here-make-it-long-and-random
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# App Configuration
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
```

**Important**: Replace `username:password` with your actual PostgreSQL credentials.

### Frontend Configuration

The frontend will automatically connect to `http://localhost:8000` for the API. If you need to change this, create a `.env.local` file in the `frontend/` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Database Schema

The application will automatically create the following tables:

- **users** - User accounts and authentication
- **games** - Bridge game sessions
- **hands** - Individual boards within games
- **results** - Results submitted for each hand

## First Time Setup

1. **Start the application** using the startup script or manual setup
2. **Navigate to** http://localhost:3000
3. **Create an account** by clicking "Sign up"
4. **Log in** with your credentials
5. **Create your first game** by clicking "Create New Game"
6. **Add boards** to your game
7. **Submit results** for each board
8. **View analytics** to see pair rankings and scores

## Troubleshooting

### Common Issues

#### PostgreSQL Connection Error
```
Error: could not connect to server
```
**Solution**: Make sure PostgreSQL is running:
- macOS: `brew services start postgresql`
- Ubuntu: `sudo systemctl start postgresql`
- Windows: Check Services app for PostgreSQL service

#### Port Already in Use
```
Error: [Errno 48] Address already in use
```
**Solution**: Kill the process using the port:
```bash
# For port 8000 (backend)
lsof -ti:8000 | xargs kill -9

# For port 3000 (frontend)
lsof -ti:3000 | xargs kill -9
```

#### Module Not Found Errors
```
ModuleNotFoundError: No module named 'fastapi'
```
**Solution**: Make sure you're in the virtual environment:
```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt
```

#### Frontend Build Errors
```
Error: Cannot find module 'react'
```
**Solution**: Install Node.js dependencies:
```bash
cd frontend
npm install
```

### Getting Help

If you encounter issues:

1. Check the console output for error messages
2. Verify all prerequisites are installed
3. Ensure PostgreSQL is running and accessible
4. Check that ports 3000 and 8000 are available
5. Review the environment configuration

## Development

### Backend Development

- **API Documentation**: http://localhost:8000/docs
- **Realtime API**: http://localhost:8000/redoc
- **Code Location**: `backend/` directory
- **Main File**: `backend/main.py`

### Frontend Development

- **Development Server**: http://localhost:3000
- **Code Location**: `frontend/` directory
- **Main Pages**: `frontend/app/` directory

### Database Migrations

The application uses SQLAlchemy with automatic table creation. For production, consider using Alembic for migrations:

```bash
cd backend
alembic init alembic
alembic revision --autogenerate -m "Initial migration"
alembic upgrade head
```

## Production Deployment

For production deployment:

1. **Set `DEBUG=False`** in backend environment
2. **Use strong `SECRET_KEY`** for JWT tokens
3. **Configure proper database credentials**
4. **Set up reverse proxy** (nginx/Apache)
5. **Use production WSGI server** (gunicorn)
6. **Build frontend** with `npm run build`
7. **Set up SSL certificates**

## Support

For additional support or questions, please refer to the project documentation or create an issue in the repository.
