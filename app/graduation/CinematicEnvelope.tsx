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
  const anamorphicFlareRef = useRef<HTMLDivElement | null>(null)
  const chamferRef = useRef<HTMLDivElement | null>(null)

  // Moving Studio Rim Lights (Strictly behind envelope at translateZ(-40px))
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
    const flare = anamorphicFlareRef.current
    const chamfer = chamferRef.current
    const orb1 = lightOrb1Ref.current
    const orb2 = lightOrb2Ref.current

    if (
      !outerPath ||
      !flapLeftPath ||
      !flapRightPath ||
      !flap ||
      !letter ||
      !flare ||
      !chamfer ||
      !orb1 ||
      !orb2
    ) {
      return
    }

    // Path lengths
    const outerLen = outerPath.getTotalLength() // 1660px
    const flapLeftLen = flapLeftPath.getTotalLength() // ~441px
    const flapRightLen = flapRightPath.getTotalLength() // ~441px

    // Initial setup
    gsap.set(flap, { rotateX: 0, scaleY: 1 })

    letter.classList.remove(styles.letterElevated)
    gsap.set(letter, {
      y: 0,
      z: 5,
      scale: 1,
      opacity: 0,
    })

    gsap.set(flare, { scale: 0, opacity: 0 })
    gsap.set(chamfer, { opacity: 0 })
    gsap.set([orb1, orb2], { opacity: 0, x: 0, y: 0 })

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
    })
    timelineRef.current = tl

    // ── Phase 1: Apple Studio Rim Light Grazing the Contour (3/4 Perimeter) ──
    const outerProgress = { value: 0 }

    // Studio light fades in at top-left behind the envelope
    tl.to(orb1, { opacity: 1, duration: 0.4 }, 0.1)
    tl.to(chamfer, { opacity: 1, duration: 0.3 }, 0.1)

    tl.to(
      outerProgress,
      {
        value: 1,
        duration: 3.2,
        ease: 'power1.inOut',
        onUpdate: () => {
          const dist = outerProgress.value * outerLen
          const pt = outerPath.getPointAtLength(dist)

          // Move the studio softbox beam behind the envelope
          gsap.set(orb1, { x: pt.x, y: pt.y })

          // Razor-sharp metallic chamfer glint tracks with the light
          const mask = `radial-gradient(circle 130px at ${pt.x}px ${pt.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.5) 50%, transparent 100%)`
          chamfer.style.maskImage = mask
          chamfer.style.webkitMaskImage = mask
        },
      },
      0.15
    )

    // ── Phase 2: Light Splits & Traces the Flap V-Chamfer ──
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

          const mask = `radial-gradient(circle 120px at ${ptL.x}px ${ptL.y}px, rgba(0,0,0,1) 0%, transparent 100%), radial-gradient(circle 120px at ${ptR.x}px ${ptR.y}px, rgba(0,0,0,1) 0%, transparent 100%)`
          chamfer.style.maskImage = mask
          chamfer.style.webkitMaskImage = mask
        },
      },
      '<'
    )

    // ── Phase 3: Convergence at Seal -> Anamorphic Flare & Studio Reveal ──
    tl.to(
      [orb1, orb2],
      {
        x: 370,
        y: 240,
        opacity: 0,
        duration: 0.35,
      },
      '>'
    )

    tl.to(
      chamfer,
      {
        opacity: 0,
        duration: 0.4,
      },
      '<'
    )

    // Anamorphic optical lens flare bloom
    tl.to(
      flare,
      {
        scale: 1.5,
        opacity: 1,
        duration: 0.45,
        ease: 'power3.out',
      },
      '<'
    )

    // Power on full studio key lighting
    tl.add(() => {
      setIsIlluminated(true)
      onIlluminatedChange(true)
    }, '<+=0.1')

    tl.to(
      flare,
      {
        scale: 0,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.in',
      },
      '>'
    )

    // ── Phase 4: Apple Precision Flap Unfolding (Butter-Smooth 3D Rotation) ──
    tl.to(
      flap,
      {
        rotateX: 180,
        duration: 1.6,
        ease: 'power2.inOut',
      },
      '+=0.2'
    )

    // Subtle paper flex
    tl.to(
      flap,
      {
        scaleY: 0.96,
        duration: 0.65,
        ease: 'power1.out',
      },
      '<-=1.6'
    )
    tl.to(
      flap,
      {
        scaleY: 1,
        duration: 0.85,
        ease: 'power1.inOut',
      },
      '>'
    )

    // Reveal letter resting inside the pocket
    tl.to(
      letter,
      {
        opacity: 1,
        duration: 0.5,
        ease: 'power1.in',
      },
      '<-=0.8'
    )

    // ── Phase 5: Letter Emergence — Parallax Keynote Composition ──
    // 5A: Slides UP gracefully out of pocket
    tl.to(
      letter,
      {
        y: -380,
        z: 40,
        duration: 0.9,
        ease: 'power2.out',
      },
      '+=0.2'
    )

    // 5B: Elevate to foremost layer & activate deep studio drop shadow
    tl.add(() => {
      letter.classList.add(styles.letterElevated)
    })

    // 5C: Slides DOWN into camera view, hovering in front of the envelope
    tl.to(
      letter,
      {
        y: -30,
        z: 110,
        scale: 1.03,
        duration: 1.15,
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
      {/* ── Apple Studio Rim Light (Strictly behind envelope at translateZ(-40px)) ── */}
      <div className={styles.backlightLayer}>
        <div ref={lightOrb1Ref} className={styles.studioRimLight}>
          <div className={styles.softboxAura} />
          <div className={styles.softboxCore} />
        </div>

        <div ref={lightOrb2Ref} className={styles.studioRimLight}>
          <div className={styles.softboxAura} />
          <div className={styles.softboxCore} />
        </div>
      </div>

      {/* Ambient Studio Keylight Flood (Expands when scene illuminates) */}
      <div className={styles.ambientBacklight} />

      {/* ── 100% Opaque Envelope Container (Space Black Titanium Body) ── */}
      <div className={styles.envelopeContainer}>
        {/* Razor-Sharp Metallic Chamfer Highlight (Tracks with light position) */}
        <div ref={chamferRef} className={styles.chamferHighlight} />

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

        {/* ── Single Unified Seamless 3D Flap (Apple Precision Hinge) ── */}
        <div ref={flapRef} className={styles.flapAssembly}>
          {/* Front Face */}
          <div className={styles.flapFront}>
            {/* Brushed Gold Wax Seal */}
            <div
              className={styles.waxSeal}
              onClick={!isActive ? playCinematicSequence : undefined}
              title="Graduation Wax Seal"
            >
              <span className={styles.sealEmblem}>K</span>
            </div>

            {/* Anamorphic Optical Lens Flare */}
            <div ref={anamorphicFlareRef} className={styles.anamorphicFlare}>
              <div className={styles.anamorphicLine} />
              <div className={styles.anamorphicCore} />
            </div>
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
