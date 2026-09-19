'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import styles from './cinematic.module.css'
import CinematicBackground from './CinematicBackground'
import CinematicEnvelope from './CinematicEnvelope'

export default function CinematicClient() {
  const router = useRouter()
  const [isIlluminated, setIsIlluminated] = useState(false)
  const [scale, setScale] = useState(1)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const targetRotation = useRef({ x: 0, y: 0 })
  const currentRotation = useRef({ x: 0, y: 0 })
  const rafId = useRef<number | null>(null)

  // Responsive scaling
  useEffect(() => {
    const handleResize = () => {
      // Base design: 720 x 480 envelope + extra room for letter rise (approx 720 x 700 active area)
      const availableW = window.innerWidth * 0.88
      const availableH = window.innerHeight * 0.82
      const scaleW = availableW / 760
      const scaleH = availableH / 720
      const s = Math.min(scaleW, scaleH)
      setScale(Math.max(0.45, Math.min(s, 1.25)))
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Smooth mouse tilt parallax
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const { innerWidth, innerHeight } = window
    const normX = (e.clientX / innerWidth - 0.5) * 2
    const normY = (e.clientY / innerHeight - 0.5) * 2

    // Max 10 deg tilt
    targetRotation.current = {
      x: -normY * 9,
      y: normX * 9,
    }
  }, [])

  const handleMouseLeave = useCallback(() => {
    targetRotation.current = { x: 0, y: 0 }
  }, [])

  useEffect(() => {
    const lerp = (start: number, end: number, factor: number) => start + (end - start) * factor

    const animateTilt = () => {
      currentRotation.current.x = lerp(currentRotation.current.x, targetRotation.current.x, 0.08)
      currentRotation.current.y = lerp(currentRotation.current.y, targetRotation.current.y, 0.08)

      if (stageRef.current) {
        stageRef.current.style.transform = `scale(${scale}) rotateX(${currentRotation.current.x}deg) rotateY(${currentRotation.current.y}deg)`
      }

      rafId.current = requestAnimationFrame(animateTilt)
    }

    rafId.current = requestAnimationFrame(animateTilt)

    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current)
    }
  }, [scale])

  return (
    <main
      className={styles.container}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <CinematicBackground isIlluminated={isIlluminated} />

      <div ref={stageRef} className={styles.stage}>
        <CinematicEnvelope
          onIlluminatedChange={setIsIlluminated}
          onNext={() => router.push('/home')}
        />
      </div>
    </main>
  )
}
