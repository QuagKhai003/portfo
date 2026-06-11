'use client'

import { useEffect, useRef, useState } from 'react'
import Envelope from './Envelope'
import Letter from './Letter'
import styles from './graduation.module.css'

const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(' ')

// Design size (unscaled). The whole stage is scaled to the viewport in fit().
const DESIGN_W = 1100
const DESIGN_H = 840 // body (480) + rise (360)

export default function GraduationClient() {
  // Independent animation flags — each drives one CSS class so the flap and the
  // letter are never coupled (the replay close can sequence them in reverse).
  const [flapOpen, setFlapOpen] = useState(false)
  const [letterOut, setLetterOut] = useState(false)
  const [flapBehind, setFlapBehind] = useState(false)
  const [leaning, setLeaning] = useState(false)
  const [entered, setEntered] = useState(false)
  const [armed, setArmed] = useState(false) // sealed + waiting for a click on the seal

  const [name, setName] = useState('')
  const [scale, setScale] = useState(1)

  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const clearTimers = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  const at = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms))
  }

  // Open sequence: flap folds open + envelope leans toward you, a beat to take
  // in the letter resting inside, then the letter rises out and controls show.
  const runOpen = (start: number) => {
    at(start, () => {
      setFlapOpen(true)
      setLeaning(true)
    })
    at(start + 440, () => setFlapBehind(true)) // just past vertical → tuck behind
    at(start + 1150, () => setLeaning(false)) // lean animation (1.1s) done
    at(start + 1340, () => setLetterOut(true)) // NOW the letter rises out
  }

  // Initial (refresh / redirect): start sealed, then auto-run the open sequence.
  const open = () => {
    clearTimers()
    setFlapOpen(false)
    setLetterOut(false)
    setFlapBehind(false)
    setLeaning(false)
    setArmed(false)
    at(40, () => setEntered(true))
    runOpen(820)
  }

  // Replay: reverse-seal (letter drops back inside, THEN the flap closes), and
  // then WAIT — the envelope stays sealed until the user clicks the seal.
  const replay = () => {
    clearTimers()
    setArmed(false)
    setLetterOut(false) // letter sinks back into the envelope (flap still open)
    at(900, () => {
      setFlapOpen(false) // once the letter is in, the flap closes over it
      setFlapBehind(false)
    })
    at(1850, () => setArmed(true)) // flap shut → arm the seal + show the hint
  }

  // Clicking the sealed envelope's wax seal opens it.
  const openFromSeal = () => {
    if (!armed) return
    clearTimers()
    setArmed(false)
    runOpen(80)
  }

  useEffect(() => {
    open()
    return clearTimers
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Scale the composition to fill ~80% of the viewport width (capped so the
  // height still fits), recomputed on resize.
  useEffect(() => {
    const fit = () => {
      const s = Math.min((window.innerWidth * 0.72) / DESIGN_W, (window.innerHeight * 0.94) / DESIGN_H)
      setScale(Math.max(0.4, Math.min(s, 2)))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  return (
    <main
      className={cx(
        styles.scene,
        entered && styles.entered,
        flapOpen && styles.flapOpen,
        letterOut && styles.letterOut,
        flapBehind && styles.flapBehind,
        leaning && styles.leaning,
        armed && styles.armed
      )}
    >
      <div className={cx(styles.orb, styles.orbA)} aria-hidden="true" />
      <div className={cx(styles.orb, styles.orbB)} aria-hidden="true" />
      <div className={styles.grain} aria-hidden="true" />

      <div className={styles.fitWrap} style={{ transform: `scale(${scale})` }}>
        <div className={styles.stage}>
          <div className={styles.leanWrap}>
            <Envelope armed={armed} onSeal={openFromSeal}>
              <Letter
                name={name}
                onName={setName}
                active={letterOut}
                onReplay={replay}
                onNext={() => {
                  /* next chapter — wired up later */
                }}
              />
            </Envelope>
          </div>
        </div>
      </div>
    </main>
  )
}
