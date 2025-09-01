
# BridgeHub

BridgeHub is a full-stack web application for managing bridge card games, scoring, and analytics. It is designed for bridge players, clubs, and tournament organizers to efficiently track games, submit results, and analyze performance.

## Screenshots

Below are some representative screenshots of the application:

![Login Page](/docs/images/login.png)
![Games List](/docs/images/games.png)
![Public Game View](/docs/images/public-view.png)
![Advanced Analytics](/docs/images/adv-analytics.png)

## Features

- Game management: Create, view, and manage bridge games
- Scoring: Automatic matchpoint and IMP calculations
- Analytics: Performance insights and trends
- User management: Registration, authentication, and profiles
- Responsive design: Works on desktop and mobile
- Real-time updates: Live scoring and analytics
- Public sharing: Share games with public links

## Use Case

BridgeHub is intended for:
- Bridge players who want to track their games and performance
- Clubs and tournament organizers who need a digital solution for game management
- Users interested in advanced analytics and historical trends

## Technical Details

BridgeHub is built with a modern tech stack:

### Frontend
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- React Context for state management
- Axios for HTTP requests
- React Hook Form for forms
- React Hot Toast for notifications

### Backend
- FastAPI (Python 3.11)
- PostgreSQL
- SQLAlchemy ORM
- JWT authentication
- Alembic for migrations
- WebSockets for real-time updates

## API Endpoints

### Authentication
- `POST /register` - User registration
- `POST /login` - User authentication
- `GET /me` - Get current user

### Games
- `GET /games` - List user's games
- `POST /games` - Create new game
- `GET /games/{id}` - Get game details
- `DELETE /games/{id}` - Delete game

### Analytics
- `GET /games/{id}/analytics` - Basic game analytics
- `GET /games/{id}/analytics/advanced` - Advanced analytics
- `GET /games/{id}/export/csv` - Export results to CSV

## Project Structure

```
bridgehub/
├── backend/                 # FastAPI backend
│   ├── main.py             # Main application
│   ├── models.py           # Database models
│   ├── schemas.py          # Pydantic schemas
│   ├── auth.py             # Authentication logic
│   ├── scoring.py          # Bridge scoring engine
│   ├── database.py         # Database connection
│   └── requirements.txt    # Python dependencies
├── frontend/               # Next.js frontend
│   ├── app/                # App router pages
│   ├── contexts/           # React contexts
│   ├── lib/                # Utility functions
│   └── package.json        # Node.js dependencies
├── start.sh                # Startup script
├── README.md               # Project overview
├── SETUP.md                # Setup instructions
└── PROJECT_SUMMARY.md      # Project summary
```

## Setup / Quick Start

### Prerequisites
- Node.js 18+ and npm
- Python 3.11+
- PostgreSQL database

### Local Development

1. Clone the repository
   ```bash
   git clone https://github.com/YOUR_USERNAME/bridgehub.git
   cd bridgehub
   ```

2. Run the startup script (recommended)
   ```bash
   ./start.sh
   ```

   This will:
   - Check PostgreSQL status
   - Create the database
   - Set up Python virtual environment
   - Install dependencies
   - Start backend and frontend services

3. Access the application
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

For manual setup or troubleshooting, see [SETUP.md](./SETUP.md).

## Documentation

- [Project Summary](./PROJECT_SUMMARY.md)
- [Setup Guide](./SETUP.md)
- [Deployment Guide](./DEPLOYMENT.md)
- [Future Work](./FUTURE_WORK.md)

## License

MIT License. See [LICENSE](LICENSE) for details.
