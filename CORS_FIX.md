# Fixing CORS Error with Sanity

If you're getting a CORS error when fetching from Sanity, you need to configure CORS in your Sanity project settings.

## Quick Fix: Configure CORS in Sanity

1. **Go to Sanity Manage**: https://www.sanity.io/manage
2. **Select your project** (project ID: 52l97opy)
3. **Go to Settings** → **API** → **CORS origins**
4. **Add your localhost origin**:
   - Click "Add CORS origin"
   - Enter: `http://localhost:5173`
   - Check "Allow credentials" (optional)
   - Click "Save"

5. **For production**, also add your production domain:
   - Example: `https://yourdomain.com`

## Alternative: Use API Endpoint (Already Configured)

The code is already set to use the API endpoint (not CDN) in development, which should have CORS configured. If you still get errors:

1. Make sure you've added `http://localhost:5173` to CORS origins in Sanity
2. Hard refresh your browser (Ctrl+Shift+R)
3. Check browser console for any other errors

## Verify It's Working

After configuring CORS:
1. Refresh your app
2. Check browser console - you should see:
   - "✅ Sanity client configured with projectId: 52l97opy"
   - "Fetching all visible desktop files from Sanity..."
   - No CORS errors

If you still see CORS errors after adding the origin, wait a few minutes for the changes to propagate, then try again.

