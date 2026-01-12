export const onRequestGet: PagesFunction = async (context) => {
  const { request } = context;
  const url = new URL(request.url);
  const videoId = url.searchParams.get("videoId");

  if (!videoId) {
    return new Response(
      JSON.stringify({ error: "videoId parameter is required" }),
      {
        status: 400,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }

  try {
    // Extract video ID if full URL is provided
    const cleanVideoId = videoId.match(/[a-zA-Z0-9_-]{11}/)?.[0] || videoId;

    // Try to fetch view count from YouTube Data API v3
    // This requires an API key - if not available, return null
    const apiKey = context.env?.YOUTUBE_API_KEY;
    
    if (!apiKey) {
      // If no API key, try to scrape from YouTube page (less reliable)
      try {
        const videoUrl = `https://www.youtube.com/watch?v=${cleanVideoId}`;
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(videoUrl)}`;
        
        const response = await fetch(proxyUrl);
        
        // Check if response is OK and content-type is JSON
        if (!response.ok) {
          throw new Error(`Proxy returned ${response.status}`);
        }
        
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          throw new Error("Proxy returned non-JSON content");
        }
        
        const data = await response.json();
        
        // Check if data.contents exists and is a string
        if (!data || !data.contents || typeof data.contents !== "string") {
          throw new Error("Invalid proxy response structure");
        }
        
        const html = data.contents;

        // Try to extract view count from HTML
        // YouTube stores view count in various places in the HTML
        const viewCountMatch = html.match(/"viewCount":"(\d+)"/) || 
                              html.match(/"simpleText":"([\d,]+)\s+views"/) ||
                              html.match(/([\d,]+)\s+views/i);
        
        if (viewCountMatch) {
          const viewCountStr = viewCountMatch[1] || viewCountMatch[0];
          const viewCount = parseInt(viewCountStr.replace(/,/g, ""));
          if (!isNaN(viewCount)) {
            return new Response(JSON.stringify({ viewCount }), {
              headers: {
                "Content-Type": "application/json",
                "Access-Control-Allow-Origin": "*",
              },
            });
          }
        }
      } catch (error) {
        // Silently fail - will return null view count
      }
      return new Response(JSON.stringify({ viewCount: null, title: null }), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    // Use YouTube Data API v3 if API key is available
    const apiUrl = `https://www.googleapis.com/youtube/v3/videos?id=${cleanVideoId}&key=${apiKey}&part=statistics,snippet`;
    const response = await fetch(apiUrl);
    const data = await response.json();

    if (data.items && data.items.length > 0) {
      const item = data.items[0];
      const viewCount = parseInt(item.statistics.viewCount);
      const title = item.snippet?.title || null;
      return new Response(JSON.stringify({ viewCount, title }), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    return new Response(JSON.stringify({ viewCount: null, title: null }), {
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "Failed to fetch view count", message: String(error) }),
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

