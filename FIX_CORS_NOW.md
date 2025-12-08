# ⚠️ URGENT: Fix CORS Error - Required Step

The proxy workaround isn't working because Sanity's client uses XMLHttpRequest. **You MUST configure CORS in Sanity** for this to work.

## Step-by-Step Instructions

### 1. Go to Sanity Manage
Visit: **https://www.sanity.io/manage**

### 2. Select Your Project
- Find and click on your project (ID: `52l97opy`)

### 3. Navigate to API Settings
- Click **"Settings"** (gear icon) in the left sidebar
- Click **"API"** in the settings menu
- Scroll down to **"CORS origins"** section

### 4. Add Your Localhost Origin
- Click **"Add CORS origin"** button
- In the **"Origin"** field, enter: `http://localhost:5173`
  - (If your Vite dev server uses a different port, use that instead)
- **Optionally** check "Allow credentials" (not required for read-only)
- Click **"Save"**

### 5. Wait and Refresh
- Wait 1-2 minutes for changes to propagate
- **Hard refresh** your browser (Ctrl+Shift+R or Cmd+Shift+R)
- The CORS error should be gone!

## Alternative: Allow All Localhost Ports (Development Only)

If you want to allow any localhost port (easier for development):

- Add: `http://localhost:*`
- This allows all localhost ports

## Verify It's Working

After adding CORS:
1. Check browser console - no more CORS errors
2. Your song should appear on the desktop
3. You should see successful API requests

## Still Not Working?

1. **Double-check the port**: Make sure you added the exact port Vite is using
2. **Check the origin format**: Must be exactly `http://localhost:5173` (no trailing slash)
3. **Wait longer**: Sometimes it takes 2-3 minutes for CORS changes to propagate
4. **Try a different browser**: Sometimes browser cache can cause issues

---

**This is the ONLY way to fix the CORS error.** The proxy workaround doesn't work because Sanity's client uses XMLHttpRequest internally.

