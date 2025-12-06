import type { MouseEvent } from 'react'

export type ContextMenuItem = {
  id: string
  label?: string
  shortcut?: string
  disabled?: boolean
  separator?: boolean
  icon?: string
}

export type DesktopContextMenuState = {
  visible: boolean
  x: number
  y: number
  type: 'desktop' | 'icon'
  targetIcon?: string | null
}

type DesktopContextMenuProps = {
  state: DesktopContextMenuState
  items: ContextMenuItem[]
  onSelect: (itemId: string, state: DesktopContextMenuState) => void
}

export function DesktopContextMenu({ state, items, onSelect }: DesktopContextMenuProps) {
  if (!state.visible) return null

  const handleItemClick = (event: MouseEvent<HTMLLIElement>, item: ContextMenuItem) => {
    event.stopPropagation()
    if (item.disabled || item.separator) return
    onSelect(item.id, state)
  }

  return (
    <ul
      className="desktop-context-menu"
      style={{
        left: `${state.x}px`,
        top: `${state.y}px`,
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item) =>
        item.separator ? (
          <li key={item.id} className="desktop-context-menu-separator" role="separator" />
        ) : (
          <li
            key={item.id}
            className={`desktop-context-menu-item${item.disabled ? ' disabled' : ''}`}
            onClick={(event) => handleItemClick(event, item)}
          >
            {item.icon && (
              <img 
                src={item.icon} 
                alt="" 
              />
            )}
            <span>{item.label}</span>
            {/* {item.shortcut ? <span className="desktop-context-menu-shortcut">{item.shortcut}</span> : null} */}
          </li>
        )
      )}
    </ul>
  )
}

