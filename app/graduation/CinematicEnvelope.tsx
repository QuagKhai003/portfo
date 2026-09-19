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
  const flapRef = useRef<HTMLDivElement | null>(null)
  const sealFlareRef = useRef<HTMLDivElement | null>(null)

  // Moving Organic Plasma Light Sources (Positioned strictly behind envelope at translateZ(-40px))
  const lightOrb1Ref = useRef<HTMLDivElement | null>(null)
  const lightOrb2Ref = useRef<HTMLDivElement | null>(null)

  // SVG Calculation Reference Paths (Hidden, used only for getPointAtLength)
  const outerPathRef = useRef<SVGPathElement | null>(null)
  const flapLeftPathRef = useRef<SVGPathElement | null>(null)
  const flapRightPathRef = useRef<SVGPathElement | null>(null)

  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  const playCinematicSequence = useCallback(() => {
    if (timelineRef.current) {
      timelineRef.current.kill()
    }

    setIsActive(false)
    setIsIlluminated(false)
    onIlluminatedChange(false)

    const outerPath = outerPathRef.current
    const flapLeftPath = flapLeftPathRef.current
    const flapRightPath = flapRightPathRef.current

    const flap = flapRef.current
    const letter = letterRef.current
    const sealFlare = sealFlareRef.current
    const orb1 = lightOrb1Ref.current
    const orb2 = lightOrb2Ref.current

    if (
      !outerPath ||
      !flapLeftPath ||
      !flapRightPath ||
      !flap ||
      !letter ||
      !sealFlare ||
      !orb1 ||
      !orb2
    ) {
      return
    }

    // Path lengths
    const outerLen = outerPath.getTotalLength() // 1660px
    const flapLeftLen = flapLeftPath.getTotalLength() // ~441px
    const flapRightLen = flapRightPath.getTotalLength() // ~441px

    // Initial setup: Flap closed, Letter hidden inside pocket
    gsap.set(flap, { rotateX: 0, scaleY: 1 })

    letter.classList.remove(styles.letterElevated)
    gsap.set(letter, {
      y: 0,
      z: 5,
      scale: 1,
      opacity: 0,
    })

    gsap.set(sealFlare, { scale: 0, opacity: 0 })
    gsap.set([orb1, orb2], { opacity: 0, x: 0, y: 0 })

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
    })
    timelineRef.current = tl

    // ── Phase 1: Organic Plasma Light Source Peeking Out From Behind Envelope (3/4 Perimeter) ──
    const outerProgress = { value: 0 }

    // Light source fades in softly at top-left behind the envelope
    tl.to(orb1, { opacity: 1, duration: 0.4 }, 0.1)

    tl.to(
      outerProgress,
      {
        value: 1,
        duration: 3.2,
        ease: 'power1.inOut',
        onUpdate: () => {
          const dist = outerProgress.value * outerLen
          const pt = outerPath.getPointAtLength(dist)
          // Move the organic plasma wisp behind the envelope
          gsap.set(orb1, { x: pt.x, y: pt.y })
        },
      },
      0.15
    )

    // ── Phase 2: Light Wisp Splits & Peeks Behind Flap Edges ──
    const flapProgress = { value: 0 }

    tl.to(orb2, { opacity: 1, duration: 0.25 }, '>')

    tl.to(
      flapProgress,
      {
        value: 1,
        duration: 1.6,
        ease: 'power1.inOut',
        onUpdate: () => {
          const distLeft = flapProgress.value * flapLeftLen
          const distRight = flapProgress.value * flapRightLen

          const ptL = flapLeftPath.getPointAtLength(distLeft)
          const ptR = flapRightPath.getPointAtLength(distRight)

          gsap.set(orb1, { x: ptR.x, y: ptR.y })
          gsap.set(orb2, { x: ptL.x, y: ptL.y })
        },
      },
      '<'
    )

    // ── Phase 3: Both Wisps Merge at Wax Seal -> Entire Envelope Illuminates ──
    tl.to(
      [orb1, orb2],
      {
        x: 370,
        y: 240,
        opacity: 0,
        duration: 0.4,
      },
      '>'
    )

    tl.to(
      sealFlare,
      {
        scale: 2.2,
        opacity: 1,
        duration: 0.4,
        ease: 'power3.out',
      },
      '<'
    )

    // Trigger full scene & envelope illumination
    tl.add(() => {
      setIsIlluminated(true)
      onIlluminatedChange(true)
    }, '<+=0.1')

    tl.to(
      sealFlare,
      {
        scale: 0,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.in',
      },
      '>'
    )

    // ── Phase 4: Single Seamless Flap Unfolding (No Seams, Zero Fractures) ──
    // Flap lifts forward 180deg over top hinge
    tl.to(
      flap,
      {
        rotateX: 180,
        duration: 1.5,
        ease: 'power2.inOut',
      },
      '+=0.2'
    )

    // Subtle paper flex during the lift
    tl.to(
      flap,
      {
        scaleY: 0.96,
        duration: 0.6,
        ease: 'power1.out',
      },
      '<-=1.5'
    )
    tl.to(
      flap,
      {
        scaleY: 1,
        duration: 0.8,
        ease: 'power1.inOut',
      },
      '>'
    )

    // Reveal letter resting inside the pocket as the flap lifts
    tl.to(
      letter,
      {
        opacity: 1,
        duration: 0.5,
        ease: 'power1.in',
      },
      '<-=0.8'
    )

    // ── Phase 5: Letter Emergence — Fly-Up & Slide-Down Parallax Composition ──
    // 5A: Slides UP out of pocket, rising into the upper composition space
    tl.to(
      letter,
      {
        y: -400,
        z: 40,
        duration: 0.85,
        ease: 'power2.out',
      },
      '+=0.2'
    )

    // 5B: Elevate to foremost layer & activate deep drop shadow
    tl.add(() => {
      letter.classList.add(styles.letterElevated)
    })

    // 5C: Slides DOWN gracefully to hover right in front of the envelope
    tl.to(
      letter,
      {
        y: -30,
        z: 110,
        scale: 1.03,
        duration: 1.0,
        ease: 'power3.out',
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
    if (!letterRef.current || !flapRef.current) return

    const tl = gsap.timeline({
      onComplete: () => {
        playCinematicSequence()
      },
    })

    setIsActive(false)

    // 1. Lower letter back into pocket
    tl.to(letterRef.current, {
      y: 0,
      z: 5,
      scale: 1,
      opacity: 0,
      duration: 0.8,
      ease: 'power2.inOut',
      onStart: () => {
        letterRef.current?.classList.remove(styles.letterElevated)
      },
    })

    // 2. Fold flap shut
    tl.to(flapRef.current, {
      rotateX: 0,
      scaleY: 1,
      duration: 1.1,
      ease: 'power2.inOut',
    })

    // 3. Fade back to darkness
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
      {/* ── Moving Organic Plasma Light Wisps (Strictly behind envelope at translateZ(-40px)) ── */}
      <div className={styles.backlightLayer}>
        {/* Light Wisp 1: Organic asymmetrical plasma wisp */}
        <div ref={lightOrb1Ref} className={styles.organicLightSource}>
          <svg className={styles.plasmaSvg} viewBox="-150 -150 300 300">
            <defs>
              <filter id="plasmaFilter1" x="-50%" y="-50%" width="200%" height="200%">
                <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" result="turb" />
                <feDisplacementMap in="SourceGraphic" in2="turb" scale="40" result="displaced" />
                <feGaussianBlur in="displaced" stdDeviation="12" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="displaced" />
                </feMerge>
              </filter>
              <radialGradient id="plasmaGrad1" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="25%" stopColor="#fef08a" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#eab308" stopOpacity="0.6" />
                <stop offset="85%" stopColor="#c084fc" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#7e22ce" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Irregular organic, non-circular shape */}
            <path
              d="M -50 -70 Q 20 -120 70 -50 Q 120 20 60 80 Q 0 120 -60 70 Q -120 10 -70 -40 Z"
              fill="url(#plasmaGrad1)"
              filter="url(#plasmaFilter1)"
            />
          </svg>
        </div>

        {/* Light Wisp 2: Secondary asymmetrical plasma wisp */}
        <div ref={lightOrb2Ref} className={styles.organicLightSource}>
          <svg className={styles.plasmaSvg} viewBox="-150 -150 300 300">
            <defs>
              <filter id="plasmaFilter2" x="-50%" y="-50%" width="200%" height="200%">
                <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" result="turb" />
                <feDisplacementMap in="SourceGraphic" in2="turb" scale="42" result="displaced" />
                <feGaussianBlur in="displaced" stdDeviation="12" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="displaced" />
                </feMerge>
              </filter>
              <radialGradient id="plasmaGrad2" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                <stop offset="30%" stopColor="#fde047" stopOpacity="0.9" />
                <stop offset="60%" stopColor="#ca8a04" stopOpacity="0.55" />
                <stop offset="88%" stopColor="#a855f7" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Differently shaped organic, non-circular plasma path */}
            <path
              d="M -60 -40 Q 0 -110 80 -60 Q 110 30 50 90 Q -20 115 -80 60 Q -115 -10 -50 -60 Z"
              fill="url(#plasmaGrad2)"
              filter="url(#plasmaFilter2)"
            />
          </svg>
        </div>
      </div>

      {/* Ambient Backlight Flood (Expands when scene illuminates) */}
      <div className={styles.ambientBacklight} />

      {/* ── 100% Opaque Envelope Container (Blocks light from shining through center!) ── */}
      <div className={styles.envelopeContainer}>
        {/* Envelope Back Wall & Interior Cavity */}
        <div className={styles.envelopeBack}>
          <div className={styles.envelopeCavity} />
        </div>

        {/* 3D Letter Card (Resting inside cavity, rises then slides down in front) */}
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

        {/* ── Single Unified Seamless 3D Flap (Zero Seams, Zero Fractures) ── */}
        <div ref={flapRef} className={styles.flapAssembly}>
          {/* Front Face */}
          <div className={styles.flapFront}>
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

          {/* Back Face */}
          <div className={styles.flapBack} />
        </div>
      </div>

      {/* Hidden SVG reference paths used solely for getPointAtLength() math calculations */}
      <svg
        style={{ display: 'none' }}
        viewBox="0 0 740 460"
        aria-hidden="true"
      >
        <path
          ref={outerPathRef}
          d="M 0 0 L 0 460 L 740 460 L 740 0"
        />
        <path
          ref={flapLeftPathRef}
          d="M 0 0 L 370 240"
        />
        <path
          ref={flapRightPathRef}
          d="M 740 0 L 370 240"
        />
      </svg>
    </div>
  )
}
