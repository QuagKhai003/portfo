'use client'

import { useRouter } from 'next/navigation'
import Lanyard from '@/components/ui/Lanyard'
import MeshGradient from '@/components/ui/MeshGradient'

export default function LandingClient({ destination }: { destination: string }) {
  const router = useRouter()

  return (
    <div className="relative w-full h-screen">
      <div className="absolute inset-0 z-0">
        <MeshGradient
          colors={['#00e554','#00e5af', '#e6ad00', '#bd0003']}
          speed={0.5}
        />
      </div>
      <div className="absolute inset-0 z-10">
        <Lanyard
          position={[0, 0, 20]}
          gravity={[0, -40, 0]}
          onCardPull={() => router.push(destination)}
        />
      </div>
    </div>
  )
}
