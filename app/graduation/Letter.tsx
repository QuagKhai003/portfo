'use client'

import { useEffect, useRef } from 'react'
import styles from './graduation.module.css'

type LetterProps = {
  name: string
  onName: (value: string) => void
  /** true once the envelope is fully open — focuses the name field */
  active: boolean
  onReplay: () => void
  onNext: () => void
}

/**
 * The appreciation letter that rises out of the envelope.
 * Graduation-specific, so it lives in the route folder rather than components/ui.
 *
 * Everything (body, sign-off, buttons) scrolls as one letter — the controls are
 * revealed when you scroll to the end. A fixed fade at the card's bottom dissolves
 * the text into the envelope's V so nothing cuts off hard.
 */
export default function Letter({ name, onName, active, onReplay, onNext }: LetterProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (active) inputRef.current?.focus({ preventScroll: true })
  }, [active])

  return (
    <div className={styles.paper}>
      <div className={styles.paperScroll}>
        <p className={styles.kicker}>
          Class of <span>2026</span> &middot; A letter for you
        </p>

        <div className={styles.dearRow}>
          <span>Dear</span>
          <input
            ref={inputRef}
            className={styles.dearInput}
            type="text"
            value={name}
            onChange={(e) => onName(e.target.value)}
            placeholder="your name"
            aria-label="Your name"
            spellCheck={false}
            tabIndex={active ? 0 : -1}
          />
          <span>,</span>
        </div>

        <div className={styles.body}>
          <p>
            We started as classmates, but somewhere between the half-understood lectures
            and the projects that refused to compile, you became my friend.
          </p>
          <p>
            You sat with me through the questions too silly to ask out loud, celebrated the
            small wins like they were huge, and on the days I wanted to quit, you were the
            reason I kept going.
          </p>
          <p>
            So before the caps go up: thank you for walking this journey with me.{' '}
            <em>Learning was the assignment &mdash; your friendship was the gift.</em>
          </p>
        </div>

        <p className={styles.signOff}>Sincerely,</p>
        <p className={styles.signName}>Khai</p>

        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnGhost}`}
            onClick={onReplay}
            tabIndex={active ? 0 : -1}
          >
            Replay
          </button>
          <button
            type="button"
            className={`${styles.btn} ${styles.btnPrimary}`}
            onClick={onNext}
            tabIndex={active ? 0 : -1}
          >
            Next &rarr;
          </button>
        </div>
      </div>
    </div>
  )
}
