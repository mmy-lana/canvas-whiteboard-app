import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { WhiteboardProvider } from './state/WhiteboardContext'
import { WhiteboardPage } from './pages/WhiteboardPage'

export default function App() {
  return (
    <TooltipPrimitive.Provider delayDuration={300} skipDelayDuration={200}>
      <WhiteboardProvider>
        <WhiteboardPage />
      </WhiteboardProvider>
    </TooltipPrimitive.Provider>
  )
}