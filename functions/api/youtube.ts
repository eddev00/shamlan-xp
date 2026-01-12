export const onRequestGet: PagesFunction = async (context) => {
  const { request } = context;
  const url = new URL(request.url);
  const channelHandle = url.searchParams.get("channel") || "ShamlanAlameri";
  const maxResults = parseInt(url.searchParams.get("maxResults") || "5");

  try {
    // First, get the channel ID from the handle
    // For @ShamlanAlameri, we need to convert to channel ID
    // Using YouTube Data API v3 - this requires an API key
    // For now, we'll use a workaround with RSS feed or public data
    
    // Alternative: Use YouTube's public RSS feed for channel uploads
    // Format: https://www.youtube.com/feeds/videos.xml?channel_id=CHANNEL_ID
    // Or: https://www.youtube.com/feeds/videos.xml?user=USERNAME
    
    // Since we have @ShamlanAlameri, let's try to get videos using search
    // We'll use a CORS proxy to fetch from YouTube's public endpoints
    
    const searchUrl = `https://www.youtube.com/@${channelHandle}/shorts`;
    
    // For now, return mock data structure
    // In production, you'd need to:
    // 1. Get channel ID from handle using YouTube Data API
    // 2. Get uploads playlist ID
    // 3. Get videos from that playlist
    
    // Using a workaround: fetch from YouTube's public page and parse
    // This is a simplified approach - in production, use YouTube Data API v3 with API key
    
    const response = await fetch(
      `https://api.allorigins.win/get?url=${encodeURIComponent(
        `https://www.youtube.com/@${channelHandle}/shorts`
      )}`
    );
    
    const data = await response.json();
    
    // Parse HTML to extract video data (simplified - in production use API)
    // For now, return a structure that the frontend can use
    
    // Mock data structure - replace with actual API call
    const mockVideos = [
      {
        id: "CSp_wRyK2ng",
        title: "Sample Video 1",
        thumbnail: "https://img.youtube.com/vi/CSp_wRyK2ng/mqdefault.jpg",
      },
      {
        id: "dQw4w9WgXcQ",
        title: "Sample Video 2",
        thumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
      },
      {
        id: "jNQXAC9IVRw",
        title: "Sample Video 3",
        thumbnail: "https://img.youtube.com/vi/jNQXAC9IVRw/mqdefault.jpg",
      },
      {
        id: "9bZkp7q19f0",
        title: "Sample Video 4",
        thumbnail: "https://img.youtube.com/vi/9bZkp7q19f0/mqdefault.jpg",
      },
      {
        id: "kJQP7kiw5Fk",
        title: "Sample Video 5",
        thumbnail: "https://img.youtube.com/vi/kJQP7kiw5Fk/mqdefault.jpg",
      },
    ];

    return new Response(JSON.stringify({ videos: mockVideos.slice(0, maxResults) }), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Failed to fetch videos", message: String(error) }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
};

