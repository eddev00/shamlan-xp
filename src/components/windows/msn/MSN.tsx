import { useRef, useEffect, useState } from "react";
import { useWindows } from "../../../contexts/WindowContext";
import { aiConfig } from "../../../config/aiConfig";
import { getAiReply, type ChatHistoryItem } from "../../../services/chatAi";
import { fetchAiConfig, type RemoteAiConfig } from "../../../services/sanityService";
import "./MSN.css";

type MSNProps = {
  windowId: string;
};

type Message = {
  id: string;
  sender: 'user' | 'ai';
  content: string;
  timestamp: Date;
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
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      content: "Hi, I am Shamlan's Ai friend, ask me anything about Shamlan!",
      timestamp: new Date(),
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remoteAiConfig, setRemoteAiConfig] = useState<RemoteAiConfig | null>(null);
  const [screenWidth, setScreenWidth] = useState(() => typeof window !== 'undefined' ? window.innerWidth : 1920);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiMenuRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const requestTimestampsRef = useRef<number[]>([]);

  const currentWindow = windows.find(w => w.id === windowId);
  const isHidingFrame = currentWindow?.hideFrame || false;
  const isSmall = screenWidth < 640;
  const isVerySmall = screenWidth < 550;
  const isExtraSmall = screenWidth < 370;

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

  const handleHideFrame = () => {
    const newHideState = !isHidingFrame;
    updateWindowProperty(windowId, 'hideFrame', newHideState);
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

  // Render emoji from text like :regular_smile:
  const renderMessageContent = (content: string) => {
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
      setError(`Message too long. Max ${aiConfig.maxMessageLength} characters.`);
      return;
    }

    // simple per-minute rate limit
    const now = Date.now();
    if (aiConfig.maxRequestsPerMinute && aiConfig.maxRequestsPerMinute > 0) {
      requestTimestampsRef.current = requestTimestampsRef.current.filter(
        (ts) => now - ts < 60_000
      );
      if (requestTimestampsRef.current.length >= aiConfig.maxRequestsPerMinute) {
        setError(`Rate limited. Try again in a moment.`);
        return;
      }
      requestTimestampsRef.current.push(now);
    }

    setError(null);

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
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to reach the AI service.';
      setError(errorMessage);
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

  // Fetch AI config from Sanity (singleton) and fall back to local config if missing
  useEffect(() => {
    let mounted = true;
    fetchAiConfig().then((config) => {
      if (mounted && config) {
        setRemoteAiConfig(config);
      }
    }).catch((err) => {
      console.error('Failed to fetch remote AI config:', err);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className={`msn-messenger ${isSmall ? 'msn-small-screen' : ''}`}>
      {/* Your MSN Messenger content will go here */}
      {/* Header */}
      <div className="msn-header">
        <div className="msn-hide" onClick={handleHideFrame}>
          <img src="/assets/gui/msn/arrows.png" alt="" />
        </div>
        {isHidingFrame && (
          <div className="header-buttons">
            <div className="minimize-button" onClick={handleMinimize}>
              <img src="/assets/gui/msn/minimize.png" alt="" />
            </div>
            <div className="maximize-button" onClick={handleMaximize}>
              <img src="/assets/gui/msn/maximize.png" alt="" />
            </div>
            <div className="close-button" onClick={handleClose}>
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
         
          {!isExtraSmall && (
            <>
            <div className="static-image-button">
              <img src="/assets/gui/msn/send.png" alt="" />
              <div className="text">
                Send fi<span>l</span>es
              </div>
              
            </div>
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
              <div className="static-image-button">
                <img src="/assets/gui/msn/activities.png" alt="" />
                <div className="text">
                  Acti<span>v</span>ities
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
                  <div className="announcer">
                    {message.sender === 'user' ? 'You Say:' : 'Shamlan Ai Friend Says:'}
                  </div>
                  <div className="message">
                    {renderMessageContent(message.content)}
                  </div>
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
              <img src="/assets/gui/msn/msn-user-1.png" alt="" />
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
                  <div className="msn-emoji-grid">
                    {EMOJI_LIST.map((emoji) => (
                      <button
                        key={emoji.name}
                        className="msn-emoji-item"
                        onClick={() => handleEmojiClick(emoji.file)}
                        title={emoji.name}
                      >
                        <img 
                          src={`/assets/gui/msn/imojis/${emoji.file}`} 
                          alt={emoji.name}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <button className="msn-toolbar-button">
              <img src="/assets/gui/msn/message-menu/wink_smile.png" alt="" />
              {!isSmall && "Winks"}
              <img src="/assets/gui/msn/message-menu/arrow_down.png" alt="" />
              </button>
            
              <button className="msn-toolbar-button" style={{opacity: 0.3}}>
              <img src="/assets/gui/msn/message-menu/image 19.png" alt="" />
              {!isSmall && "Backgrounds"}
              <img src="/assets/gui/msn/message-menu/arrow_down.png" alt="" />
              </button>
              <button className="msn-toolbar-button" title="Underline">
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
            {error && (
              <div className="msn-error-banner">
                {error}
              </div>
            )}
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
  );
}
