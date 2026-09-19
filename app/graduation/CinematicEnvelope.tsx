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

  // SVG Refs
  const outerPathRef = useRef<SVGPathElement | null>(null)
  const flapLeftPathRef = useRef<SVGPathElement | null>(null)
  const flapRightPathRef = useRef<SVGPathElement | null>(null)

  const outerBeamRef = useRef<SVGPathElement | null>(null)
  const flapLeftBeamRef = useRef<SVGPathElement | null>(null)
  const flapRightBeamRef = useRef<SVGPathElement | null>(null)

  const outerHeadRef = useRef<SVGCircleElement | null>(null)
  const flapLeftHeadRef = useRef<SVGCircleElement | null>(null)
  const flapRightHeadRef = useRef<SVGCircleElement | null>(null)

  const timelineRef = useRef<gsap.core.Timeline | null>(null)

  // Master Animation Trigger
  const playCinematicSequence = useCallback(() => {
    // Reset any ongoing animation
    if (timelineRef.current) {
      timelineRef.current.kill()
    }

    setIsActive(false)
    setIsIlluminated(false)
    onIlluminatedChange(false)

    const outerPath = outerPathRef.current
    const outerBeam = outerBeamRef.current
    const outerHead = outerHeadRef.current
    const flapLeftPath = flapLeftPathRef.current
    const flapLeftBeam = flapLeftBeamRef.current
    const flapLeftHead = flapLeftHeadRef.current
    const flapRightPath = flapRightPathRef.current
    const flapRightBeam = flapRightBeamRef.current
    const flapRightHead = flapRightHeadRef.current
    const flap = flapRef.current
    const letter = letterRef.current
    const sealFlare = sealFlareRef.current
    const spotlight = spotlightRef.current

    if (
      !outerPath ||
      !outerBeam ||
      !outerHead ||
      !flapLeftPath ||
      !flapLeftBeam ||
      !flapLeftHead ||
      !flapRightPath ||
      !flapRightBeam ||
      !flapRightHead ||
      !flap ||
      !letter ||
      !sealFlare ||
      !spotlight
    ) {
      return
    }

    // Path lengths
    const outerLen = outerPath.getTotalLength() // ~1680px
    const flapLeftLen = flapLeftPath.getTotalLength() // ~438px
    const flapRightLen = flapRightPath.getTotalLength() // ~438px

    // Initial setup
    gsap.set(outerBeam, {
      strokeDasharray: `160 ${outerLen}`,
      strokeDashoffset: 160,
      opacity: 0,
    })
    gsap.set(outerHead, { opacity: 0, scale: 0 })

    gsap.set(flapLeftBeam, {
      strokeDasharray: `100 ${flapLeftLen}`,
      strokeDashoffset: 100,
      opacity: 0,
    })
    gsap.set(flapLeftHead, { opacity: 0, scale: 0 })

    gsap.set(flapRightBeam, {
      strokeDasharray: `100 ${flapRightLen}`,
      strokeDashoffset: 100,
      opacity: 0,
    })
    gsap.set(flapRightHead, { opacity: 0, scale: 0 })

    gsap.set(flap, { rotateX: 0 })
    gsap.set(letter, {
      y: 0,
      z: 0,
      scale: 1,
      className: `-=${styles.letterElevated}`,
    })
    gsap.set(sealFlare, { scale: 0, opacity: 0 })
    gsap.set(spotlight, { opacity: 0 })

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
    })
    timelineRef.current = tl

    // 1. Edge Light Tracing (3/4 edges: (0,0) -> (0,480) -> (720,480) -> (720,0))
    const progressOuter = { value: 0 }

    tl.to(
      spotlight,
      {
        opacity: 1,
        duration: 0.4,
      },
      0.2
    )

    tl.to(
      [outerBeam, outerHead],
      {
        opacity: 1,
        scale: 1,
        duration: 0.3,
      },
      0.2
    )

    tl.to(
      progressOuter,
      {
        value: 1,
        duration: 2.8,
        ease: 'power2.inOut',
        onUpdate: () => {
          const currentDist = progressOuter.value * outerLen
          // Update beam stroke
          gsap.set(outerBeam, {
            strokeDashoffset: 160 - currentDist,
          })
          // Update light head point
          const pt = outerPath.getPointAtLength(currentDist)
          gsap.set(outerHead, {
            attr: { cx: pt.x, cy: pt.y },
          })
          // Update spotlight reveal mask
          spotlight.style.maskImage = `radial-gradient(circle 200px at ${pt.x}px ${pt.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0) 80%)`
          spotlight.style.webkitMaskImage = `radial-gradient(circle 200px at ${pt.x}px ${pt.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0) 80%)`
        },
      },
      0.4
    )

    // Fade out outer beam head as it reaches (720, 0)
    tl.to(
      [outerBeam, outerHead],
      {
        opacity: 0,
        duration: 0.2,
      },
      '-=0.1'
    )

    // 2. Flap Split Rays: Left (0,0)->(360,250) & Right (720,0)->(360,250)
    const progressFlap = { value: 0 }

    tl.set([flapLeftBeam, flapLeftHead, flapRightBeam, flapRightHead], {
      opacity: 1,
      scale: 1,
    })

    tl.to(
      progressFlap,
      {
        value: 1,
        duration: 1.5,
        ease: 'power1.inOut',
        onUpdate: () => {
          const currentDistLeft = progressFlap.value * flapLeftLen
          const currentDistRight = progressFlap.value * flapRightLen

          gsap.set(flapLeftBeam, {
            strokeDashoffset: 100 - currentDistLeft,
          })
          gsap.set(flapRightBeam, {
            strokeDashoffset: 100 - currentDistRight,
          })

          const ptL = flapLeftPath.getPointAtLength(currentDistLeft)
          const ptR = flapRightPath.getPointAtLength(currentDistRight)

          gsap.set(flapLeftHead, { attr: { cx: ptL.x, cy: ptL.y } })
          gsap.set(flapRightHead, { attr: { cx: ptR.x, cy: ptR.y } })

          // Dual spotlight mask
          const mask = `radial-gradient(circle 180px at ${ptL.x}px ${ptL.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 75%), radial-gradient(circle 180px at ${ptR.x}px ${ptR.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 75%)`
          spotlight.style.maskImage = mask
          spotlight.style.webkitMaskImage = mask
        },
      },
      '-=0.05'
    )

    // 3. Collision at the Wax Seal -> Seal Flare & Full Illumination
    tl.set([flapLeftBeam, flapLeftHead, flapRightBeam, flapRightHead], {
      opacity: 0,
    })

    tl.to(
      sealFlare,
      {
        scale: 2.2,
        opacity: 1,
        duration: 0.35,
        ease: 'power3.out',
      },
      '-=0.05'
    )

    tl.add(() => {
      setIsIlluminated(true)
      onIlluminatedChange(true)
    }, '-=0.2')

    tl.to(
      sealFlare,
      {
        scale: 0,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.in',
      },
      '+=0.05'
    )

    tl.to(
      spotlight,
      {
        opacity: 0,
        duration: 0.6,
      },
      '-=0.4'
    )

    // 4. Automatic Flap Unfolding (3D rotateX to -180deg)
    tl.to(
      flap,
      {
        rotateX: -180,
        duration: 1.3,
        ease: 'power2.inOut',
      },
      '+=0.1'
    )

    // 5. Letter Elevation & 3D Forward Float
    tl.to(
      letter,
      {
        y: -190,
        duration: 1.1,
        ease: 'power2.out',
      },
      '-=0.5'
    )

    tl.to(
      letter,
      {
        z: 75,
        scale: 1.03,
        duration: 0.7,
        ease: 'back.out(1.4)',
        onStart: () => {
          letter.classList.add(styles.letterElevated)
        },
        onComplete: () => {
          setIsActive(true)
        },
      },
      '-=0.4'
    )
  }, [onIlluminatedChange])

  // Initial mount trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      playCinematicSequence()
    }, 400)
    return () => {
      clearTimeout(timer)
      if (timelineRef.current) timelineRef.current.kill()
    }
  }, [playCinematicSequence])

  // Replay handler
  const handleReplay = () => {
    if (!letterRef.current || !flapRef.current) return

    const tl = gsap.timeline({
      onComplete: () => {
        playCinematicSequence()
      },
    })

    setIsActive(false)

    // Lower letter back into pocket
    tl.to(letterRef.current, {
      z: 0,
      scale: 1,
      duration: 0.5,
      ease: 'power2.in',
      onStart: () => {
        letterRef.current?.classList.remove(styles.letterElevated)
      },
    })

    tl.to(letterRef.current, {
      y: 0,
      duration: 0.7,
      ease: 'power2.inOut',
    })

    // Fold flap shut
    tl.to(flapRef.current, {
      rotateX: 0,
      duration: 0.9,
      ease: 'power2.inOut',
    })

    // Fade out illumination back to pitch black
    tl.to(
      [envelopeRef.current],
      {
        opacity: 0.9,
        duration: 0.4,
      },
      '-=0.3'
    )
  }

  return (
    <div
      ref={envelopeRef}
      className={`${styles.envelope3D} ${isIlluminated ? styles.illuminated : ''}`}
    >
      {/* Dynamic Spotlight Reveal Layer */}
      <div ref={spotlightRef} className={styles.spotlightReveal} />

      {/* Pitch Black Envelope Base & Backdrop */}
      <div className={styles.envelopeBackdrop} />

      {/* Envelope Cavity (Dark interior) */}
      <div className={styles.pocketCavity} />

      {/* Floating 3D Letter Card */}
      <div ref={letterRef} className={styles.letterCard}>
        <CinematicLetter
          name={name}
          onNameChange={setName}
          active={isActive}
          onReplay={handleReplay}
          onNext={onNext}
        />
      </div>

      {/* Pocket Front (V-cut panel holding the letter) */}
      <div className={styles.pocketFront} />

      {/* 3D Hinged Flap */}
      <div ref={flapRef} className={styles.flapAssembly}>
        {/* Front Face (Visible when closed) */}
        <div className={styles.flapFront}>
          {/* Wax Seal at Flap Tip */}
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

        {/* Back Face (Visible when open) */}
        <div className={styles.flapBack} />
      </div>

      {/* SVG Light Beam Animation Layer */}
      <svg
        className={styles.svgOverlay}
        viewBox="-30 -30 780 540"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="cinematicGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="blur2" />
            <feMerge>
              <feMergeNode in="blur2" />
              <feMergeNode in="blur1" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <linearGradient id="beamGradGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="50%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ca8a04" stopOpacity="0.8" />
          </linearGradient>

          <linearGradient id="beamGradViolet" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="50%" stopColor="#c084fc" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#7e22ce" stopOpacity="0.8" />
          </linearGradient>
        </defs>

        {/* Outer 3/4 Perimeter Path: (0,0) -> (0,480) -> (720,480) -> (720,0) */}
        <path
          ref={outerPathRef}
          d="M 0 0 L 0 480 L 720 480 L 720 0"
          stroke="transparent"
          strokeWidth="3"
        />
        <path
          ref={outerBeamRef}
          d="M 0 0 L 0 480 L 720 480 L 720 0"
          stroke="url(#beamGradGold)"
          strokeWidth="3.5"
          strokeLinecap="round"
          filter="url(#cinematicGlow)"
        />
        <circle
          ref={outerHeadRef}
          r="6"
          fill="#ffffff"
          filter="url(#cinematicGlow)"
        />

        {/* Flap Left Ray: (0,0) -> (360, 250) */}
        <path
          ref={flapLeftPathRef}
          d="M 0 0 L 360 250"
          stroke="transparent"
          strokeWidth="3"
        />
        <path
          ref={flapLeftBeamRef}
          d="M 0 0 L 360 250"
          stroke="url(#beamGradGold)"
          strokeWidth="3.5"
          strokeLinecap="round"
          filter="url(#cinematicGlow)"
        />
        <circle
          ref={flapLeftHeadRef}
          r="6"
          fill="#ffffff"
          filter="url(#cinematicGlow)"
        />

        {/* Flap Right Ray: (720,0) -> (360, 250) */}
        <path
          ref={flapRightPathRef}
          d="M 720 0 L 360 250"
          stroke="transparent"
          strokeWidth="3"
        />
        <path
          ref={flapRightBeamRef}
          d="M 720 0 L 360 250"
          stroke="url(#beamGradViolet)"
          strokeWidth="3.5"
          strokeLinecap="round"
          filter="url(#cinematicGlow)"
        />
        <circle
          ref={flapRightHeadRef}
          r="6"
          fill="#ffffff"
          filter="url(#cinematicGlow)"
        />
      </svg>
    </div>
  )
}
