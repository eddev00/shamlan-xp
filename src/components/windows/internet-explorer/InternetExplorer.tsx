import { useState, useEffect, useRef, useMemo } from "react";
import "./InternetExplorer.css";
import { fetchYouTubeConfig } from "../../../services/sanityService";
import type { YouTubeVideo } from "../../../config/youtubeConfig";

// Utility function to detect if text contains Arabic characters
const containsArabic = (text: string): boolean => {
  const arabicRegex = /[\u0600-\u06FF]/;
  return arabicRegex.test(text);
};

// Format view count to readable format (e.g., 1.2M, 500K)
const formatViewCount = (count: number | undefined): string => {
  if (!count) return "";
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M views`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}K views`;
  }
  return `${count} views`;
};

type InternetExplorerProps = {
  initialUrl?: string;
};

type Tab = {
  id: string;
  url: string;
  title: string;
  icon?: string;
};

export function InternetExplorer({
  initialUrl = "about:home",
}: InternetExplorerProps) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [tabs, setTabs] = useState<Tab[]>([
    {
      id: "1",
      url: "about:home",
      title: "YouTube",
      icon: "./assets/socials/youtube.webp",
    },
    {
      id: "2",
      url: "about:google",
      title: "Google",
      icon: "./assets/gui/toolbar/webpage.png",
    },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("1");
  const [addressBarValue, setAddressBarValue] = useState(
    "https://www.youtube.com"
  );
  const [canGoBack] = useState(false);
  const [canGoForward] = useState(false);
  const [, setIsLoading] = useState(false);
  const [videoTitle, setVideoTitle] = useState<string>("Loading...");
  const [selectedVideoId, setSelectedVideoId] = useState<string>("");
  const [channelVideos, setChannelVideos] = useState<YouTubeVideo[]>([]);
  const [isLoadingVideos, setIsLoadingVideos] = useState<boolean>(true);
  const [isLoadingVideo, setIsLoadingVideo] = useState<boolean>(true);
  
  // Get currently selected video data
  const currentVideo = channelVideos.find((v) => v.videoId === selectedVideoId);
  
  // Generate likes relative to view count (1-5% of views, consistent per video)
  const videoLikes = useMemo(() => {
    if (!selectedVideoId || !currentVideo?.viewCount) return 0;
    
    // Use videoId as seed for consistent percentage per video (between 1-5%)
    let hash = 0;
    for (let i = 0; i < selectedVideoId.length; i++) {
      const char = selectedVideoId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    
    // Generate percentage between 1% and 5% (0.01 to 0.05)
    const percentage = 0.01 + (Math.abs(hash) % 400) / 10000; // 1% to 5%
    const likes = Math.floor(currentVideo.viewCount * percentage);
    
    return likes;
  }, [selectedVideoId, currentVideo?.viewCount]);
  const iframeRefs = useRef<Record<string, HTMLIFrameElement | null>>({});
  const addressBarRef = useRef<HTMLInputElement>(null);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];
  const currentUrl = activeTab?.url || initialUrl;
  
  // Generate video-specific comments (different for each video, consistent per video)
  const videoComments = useMemo(() => {
    if (!selectedVideoId) return [];
    
    // Use videoId as seed for consistent comments per video
    let hash = 0;
    for (let i = 0; i < selectedVideoId.length; i++) {
      const char = selectedVideoId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    const comments = [
      "Nice video!",
      "first",
      "Great content!",
      "Love this!",
      "Awesome!",
      "Thanks for sharing",
      "Helpful video",
      "Well done!",
    ];
    
    const usernames = [
      "Subscriber2094",
      "Subscriber3052",
      "Subscriber456",
      "Subscriber789",
      "Subscriber654",
      "Subscriber987",
      "Subscriber321",
      "Subscriber654",
      "Subscriber987",
    ];
    
    // Select 2 comments based on videoId hash
    const index1 = Math.abs(hash) % comments.length;
    const index2 = (Math.abs(hash) + 17) % comments.length;
    
    // Calculate comment likes: between 0-20, but not more than 50% of video likes
    const maxCommentLikes = Math.floor(videoLikes * 0.5);
    const commentLikes1 = Math.min(Math.abs(hash) % 21, maxCommentLikes);
    const commentLikes2 = Math.min((Math.abs(hash) + 23) % 21, maxCommentLikes);
    
    return [
      { username: usernames[index1], comment: comments[index1], likes: commentLikes1 },
      { username: usernames[index2], comment: comments[index2], likes: commentLikes2 },
    ];
  }, [selectedVideoId, videoLikes]);

  const getDisplayUrl = (url: string) => {
    if (url === "about:home") return "www.youtube.com";
    if (url === "about:google") return "www.google.com";
    return url;
  };

  const handleMenuClick = (menuId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveMenu(activeMenu === menuId ? null : menuId);
  };

  const handleSubmenuAction = (action: string) => {
    setActiveMenu(null);
    // Handle menu actions
    if (action === "new-window") {
      handleNewTab();
    } else if (action === "exit") {
      // TODO: Close window
      // console.log('Exit')
    } else if (action === "about") {
      // TODO: Show about dialog
      // console.log('About Internet Explorer')
    }
  };

  const handleNewTab = () => {
    const newTabId = Date.now().toString();
    const newTab: Tab = {
      id: newTabId,
      url: "about:home",
      title: "New Tab",
      icon: "./assets/gui/toolbar/webpage.png",
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTabId);
    setAddressBarValue(getDisplayUrl("about:home"));
  };

  const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length === 1) {
      // Don't close the last tab
      return;
    }
    const newTabs = tabs.filter((t) => t.id !== tabId);
    setTabs(newTabs);
    if (tabId === activeTabId) {
      // Switch to the previous tab or first tab
      const closedIndex = tabs.findIndex((t) => t.id === tabId);
      const newActiveIndex = closedIndex > 0 ? closedIndex - 1 : 0;
      setActiveTabId(newTabs[newActiveIndex].id);
      setAddressBarValue(getDisplayUrl(newTabs[newActiveIndex].url));
    }
  };

  const handleTabClick = (tabId: string) => {
    setActiveTabId(tabId);
    const tab = tabs.find((t) => t.id === tabId);
    if (tab) {
      setAddressBarValue(getDisplayUrl(tab.url));
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Update address bar when active tab changes
    const tab = tabs.find((t) => t.id === activeTabId);
    if (tab) {
      setAddressBarValue(getDisplayUrl(tab.url));
    }
  }, [activeTabId, tabs]);

  const handleNavigate = (url: string) => {
    // Convert display URLs to internal URLs
    let internalUrl = url;
    if (
      url === "https://www.youtube.com" ||
      url === "www.youtube.com" ||
      url === "youtube.com" ||
      url.toLowerCase().includes("youtube")
    ) {
      internalUrl = "about:home";
    } else if (
      url === "https://www.google.com" ||
      url === "www.google.com" ||
      url === "google.com" ||
      url.toLowerCase().includes("google")
    ) {
      internalUrl = "about:google";
    }

    setAddressBarValue(getDisplayUrl(internalUrl));
    setIsLoading(true);
    // Update active tab
    const getTitle = (url: string) => {
      if (url === "about:home") return "YouTube";
      if (url === "about:google") return "Google";
      return url;
    };
    const getIcon = (url: string) => {
      if (url === "about:home") return "./assets/socials/youtube.webp";
      if (url === "about:google") return "./assets/gui/toolbar/webpage.png";
      return "./assets/gui/toolbar/webpage.png";
    };
    setTabs((prevTabs) =>
      prevTabs.map((tab) =>
        tab.id === activeTabId
          ? {
              ...tab,
              url: internalUrl,
              title: getTitle(internalUrl),
              icon: getIcon(internalUrl),
            }
          : tab
      )
    );
    // Navigate iframe (only for non-special URLs)
    const iframe = iframeRefs.current[activeTabId];
    if (
      iframe &&
      internalUrl !== "about:home" &&
      internalUrl !== "about:google"
    ) {
      iframe.src = internalUrl;
    }
    setIsLoading(false);
  };

  const handleGo = () => {
    handleNavigate(addressBarValue);
  };

  const handleAddressBarKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Enter") {
      handleGo();
    }
  };

  const handleBack = () => {
    if (canGoBack) {
      // TODO: Implement history
      // console.log('Go back')
    }
  };

  // const handleForward = () => {
  //   if (canGoForward) {
  //     // TODO: Implement history
  //     console.log('Go forward')
  //   }
  // }

  const handleStop = () => {
    setIsLoading(false);
    const iframe = iframeRefs.current[activeTabId];
    if (iframe) {
      iframe.src = "about:blank";
    }
  };

  const handleReload = () => {
    const iframe = iframeRefs.current[activeTabId];
    if (
      iframe &&
      currentUrl !== "about:home" &&
      currentUrl !== "about:google"
    ) {
      const currentSrc = iframe.src;
      iframe.src = "";
      iframe.src = currentSrc;
    }
  };

  const handleHome = () => {
    handleNavigate("about:home");
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".appmenus")) {
        setActiveMenu(null);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  useEffect(() => {
    // Handle iframe load for active tab
    const iframe = iframeRefs.current[activeTabId];
    if (!iframe) return;

    const handleLoad = () => {
      setIsLoading(false);
      try {
        // Try to get the actual URL from iframe (may fail due to CORS)
        const url = iframe.contentWindow?.location.href || currentUrl;
        setAddressBarValue(url);
        const getTitle = (url: string) => {
          if (url === "about:home") return "YouTube";
          if (url === "about:google") return "Google";
          return url;
        };
        const getIcon = (url: string) => {
          if (url === "about:home") return "./assets/socials/youtube.webp";
          if (url === "about:google") return "./assets/gui/toolbar/webpage.png";
          return "./assets/gui/toolbar/webpage.png";
        };
        setTabs((prevTabs) =>
          prevTabs.map((tab) =>
            tab.id === activeTabId
              ? { ...tab, url, title: getTitle(url), icon: getIcon(url) }
              : tab
          )
        );
      } catch {
        // CORS error, keep current URL
      }
    };

    iframe.addEventListener("load", handleLoad);
    return () => iframe.removeEventListener("load", handleLoad);
  }, [activeTabId, currentUrl]);

  useEffect(() => {
    // Fetch YouTube configuration from Sanity
    const loadYouTubeConfig = async () => {
      setIsLoadingVideos(true);
      setIsLoadingVideo(true);
      try {
        const config = await fetchYouTubeConfig();
        if (config && config.videos && config.videos.length > 0) {
          // Fetch view counts and titles for videos that don't have them
          const videosWithViews = await Promise.all(
            config.videos.map(async (video, index) => {
              const needsViewCount = !video.viewCount;
              const needsTitle = !video.title;
              
              // Only fetch if we need view count or title
              if (!needsViewCount && !needsTitle) {
                return video; // Already has everything from Sanity
              }
              
              // Try to fetch view count and title from API
              try {
                const response = await fetch(`/api/youtube-views?videoId=${video.videoId}`);
                if (response.ok) {
                  const data = await response.json();
                  const updatedVideo = { ...video };
                  
                  if (needsViewCount && data.viewCount && data.viewCount !== null) {
                    updatedVideo.viewCount = data.viewCount;
                  }
                  
                  if (needsTitle && data.title) {
                    updatedVideo.title = data.title;
                  }
                  
                  return updatedVideo;
                }
              } catch {
                // Silently fail - will use defaults
              }
              
              // If title is still missing, use default
              if (!video.title) {
                return { ...video, title: `Video ${index + 1}` };
              }
              
              return video;
            })
          );
          
          // Set videos from Sanity (with fetched view counts)
          setChannelVideos(videosWithViews);
          
          // Set the main video based on mainVideoIndex
          const mainIndex = config.mainVideoIndex || 0;
          const mainVideo = videosWithViews[mainIndex];
          if (mainVideo) {
            setSelectedVideoId(mainVideo.videoId);
            setVideoTitle(mainVideo.title || `Video ${mainIndex + 1}`);
          } else if (videosWithViews.length > 0) {
            // Fallback to first video if index is out of bounds
            const firstVideo = videosWithViews[0];
            setSelectedVideoId(firstVideo.videoId);
            setVideoTitle(firstVideo.title || "Video 1");
          }
        }
      } catch (error) {
        console.error("Error fetching YouTube config from Sanity:", error);
      } finally {
        setIsLoadingVideos(false);
        // Wait 1.5 seconds before hiding the spinner (matching video selection delay)
        setTimeout(() => {
          setIsLoadingVideo(false);
        }, 1500);
      }
    };

    loadYouTubeConfig();
  }, []);

  const handleVideoSelect = (video: YouTubeVideo) => {
    setIsLoadingVideo(true);
    
    // Find the index of the video to generate fallback title
    const videoIndex = channelVideos.findIndex((v) => v.videoId === video.videoId);
    
    // Wait 3 seconds before showing the video
    setTimeout(() => {
      setSelectedVideoId(video.videoId);
      setVideoTitle(video.title || `Video ${videoIndex >= 0 ? videoIndex + 1 : 1}`);
      setIsLoadingVideo(false);
    }, 1500);
  };

  return (
    <div className="internet-explorer">
      <appnavigation className="rich">
        <ul className="appmenus">
          <li onClick={(e) => handleMenuClick("file", e)}>
            File
            <ul className={`submenu ${activeMenu === "file" ? "visible" : ""}`}>
              <li onClick={() => handleSubmenuAction("new-window")}>
                <span>New Window</span>
              </li>
              <li className="divider"></li>
              <li onClick={() => handleSubmenuAction("exit")}>
                <span>Exit</span>
              </li>
            </ul>
          </li>
          <li>Edit</li>
          <li>View</li>
          <li>Favorites</li>
          <li>Tools</li>
          <li onClick={(e) => handleMenuClick("help", e)}>
            Help
            <ul className={`submenu ${activeMenu === "help" ? "visible" : ""}`}>
              <li onClick={() => handleSubmenuAction("about")}>
                <span>About Internet Explorer</span>
              </li>
            </ul>
          </li>
        </ul>
        <navflag />
        <ul className="navbuttons">
          <li
            data-name="go-previous"
            className={canGoBack ? "" : "inactive"}
            onClick={handleBack}
          >
            <img src="./assets/gui/toolbar/back.png" alt="Back" />
            Back <pointer>?</pointer>
          </li>
          <li data-name="go-next" className={canGoForward ? "" : "inactive"}>
            <img src="./assets/gui/toolbar/forward.png" alt="Forward" />
            <pointer>?</pointer>
          </li>
          <li data-name="stopload" onClick={handleStop}>
            <img src="./assets/gui/toolbar/stop.png" alt="Stop" />
          </li>
          <li data-name="reload" onClick={handleReload}>
            <img src="./assets/gui/toolbar/refresh.png" alt="Reload" />
          </li>
          <li data-name="home" onClick={handleHome}>
            <img src="./assets/gui/toolbar/home.png" alt="Home" />
          </li>
          <li className="divider"></li>
          <li>
            <img src="./assets/gui/toolbar/search.png" alt="Search" />
            Search
          </li>
          <li>
            <img src="./assets/gui/toolbar/favorites.png" alt="Favorites" />
            Favorites
          </li>
          <li data-name="history">
            <img src="./assets/gui/toolbar/up.png" alt="History" />
          </li>
        </ul>
        <ul className="addressbar">
          <li>Address</li>
          <li>
            <img src="./assets/gui/toolbar/webpage.png" alt="" />
            <input
              ref={addressBarRef}
              type="text"
              id="addressBar"
              name="addressBar"
              placeholder="about:home"
              value={addressBarValue}
              onChange={(e) => setAddressBarValue(e.target.value)}
              onKeyDown={handleAddressBarKeyDown}
              style={{ width: "calc(100% - 99px)" }}
            />
          </li>
          <li
            data-name="go-button"
            onClick={handleGo}
            style={{ cursor: "pointer" }}
          >
            <img src="./assets/gui/toolbar/go.png" alt="Go" />
            <span>Go</span>
          </li>
        </ul>
      </appnavigation>

      <div className="ie-tabbar">
        <div className="ie-tabs">
          {tabs.map((tab) => (
            <div
              key={tab.id}
              className={`ie-tab ${tab.id === activeTabId ? "active" : ""}`}
              onClick={() => handleTabClick(tab.id)}
            >
              {tab.icon && (
                <img src={tab.icon} alt="" className="ie-tab-icon" />
              )}
              <span className="ie-tab-title">{tab.title}</span>
              {tabs.length > 1 && (
                <span
                  className="ie-tab-close"
                  onClick={(e) => handleCloseTab(tab.id, e)}
                ></span>
              )}
            </div>
          ))}
        </div>
        <button
          className="ie-new-tab"
          onClick={handleNewTab}
          title="New Tab"
          disabled
        >
          +
        </button>
      </div>

      <div className="ie-content">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`ie-tab-content ${tab.id === activeTabId ? "active" : ""}`}
          >
            {tab.url === "about:home" ? (
              <div
                style={{
                  maxWidth: "990px",
                  margin: "0 auto",
                  padding: "0 15px",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* YouTube header */}
                <div className="youtube-header">
                  <img
                    src="./assets/gui/youtube/youtube-header-image.svg"
                    alt="YouTube Header"
                    className="youtube-header-image"
                  />
                  <div className="youtube-header-menu">
                    <div className="youtube-header-menu-item youtube-header-menu-item-hide-extra-mobile">Sign Up</div>
                    <div className="youtube-header-menu-separator youtube-header-menu-item-hide-mobile"></div>
                    <div className="youtube-header-menu-item youtube-header-menu-item-hide-mobile">QuickList(0)</div>
                    <div className="youtube-header-menu-separator youtube-header-menu-separator-hide-mobile"></div>
                    <div className="youtube-header-menu-item youtube-header-menu-item-hide-mobile">Help</div>
                    <div className="youtube-header-menu-separator youtube-header-menu-separator-hide-extra-mobile"></div>
                    <div className="youtube-header-menu-item">Sign In</div>
                  </div>
                </div>
                <div className="youtube-subheader">
                  <div className="youtube-subheader-menu">
                    <div className="youtube-subheader-menu-item">Home</div>
                    <div className="youtube-subheader-menu-separator"></div>
                    <div className="youtube-subheader-menu-item">Videos</div>
                    <div className="youtube-subheader-menu-separator"></div>
                    <div className="youtube-subheader-menu-item">Channels</div>
                    <div className="youtube-subheader-menu-separator"></div>
                    <div className="youtube-subheader-menu-item">Community</div>
                    <div className="youtube-subheader-menu-separator"></div>
                  </div>
                  <img
                    src="./assets/gui/youtube/menu.svg"
                    alt="Menu"
                    className="youtube-subheader-menu-icon"
                  />
                  <div className="youtube-subheader-search">
                    <div className="youtube-subheader-search-box"></div>
                    <div className="youtube-subheader-search-button">
                      Search
                    </div>
                  </div>
                  <div className="youtube-subheader-upload">
                    <span>Upload</span>
                    <div className="youtube-subheader-upload-separator"></div>
                    <img
                      src="./assets/gui/youtube/arrow-down.svg"
                      alt="Upload"
                    />
                  </div>
                </div>

                {isLoadingVideo ? (
                  <div style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    justifyContent: "center", 
                    minHeight: "400px",
                    width: "100%"
                  }}>
                    <div className="youtube-spinner"></div>
                  </div>
                ) : (
                  <div className="youtube-content">
                  <div className="youtube-content-left">
                    {/* video title */}
                    <div 
                      className="video-title-header"
                      dir={containsArabic(videoTitle) ? "rtl" : "ltr"}
                    >
                      {videoTitle}
                    </div>
                    <div className="video-play">
                      {isLoadingVideos ? (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#666" }}>
                          Loading video...
                        </div>
                      ) : selectedVideoId ? (
                        <iframe
                          src={`https://www.youtube.com/embed/${selectedVideoId}`}
                          style={{
                            width: "100%",
                            height: "100%",
                            border: "none",
                          }}
                          allowFullScreen
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          referrerPolicy="strict-origin-when-cross-origin"
                        ></iframe>
                      ) : (
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#666" }}>
                          No video selected
                        </div>
                      )}
                    </div>
                    <div className="video-ratings">
                      <div className="likes">
                        <span>Rate:</span>
                        <div className="likes-count">
                          <img src="./assets/gui/youtube/like.svg" alt="Like" />
                          <span>{videoLikes}</span>
                        </div>
                        <div className="likes-count">
                          <img src="./assets/gui/youtube/like.svg" alt="Dislike" className="dislike-icon" />
                          <span>0</span>
                        </div>


                      </div>
                      <div className="views">
                        <span>Views:</span>
                        <span>{currentVideo?.viewCount ? formatViewCount(currentVideo.viewCount) : "0 views"}</span>
                      </div>

                    </div>
                    {/* comments */}
                    <div className="comments">
                      <div className="comments-header">
                        <span>Commentary</span>
                      </div>
                      <div className="comments-body-separator"></div>
                      <div className="comments-body">
                        <div className="comments-body-header">
                          <div className="comments-body-header-left">
                            <img src="./assets/gui/youtube/arrow-down-gray.svg" alt="Youtube Logo" />
                            <span>Text Comments</span>
                            <span>{'(0)'}</span>
                          </div>
                          <span>Sign in to post a Comment</span>
                        </div>
                        {/* list of comments */}
                        <div className="comments-body-list">
                          {videoComments.map((comment, index) => (
                            <div key={index} className="comments-body-list-item">
                              <div className="comments-body-list-item-left">
                                <span>{comment.username}</span>
                                <span>{comment.comment}</span>
                              </div>
                              <div className="comments-body-list-item-right">
                                <span>Reply</span>
                                <div className="comments-body-list-item-likes">
                                  <span>{comment.likes}</span>
                                  <img src="./assets/gui/youtube/like.svg" alt="Like" />
                                  <img src="./assets/gui/youtube/like.svg" alt="Dislike" className="dislike-icon" />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="comments-body-pages">Pages: 1</div>
                        <div className="comments-body-footer">
                          <span>Would you like to comment ?</span>
                          <div>
                            <span style={{ color: '#0630D2', textDecoration: 'underline', fontSize: '13px', fontWeight :"500" }}>Join YouTube</span> for a free account, or <span style={{ color: '#0630D2', textDecoration: 'underline' }}>sign in</span> if you are already a member.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="youtube-content-right">
                    <div className="youtube-card">
                      <div className="header">
                        <div className="header-left">
                          <img
                            src="./assets/gui/youtube/youtube-channel-image.png"
                            alt="Youtube Logo"
                          />
                          <div className="channel-name">
                            <span>Shamlanalameri</span>
                            <span>April 06, 2006</span>
                          </div>
                        </div>
                        <div 
                          className="header-right"
                          onClick={() => window.open("https://www.youtube.com/@ShamlanAlameri", "_blank")}
                        >
                          Subscribe
                        </div>
                      </div>
                      <div 
                        className="video-title"
                        dir={containsArabic(videoTitle) ? "rtl" : "ltr"}
                      >
                        {videoTitle}
                      </div>
                      <div className="video-title-separator" />
                      <div className="video-url-container">
                        <span className="video-url-text">URL</span>
                        <input
                          className="video-url"
                          value={selectedVideoId ? `https://www.youtube.com/watch?v=${selectedVideoId}` : ""}
                          readOnly
                        ></input>
                      </div>
                      <div className="video-url-container">
                        <span className="video-url-text">Embed</span>
                        <input
                          className="video-url"
                          value={selectedVideoId ? `<div style="max-width: 56vh;"><div style="left: 0; width: 100%; height: 0; position: relative; padding-bottom: 177.7778%;"><iframe src="https://www.youtube.com/embed/${selectedVideoId}?rel=0" style="top: 0; left: 0; width: 100%; height: 100%; position: absolute; border: 0;" allowfullscreen scrolling="no" allow="accelerometer *; clipboard-write *; encrypted-media *; gyroscope *; picture-in-picture *; web-share *;" referrerpolicy="strict-origin"></iframe></div></div>` : ""}
                          readOnly
                        ></input>
                      </div>
                    </div>
                    {/* More videos */}
                    <div className="more-videos">
                      <div className="more-videos-header">
                        <img
                          src="./assets/gui/youtube/arrow-down-gray.svg"
                          alt="Arrow Down Gray        "
                        />
                        <span>More From: shamlanalameri</span>
                      </div>
                      <div className="more-videos-list">
                        {channelVideos
                          .filter((video) => video.videoId !== selectedVideoId)
                          .map((video) => {
                            // Calculate the original index for proper numbering
                            const originalIndex = channelVideos.findIndex((v) => v.videoId === video.videoId);
                            return (
                              <div
                                key={video.videoId}
                                className="more-videos-item"
                                onClick={() => handleVideoSelect(video)}
                                style={{ cursor: "pointer" }}
                              >
                                <img
                                  src={video.thumbnail || `https://img.youtube.com/vi/${video.videoId}/mqdefault.jpg`}
                                  alt={video.title || `Video ${originalIndex + 1}`}
                                  className="more-videos-thumbnail"
                                />
                                <div className="more-videos-info">
                                  <div 
                                    className="more-videos-title"
                                    dir={containsArabic(video.title || `Video ${originalIndex + 1}`) ? "rtl" : "ltr"}
                                  >
                                    {video.title || `Video ${originalIndex + 1}`}
                                  </div>
                                  {video.viewCount && (
                                    <div className="more-videos-views">
                                      {formatViewCount(video.viewCount)}
                                    </div>
                                  )}
                                  <span className="more-videos-channel-name">Shamlanalameri</span>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                </div>
                )}
                {/* foootertest*/}
                <div className="youtube-footer ">
                  <div className="youtube-footer-header">
                    <div className="youtube-subheader-search">
                      <div className="youtube-subheader-search-box"></div>
                      <div className="youtube-subheader-search-button">
                        Search
                      </div>
                    </div>
                    <img
                      src="./assets/gui/youtube/youtube-logo.svg"
                      alt="Upload"
                    />
                  </div>

                  <div className="youtube-footer-menus">
                    <div className="youtube-footer-menu">
                      <span>Your Account</span>
                      <div className="youtube-footer-menu-items">
                        <span>Videos</span>
                        <span>Favorites</span>
                        <span>Playlists</span>
                        <span>Inbox</span>
                        <span>Subscriptions</span>
                        <span>More...</span>
                      </div>
                    </div>
                    <div className="youtube-footer-menu">
                      <span>Help & Info</span>
                      <div className="youtube-footer-menu-items">
                        <span>Help Resources</span>
                        <span>Abuse and Safety Center</span>
                        <span>Developer APIs</span>
                        <span>Advertising</span>
                        <span>YouTube Handbook</span>
                        <span>Community Help Forums</span>
                        <span>Copyright Notices</span>
                        <span>Community Guidelines</span>
                        <span>YouTube On Your Site</span>
                      </div>
                    </div>
                    <div className="youtube-footer-menu">
                      <span>YouTube</span>
                      <div className="youtube-footer-menu-items">
                        <span>Company Info</span>
                        <span>TestTube</span>
                        <span>Terms of Use</span>
                        <span>Privacy Policy</span>
                        <span>Press</span>
                        <span>Contact</span>
                        <span>Blog</span>
                        <span>Jobs</span>
                      </div>
                    </div>
                  </div>
                </div>
                <span
                style={{fontSize: '11px', color: '#00000066', textAlign: 'center', width: '100%', display: 'block', marginTop: '16px', marginBlock: '18px' }}
                >2008 YouTube, LLC</span>

              </div>
            ) : tab.url === "about:google" ? (
              <img
                src="./assets/retro_sites/google-2007.png"
                alt="Google 2007"
                style={{
                  width: "100%",
                  maxWidth: "1000px",
                  minWidth: "760px",
                  height: "auto",
                  display: "block",
                  margin: "0 auto",
                  paddingTop: "20px",
                }}
              />
            ) : (
              <iframe
                ref={(el) => {
                  if (el) {
                    iframeRefs.current[tab.id] = el;
                  } else {
                    delete iframeRefs.current[tab.id];
                  }
                }}
                src={tab.url}
                title={tab.title}
                style={{
                  width: "100%",
                  height: "100%",
                  border: "none",
                  backgroundColor: "#fff",
                  display: tab.id === activeTabId ? "block" : "none",
                }}
              />
            )}
          </div>
        ))}
      </div>
      <statusbar id="ie-statusbar">
        <div className="statusbar-panel status-icon">
          <img src="./assets/gui/toolbar/webpage.png" alt="" />
        </div>
        <div className="statusbar-panel status-text">Done</div>
        <div
          className="statusbar-panel status-progress-container"
          style={{
            display: "none",
            padding: "2px 5px",
            flexGrow: 1,
            alignItems: "center",
          }}
        >
          <progress value="0" max="100"></progress>
        </div>
        <div className="statusbar-panel status-zone">
          <img src="./assets/gui/toolbar/world.png" alt="" />
          <span>Internet</span>
        </div>
        <div className="grabber"></div>
      </statusbar>
    </div>
  );
}
