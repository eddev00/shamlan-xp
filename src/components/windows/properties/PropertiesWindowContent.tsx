import { useState } from 'react'
import './PropertiesWindowContent.css'

type PropertiesWindowContentProps = {
  iconName: string
  iconLabel: string
  iconImage: string
  onClose: () => void
}

const tabs = [
  { id: 'general', label: 'General' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'advanced', label: 'Advanced' },
  { id: 'automatic-updates', label: 'Automatic Updates' },
  { id: 'remote', label: 'Remote' },
]

export function PropertiesWindowContent({ iconLabel, onClose }: PropertiesWindowContentProps) {
  const [activeTab, setActiveTab] = useState<string>('general')
  const firstRowTabs = tabs.slice(0, 3)
  const secondRowTabs = tabs.slice(3)
  const activeInTopRow = firstRowTabs.some((tab) => tab.id === activeTab)
  // Force the classic system properties illustration
  const displayImage = '/assets/gui/system info/sys.png'

  const renderContent = () => {
    switch (activeTab) {
      case 'general':
        return (
          <div className="properties-general">
            <div className="properties-general-image">
                <img src={displayImage} alt={iconLabel || 'System logo'} />
            </div>
            <div className="properties-general-details">
              <div className="properties-general-section">
                <h3 className="properties-general-heading">System:</h3>
                <p className="properties-general-line">ShamlanOS™ Professional</p>
                <p className="properties-general-line">Version: 1989</p>
                <p className="properties-general-line">Service Pack 3 — Vision 2071 Edition</p>
              </div>

              <div className="properties-general-section">
                <h3 className="properties-general-heading">Registered to:</h3>
                <p className="properties-general-line">Shamlan Al Ameri</p>
                <p className="properties-general-sub">Total Experience Lab Manager | AI Creator | Storyteller</p>
              </div>

              <div className="properties-general-section">
                <h3 className="properties-general-heading">Computer:</h3>
                <p className="properties-general-line">Processor: Intel® Creative Core™ i∞-Vision @ 3.7 Ideas/Second</p>
                <p className="properties-general-line">Memory: 8.5 GB Passion RAM</p>
                <p className="properties-general-line">Storage: 1 TB Experience Drive</p>
                <p className="properties-general-line">Graphics: Imagination Ultra RTX 2071</p>
                <p className="properties-general-line">Sound: Humor Surround + Empathy EQ</p>
                <p className="properties-general-line">Network: Always Connected 🌐</p>
                <p className="properties-general-line">Firewall: Positivity Shield</p>
                <p className="properties-general-line">Security: Family &amp; Faith Encryption</p>
              </div>
            </div>
          </div>
        )
      case 'hardware':
        return (
          <div className="properties-general">
            <div className="properties-general-image">
              <img src={displayImage} alt={iconLabel || 'System logo'} />
            </div>
            <div className="properties-general-details">
              <div className="properties-general-section">
                <h3 className="properties-general-heading">Hardware</h3>
                <p className="properties-general-line">
                  Installed Modules: Creativity / Leadership / Curiosity / Resilience
                </p>
                <p className="properties-general-line">
                  Input Devices: Phone (1× iPhone + 1× Samsung + 1× Huawei)
                </p>
                <p className="properties-general-line">Output Devices: Storytelling / Ideas / Content Creation</p>
                <p className="properties-general-line">Cooling System: Gaming 🎮 + Coffee ☕ Combo Cooler</p>
                <p className="properties-general-line">
                  Power Source: Purpose ⚡ + People ❤️ + Progress 🚀
                </p>
              </div>
            </div>
          </div>
        )
      case 'advanced':
        return (
          <div className="properties-general">
            <div className="properties-general-image">
              <img src={displayImage} alt={iconLabel || 'System logo'} />
            </div>
            <div className="properties-general-details">
              <div className="properties-general-section">
                <h3 className="properties-general-heading">Advanced Tab (Complex) 🔧</h3>
                <p className="properties-general-line">
                  Performance: Balanced (Work ⚙️ + Family ❤️ + Dreams 🚀)
                </p>
                <p className="properties-general-line">Optimization: Ongoing Self-Upgrade Mode</p>
                <p className="properties-general-line">Mission: To Create, Inspire &amp; Make People Smile</p>
                <p className="properties-general-line">Goal: Future-Ready 2071</p>
                <p className="properties-general-line">
                  Version Notes: Now compatible with Coffee v3.0 and Weekend Mode ☕😎
                </p>
              </div>
            </div>
          </div>
        )
      case 'automatic-updates':
        return (
          <div className="properties-general">
            <div className="properties-general-image">
              <img src={displayImage} alt={iconLabel || 'System logo'} />
            </div>
            <div className="properties-general-details">
              <div className="properties-general-section">
                <h3 className="properties-general-heading">Automatic Updates ⚙️</h3>
                <p className="properties-general-line">AI Trends Sync: ON</p>
                <p className="properties-general-line">Tech Discovery Feed: Daily</p>
                <p className="properties-general-line">Procrastination Fix: Downloading ⏳</p>
                <p className="properties-general-line">Motivation Booster: Auto-Start at Sunrise</p>
                <p className="properties-general-line">Fitness Tracker: Reboot Required</p>
              </div>
            </div>
          </div>
        )
      case 'remote':
        return (
          <div className="properties-general">
            <div className="properties-general-image">
              <img src={displayImage} alt={iconLabel || 'System logo'} />
            </div>
            <div className="properties-general-details">
              <div className="properties-general-section">
                <h3 className="properties-general-heading">Remote 🌍</h3>
                <p className="properties-general-line">Remote Assistant: NurAI Online</p>
                <p className="properties-general-line">
                  Connected Networks: Instagram | YouTube | TikTok | AI Circle
                </p>
                <p className="properties-general-line">Cloud Backup: Notion + Drive + Mind</p>
                <p className="properties-general-line">Access Mode: Public with Kindness</p>
              </div>
              <div className="properties-general-section">
                <h3 className="properties-general-heading">Tips</h3>
                <p className="properties-general-line">Work Smart, Not Hard. ⚡</p>
                <p className="properties-general-line">Status: ✅ System Running Smoothly</p>
                <p className="properties-general-line">
                  ⚠️ Minor Update Available: Take a Break &amp; Play a Game
                </p>
                <p className="properties-general-line">
                  💡 Reminder: “Keep building your future like you’re debugging a dream.”
                </p>
                <p className="properties-general-line">Build 1989 — Shamlan Edition</p>
              </div>
            </div>
          </div>
        )
      default:
        return null
    }
  }

  return (
    <div className="properties-window-content">
      <div className="properties-window-content-container">
        <div className="properties-tabs">
          <div className="properties-tab-row" style={{ order: activeInTopRow ? 2 : 1 }}>
            {firstRowTabs.map((tab) => (
              <button
                key={tab.id}
                className={`properties-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="properties-tab-row" style={{ order: activeInTopRow ? 1 : 2 }}>
            {secondRowTabs.map((tab) => (
              <button
                key={tab.id}
                className={`properties-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="properties-content">{renderContent()}</div>

        <div className="properties-footer">
          <button className="winbutton properties-button-ok" onClick={onClose}>
            <span className="btnopt">OK</span>
          </button>
          <button className="winbutton properties-button" onClick={onClose}>
            <span className="btnopt">Cancel</span>
          </button>
          <button className="winbutton properties-button disabled">
            <span className="btnopt">Apply</span>
          </button>
        </div>
      </div>
    </div>
  )
}

