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
  const flapRef = useRef<HTMLDivElement | null>(null)
  const letterRef = useRef<HTMLDivElement | null>(null)
  const sealFlareRef = useRef<HTMLDivElement | null>(null)
  const spotlightRef = useRef<HTMLDivElement | null>(null)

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
    const flap = flapRef.current
    const letter = letterRef.current
    const sealFlare = sealFlareRef.current
    const spotlight = spotlightRef.current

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
      !flap ||
      !letter ||
      !sealFlare ||
      !spotlight
    ) {
      return
    }

    // Exact path lengths (740 x 460 envelope, flap apex at 370, 240)
    const outerLen = outerPath.getTotalLength() // 460 + 740 + 460 = 1660px
    const flapLeftLen = flapLeftPath.getTotalLength() // ~441px
    const flapRightLen = flapRightPath.getTotalLength() // ~441px

    // 1. Initial State Setup
    // Outer beam: draws along path and stays softly illuminated
    gsap.set([outerCore, outerHalo], {
      strokeDasharray: `${outerLen} ${outerLen}`,
      strokeDashoffset: outerLen,
      opacity: 1,
    })

    // Flap beams: draw along flap edges
    gsap.set([flapLeftCore, flapLeftHalo], {
      strokeDasharray: `${flapLeftLen} ${flapLeftLen}`,
      strokeDashoffset: flapLeftLen,
      opacity: 0,
    })

    gsap.set([flapRightCore, flapRightHalo], {
      strokeDasharray: `${flapRightLen} ${flapRightLen}`,
      strokeDashoffset: flapRightLen,
      opacity: 0,
    })

    // Flap closed
    gsap.set(flap, {
      rotateX: 0,
      transformOrigin: 'top center',
    })

    // Letter rests inside pocket
    gsap.set(letter, {
      y: 0,
      z: 2,
      scale: 1,
      className: `-=${styles.letterElevated}`,
    })

    gsap.set(sealFlare, { scale: 0, opacity: 0 })
    gsap.set(spotlight, { opacity: 0 })

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
    })
    timelineRef.current = tl

    // ── Phase 1: Edge-Tracing Light Beam (3/4 Edges: (0,0) -> (0,460) -> (740,460) -> (740,0)) ──
    const outerProgress = { value: 0 }

    tl.to(
      spotlight,
      {
        opacity: 0.9,
        duration: 0.3,
      },
      0.1
    )

    tl.to(
      outerProgress,
      {
        value: 1,
        duration: 2.6,
        ease: 'power1.inOut',
        onUpdate: () => {
          const dist = outerProgress.value * outerLen
          const offset = outerLen - dist
          gsap.set([outerCore, outerHalo], { strokeDashoffset: offset })

          // Current tip position for dynamic backlight reveal
          const pt = outerPath.getPointAtLength(dist)
          const mask = `radial-gradient(circle 240px at ${pt.x}px ${pt.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.5) 50%, rgba(0,0,0,0) 85%)`
          spotlight.style.maskImage = mask
          spotlight.style.webkitMaskImage = mask
        },
      },
      0.2
    )

    // ── Phase 2: Seamless Flap Split Rays (Continuation from (740,0) and (0,0) down to (370,240)) ──
    // Left ray sweeps (0,0) -> (370,240) & Right ray sweeps (740,0) -> (370,240)
    const flapProgress = { value: 0 }

    tl.set(
      [flapLeftCore, flapLeftHalo, flapRightCore, flapRightHalo],
      {
        opacity: 1,
      },
      '>'
    )

    tl.to(
      flapProgress,
      {
        value: 1,
        duration: 1.4,
        ease: 'power1.inOut',
        onUpdate: () => {
          const distLeft = flapProgress.value * flapLeftLen
          const distRight = flapProgress.value * flapRightLen

          gsap.set([flapLeftCore, flapLeftHalo], {
            strokeDashoffset: flapLeftLen - distLeft,
          })
          gsap.set([flapRightCore, flapRightHalo], {
            strokeDashoffset: flapRightLen - distRight,
          })

          const ptL = flapLeftPath.getPointAtLength(distLeft)
          const ptR = flapRightPath.getPointAtLength(distRight)

          // Dual soft spotlight revealing flap edges
          const mask = `radial-gradient(circle 200px at ${ptL.x}px ${ptL.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%), radial-gradient(circle 200px at ${ptR.x}px ${ptR.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%)`
          spotlight.style.maskImage = mask
          spotlight.style.webkitMaskImage = mask
        },
      },
      '>'
    )

    // ── Phase 3: Seal Convergence, Golden Bloom & Scene Illumination ──
    tl.to(
      sealFlare,
      {
        scale: 2.4,
        opacity: 1,
        duration: 0.4,
        ease: 'power3.out',
      },
      '>'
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

    tl.to(
      spotlight,
      {
        opacity: 0,
        duration: 0.6,
      },
      '<'
    )

    // Fade out light beam strokes gently as scene is now fully lit
    tl.to(
      [
        outerCore,
        outerHalo,
        flapLeftCore,
        flapLeftHalo,
        flapRightCore,
        flapRightHalo,
      ],
      {
        opacity: 0.4,
        duration: 1.0,
      },
      '<'
    )

    // ── Phase 4: Flap Unfolding (Strictly completes BEFORE letter emerges) ──
    // Flap folds 180deg backward behind envelope back wall
    tl.to(
      flap,
      {
        rotateX: -180,
        duration: 1.3,
        ease: 'power2.inOut',
      },
      '+=0.1'
    )

    // ── Phase 5: Letter Emergence (Slides UP out of pocket with zero collision) ──
    tl.to(
      letter,
      {
        y: -220,
        duration: 1.2,
        ease: 'power2.out',
      },
      '+=0.1' // Runs strictly AFTER flap is fully open!
    )

    // ── Phase 6: Letter 3D Forward Elevation (Hovers in front with deep drop shadow) ──
    tl.to(
      letter,
      {
        z: 85,
        scale: 1.02,
        duration: 0.8,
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

  // Replay Sequence (Strict reverse order: letter returns, flap shuts, lighting dims, beam replays)
  const handleReplay = () => {
    if (!letterRef.current || !flapRef.current) return

    const tl = gsap.timeline({
      onComplete: () => {
        playCinematicSequence()
      },
    })

    setIsActive(false)

    // 1. Lower letter forward elevation
    tl.to(letterRef.current, {
      z: 2,
      scale: 1,
      duration: 0.5,
      ease: 'power2.in',
      onStart: () => {
        letterRef.current?.classList.remove(styles.letterElevated)
      },
    })

    // 2. Slide letter back down into pocket
    tl.to(letterRef.current, {
      y: 0,
      duration: 0.8,
      ease: 'power2.inOut',
    })

    // 3. Fold flap shut over the pocket
    tl.to(flapRef.current, {
      rotateX: 0,
      duration: 1.0,
      ease: 'power2.inOut',
    })

    // 4. Fade back to pitch black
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
      {/* Backlight Aura (Backlit glow from behind envelope) */}
      <div className={styles.backlightAura} />

      {/* Dynamic Spotlight Reveal Layer */}
      <div ref={spotlightRef} className={styles.spotlightReveal} />

      {/* Envelope Back Wall & Interior Structure */}
      <div className={styles.envelopeBack}>
        <div className={styles.envelopeCavity} />
      </div>

      {/* 3D Letter Card (Positioned inside cavity, lifts out in 3D) */}
      <div ref={letterRef} className={styles.letterCard}>
        <CinematicLetter
          name={name}
          onNameChange={setName}
          active={isActive}
          onReplay={handleReplay}
          onNext={onNext}
        />
      </div>

      {/* Envelope Pocket Front (V-cut panel holding the letter) */}
      <div className={styles.pocketFront} />

      {/* 3D Hinged Flap */}
      <div ref={flapRef} className={styles.flapAssembly}>
        {/* Front Face (Visible when closed) */}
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

        {/* Back Face (Visible when open, rests behind the envelope) */}
        <div className={styles.flapBack} />
      </div>

      {/* SVG Softened Backlight Beam Animation Layer (No dots, multi-stage blurred glow) */}
      <svg
        className={styles.svgOverlay}
        viewBox="-40 -40 820 540"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Multi-stage Gaussian Blur for Soft Backlight Rim Glow */}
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

        {/* ── Outer 3/4 Perimeter Path: (0,0) -> (0,460) -> (740,460) -> (740,0) ── */}
        <path
          ref={outerPathRef}
          d="M 0 0 L 0 460 L 740 460 L 740 0"
          stroke="transparent"
          strokeWidth="1"
        />
        {/* Soft Wide Halo */}
        <path
          ref={outerHaloBeamRef}
          d="M 0 0 L 0 460 L 740 460 L 740 0"
          stroke="url(#backlightGradGold)"
          strokeWidth="12"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.6"
        />
        {/* Focused Core Stroke */}
        <path
          ref={outerCoreBeamRef}
          d="M 0 0 L 0 460 L 740 460 L 740 0"
          stroke="#ffffff"
          strokeWidth="3.5"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
        />

        {/* ── Flap Left Ray: (0,0) -> (370, 240) ── */}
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
          strokeWidth="10"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.6"
        />
        <path
          ref={flapLeftCoreRef}
          d="M 0 0 L 370 240"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
        />

        {/* ── Flap Right Ray: (740,0) -> (370, 240) ── */}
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
          strokeWidth="10"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
          opacity="0.6"
        />
        <path
          ref={flapRightCoreRef}
          d="M 740 0 L 370 240"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          filter="url(#softRimGlow)"
        />
      </svg>
    </div>
  )
}
