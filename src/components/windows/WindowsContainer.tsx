import { useWindows } from '../../contexts/WindowContext'
import { Window } from './Window'

export function WindowsContainer() {
  const { windows } = useWindows()

  return (
    <div id="windows-container">
      {windows.map((window) => (
        <Window key={window.id} window={window} />
      ))}
    </div>
  )
}

