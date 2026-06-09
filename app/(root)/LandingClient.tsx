'use client'

import { useRouter } from 'next/navigation'
import Lanyard from '@/components/ui/Lanyard'

export default function LandingClient({ destination }: { destination: string }) {
  const router = useRouter()

  return (
    <div className="relative w-full h-screen">
      <Lanyard
        position={[0, 0, 20]}
        gravity={[0, -40, 0]}
        onCardPull={() => router.push(destination)}
      />
    </div>
  )
}
