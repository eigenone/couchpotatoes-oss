import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { announce as enqueue, clearAnnouncements, createAnnouncer, nextAnnouncement } from '@couchpotatoes/ui-core'
import type { AnnouncerOptions } from '@couchpotatoes/ui-core'

export interface UseAnnouncerOptions extends AnnouncerOptions {
  /** Milliseconds each message stays in the live region before the next one. Default 1000. */
  interval?: number
}

export interface UseAnnouncer {
  /** Queue a message for the live region. The text should come from the game, so hidden information stays hidden. */
  announce: (message: string) => void
  /** Drop everything waiting and blank the live region, for example when a new game starts. */
  clear: () => void
  /** The message currently in the live region. Pass it to `<LiveRegion>`. */
  message: string
}

/**
 * Drive a polite live region from the ui-core announcer. Messages are spoken one at a time, each
 * held for `interval` ms, so a burst of events (a card played, a draw, the turn passing) is not
 * collapsed into only the last one.
 */
export function useAnnouncer(options: UseAnnouncerOptions = {}): UseAnnouncer {
  const { interval = 1000, maxQueue } = options
  const [state, setState] = useState(() => createAnnouncer(maxQueue === undefined ? {} : { maxQueue }))
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (busy) return
    const next = nextAnnouncement(state)
    if (next.message === null) return
    setState(next.state)
    setMessage(next.message)
    setBusy(true)
  }, [state, busy])

  useEffect(() => {
    if (!busy) return
    const timer = setTimeout(() => {
      // Blank between messages so an identical message is announced again.
      setMessage('')
      setBusy(false)
    }, interval)
    return () => clearTimeout(timer)
  }, [busy, interval, message])

  const announce = useCallback((text: string) => setState((s) => enqueue(s, text)), [])
  const clear = useCallback(() => {
    setState((s) => clearAnnouncements(s))
    setMessage('')
    setBusy(false)
  }, [])

  return { announce, clear, message }
}

export interface LiveRegionProps {
  /** The text to announce, normally `message` from `useAnnouncer`. */
  message: string
  /** Use "assertive" only for things that cannot wait. Default "polite". */
  politeness?: 'polite' | 'assertive'
}

// Visually hidden but still exposed to assistive technology, so it works without the stylesheet.
const hidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
}

/** A visually hidden `role="status"` live region. Render it once, near the root of the game. */
export function LiveRegion({ message, politeness = 'polite' }: LiveRegionProps) {
  return (
    <div role="status" aria-live={politeness} aria-atomic="true" className="cp-live-region" style={hidden}>
      {message}
    </div>
  )
}
