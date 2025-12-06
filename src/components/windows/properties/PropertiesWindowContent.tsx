import './PropertiesWindowContent.css'

type PropertiesWindowContentProps = {
  iconName: string
  iconLabel: string
  iconImage: string
  onClose: () => void
}

export function PropertiesWindowContent({ iconLabel, iconImage, onClose }: PropertiesWindowContentProps) {
  // System information - you can customize these values
  const systemInfo = {
    registeredTo: 'Shamlan',
    organization: 'Personal',
    computerName: "Shamlan's Computer",
    operatingSystem: 'Windows XP Professional',
    version: 'Version 2002',
    processor: 'Intel(R) Core(TM) i7-12700K CPU @ 3.60GHz',
    memory: '16.0 GB RAM',
    systemType: '64-bit Operating System',
  }

  return (
    <div className="properties-window-content">
      <div className="properties-window-content-container">
      <div className="properties-tabs">
        <button className="properties-tab active">General</button>
        
      </div>

      <div className="properties-content">
        <div className="properties-header">
          <div className="properties-icon-container">
            <img src="/assets/gui/system info/sys.png" alt={iconLabel} className="properties-icon" />
            <img src={iconImage} alt={iconLabel} className="properties-icon" style={{ display: 'none' }} />
          </div>
          <div className="properties-title-section">
            <h2 className="properties-title">{iconLabel}</h2>
            <p className="properties-subtitle">System Properties</p>
          </div>
        </div>

        <div className="properties-info-section">
          <div className="properties-info-row">
            <span className="properties-label">Registered to:</span>
            <span className="properties-value">{systemInfo.registeredTo}</span>
          </div>
          <div className="properties-info-row">
            <span className="properties-label">Organization:</span>
            <span className="properties-value">{systemInfo.organization}</span>
          </div>
          <div className="properties-info-row">
            <span className="properties-label">Computer name:</span>
            <span className="properties-value">{systemInfo.computerName}</span>
          </div>
          <div className="properties-info-row">
            <span className="properties-label">Operating system:</span>
            <span className="properties-value">{systemInfo.operatingSystem}</span>
          </div>
          <div className="properties-info-row">
            <span className="properties-label">Version:</span>
            <span className="properties-value">{systemInfo.version}</span>
          </div>
          <div className="properties-info-row">
            <span className="properties-label">Processor:</span>
            <span className="properties-value">{systemInfo.processor}</span>
          </div>
          <div className="properties-info-row">
            <span className="properties-label">Memory (RAM):</span>
            <span className="properties-value">{systemInfo.memory}</span>
          </div>
          <div className="properties-info-row">
            <span className="properties-label">System type:</span>
            <span className="properties-value">{systemInfo.systemType}</span>
          </div>
        </div>

        
      </div>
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

