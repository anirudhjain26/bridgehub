# BridgeHub Deployment Guide 🚀

## 📋 **Overview**

BridgeHub is a full-stack bridge game management application with:
- **Frontend**: Next.js 14 (React + TypeScript + Tailwind CSS)
- **Backend**: FastAPI (Python)
- **Database**: PostgreSQL

## 🎯 **Deployment Architecture**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │   Database      │
│   (Vercel)      │◄──►│   (Railway)     │◄──►│   (Neon/Planet) │
│   Next.js       │    │   FastAPI       │    │   PostgreSQL    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 **Step-by-Step Deployment**

### **Step 1: Prepare GitHub Repository**

1. **Initialize Git** (if not already done):
   ```bash
   git init
   git add .
   git commit -m "Initial commit: BridgeHub MVP"
   ```

2. **Create GitHub Repository**:
   - Go to [GitHub](https://github.com)
   - Create new repository: `bridgehub`
   - Make it public or private (your choice)

3. **Push to GitHub**:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/bridgehub.git
   git branch -M main
   git push -u origin main
   ```

### **Step 2: Deploy Backend (Railway - Recommended)**

#### **Option A: Railway (Free Tier Available)**

1. **Sign up**: Go to [Railway](https://railway.app)
2. **Connect GitHub**: Link your GitHub account
3. **Deploy from GitHub**:
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your `bridgehub` repository
   - Set root directory to `backend`

4. **Configure Environment Variables**:
   ```bash
   DATABASE_URL=your-postgresql-url
   SECRET_KEY=your-secret-key-here
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=30
   ALLOWED_ORIGINS=https://your-frontend-domain.vercel.app
   ENVIRONMENT=production
   ```

5. **Add PostgreSQL Database**:
   - In Railway dashboard, click "New"
   - Select "Database" → "PostgreSQL"
   - Copy the `DATABASE_URL` to your environment variables

6. **Deploy**:
   - Railway will automatically build and deploy
   - Note the generated URL (e.g., `https://your-app.railway.app`)

#### **Option B: Render (Alternative)**

1. **Sign up**: Go to [Render](https://render.com)
2. **Create Web Service**:
   - Connect GitHub repository
   - Set build command: `pip install -r requirements.txt`
   - Set start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - Set root directory to `backend`

3. **Configure Environment Variables** (same as Railway)

### **Step 3: Deploy Frontend (Vercel)**

1. **Sign up**: Go to [Vercel](https://vercel.com)
2. **Import Project**:
   - Click "New Project"
   - Import your GitHub repository
   - Set root directory to `frontend`

3. **Configure Build Settings**:
   - Framework Preset: Next.js
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Install Command: `npm install`

4. **Set Environment Variables**:
   ```bash
   NEXT_PUBLIC_API_URL=https://your-backend-url.railway.app
   ```

5. **Deploy**:
   - Click "Deploy"
   - Vercel will build and deploy your frontend
   - Note the generated URL (e.g., `https://your-app.vercel.app`)

### **Step 4: Update Backend CORS**

1. **Update ALLOWED_ORIGINS** in your backend environment variables:
   ```bash
   ALLOWED_ORIGINS=https://your-frontend-domain.vercel.app
   ```

2. **Redeploy backend** if needed

### **Step 5: Database Setup**

1. **Run Migrations**:
   ```bash
   # Connect to your deployed backend
   cd backend
   alembic upgrade head
   ```

2. **Verify Database Connection**:
   - Check your backend logs
   - Ensure no database connection errors

## 🔧 **Environment Variables Reference**

### **Backend (.env)**
```bash
# Database
DATABASE_URL=postgresql://username:password@host:port/database

# JWT
SECRET_KEY=your-super-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# CORS
ALLOWED_ORIGINS=https://your-frontend.vercel.app

# Environment
ENVIRONMENT=production
```

### **Frontend (.env.local)**
```bash
# API
NEXT_PUBLIC_API_URL=https://your-backend.railway.app
```

## 🧪 **Testing Deployment**

### **1. Test Backend API**
```bash
# Test health endpoint
curl https://your-backend.railway.app/health

# Test API docs
open https://your-backend.railway.app/docs
```

### **2. Test Frontend**
- Visit your Vercel URL
- Try to register/login
- Create a game and add results
- Test all features

### **3. Test Database**
- Create a game through the frontend
- Verify data appears in your database
- Test analytics features

## 🔍 **Troubleshooting**

### **Common Issues**

1. **CORS Errors**:
   - Ensure `ALLOWED_ORIGINS` includes your frontend URL
   - Check for trailing slashes

2. **Database Connection**:
   - Verify `DATABASE_URL` is correct
   - Check if database is accessible

3. **Build Errors**:
   - Check build logs in deployment platform
   - Verify all dependencies are in requirements.txt

4. **Environment Variables**:
   - Ensure all required variables are set
   - Check for typos in variable names

### **Debug Commands**

```bash
# Check backend logs
railway logs

# Check frontend build
vercel logs

# Test API locally
curl http://localhost:8000/health
```

## 📊 **Monitoring & Maintenance**

### **Health Checks**
- Backend: `https://your-backend.railway.app/health`
- Frontend: Your Vercel URL

### **Logs**
- Railway: Dashboard → Your app → Logs
- Vercel: Dashboard → Your project → Functions → Logs

### **Database Management**
- Railway: Dashboard → Database → Connect
- Render: Dashboard → Database → Connect

## 🎉 **Success Checklist**

- [ ] Backend deployed and accessible
- [ ] Frontend deployed and accessible
- [ ] Database connected and working
- [ ] User registration/login working
- [ ] Game creation working
- [ ] Result submission working
- [ ] Analytics working
- [ ] CORS configured correctly
- [ ] Environment variables set
- [ ] Domain URLs updated

## 🔗 **Useful Links**

- [Railway Documentation](https://docs.railway.app)
- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [FastAPI Deployment](https://fastapi.tiangolo.com/deployment/)

---

**Need Help?** Check the troubleshooting section or create an issue in your GitHub repository.
