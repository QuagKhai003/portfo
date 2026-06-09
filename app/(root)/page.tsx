import LandingClient from './LandingClient'

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const destination = params[''] === 'grad' ? '/graduation' : '/home'

  return <LandingClient destination={destination} />
}
