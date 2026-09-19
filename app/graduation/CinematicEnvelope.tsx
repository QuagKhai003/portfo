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

  // Moving Natural Light Sources (Positioned behind envelope)
  const lightOrb1Ref = useRef<HTMLDivElement | null>(null)
  const lightOrb2Ref = useRef<HTMLDivElement | null>(null)

  // Multi-Segment Flap Refs for Organic Curling
  const flapRootRef = useRef<HTMLDivElement | null>(null)
  const flapSeg2Ref = useRef<HTMLDivElement | null>(null)
  const flapSeg3Ref = useRef<HTMLDivElement | null>(null)
  const flapSeg4Ref = useRef<HTMLDivElement | null>(null)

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

    const flapRoot = flapRootRef.current
    const flapSeg2 = flapSeg2Ref.current
    const flapSeg3 = flapSeg3Ref.current
    const flapSeg4 = flapSeg4Ref.current

    const letter = letterRef.current
    const sealFlare = sealFlareRef.current
    const orb1 = lightOrb1Ref.current
    const orb2 = lightOrb2Ref.current

    if (
      !outerPath ||
      !flapLeftPath ||
      !flapRightPath ||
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

    // Path lengths
    const outerLen = outerPath.getTotalLength() // 1660px
    const flapLeftLen = flapLeftPath.getTotalLength() // ~441px
    const flapRightLen = flapRightPath.getTotalLength() // ~441px

    // Initial setup
    gsap.set(flapRoot, { rotateX: 0 })
    gsap.set([flapSeg2, flapSeg3, flapSeg4], { rotateX: 0 })

    // Letter starts resting completely hidden inside the pocket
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

    // ── Phase 1: Pure Natural Light Source Moving Behind Envelope (3/4 Perimeter) ──
    const outerProgress = { value: 0 }

    // Light source fades in softly at top-left behind the envelope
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
          gsap.set(orb1, { x: pt.x, y: pt.y })
        },
      },
      0.15
    )

    // ── Phase 2: Light Source Splits & Moves Behind Flap Edges ──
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

    // ── Phase 3: Both Light Sources Merge at Wax Seal -> Entire Envelope Illuminates ──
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

    // ── Phase 4: Organic Paper Curling Flap Opening (Uốn lượn mở ra) ──
    // Root rotates forward 180deg over top hinge
    tl.to(
      flapRoot,
      {
        rotateX: 180,
        duration: 1.6,
        ease: 'power2.inOut',
      },
      '+=0.2'
    )

    // Segments curl forward during the roll, then unroll flat behind
    tl.to(
      flapSeg2,
      {
        rotateX: -14,
        duration: 0.6,
        ease: 'power1.out',
      },
      '<+=0.15'
    )
    tl.to(
      flapSeg2,
      {
        rotateX: 0,
        duration: 0.85,
        ease: 'power1.inOut',
      },
      '>'
    )

    tl.to(
      flapSeg3,
      {
        rotateX: -20,
        duration: 0.6,
        ease: 'power1.out',
      },
      '<-=0.85'
    )
    tl.to(
      flapSeg3,
      {
        rotateX: 0,
        duration: 0.85,
        ease: 'power1.inOut',
      },
      '>'
    )

    tl.to(
      flapSeg4,
      {
        rotateX: -26,
        duration: 0.6,
        ease: 'power1.out',
      },
      '<-=0.85'
    )
    tl.to(
      flapSeg4,
      {
        rotateX: 0,
        duration: 0.85,
        ease: 'power1.inOut',
      },
      '>'
    )

    // Reveal letter inside the pocket as the flap opens
    tl.to(
      letter,
      {
        opacity: 1,
        duration: 0.5,
        ease: 'power1.in',
      },
      '<-=0.9'
    )

    // ── Phase 5: Letter Flies UP Out of Screen, then Slides DOWN in Front ──
    // 5A: Bay lên trên ra khỏi màn hình (flies straight up off-screen)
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

    // 5B: Switch to front layer & activate drop shadow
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
    if (!letterRef.current || !flapRootRef.current) return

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
      {/* ── Moving Natural Light Sources (Positioned behind envelope at translateZ(-25px)) ── */}
      <div className={styles.backlightLayer}>
        <div ref={lightOrb1Ref} className={styles.naturalLightSource} />
        <div ref={lightOrb2Ref} className={styles.naturalLightSource} />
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

        {/* ── Multi-Segment 3D Flap (Organic Paper Curling Physics) ── */}
        <div ref={flapRootRef} className={styles.flapHingeRoot}>
          {/* Segment 1 */}
          <div className={styles.seg1}>
            <div className={styles.seg1Front} />
            <div className={styles.seg1Back} />

            {/* Segment 2 */}
            <div ref={flapSeg2Ref} className={styles.seg2}>
              <div className={styles.seg2Front} />
              <div className={styles.seg2Back} />

              {/* Segment 3 */}
              <div ref={flapSeg3Ref} className={styles.seg3}>
                <div className={styles.seg3Front} />
                <div className={styles.seg3Back} />

                {/* Segment 4: Tip with Wax Seal */}
                <div ref={flapSeg4Ref} className={styles.seg4}>
                  <div className={styles.seg4Front} />
                  <div className={styles.seg4Back} />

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
