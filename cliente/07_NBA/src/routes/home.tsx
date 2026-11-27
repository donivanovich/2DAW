import { createFileRoute } from '@tanstack/react-router'

import { buildSeoHead } from '#/lib/seo'
import HomeHeader from '../components/home/HomeHeader'
import TeamDirectory from '#/components/home/TeamDirectory'

export const Route = createFileRoute('/home')({
  head: () => buildSeoHead({ path: '/home' }),
  component: Home,
})

function Home() {
  return (
    <main className="flex flex-col gap-8">
      <HomeHeader />
      <TeamDirectory />
    </main>
  )
}
