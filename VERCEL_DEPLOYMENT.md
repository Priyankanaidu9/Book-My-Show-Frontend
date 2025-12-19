# Vercel Deployment Guide

## Prerequisites
- A Vercel account (sign up at https://vercel.com)
- Your backend deployed on Railway at: `https://book-my-show-backend-production.up.railway.app`

## Step 1: Set Environment Variables in Vercel

After deploying to Vercel, you need to set the following environment variables in your Vercel project settings:

1. Go to your project on Vercel Dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add the following variables:

```
VITE_API_URL = https://book-my-show-backend-production.up.railway.app
VITE_SOCKET_URL = https://book-my-show-backend-production.up.railway.app
```

**Important:** 
- Make sure to add these for **Production**, **Preview**, and **Development** environments
- After adding environment variables, you need to **redeploy** your application for them to take effect

## Step 2: Deploy to Vercel

### Option A: Deploy via Vercel CLI

1. Install Vercel CLI:
```bash
npm i -g vercel
```

2. Navigate to the frontend directory:
```bash
cd frontend
```

3. Deploy:
```bash
vercel
```

4. Follow the prompts to link your project

### Option B: Deploy via GitHub Integration

1. Push your code to GitHub
2. Go to https://vercel.com/new
3. Import your repository
4. Configure the project:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend` (if your repo has both frontend and backend)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Add environment variables (as described in Step 1)
6. Click **Deploy**

## Step 3: Verify Deployment

After deployment:
1. Check that your frontend is accessible
2. Test API calls to ensure they're connecting to your Railway backend
3. Check browser console for any CORS or connection errors

## Troubleshooting

### CORS Issues
If you encounter CORS errors, make sure your backend (Railway) has CORS configured to allow requests from your Vercel domain.

### Environment Variables Not Working
- Environment variables starting with `VITE_` are embedded at build time
- After adding/changing environment variables, you must **redeploy** the application
- Check that variables are set for the correct environment (Production/Preview/Development)

### Socket.io Connection Issues
- Ensure `VITE_SOCKET_URL` is set correctly
- Check that your backend supports WebSocket connections
- Verify that the Railway backend allows WebSocket connections

## Build Configuration

The project uses:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Framework:** Vite

These are automatically detected by Vercel, but you can override them in the Vercel dashboard if needed.

