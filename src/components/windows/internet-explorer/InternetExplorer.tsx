import { useState, useEffect, useRef } from 'react'
import './InternetExplorer.css'

type InternetExplorerProps = {
  initialUrl?: string
}

type Tab = {
  id: string
  url: string
  title: string
  icon?: string
}

export function InternetExplorer({ initialUrl = 'about:home' }: InternetExplorerProps) {
  const [activeMenu, setActiveMenu] = useState<string | null>(null)
  const [tabs, setTabs] = useState<Tab[]>([
    { id: '1', url: 'about:home', title: 'YouTube', icon: './assets/socials/youtube.webp' },
    { id: '2', url: 'about:google', title: 'Google', icon: './assets/gui/toolbar/webpage.png' }
  ])
  const [activeTabId, setActiveTabId] = useState<string>('1')
  const [addressBarValue, setAddressBarValue] = useState('https://www.youtube.com')
  const [canGoBack] = useState(false)
  const [canGoForward] = useState(false)
  const [, setIsLoading] = useState(false)
  const iframeRefs = useRef<Record<string, HTMLIFrameElement | null>>({})
  const addressBarRef = useRef<HTMLInputElement>(null)
  
  const activeTab = tabs.find(t => t.id === activeTabId) || tabs[0]
  const currentUrl = activeTab?.url || initialUrl

  const getDisplayUrl = (url: string) => {
    if (url === 'about:home') return 'www.youtube.com'
    if (url === 'about:google') return 'www.google.com'
    return url
  }

  const handleMenuClick = (menuId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setActiveMenu(activeMenu === menuId ? null : menuId)
  }

  const handleSubmenuAction = (action: string) => {
    setActiveMenu(null)
    // Handle menu actions
    if (action === 'new-window') {
      handleNewTab()
    } else if (action === 'exit') {
      // TODO: Close window
      // console.log('Exit')
    } else if (action === 'about') {
      // TODO: Show about dialog
      // console.log('About Internet Explorer')
    }
  }

  const handleNewTab = () => {
    const newTabId = Date.now().toString()
    const newTab: Tab = {
      id: newTabId,
      url: 'about:home',
      title: 'New Tab',
      icon: './assets/gui/toolbar/webpage.png',
    }
    setTabs([...tabs, newTab])
    setActiveTabId(newTabId)
    setAddressBarValue(getDisplayUrl('about:home'))
  }

  const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (tabs.length === 1) {
      // Don't close the last tab
      return
    }
    const newTabs = tabs.filter(t => t.id !== tabId)
    setTabs(newTabs)
    if (tabId === activeTabId) {
      // Switch to the previous tab or first tab
      const closedIndex = tabs.findIndex(t => t.id === tabId)
      const newActiveIndex = closedIndex > 0 ? closedIndex - 1 : 0
      setActiveTabId(newTabs[newActiveIndex].id)
      setAddressBarValue(getDisplayUrl(newTabs[newActiveIndex].url))
    }
  }

  const handleTabClick = (tabId: string) => {
    setActiveTabId(tabId)
    const tab = tabs.find(t => t.id === tabId)
    if (tab) {
      setAddressBarValue(getDisplayUrl(tab.url))
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // Update address bar when active tab changes
    const tab = tabs.find(t => t.id === activeTabId)
    if (tab) {
      setAddressBarValue(getDisplayUrl(tab.url))
    }
  }, [activeTabId, tabs])

  const handleNavigate = (url: string) => {
    // Convert display URLs to internal URLs
    let internalUrl = url
    if (url === 'https://www.youtube.com' || url === 'www.youtube.com' || url === 'youtube.com' || url.toLowerCase().includes('youtube')) {
      internalUrl = 'about:home'
    } else if (url === 'https://www.google.com' || url === 'www.google.com' || url === 'google.com' || url.toLowerCase().includes('google')) {
      internalUrl = 'about:google'
    }
    
    setAddressBarValue(getDisplayUrl(internalUrl))
    setIsLoading(true)
    // Update active tab
    const getTitle = (url: string) => {
      if (url === 'about:home') return 'YouTube'
      if (url === 'about:google') return 'Google'
      return url
    }
    const getIcon = (url: string) => {
      if (url === 'about:home') return './assets/socials/youtube.webp'
      if (url === 'about:google') return './assets/gui/toolbar/webpage.png'
      return './assets/gui/toolbar/webpage.png'
    }
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === activeTabId 
        ? { ...tab, url: internalUrl, title: getTitle(internalUrl), icon: getIcon(internalUrl) }
        : tab
    ))
    // Navigate iframe (only for non-special URLs)
    const iframe = iframeRefs.current[activeTabId]
    if (iframe && internalUrl !== 'about:home' && internalUrl !== 'about:google') {
      iframe.src = internalUrl
    }
    setIsLoading(false)
  }

  const handleGo = () => {
    handleNavigate(addressBarValue)
  }

  const handleAddressBarKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleGo()
    }
  }

  const handleBack = () => {
    if (canGoBack) {
      // TODO: Implement history
      // console.log('Go back')
    }
  }

  // const handleForward = () => {
  //   if (canGoForward) {
  //     // TODO: Implement history
  //     console.log('Go forward')
  //   }
  // }

  const handleStop = () => {
    setIsLoading(false)
    const iframe = iframeRefs.current[activeTabId]
    if (iframe) {
      iframe.src = 'about:blank'
    }
  }

  const handleReload = () => {
    const iframe = iframeRefs.current[activeTabId]
    if (iframe && currentUrl !== 'about:home' && currentUrl !== 'about:google') {
      const currentSrc = iframe.src
      iframe.src = ''
      iframe.src = currentSrc
    }
  }

  const handleHome = () => {
    handleNavigate('about:home')
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (!target.closest('.appmenus')) {
        setActiveMenu(null)
      }
    }

    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  useEffect(() => {
    // Handle iframe load for active tab
    const iframe = iframeRefs.current[activeTabId]
    if (!iframe) return

    const handleLoad = () => {
      setIsLoading(false)
      try {
        // Try to get the actual URL from iframe (may fail due to CORS)
        const url = iframe.contentWindow?.location.href || currentUrl
        setAddressBarValue(url)
        const getTitle = (url: string) => {
          if (url === 'about:home') return 'YouTube'
          if (url === 'about:google') return 'Google'
          return url
        }
        const getIcon = (url: string) => {
          if (url === 'about:home') return './assets/socials/youtube.webp'
          if (url === 'about:google') return './assets/gui/toolbar/webpage.png'
          return './assets/gui/toolbar/webpage.png'
        }
        setTabs(prevTabs => prevTabs.map(tab => 
          tab.id === activeTabId 
            ? { ...tab, url, title: getTitle(url), icon: getIcon(url) }
            : tab
        ))
      } catch {
        // CORS error, keep current URL
      }
    }

    iframe.addEventListener('load', handleLoad)
    return () => iframe.removeEventListener('load', handleLoad)
  }, [activeTabId, currentUrl])

  return (
    <div className="internet-explorer">
      <appnavigation className="rich">
        <ul className="appmenus">
          <li onClick={(e) => handleMenuClick('file', e)}>
            File
            <ul className={`submenu ${activeMenu === 'file' ? 'visible' : ''}`}>
              <li onClick={() => handleSubmenuAction('new-window')}>
                <span>New Window</span>
              </li>
              <li className="divider"></li>
              <li onClick={() => handleSubmenuAction('exit')}>
                <span>Exit</span>
              </li>
            </ul>
          </li>
          <li>Edit</li>
          <li>View</li>
          <li>Favorites</li>
          <li>Tools</li>
          <li onClick={(e) => handleMenuClick('help', e)}>
            Help
            <ul className={`submenu ${activeMenu === 'help' ? 'visible' : ''}`}>
              <li onClick={() => handleSubmenuAction('about')}>
                <span>About Internet Explorer</span>
              </li>
            </ul>
          </li>
        </ul>
        <navflag />
        <ul className="navbuttons">
          <li
            data-name="go-previous"
            className={canGoBack ? '' : 'inactive'}
            onClick={handleBack}
          >
            <img src="./assets/gui/toolbar/back.png" alt="Back" />
            Back <pointer>?</pointer>
          </li>
          <li
            data-name="go-next"
            className={canGoForward ? '' : 'inactive'}
          >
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
              style={{ width: 'calc(100% - 99px)' }}
            />
          </li>
          <li data-name="go-button" onClick={handleGo} style={{ cursor: 'pointer' }}>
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
              className={`ie-tab ${tab.id === activeTabId ? 'active' : ''}`}
              onClick={() => handleTabClick(tab.id)}
            >
              {tab.icon && (
                <img 
                  src={tab.icon} 
                  alt="" 
                  className="ie-tab-icon"
                />
              )}
              <span className="ie-tab-title">{tab.title}</span>
              {tabs.length > 1 && (
                <span
                  className="ie-tab-close"
                  onClick={(e) => handleCloseTab(tab.id, e)}
                >
                  
                </span>
              )}
            </div>
          ))}
        </div>
        <button className="ie-new-tab" onClick={handleNewTab} title="New Tab" disabled>
          +
        </button>
      </div>

      <div className="ie-content">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`ie-tab-content ${tab.id === activeTabId ? 'active' : ''}`}
          >
            {tab.url === 'about:home' ? (
              <img
                src="./assets/retro_sites/youtube-2008.png"
                alt="YouTube 2008"
                style={{
                  width: '100%',
                  maxWidth: '1000px',
                  minWidth: '760px',
                  height: 'auto',
                  display: 'block',
                  margin: '0 auto',
                  paddingTop: '20px',
                }}
              />
            ) : tab.url === 'about:google' ? (
              <img
                src="./assets/retro_sites/google-2007.png"
                alt="Google 2007"
                style={{
                  width: '100%',
                  maxWidth: '1000px',
                  minWidth: '760px',
                  height: 'auto',
                  display: 'block',
                  margin: '0 auto',
                  paddingTop: '20px',
                }}
              />
            ) : (
              <iframe
                ref={(el) => {
                  if (el) {
                    iframeRefs.current[tab.id] = el
                  } else {
                    delete iframeRefs.current[tab.id]
                  }
                }}
                src={tab.url}
                title={tab.title}
                style={{
                  width: '100%',
                  height: '100%',
                  border: 'none',
                  backgroundColor: '#fff',
                  display: tab.id === activeTabId ? 'block' : 'none',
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
        <div className="statusbar-panel status-progress-container" style={{ display: 'none', padding: '2px 5px', flexGrow: 1, alignItems: 'center' }}>
          <progress value="0" max="100"></progress>
        </div>
        <div className="statusbar-panel status-zone">
          <img src="./assets/gui/toolbar/world.png" alt="" />
          <span>Internet</span>
        </div>
        <div className="grabber"></div>
      </statusbar>
    </div>
  )
}


