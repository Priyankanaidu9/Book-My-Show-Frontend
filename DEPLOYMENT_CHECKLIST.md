# Vercel Deployment Checklist

## ✅ Pre-Deployment Checklist

- [x] API configuration created (`src/config/api.js`)
- [x] All axios calls updated to use configured API instance
- [x] Socket.io configuration updated
- [x] Vercel configuration file created (`vercel.json`)
- [x] Build configuration optimized in `vite.config.js`

## 🚀 Deployment Steps

### 1. Set Environment Variables in Vercel

**CRITICAL:** You must set these before or immediately after deployment:

1. Go to your Vercel project → **Settings** → **Environment Variables**
2. Add these variables for **Production**, **Preview**, and **Development**:

```
VITE_API_URL = https://book-my-show-backend-production.up.railway.app
VITE_SOCKET_URL = https://book-my-show-backend-production.up.railway.app
```

3. **Redeploy** after adding environment variables (they're embedded at build time)

### 2. Deploy to Vercel

**Option A: Via Vercel Dashboard**
1. Push code to GitHub
2. Go to https://vercel.com/new
3. Import your repository
4. Set **Root Directory** to `frontend` (if repo has both frontend/backend)
5. Vercel will auto-detect Vite
6. Click **Deploy**

**Option B: Via Vercel CLI**
```bash
cd frontend
npm i -g vercel
vercel
```

### 3. Verify Deployment

After deployment, check:
- [ ] Frontend loads without errors
- [ ] API calls work (check Network tab in browser DevTools)
- [ ] Socket.io connections work (for seat selection)
- [ ] No CORS errors in console
- [ ] Authentication works (login/register)

## 🔧 Troubleshooting

### Environment Variables Not Working?
- Variables must start with `VITE_` to be accessible in the app
- Must redeploy after adding/changing variables
- Check that variables are set for the correct environment

### CORS Errors?
- Ensure your Railway backend has CORS configured to allow your Vercel domain
- Check backend CORS settings include: `https://your-vercel-app.vercel.app`

### Socket.io Not Connecting?
- Verify `VITE_SOCKET_URL` is set correctly
- Check that Railway backend supports WebSocket connections
- Check browser console for connection errors

### Build Fails?
- Ensure `package.json` has correct build script: `"build": "vite build"`
- Check that all dependencies are in `package.json`
- Review build logs in Vercel dashboard

## 📝 Important Notes

- **Environment variables are embedded at build time** - changes require redeployment
- The API configuration automatically adds `https://` if protocol is missing
- Socket.io will fall back to API URL if `VITE_SOCKET_URL` is not set
- For local development, you can use `.env` file or rely on Vite proxy

## 🔗 Useful Links

- Vercel Dashboard: https://vercel.com/dashboard
- Vercel Docs: https://vercel.com/docs
- Your Backend: https://book-my-show-backend-production.up.railway.app

