'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import gsap from 'gsap'
import styles from './cinematic.module.css'
import CinematicLetter from './CinematicLetter'

interface CinematicEnvelopeProps {
  onIlluminatedChange: (illuminated: boolean) => void
  onNext: () => void
}

export default function CinematicEnvelope({
  onIlluminatedChange,
  onNext,
}: CinematicEnvelopeProps) {
  const [name, setName] = useState('')
  const [isActive, setIsActive] = useState(false)
  const [isIlluminated, setIsIlluminated] = useState(false)

  // DOM Refs
  const envelopeRef = useRef<HTMLDivElement | null>(null)
  const letterRef = useRef<HTMLDivElement | null>(null)
  const sealFlareRef = useRef<HTMLDivElement | null>(null)

  // Moving Backlight Orbs behind envelope
  const backlightOrb1Ref = useRef<HTMLDivElement | null>(null)
  const backlightOrb2Ref = useRef<HTMLDivElement | null>(null)

  // Multi-Segment Flap Refs for Organic Curling
  const flapRootRef = useRef<HTMLDivElement | null>(null)
  const flapSeg2Ref = useRef<HTMLDivElement | null>(null)
  const flapSeg3Ref = useRef<HTMLDivElement | null>(null)
  const flapSeg4Ref = useRef<HTMLDivElement | null>(null)

  // SVG Paths & Beams
  const outerPathRef = useRef<SVGPathElement | null>(null)
  const flapLeftPathRef = useRef<SVGPathElement | null>(null)
  const flapRightPathRef = useRef<SVGPathElement | null>(null)

  const outerCoreBeamRef = useRef<SVGPathElement | null>(null)
  const outerHaloBeamRef = useRef<SVGPathElement | null>(null)

  const flapLeftCoreRef = useRef<SVGPathElement | null>(null)
  const flapLeftHaloRef = useRef<SVGPathElement | null>(null)

  const flapRightCoreRef = useRef<SVGPathElement | null>(null)
  const flapRightHaloRef = useRef<SVGPathElement | null>(null)

  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  const playCinematicSequence = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill()
    }

    setIsActive(false)
    setIsIlluminated(false)
    onIlluminatedChange(false)

    const outerPath = outerPathRef.current
    const outerCore = outerCoreBeamRef.current
    const outerHalo = outerHaloBeamRef.current
    const flapLeftPath = flapLeftPathRef.current
    const flapLeftCore = flapLeftCoreRef.current
    const flapLeftHalo = flapLeftHaloRef.current
    const flapRightPath = flapRightPathRef.current
    const flapRightCore = flapRightCoreRef.current
    const flapRightHalo = flapRightHaloRef.current

    const flapRoot = flapRootRef.current
    const flapSeg2 = flapSeg2Ref.current
    const flapSeg3 = flapSeg3Ref.current
    const flapSeg4 = flapSeg4Ref.current

    const letter = letterRef.current
    const sealFlare = sealFlareRef.current
    const orb1 = backlightOrb1Ref.current
    const orb2 = backlightOrb2Ref.current

    if (
      !outerPath ||
      !outerCore ||
      !outerHalo ||
      !flapLeftPath ||
      !flapLeftCore ||
      !flapLeftHalo ||
      !flapRightPath ||
      !flapRightCore ||
      !flapRightHalo ||
      !flapRoot ||
      !flapSeg2 ||
      !flapSeg3 ||
      !flapSeg4 ||
      !letter ||
      !sealFlare ||
      !orb1 ||
      !orb2
    ) {
      return
    }

    // Exact path lengths (740 x 460 envelope, flap apex at 370, 240)
    const outerLen = outerPath.getTotalLength() // 460 + 740 + 460 = 1660px
    const flapLeftLen = flapLeftPath.getTotalLength() // ~441px
    const flapRightLen = flapRightPath.getTotalLength() // ~441px

    const outerStreakLen = 220
    const flapStreakLen = 140

    // 1. Initial State Setup
    // Outer streak: finite traveling light streak
    gsap.set([outerCore, outerHalo], {
      strokeDasharray: `${outerStreakLen} 2000`,
      strokeDashoffset: outerStreakLen,
      opacity: 0,
    })

    // Flap streaks: finite traveling light streaks
    gsap.set([flapLeftCore, flapLeftHalo], {
      strokeDasharray: `${flapStreakLen} 1000`,
      strokeDashoffset: flapStreakLen,
      opacity: 0,
    })

    gsap.set([flapRightCore, flapRightHalo], {
      strokeDasharray: `${flapStreakLen} 1000`,
      strokeDashoffset: flapStreakLen,
      opacity: 0,
    })

    // Flap closed and flat
    gsap.set([flapRoot, flapSeg2, flapSeg3, flapSeg4], {
      rotateX: 0,
    })

    // Letter rests inside pocket
    gsap.set(letter, {
      y: 0,
      z: 2,
      scale: 1,
      className: `-=${styles.letterElevated}`,
    })

    gsap.set(sealFlare, { scale: 0, opacity: 0 })
    gsap.set([orb1, orb2], { opacity: 0, x: 0, y: 0 })

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
    })
    timelineRef.current = tl

    // ── Phase 1: Backlight Edge Streak (3/4 Edges: (0,0) -> (0,460) -> (740,460) -> (740,0)) ──
    const outerProgress = { value: 0 }

    tl.set([outerCore, outerHalo], { opacity: 1 }, 0.1)
    tl.to(orb1, { opacity: 0.95, duration: 0.3 }, 0.1)

    tl.to(
      outerProgress,
      {
        value: 1,
        duration: 2.8,
        ease: 'power1.inOut',
        onUpdate: () => {
          const dist = outerProgress.value * outerLen
          // Move the traveling streak
          const offset = outerStreakLen - dist
          gsap.set([outerCore, outerHalo], { strokeDashoffset: offset })

          // Move the backlight orb behind the envelope to spill light past the edge
          const pt = outerPath.getPointAtLength(dist)
          gsap.set(orb1, { x: pt.x, y: pt.y })
        },
      },
      0.15
    )

    // ── Phase 2: Flap Split Rays (Continuation from (740,0) and (0,0) down to (370,240)) ──
    const flapProgress = { value: 0 }

    tl.set([outerCore, outerHalo], { opacity: 0 }, '>')
    tl.set([flapLeftCore, flapLeftHalo, flapRightCore, flapRightHalo], { opacity: 1 }, '<')
    tl.to(orb2, { opacity: 0.95, duration: 0.2 }, '<')

    tl.to(
      flapProgress,
      {
        value: 1,
        duration: 1.5,
        ease: 'power1.inOut',
        onUpdate: () => {
          const distLeft = flapProgress.value * flapLeftLen
          const distRight = flapProgress.value * flapRightLen

          gsap.set([flapLeftCore, flapLeftHalo], {
            strokeDashoffset: flapStreakLen - distLeft,
          })
          gsap.set([flapRightCore, flapRightHalo], {
            strokeDashoffset: flapStreakLen - distRight,
          })

          const ptL = flapLeftPath.getPointAtLength(distLeft)
          const ptR = flapRightPath.getPointAtLength(distRight)

          // Move dual backlight orbs behind the flap edges
          gsap.set(orb1, { x: ptR.x, y: ptR.y })
          gsap.set(orb2, { x: ptL.x, y: ptL.y })
        },
      },
      '<'
    )

    // ── Phase 3: Seal Convergence & Soft Light Bloom ──
    tl.set([flapLeftCore, flapLeftHalo, flapRightCore, flapRightHalo], { opacity: 0 }, '>')

    // Both orbs converge at seal tip (370, 240)
    tl.to(
      [orb1, orb2],
      {
        x: 370,
        y: 240,
        opacity: 0,
        duration: 0.3,
      },
      '<'
    )

    tl.to(
      sealFlare,
      {
        scale: 2.4,
        opacity: 1,
        duration: 0.45,
        ease: 'power3.out',
      },
      '<'
    )

    tl.add(() => {
      setIsIlluminated(true)
      onIlluminatedChange(true)
    }, '<+=0.1')

    tl.to(
      sealFlare,
      {
        scale: 0,
        opacity: 0,
        duration: 0.6,
        ease: 'power2.in',
      },
      '>'
    )

    // ── Phase 4: Organic Paper Curling Flap Opening (Lifting forward & rolling open) ──
    // Flap root rotates forward (positive rotateX: 0 -> 180deg) over the top hinge
    tl.to(
      flapRoot,
      {
        rotateX: 180,
        duration: 1.5,
        ease: 'power2.inOut',
      },
      '+=0.1'
    )

    // Dynamic paper curling: segments curl forward towards viewer, then uncurl flat
    tl.to(
      flapSeg2,
      {
        rotateX: 18,
        duration: 0.6,
        ease: 'power1.out',
      },
      '<+=0.1'
    )
    tl.to(
      flapSeg2,
      {
        rotateX: 0,
        duration: 0.8,
        ease: 'power1.inOut',
      },
      '>'
    )

    tl.to(
      flapSeg3,
      {
        rotateX: 24,
        duration: 0.6,
        ease: 'power1.out',
      },
      '<-=0.8'
    )
    tl.to(
      flapSeg3,
      {
        rotateX: 0,
        duration: 0.8,
        ease: 'power1.inOut',
      },
      '>'
    )

    tl.to(
      flapSeg4,
      {
        rotateX: 30,
        duration: 0.6,
        ease: 'power1.out',
      },
      '<-=0.8'
    )
    tl.to(
      flapSeg4,
      {
        rotateX: 0,
        duration: 0.8,
        ease: 'power1.inOut',
      },
      '>'
    )

    // ── Phase 5: Letter Emergence (Slides UP smoothly out of pocket) ──
    // Strictly AFTER flap has completed its 180deg roll
    tl.to(
      letter,
      {
        y: -220,
        duration: 1.2,
        ease: 'power2.out',
      },
      '+=0.15'
    )

    // ── Phase 6: Letter 3D Elevation & Hover ──
    tl.to(
      letter,
      {
        z: 85,
        scale: 1.02,
        duration: 0.85,
        ease: 'back.out(1.3)',
        onStart: () => {
          letter.classList.add(styles.letterElevated)
        },
        onComplete: () => {
          setIsActive(true)
        },
      },
      '+=0.05'
    )
  }, [onIlluminatedChange])

  // Mount Trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      playCinematicSequence()
    }, 400)
    return () => {
      clearTimeout(timer)
      if (timelineRef.current) timelineRef.current.kill()
    }
  }, [playCinematicSequence])

  // Replay Sequence
  const handleReplay = () => {
    if (!letterRef.current || !flapRootRef.current) return

    const tl = gsap.timeline({
      onComplete: () => {
        playCinematicSequence()
      },
    })

    setIsActive(false)

    // 1. Lower letter elevation
    tl.to(letterRef.current, {
      z: 2,
      scale: 1,
      duration: 0.5,
      ease: 'power2.in',
      onStart: () => {
        letterRef.current?.classList.remove(styles.letterElevated)
      },
    })

    // 2. Slide letter back into pocket
    tl.to(letterRef.current, {
      y: 0,
      duration: 0.8,
      ease: 'power2.inOut',
    })

    // 3. Roll flap shut
    tl.to(flapRootRef.current, {
      rotateX: 0,
      duration: 1.2,
      ease: 'power2.inOut',
    })

    // 4. Fade back to darkness
    tl.to(
      [envelopeRef.current],
      {
        opacity: 0.95,
        duration: 0.4,
      },
      '-=0.2'
    )
  }

  return (
    <div
      ref={envelopeRef}
      className={`${styles.envelope3D} ${isIlluminated ? styles.illuminated : ''}`}
    >
      {/* ── Backlight Layer (Behind envelope at translateZ(-15px)) ── */}
      <div className={styles.backlightLayer}>
        <div ref={backlightOrb1Ref} className={styles.backlightOrb} />
        <div ref={backlightOrb2Ref} className={styles.backlightOrb} />
      </div>

      {/* Ambient Backlight Flood (Expands when scene illuminates) */}
      <div className={styles.ambientBacklight} />

      {/* ── Envelope Body Container (Dark during light beam, fully illuminates after) ── */}
      <div className={styles.envelopeContainer}>
        {/* Envelope Back Wall & Interior Cavity */}
        <div className={styles.envelopeBack}>
          <div className={styles.envelopeCavity} />
        </div>

        {/* 3D Letter Card */}
        <div ref={letterRef} className={styles.letterCard}>
          <CinematicLetter
            name={name}
            onNameChange={setName}
            active={isActive}
            onReplay={handleReplay}
            onNext={onNext}
          />
        </div>

        {/* Envelope Pocket Front */}
        <div className={styles.pocketFront} />

        {/* ── Multi-Segment 3D Flap (Organic Paper Curling Physics) ── */}
        <div ref={flapRootRef} className={styles.flapHingeRoot}>
          {/* Segment 1: Root */}
          <div className={`${styles.flapSeg1} ${styles.seg1Clip}`}>
            <div className={styles.segFaceFront} />
            <div className={styles.segFaceBack} />

            {/* Segment 2 */}
            <div ref={flapSeg2Ref} className={`${styles.flapSeg2} ${styles.seg2Clip}`}>
              <div className={styles.segFaceFront} />
              <div className={styles.segFaceBack} />

              {/* Segment 3 */}
              <div ref={flapSeg3Ref} className={`${styles.flapSeg3} ${styles.seg3Clip}`}>
                <div className={styles.segFaceFront} />
                <div className={styles.segFaceBack} />

                {/* Segment 4: Tip with Wax Seal */}
                <div ref={flapSeg4Ref} className={`${styles.flapSeg4} ${styles.seg4Clip}`}>
                  <div className={styles.segFaceFront} />
                  <div className={styles.segFaceBack} />

                  {/* Wax Seal at Flap Apex */}
                  <div
                    className={styles.waxSeal}
                    onClick={!isActive ? playCinematicSequence : undefined}
                    title="Graduation Wax Seal"
                  >
                    <span className={styles.sealEmblem}>K</span>
                  </div>

                  {/* Seal Collision Flare */}
                  <div ref={sealFlareRef} className={styles.sealFlare} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── SVG Traveling Light Beam Layer (No dots, soft blurred streak) ── */}
      <svg
        className={styles.svgOverlay}
        viewBox="-40 -40 820 540"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="softRimGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur2" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="24" result="blur3" />
            <feMerge>
              <feMergeNode in="blur3" />
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <linearGradient id="backlightGradGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ca8a04" stopOpacity="0.75" />
          </linearGradient>

          <linearGradient id="backlightGradViolet" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="45%" stopColor="#d8b4fe" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#9333ea" stopOpacity="0.75" />
          </linearGradient>
        </defs>

        {/* Outer 3/4 Perimeter Path: (0,0) -> (0,460) -> (740,460) -> (740,0) */}
        <path
          ref={outerPathRef}
          d="M 0 0 L 0 460 L 740 460 L 740 0"
          stroke="transparent"
          strokeWidth="1"
        />
        <path
          ref={outerHaloBeamRef}
          d="M 0 0 L 0 460 L 740 460 L 740 0"
          stroke="url(#backlightGradGold)"
          strokeWidth="14"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.45"
        />
        <path
          ref={outerCoreBeamRef}
          d="M 0 0 L 0 460 L 740 460 L 740 0"
          stroke="#fef08a"
          strokeWidth="2.5"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.8"
        />

        {/* Flap Left Ray: (0,0) -> (370, 240) */}
        <path
          ref={flapLeftPathRef}
          d="M 0 0 L 370 240"
          stroke="transparent"
          strokeWidth="1"
        />
        <path
          ref={flapLeftHaloRef}
          d="M 0 0 L 370 240"
          stroke="url(#backlightGradGold)"
          strokeWidth="12"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.45"
        />
        <path
          ref={flapLeftCoreRef}
          d="M 0 0 L 370 240"
          stroke="#fef08a"
          strokeWidth="2.5"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.8"
        />

        {/* Flap Right Ray: (740,0) -> (370, 240) */}
        <path
          ref={flapRightPathRef}
          d="M 740 0 L 370 240"
          stroke="transparent"
          strokeWidth="1"
        />
        <path
          ref={flapRightHaloRef}
          d="M 740 0 L 370 240"
          stroke="url(#backlightGradViolet)"
          strokeWidth="12"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.45"
        />
        <path
          ref={flapRightCoreRef}
          d="M 740 0 L 370 240"
          stroke="#fef08a"
          strokeWidth="2.5"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.8"
        />
      </svg>
    </div>
  )
}
