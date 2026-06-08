import Lanyard from "@/components/ui/Lanyard/Lanyard"

const HomePage = () => {
  return (
    <div>
      <Lanyard position={[0, 0, 20]} gravity={[0, -40, 0]} />
    </div>
  )
}

export default HomePage