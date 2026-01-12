import { useRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useWindows } from "../../../contexts/WindowContext";
import { aiConfig } from "../../../config/aiConfig";
import { getAiReply, type ChatHistoryItem } from "../../../services/chatAi";
import { fetchAiConfig, type RemoteAiConfig } from "../../../services/sanityService";
import { getSocialLinksConfig } from "../../../config/socialLinksConfig";
import "./MSN.css";

type MSNProps = {
  windowId: string;
};

type Message = {
  id: string;
  sender: 'user' | 'ai';
  content: string;
  timestamp: Date;
  isNudge?: boolean;
  isWink?: boolean;
};

const EMOJI_LIST = [
  { name: 'regular_smile', file: 'regular_smile.png' },
  { name: 'wink_smile', file: 'wink_smile.png' },
  { name: 'teeth_smile', file: 'teeth_smile.png' },
  { name: 'tongue_smile', file: 'tongue_smile.png' },
  { name: 'shades_smile', file: 'shades_smile.png' },
  { name: 'sad_smile', file: 'sad_smile.png' },
  { name: 'red_smile', file: 'red_smile.png' },
  { name: 'devil_smile', file: 'devil_smile.png' },
  { name: 'kiss', file: 'kiss.png' },
  { name: 'omg_smile', file: 'omg_smile.png' },
  { name: 'confused_smile', file: 'confused_smile.png' },
  { name: 'cry_smile', file: 'cry_smile.png' },
  { name: 'angry_smile', file: 'angry_smile.png' },
  { name: '77_77', file: '77_77.png' },
  { name: 'angel_smile', file: 'angel_smile.png' },
  { name: '72_72', file: '72_72.png' },
  { name: '74_74', file: '74_74.png' },
  { name: '52_52', file: '52_52.png' },
  { name: '71_71', file: '71_71.png' },
  { name: '51_51', file: '51_51.png' },
  { name: '50_50', file: '50_50.png' },
  { name: '48_48', file: '48_48.png' },
  { name: '49_49', file: '49_49.png' },
  { name: '47_47', file: '47_47.png' },
  { name: 'what_face', file: 'what_face.png' },
];

// Winks list - each wink has a folder name, display name, thumbnail image, GIF animation, and optional sound file
const WINKS_LIST = [
  { 
    folder: 'smiley-wink', 
    name: 'Bow', 
    preview: 'thumbnail.gif',
    animation: 'animation.gif',
    sound: 'sound.mp3',
    message: 'You have just sent a Smiley Wink wink.'
  },
  { 
    folder: 'silly face', 
    name: 'silly face', 
    preview: 'thumbnail.gif',
    animation: 'animation.gif',
    sound: 'sound.mp3',
    message: 'You have just sent a silly face wink.'
  },
  { 
    folder: 'heart', 
    name: 'Heart', 
    preview: 'thumbnail.gif',
    animation: 'animation.gif',
    sound: 'sound.mp3',
    message: 'You have just sent a Heart wink.'
  },
  { 
    folder: 'dancing-guy', 
    name: 'Dancing Guy', 
    preview: 'thumbnail.gif',
    animation: 'animation.gif',
    sound: 'sound.mp3',
    message: 'You have just sent a Dancing Guy wink.'
  },
  { 
    folder: 'alien', 
    name: 'Alien', 
    preview: 'thumbnail.gif',
    animation: 'animation.gif',
    sound: 'sound.mp3',
    message: 'You have just sent an Alien wink.'
  },
  { 
    folder: 'knock', 
    name: 'Knock knock', 
    preview: 'thumbnail.gif',
    animation: 'animation.gif',
    sound: 'sound.mp3',
    message: 'You have just sent a Knock knock wink.'
  },
];

export function MSN({ windowId }: MSNProps) {
  const { 
    closeWindow, 
    minimizeWindow, 
    maximizeWindow, 
    restoreWindow,
    updateWindowProperty,
    updateWindowSize,
    windows
  } = useWindows();
  
  const resizeStartRef = useRef<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  
  const [isEmojiMenuOpen, setIsEmojiMenuOpen] = useState(false);
  const [isWinksMenuOpen, setIsWinksMenuOpen] = useState(false);
  const [isPlayingWink, setIsPlayingWink] = useState(false);
  
  // Load messages from cache on mount
  const loadCachedMessages = (): Message[] => {
    try {
      const cached = localStorage.getItem('msn-message-history');
      if (cached) {
        const parsed = JSON.parse(cached);
        // Convert timestamp strings back to Date objects
        return parsed.map((msg: Omit<Message, 'timestamp'> & { timestamp: string }) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        }));
      }
    } catch {
      // console.error('Failed to load cached messages:', error);
    }
    // Return default message if no cache
    return [
      {
        id: '1',
        sender: 'ai',
        content: "Hi, I am Shamlan's Ai friend, ask me anything about Shamlan!",
        timestamp: new Date(),
      }
    ];
  };

  const [messages, setMessages] = useState<Message[]>(loadCachedMessages);
  const [isLoading, setIsLoading] = useState(false);
  const [remoteAiConfig, setRemoteAiConfig] = useState<RemoteAiConfig | null>(null);
  const [screenWidth, setScreenWidth] = useState(() => typeof window !== 'undefined' ? window.innerWidth : 1920);
  const [frameHidden, setFrameHidden] = useState(false);
  const [msnProfilePictureUrl, setMsnProfilePictureUrl] = useState<string>(() => {
    // Check config synchronously at initialization to avoid flash of default image
    const socialLinksConfig = getSocialLinksConfig();
    return socialLinksConfig.msnUserProfilePictureUrl || '/assets/gui/msn/msn-user-1.png';
  });
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const winksButtonRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiMenuRef = useRef<HTMLDivElement>(null);
  const winksMenuRef = useRef<HTMLDivElement>(null);
  const winkAnimationRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const requestTimestampsRef = useRef<number[]>([]);

  const currentWindow = windows.find(w => w.id === windowId);
  const isHidingFrame = currentWindow?.hideFrame || false;
  
  // Sync frameHidden state with window property
  useEffect(() => {
    setFrameHidden(isHidingFrame);
  }, [isHidingFrame]);
  const isSmall = screenWidth < 500;
  const isVerySmall = screenWidth < 460;
  const isExtraSmall = screenWidth < 390;

  // Update screen width on resize and adjust window size if small screen
  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setScreenWidth(width);
      
      if (width < 640 && currentWindow && !currentWindow.maximized) {
        // Force full width on small screens
        updateWindowSize(windowId, width, currentWindow.height);
      }
    };

    window.addEventListener('resize', handleResize);
    // Initial check
    if (screenWidth < 640 && currentWindow && !currentWindow.maximized) {
      updateWindowSize(windowId, screenWidth, currentWindow.height);
    }
    
    return () => window.removeEventListener('resize', handleResize);
  }, [currentWindow, windowId, updateWindowSize, screenWidth]);

  // Play online.mp3 sound when window appears (after opening animation)
  useEffect(() => {
    // Window opening animation is 0.2s, so play sound after animation completes
    const soundTimer = setTimeout(() => {
      const audio = new Audio("/assets/sounds/online.mp3");
      audio.play().catch(() => {
        // console.error("Failed to play MSN online sound:", error);
      });
    }, 250); // 250ms delay to account for 200ms animation + small buffer

    return () => clearTimeout(soundTimer);
  }, []); // Only play once when component mounts

  const handleMinimize = () => {
    minimizeWindow(windowId);
  };

  const handleMaximize = () => {
    if (currentWindow?.maximized) {
      restoreWindow(windowId);
    } else {
      maximizeWindow(windowId);
    }
  };

  const handleClose = () => {
    closeWindow(windowId);
  };


  const handleResizeStart = (e: React.MouseEvent) => {
    if (!currentWindow || currentWindow.maximized || isSmall) return;
    e.preventDefault();
    e.stopPropagation();
    
    const startWidth = currentWindow.width;
    const startHeight = currentWindow.height;
    
    resizeStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      width: startWidth,
      height: startHeight,
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeStartRef.current) return;

      const deltaX = e.clientX - resizeStartRef.current.x;
      const deltaY = e.clientY - resizeStartRef.current.y;
      
      const newWidth = Math.max(640, resizeStartRef.current.width + deltaX);
      const newHeight = Math.max(500, resizeStartRef.current.height + deltaY);
      
      updateWindowSize(windowId, newWidth, newHeight);
    };

    const handleMouseUp = () => {
      resizeStartRef.current = null;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleEmojiButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEmojiMenuOpen(!isEmojiMenuOpen);
  };

  const handleEmojiClick = (emojiFile: string) => {
    if (textareaRef.current) {
      const textarea = textareaRef.current;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = textarea.value;
      const emojiTag = `:${emojiFile.replace('.png', '')}:`;
      const newText = text.substring(0, start) + emojiTag + text.substring(end);
      textarea.value = newText;
      const newCursorPos = start + emojiTag.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
      textarea.focus();
    }
    setIsEmojiMenuOpen(false);
  };

  const handleWinksButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlayingWink) return; // Don't open menu while a wink is playing
    setIsWinksMenuOpen(!isWinksMenuOpen);
  };

  const handleWinkClick = (wink: typeof WINKS_LIST[0]) => {
    // Prevent sending another wink while one is already playing
    if (isPlayingWink) {
      return;
    }

    setIsWinksMenuOpen(false);
    
    // Use setTimeout to ensure menu closes before animation starts
    setTimeout(() => {
      // Get the window element and MSN container to calculate center
      const windowElement = document.getElementById(windowId);
      if (!windowElement) {
        return;
      }

      const msnContainer = windowElement.querySelector('.msn-messenger') as HTMLElement;
      if (!msnContainer) {
        return;
      }

      // Get the bounding rectangle of the MSN container relative to viewport
      const rect = msnContainer.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      // Get the animation container
      const animationContainer = winkAnimationRef.current;
      if (!animationContainer) {
        return;
      }

      // Position the animation container at the center of MSN window (using fixed positioning)
      animationContainer.style.left = `${centerX}px`;
      animationContainer.style.top = `${centerY}px`;
      
      // Now show the animation
      setIsPlayingWink(true);
      
      // Use requestAnimationFrame to ensure DOM is updated
      requestAnimationFrame(() => {
        // Load and show the GIF animation
        const img = animationContainer.querySelector('img') as HTMLImageElement;
        if (!img) {
          setIsPlayingWink(false);
          return;
        }

        const finishWink = () => {
          sendWinkMessage(wink);
          setIsPlayingWink(false);
        };

        // Play wink sound and start GIF when audio starts playing
        if (wink.sound) {
          const audio = new Audio(`/assets/gui/msn/winks/${wink.folder}/${wink.sound}`);
          audio.addEventListener('ended', finishWink, { once: true });
          
          // Start GIF when audio starts playing
          audio.addEventListener('play', () => {
            img.src = `/assets/gui/msn/winks/${wink.folder}/${wink.animation}`;
          }, { once: true });
          
          audio.play().catch(() => {
            // If audio fails, fall back to timed finish and show GIF immediately
            img.src = `/assets/gui/msn/winks/${wink.folder}/${wink.animation}`;
            setTimeout(finishWink, 3000);
          });
        } else {
          // No sound file - show GIF immediately and hide after fixed duration
          img.src = `/assets/gui/msn/winks/${wink.folder}/${wink.animation}`;
          setTimeout(finishWink, 3000);
        }
      });
    }, 100);
  };

  const sendWinkMessage = (wink: typeof WINKS_LIST[0]) => {
    // Send wink image and message together in one message
    const winkMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content: `<img src="/assets/gui/msn/winks/${wink.folder}/${wink.preview}" alt="${wink.name}" style="max-width: 200px; max-height: 200px; display: block; margin-bottom: 8px;" /><div>${wink.message}</div>`,
      timestamp: new Date(),
      isWink: true,
    };
    setMessages(prev => [...prev, winkMessage]);
  };

  // Render emoji from text like :regular_smile: and HTML content
  const renderMessageContent = (content: string) => {
    // Check if content contains HTML (like img tags)
    if (content.includes('<img')) {
      return <div dangerouslySetInnerHTML={{ __html: content }} />;
    }
    
    const parts = content.split(/(:[a-zA-Z0-9_]+:)/g);
    return parts.map((part, index) => {
      if (part.startsWith(':') && part.endsWith(':')) {
        const emojiName = part.slice(1, -1);
        const emoji = EMOJI_LIST.find(e => e.name === emojiName);
        if (emoji) {
          return (
            <img
              key={index}
              src={`/assets/gui/msn/imojis/${emoji.file}`}
              alt={emojiName}
              style={{ display: 'inline-block', width: '20px', height: '20px', verticalAlign: 'middle' }}
            />
          );
        }
      }
      return <span key={index}>{part}</span>;
    });
  };

  const mapMessagesToHistory = (msgs: Message[]): ChatHistoryItem[] =>
    msgs.map((message) => ({
      role: message.sender === 'user' ? 'user' : 'assistant',
      content: message.content,
    }));

  const handleSendMessage = async () => {
    if (!textareaRef.current) return;
    
    const messageText = textareaRef.current.value.trim();
    if (!messageText || isLoading) return;

    if (aiConfig.maxMessageLength && messageText.length > aiConfig.maxMessageLength) {
      const errorMessage: Message = {
        id: Date.now().toString(),
        sender: 'ai',
        content: `Message too long. Max ${aiConfig.maxMessageLength} characters.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
      return;
    }

    // simple per-minute rate limit
    const now = Date.now();
    if (aiConfig.maxRequestsPerMinute && aiConfig.maxRequestsPerMinute > 0) {
      requestTimestampsRef.current = requestTimestampsRef.current.filter(
        (ts) => now - ts < 60_000
      );
      if (requestTimestampsRef.current.length >= aiConfig.maxRequestsPerMinute) {
        const errorMessage: Message = {
          id: Date.now().toString(),
          sender: 'ai',
          content: `Rate limited. Try again in a moment.`,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
        return;
      }
      requestTimestampsRef.current.push(now);
    }


    // Clear input
    textareaRef.current.value = '';
    
    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      content: messageText,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    // Get AI response
    try {
      const historyForAi = mapMessagesToHistory(messages);
      const aiResponse = await getAiReply({
        userMessage: messageText,
        history: historyForAi,
        configOverride: remoteAiConfig || undefined,
      });
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        content: aiResponse,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiMessage]);
    } catch {
      // console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: Date.now().toString(),
        sender: 'ai',
        content: "Sorry, I'm having trouble responding right now. Could you try again in a moment?",
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Cache messages to localStorage whenever messages change
  useEffect(() => {
    try {
      // Convert Date objects to ISO strings for storage
      const messagesToCache = messages.map(msg => ({
        ...msg,
        timestamp: msg.timestamp.toISOString(),
      }));
      localStorage.setItem('msn-message-history', JSON.stringify(messagesToCache));
    } catch {
      // console.error('Failed to cache messages:', error);
    }
  }, [messages]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages, isLoading]);


  // Close emoji menu when clicking outside
  useEffect(() => {
    if (!isEmojiMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        emojiMenuRef.current &&
        !emojiMenuRef.current.contains(event.target as Node) &&
        emojiButtonRef.current &&
        !emojiButtonRef.current.contains(event.target as Node)
      ) {
        setIsEmojiMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isEmojiMenuOpen]);

  // Close winks menu when clicking outside
  useEffect(() => {
    if (!isWinksMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        winksMenuRef.current &&
        !winksMenuRef.current.contains(event.target as Node) &&
        winksButtonRef.current &&
        !winksButtonRef.current.contains(event.target as Node)
      ) {
        setIsWinksMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isWinksMenuOpen]);

  // Fetch AI config from Sanity (singleton) and fall back to local config if missing
  useEffect(() => {
    let mounted = true;
    fetchAiConfig().then((config) => {
      if (mounted && config) {
        setRemoteAiConfig(config);
      }
    }).catch(() => {
      // console.error('Failed to fetch remote AI config:', err);
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Update MSN profile picture from Sanity config if it changes
  useEffect(() => {
    const socialLinksConfig = getSocialLinksConfig();
    if (socialLinksConfig.msnUserProfilePictureUrl && 
        socialLinksConfig.msnUserProfilePictureUrl !== msnProfilePictureUrl) {
      setMsnProfilePictureUrl(socialLinksConfig.msnUserProfilePictureUrl);
    }
  }, [msnProfilePictureUrl]);

  return (
    <>
      {/* Wink animation overlay - rendered via portal to avoid clipping */}
      {typeof document !== 'undefined' && createPortal(
        <div 
          className={`msn-wink-animation-container ${isPlayingWink ? 'msn-wink-playing' : ''}`} 
          ref={winkAnimationRef}
        >
          <img 
            className="msn-wink-animation"
          />
        </div>,
        document.body
      )}
      <div className={`msn-messenger ${isSmall ? 'msn-small-screen' : ''}`}>
        {/* Your MSN Messenger content will go here */}
        {/* Header */}
      <div className="msn-header">
        <fnbutton 
          id="toggleUIFrame" 
          className={frameHidden ? 'active' : ''} 
          title="Show/Hide Menu Bar and Frame"
          onClick={() => {
            const newFrameHidden = !frameHidden;
            setFrameHidden(newFrameHidden);
            // Update window property to hide/show title bar and resizers
            updateWindowProperty(windowId, 'hideFrame', newFrameHidden);
          }}
        ></fnbutton>
        {isHidingFrame && (
          <div className="header-buttons">
            <div 
              className="minimize-button" 
              onClick={handleMinimize}
              onTouchStart={(e) => {
                e.preventDefault();
                handleMinimize();
              }}
            >
              <img src="/assets/gui/msn/minimize.png" alt="" />
            </div>
            <div 
              className="maximize-button" 
              onClick={handleMaximize}
              onTouchStart={(e) => {
                e.preventDefault();
                handleMaximize();
              }}
            >
              <img src="/assets/gui/msn/maximize.png" alt="" />
            </div>
            <div 
              className="close-button" 
              onClick={handleClose}
              onTouchStart={(e) => {
                e.preventDefault();
                handleClose();
              }}
            >
              <img src="/assets/gui/msn/close.png" alt="" />
            </div>
            {/* msn logo */}
          </div>
        )}
        <div className={`msn-logo ${!isHidingFrame ? 'msn-logo-compact' : ''}`}>
          <img src="/assets/gui/msn/msn-logo.png" alt="" />
        </div>
        <div className="toolbar-main-buttons">
          <div className="static-image-button">
            <img src="/assets/gui/msn/invite.png" alt="" />
            <div className="text">
              <span>I</span>nvite
            </div>
            
          </div>
          <div className="static-image-button">
                <img src="/assets/gui/msn/activities.png" alt="" />
                <div className="text">
                  Acti<span>v</span>ities
                </div>
              </div>
              
          {!isVerySmall && (
            <>
            <div className="static-image-button">
              <img src="/assets/gui/msn/send.png" alt="" />
              <div className="text">
                Send fi<span>l</span>es
              </div>
              
            </div>
            
           
           </>
          )}
          {!isExtraSmall && (
            <>
            <div className="static-image-button">
             <img src="/assets/gui/msn/games.png" alt="" />
             <div className="text">
               <span>G</span>ames
             </div>
           </div>
            </>
          )}

          {!isSmall && (
            <>
              <div className="static-image-button">
                <img src="/assets/gui/msn/voice.png" alt="" />
                <div className="text">
                  Voi<span>c</span>e
                </div>
              </div>
              
            
            </>
          )}
        </div>
        <div className="toolbar-logo-area msn-drag-handle">
          <div className="left"></div>
          <div className="center"></div>
          <div className="right"></div>
          <div className="end"></div>
          <div className="corner"></div>
        </div>
      </div>
      {/* body */}
      <div className="msn-body">
        <div className="msn-body-top">
          <div className="msn-body-top-left">
            <div className="msn-body-top-left-header">
              To: <span>Shamlan Ai Friend</span>
            </div>
            <div className="msn-body-top-left-body" ref={messagesContainerRef}>
              {messages.map((message) => (
                <div key={message.id} className={message.sender === 'user' ? 'user' : 'sender'}>
                  {message.isNudge ? (
                    <div className="announcer msn-nudge-message">
                      {message.content}
                    </div>
                  ) : message.isWink ? (
                    <div className="message">
                      {renderMessageContent(message.content)}
                    </div>
                  ) : (
                    <>
                      <div className="announcer">
                        {message.sender === 'user' ? 'You Say:' : 'Shamlan Ai Friend Says:'}
                      </div>
                      <div className="message">
                        {renderMessageContent(message.content)}
                      </div>
                    </>
                  )}
                </div>
              ))}
              {isLoading && (
                <div className="sender">
                  <div className="announcer">
                    Shamlan Ai Friend Says:
                  </div>
                  <div className="message">
                    <span style={{ fontStyle: 'italic', color: '#999' }}>Typing...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
          {!isVerySmall && (
            <div className={`msn-body-top-right ${isSmall ? 'msn-small' : ''}`}>
              <img src={msnProfilePictureUrl} alt="" />
            </div>
          )}
        </div>
        <div className="msn-body-bottom">
          <div className="msn-body-bottom-left">
            <div className="msn-body-bottom-left-header">
              <button className="msn-toolbar-button" style={{opacity: 0.4}}>
                <img src="/assets/gui/msn/message-menu/alphabet.png" alt="" />
              </button>
              <button 
                className={`msn-toolbar-button ${isEmojiMenuOpen ? 'active' : ''}`}
                ref={emojiButtonRef}
                onClick={handleEmojiButtonClick}
              >
                <img src="/assets/gui/msn/message-menu/regular_smile.png" alt="" />
                <img src="/assets/gui/msn/message-menu/arrow_down.png" alt="" />
              </button>
              {isEmojiMenuOpen && (
                <div className="msn-emoji-menu" ref={emojiMenuRef}>
                  <div className="msn-emoji-menu-title">My Emoticons</div>
                  <div className="msn-emoji-grid">
                    {EMOJI_LIST.map((emoji) => (
                      <div
                        key={emoji.name}
                        className="msn-emoji-item"
                        onClick={() => handleEmojiClick(emoji.file)}
                        title={emoji.name}
                      >
                        <img 
                          src={`/assets/gui/msn/imojis/${emoji.file}`} 
                          alt={emoji.name}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <button 
                className={`msn-toolbar-button ${isWinksMenuOpen ? 'active' : ''}`}
                ref={winksButtonRef}
                onClick={handleWinksButtonClick}
                disabled={isPlayingWink}
              >
                <img src="/assets/gui/msn/message-menu/wink_smile.png" alt="" />
                {!isSmall && "Winks"}
                <img src="/assets/gui/msn/message-menu/arrow_down.png" alt="" />
              </button>
              {isWinksMenuOpen && (
                <div className="msn-winks-menu" ref={winksMenuRef}>
                  <div className="msn-emoji-menu-title">Winks</div>
                  <div className="msn-winks-grid">
                    {WINKS_LIST.map((wink) => (
                      <div
                        key={wink.folder}
                        className="msn-wink-item"
                        onClick={() => handleWinkClick(wink)}
                        title={wink.name}
                      >
                        <img 
                          src={`/assets/gui/msn/winks/${wink.folder}/${wink.preview}`} 
                          alt={wink.name}
                        />
                        <div className="msn-wink-name">{wink.name}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            
              <button className="msn-toolbar-button" style={{opacity: 0.3}}>
              <img src="/assets/gui/msn/message-menu/image 19.png" alt="" />
              {!isSmall && "Backgrounds"}
              <img src="/assets/gui/msn/message-menu/arrow_down.png" alt="" />
              </button>
              <button 
                className="msn-toolbar-button" 
                title="Underline"
                onClick={() => {
                  // Play nudge sound
                  const audio = new Audio("/assets/sounds/nudge.mp3");
                  audio.play().catch(() => {
                    // console.error("Failed to play nudge sound:", error);
                  });
                  
                  // Send nudge message to chat
                  const nudgeMessage: Message = {
                    id: Date.now().toString(),
                    sender: 'user',
                    content: 'You have just sent a nudge.',
                    timestamp: new Date(),
                    isNudge: true,
                  };
                  setMessages(prev => [...prev, nudgeMessage]);
                  
                  const windowElement = document.getElementById(windowId);
                  if (windowElement) {
                    // Get current position from react-draggable's transform
                    const style = window.getComputedStyle(windowElement);
                    const matrix = style.transform;
                    
                    // Parse the transform matrix to get x, y
                    let x = 0, y = 0;
                    if (matrix && matrix !== 'none') {
                      const matrixValues = matrix.match(/matrix.*\((.+)\)/);
                      if (matrixValues) {
                        const values = matrixValues[1].split(', ');
                        x = parseFloat(values[4]) || 0;
                        y = parseFloat(values[5]) || 0;
                      }
                    }
                    
                    // Apply shake animation using left/top instead of transform
                    windowElement.classList.add('msn-window-nudge');
                    windowElement.style.setProperty('--nudge-start-x', `${x}px`);
                    windowElement.style.setProperty('--nudge-start-y', `${y}px`);
                    
                    setTimeout(() => {
                      windowElement.classList.remove('msn-window-nudge');
                      windowElement.style.removeProperty('--nudge-start-x');
                      windowElement.style.removeProperty('--nudge-start-y');
                    }, 1500);
                  }
                }}
              >
                <img src="/assets/gui/msn/message-menu/dizzy.png" alt="" />
              </button>
            </div>
            <div className="msn-body-bottom-left-input-area">
              <textarea 
                ref={textareaRef}
                className="msn-text-input"
                placeholder="Type your message..."
                onKeyDown={handleKeyDown}
                disabled={isLoading}
              />
              <button 
                className={`msn-send-button ${isSmall ? 'msn-send-small' : ''}`}
                onClick={handleSendMessage}
                disabled={isLoading}
              >
                {isLoading ? 'Sending...' : 'Send'}
              </button>
            </div>
            <div className="msn-body-bottom-left-bottom" />


          </div>
          {!isVerySmall && (
            <div className={`msn-body-bottom-right ${isSmall ? 'msn-small' : ''}`}>
              <img src="/assets/gui/msn/msn-user-1.png" alt="" />
            </div>
          )}
        </div>
        <div className="msn-body-help-message">
          Chat with Shamlan's Ai friend!
        </div>
      </div>
      {!isSmall && (
        <img 
          src="/assets/gui/msn/right-bottom.png" 
          alt="" 
          className="msn-right-bottom-corner"
          onMouseDown={handleResizeStart}
        />
      )}
      </div>
    </>
  );
}
