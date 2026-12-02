'use client'

import type { ReactNode } from 'react'
import styles from './graduation.module.css'

type EnvelopeProps = {
  /** the <Letter> rises out of the pocket; passed as children */
  children: ReactNode
  /** when true the envelope is sealed and waiting for a click on the seal */
  armed: boolean
  /** called when the user clicks the wax seal to open */
  onSeal: () => void
}

/**
 * Pure-presentational 3D envelope built from layered CSS.
 *
 * Layer order (front → back) via z-index on the flag classes:
 *   flap (closed) > pocketFront > letter > pocketBack
 * As the flap folds past vertical the `flapBehind` flag drops it below the
 * letter, so the letter appears to slide up out from under the lifting flap.
 *
 * The flap is hinged at its TOP edge (transform-origin: 50% 0). Closed is
 * rotateX(0) — the triangle hangs down over the pocket. Opening animates to
 * rotateX(180deg), folding it up and backward over the hinge.
 */
export default function Envelope({ children, armed, onSeal }: EnvelopeProps) {
  return (
    <div className={styles.envelope}>
      {/* back wall of the pocket (its inset shadow is the dark opening) */}
      <div className={styles.pocketBack} aria-hidden="true" />

      {/* clip the letter to the envelope so its lower half stays "inside" */}
      <div className={styles.paperClip}>{children}</div>

      {/* clean triangular front panel that tucks the letter in */}
      <div className={styles.pocketFront} aria-hidden="true" />

      {/* hardware-accelerated soft shadow for the closed flap */}
      <div className={styles.flapShadow} aria-hidden="true" />



      {/* hinged flap segmented into 5 nested sections for a realistic 3D curling/rolling paper animation */}
      <div className={styles.flap}>
        <div className={styles.seg1}>
          <div className={styles.seg1Front} aria-hidden="true" />
          <div className={styles.seg1Back} aria-hidden="true" />
          <div className={styles.seg2}>
            <div className={styles.seg2Front} aria-hidden="true" />
            <div className={styles.seg2Back} aria-hidden="true" />
            <div className={styles.seg3}>
              <div className={styles.seg3Front} aria-hidden="true" />
              <div className={styles.seg3Back} aria-hidden="true" />
              <div className={styles.seg4}>
                <div className={styles.seg4Front} aria-hidden="true" />
                <div className={styles.seg4Back} aria-hidden="true" />
                <div className={styles.seg5}>
                  <div className={styles.seg5Front} aria-hidden="true" />
                  <button
                    type="button"
                    className={styles.seal}
                    onClick={onSeal}
                    disabled={!armed}
                    tabIndex={armed ? 0 : -1}
                    aria-label="Open the envelope"
                  >
                    <span className={styles.sealMark} aria-hidden="true">
                      K
                    </span>
                  </button>
                  <div className={styles.seg5Back} aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* instruction shown only while waiting for the click */}
      <div className={styles.hint} aria-hidden={!armed}>
        <span className={styles.hintText}>Click the seal to open</span>
        <span className={styles.hintArrow} aria-hidden="true">
          ↓
        </span>
      </div>
    </div>
  )
}
