'use client'

import { useRef, useEffect } from 'react'
import styles from './cinematic.module.css'
import { RotateCcw, ArrowRight } from 'lucide-react'

interface CinematicLetterProps {
  name: string
  onNameChange: (value: string) => void
  active: boolean
  onReplay: () => void
  onNext: () => void
}

export default function CinematicLetter({
  name,
  onNameChange,
  active,
  onReplay,
  onNext,
}: CinematicLetterProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (active) {
      // Focus name input once letter is elevated
      const timeout = setTimeout(() => {
        inputRef.current?.focus()
      }, 400)
      return () => clearTimeout(timeout)
    }
  }, [active])

  return (
    <div className={styles.letterContent}>
      {/* Header */}
      <div className={styles.letterHeader}>
        <div className={styles.kicker}>
          <span className={styles.kickerDot} />
          <span>Class of 2026</span>
          <span style={{ opacity: 0.4 }}>•</span>
          <span>A Letter For You</span>
        </div>
        <div className={styles.vintageStamp}>Limited Edition</div>
      </div>

      {/* Recipient */}
      <div className={styles.dearRow}>
        <span>Dear</span>
        <input
          ref={inputRef}
          className={styles.dearInput}
          type="text"
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="your name"
          aria-label="Your name"
          spellCheck={false}
          disabled={!active}
        />
        <span>,</span>
      </div>

      {/* Body */}
      <div className={styles.letterBody}>
        <p>
          We began as curious minds wandering into unknown lecture halls, but somewhere between the
          late-night debugging sessions and the projects that refused to compile, you became my friend.
        </p>
        <p>
          You were there through the questions too silly to ask aloud, celebrated the small breakthroughs
          like monumental victories, and gave me reason to persevere on the hardest days.
        </p>
        <p>
          Before we step forward into our next chapter: thank you for sharing this remarkable journey.{' '}
          <span className={styles.highlightText}>
            Graduation marks a milestone — but your companionship was the true prize.
          </span>
        </p>
      </div>

      {/* Sign-off & Controls */}
      <div className={styles.signOffRow}>
        <div className={styles.signatureBlock}>
          <span className={styles.signatureSalutation}>With gratitude,</span>
          <span className={styles.signatureName}>Khai</span>
        </div>

        <div className={styles.actionGroup}>
          <button
            type="button"
            className={`${styles.btnAction} ${styles.btnSecondary}`}
            onClick={onReplay}
            disabled={!active}
            title="Replay Experience"
          >
            <RotateCcw size={14} />
            <span>Replay</span>
          </button>
          <button
            type="button"
            className={`${styles.btnAction} ${styles.btnPrimary}`}
            onClick={onNext}
            disabled={!active}
          >
            <span>Continue</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
