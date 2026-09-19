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

  // Moving Organic Light Wisps (Positioned behind envelope)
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

    gsap.set(letter, {
      y: 0,
      z: 2,
      scale: 1,
      opacity: 0,
      className: `-=${styles.letterElevated}`,
    })

    gsap.set(sealFlare, { scale: 0, opacity: 0 })
    gsap.set([orb1, orb2], { opacity: 0, x: 0, y: 0 })

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
    })
    timelineRef.current = tl

    // ── Phase 1: Pure Organic Light Wisp Moving Behind Envelope (3/4 Perimeter) ──
    const outerProgress = { value: 0 }

    // Wisp fades in softly at top-left behind the envelope
    tl.to(orb1, { opacity: 0.95, duration: 0.4 }, 0.1)

    tl.to(
      outerProgress,
      {
        value: 1,
        duration: 3.0,
        ease: 'power1.inOut',
        onUpdate: () => {
          const dist = outerProgress.value * outerLen
          const pt = outerPath.getPointAtLength(dist)
          // Move the undulating organic light wisp behind the envelope
          gsap.set(orb1, { x: pt.x, y: pt.y })
        },
      },
      0.15
    )

    // ── Phase 2: Light Wisp Splits & Moves Behind Flap Edges ──
    const flapProgress = { value: 0 }

    tl.to(orb2, { opacity: 0.95, duration: 0.2 }, '>')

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
    // Flap lifts forward 180deg over top hinge with organic flex curve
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

    // Reveal letter inside the pocket as the flap lifts
    tl.to(
      letter,
      {
        opacity: 1,
        duration: 0.5,
        ease: 'power1.in',
      },
      '<-=0.8'
    )

    // ── Phase 5: Letter Flies UP Out of Screen, then Slides DOWN in Front ──
    // 5A: Bay lên trên ra khỏi màn hình
    tl.to(
      letter,
      {
        y: -1100,
        z: 40,
        duration: 0.95,
        ease: 'power2.in',
      },
      '+=0.25'
    )

    // 5B: Switch to foremost layer & activate drop shadow
    tl.set(letter, {
      z: 110,
      className: `+=${styles.letterElevated}`,
    })

    // 5C: Slide DOWN from above (đè lên phía trước phong bì như parallax composition)
    tl.to(
      letter,
      {
        y: -30,
        scale: 1.03,
        duration: 1.25,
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

    // 1. Fly letter up off-screen
    tl.to(letterRef.current, {
      y: -1100,
      duration: 0.6,
      ease: 'power2.in',
      onStart: () => {
        letterRef.current?.classList.remove(styles.letterElevated)
      },
    })

    // 2. Return letter inside pocket (invisible)
    tl.set(letterRef.current, {
      y: 0,
      z: 2,
      scale: 1,
      opacity: 0,
    })

    // 3. Fold flap shut
    tl.to(flapRef.current, {
      rotateX: 0,
      scaleY: 1,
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
      {/* ── Moving Organic Light Wisps (Behind envelope at translateZ(-30px)) ── */}
      <div className={styles.backlightLayer}>
        <div ref={lightOrb1Ref} className={styles.organicLightSource}>
          <div className={styles.wispOuter} />
          <div className={styles.wispMid} />
          <div className={styles.wispCore} />
        </div>
        <div ref={lightOrb2Ref} className={styles.organicLightSource}>
          <div className={styles.wispOuter} />
          <div className={styles.wispMid} />
          <div className={styles.wispCore} />
        </div>
      </div>

      {/* Ambient Backlight Flood (Expands when scene illuminates) */}
      <div className={styles.ambientBacklight} />

      {/* ── Envelope Body Container (Dark during light travel, fully illuminates after) ── */}
      <div className={styles.envelopeContainer}>
        {/* Envelope Back Wall & Interior Cavity */}
        <div className={styles.envelopeBack}>
          <div className={styles.envelopeCavity} />
        </div>

        {/* 3D Letter Card (Resting inside cavity, flies up then slides down in front) */}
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
