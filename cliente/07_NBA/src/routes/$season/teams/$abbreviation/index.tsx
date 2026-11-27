import { createFileRoute, useNavigate } from '@tanstack/react-router'

import { getSeasonData } from '#/data/seasons'
import { buildSeoHead } from '#/lib/seo'
import TeamInfoCard from '#/components/teams/TeamInfoCard'
import TeamKeyPlayers from '#/components/teams/TeamKeyPlayers'
import TeamNormalPlayers from '#/components/teams/TeamNormalPlayers'
import TeamPageHeader from '#/components/teams/TeamPageHeader'
import BackButton from '#/components/shared/BackButton'
import SeasonSelector from '#/components/shared/SeasonSelector'

export const Route = createFileRoute('/$season/teams/$abbreviation/')({
  head: ({ params }) => {
    const { season, abbreviation } = params
    const seasonData = getSeasonData(season)
    const team = seasonData?.teams.find(
      (item) => item.abbreviation.toLowerCase() === abbreviation.toLowerCase(),
    )

    if (!seasonData || !team) {
      return buildSeoHead({
        title: `Team Not Found (${season}) | NBA Hub`,
        description: `NBA team ${abbreviation.toUpperCase()} for the ${season} season.`,
        path: `/${season}/teams/${abbreviation.toLowerCase()}`,
      })
    }

    const fullName = `${team.name1} ${team.name2}`
    const ringsLabel =
      team.championshipRings > 0
        ? ` · ${team.championshipRings} NBA ${team.championshipRings === 1 ? 'Championship' : 'Championships'}`
        : ''

    return buildSeoHead({
      title: `${fullName} (${season}) | NBA Hub`,
      description: `Explore the ${fullName} ${season} roster, key stars, coach ${team.manager}, and team info. ${team.conference} Conference · ${team.division} Division · ${team.stadium}${ringsLabel}.`,
      path: `/${season}/teams/${team.abbreviation.toLowerCase()}`,
    })
  },
  component: TeamRoute,
})

function TeamRoute() {
  const { season, abbreviation } = Route.useParams()
  const navigate = useNavigate()
  const seasonData = getSeasonData(season)
  const team = seasonData?.teams.find(
    (item) => item.abbreviation.toLowerCase() === abbreviation.toLowerCase(),
  )

  if (!seasonData || !team) {
    return (
      <main>
        <p>Team not found for the {season} season.</p>
      </main>
    )
  }

  return (
    <main className="flex flex-col gap-8">
      <div className="flex items-center justify-between gap-4">
        <BackButton label="HOME" />
        <SeasonSelector
          value={season}
          onChange={(nextSeason) =>
            navigate({
              to: '/$season/teams/$abbreviation',
              params: { season: nextSeason, abbreviation },
            })
          }
        />
      </div>
      <TeamPageHeader team={team} />
      <TeamInfoCard team={team} />
      <TeamKeyPlayers teamId={team.id} season={season} />
      <TeamNormalPlayers teamId={team.id} season={season} />
    </main>
  )
}
