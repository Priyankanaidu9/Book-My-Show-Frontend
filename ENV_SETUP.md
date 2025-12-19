# Environment Setup for Frontend

## Production Configuration

### For Vercel Deployment

Set these environment variables in your Vercel project settings (Settings → Environment Variables):

```env
VITE_API_URL=https://book-my-show-backend-production.up.railway.app
VITE_SOCKET_URL=https://book-my-show-backend-production.up.railway.app
```

**Important:** After adding/changing environment variables in Vercel, you must **redeploy** your application for them to take effect.

### For Local Development

Create a `.env` file in the `frontend` directory with the following content:

```env
VITE_API_URL=https://book-my-show-backend-production.up.railway.app
VITE_SOCKET_URL=https://book-my-show-backend-production.up.railway.app
```

Or for local backend development:
```env
VITE_API_URL=
VITE_SOCKET_URL=http://localhost:5000
```

If you don't create a `.env` file, the app will use Vite's proxy configuration for development (localhost:5000).

## How It Works

- The frontend uses a centralized API configuration in `src/config/api.js`
- All API calls now use the configured axios instance which automatically uses the `VITE_API_URL` environment variable
- If `VITE_API_URL` is not set, it defaults to an empty string, which means relative URLs will be used (works with Vite proxy in development)
- Socket.io connections use `VITE_SOCKET_URL` or fall back to `VITE_API_URL` if not set
- The API configuration automatically adds `https://` protocol if missing

## Deployment Platforms

### Vercel
See `VERCEL_DEPLOYMENT.md` for detailed Vercel deployment instructions.

### Other Platforms
When deploying to other platforms:
1. Set the `VITE_API_URL` environment variable in your deployment platform
2. Set the `VITE_SOCKET_URL` environment variable (usually same as API URL)
3. Rebuild the frontend application

**Note:** Environment variables starting with `VITE_` are embedded at build time, so make sure to rebuild after changing them.

