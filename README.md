# BridgeHub 🃏

A comprehensive bridge game management application for tracking games, scoring, and analytics.

## 🚀 **Live Demo**

- **Frontend**: [https://bridgehub.vercel.app](https://bridgehub.vercel.app)
- **Backend API**: [https://bridgehub-api.railway.app](https://bridgehub-api.railway.app)
- **API Documentation**: [https://bridgehub-api.railway.app/docs](https://bridgehub-api.railway.app/docs)

## ✨ **Features**

- **🎮 Game Management**: Create and manage bridge games
- **📊 Scoring**: Automatic matchpoint and IMP calculations
- **📈 Analytics**: Advanced performance insights and trends
- **👥 User Management**: Registration, authentication, and profiles
- **📱 Responsive Design**: Works on desktop and mobile
- **🔗 Sharing**: Share games with public links
- **📋 Real-time Updates**: Live scoring and updates

## 🛠️ **Tech Stack**

### **Frontend**
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React Context
- **HTTP Client**: Axios
- **Forms**: React Hook Form
- **Notifications**: React Hot Toast

### **Backend**
- **Framework**: FastAPI
- **Language**: Python 3.11
- **Database**: PostgreSQL
- **ORM**: SQLAlchemy
- **Authentication**: JWT
- **Migrations**: Alembic
- **Real-time**: WebSockets

## 🚀 **Quick Start**

### **Prerequisites**
- Node.js 18+ and npm
- Python 3.11+
- PostgreSQL database

### **Local Development**

1. **Clone Repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/bridgehub.git
   cd bridgehub
   ```

2. **Backend Setup**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   
   # Set up environment variables
   cp env.example .env
   # Edit .env with your database URL and secret key
   
   # Run migrations
   alembic upgrade head
   
   # Start backend
   uvicorn main:app --reload
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   
   # Set up environment variables
   cp env.example .env.local
   # Edit .env.local with your backend URL
   
   # Start frontend
   npm run dev
   ```

4. **Access Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Docs: http://localhost:8000/docs

## 🚀 **Deployment**

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

### **Quick Deploy**
1. **Backend**: Deploy to [Railway](https://railway.app) or [Render](https://render.com)
2. **Frontend**: Deploy to [Vercel](https://vercel.com)
3. **Database**: Use [Neon](https://neon.tech) or [PlanetScale](https://planetscale.com)

## 📚 **Documentation**

- [Project Summary](./PROJECT_SUMMARY.md) - Detailed project overview
- [Setup Guide](./SETUP.md) - Development environment setup
- [Deployment Guide](./DEPLOYMENT.md) - Production deployment
- [Future Work](./FUTURE_WORK.md) - Feature roadmap and ideas

## 🎯 **Usage**

1. **Register/Login**: Create an account or sign in
2. **Create Game**: Start a new bridge game
3. **Add Boards**: Create hands for the game
4. **Submit Results**: Enter scores for each board
5. **View Analytics**: Analyze performance and trends
6. **Share Games**: Generate public links to share results

## 🔧 **API Endpoints**

### **Authentication**
- `POST /register` - User registration
- `POST /login` - User authentication
- `GET /me` - Get current user

### **Games**
- `GET /games` - List user's games
- `POST /games` - Create new game
- `GET /games/{id}` - Get game details
- `DELETE /games/{id}` - Delete game

### **Analytics**
- `GET /games/{id}/analytics` - Basic game analytics
- `GET /games/{id}/analytics/advanced` - Advanced analytics
- `GET /games/{id}/export/csv` - Export results to CSV

## 🤝 **Contributing**

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 **Acknowledgments**

- Bridge scoring rules and conventions
- FastAPI and Next.js communities
- All contributors and testers

---

**Built with ❤️ for the bridge community**
