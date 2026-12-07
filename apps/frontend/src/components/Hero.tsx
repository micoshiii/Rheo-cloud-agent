import { Link } from 'react-router-dom'
import ColorBends from '@/components/ColorBends'
import { Button } from '@/components/ui/button'

const stats = [
  {
    label: 'Sandboxed runs',
    value: '100%',
    hint: 'Isolated on E2B',
    accent: 'from-[#ff5c7a]/70 via-[#ff5c7a]/30 to-transparent',
  },
  {
    label: 'Agent tools',
    value: '3',
    hint: 'bash, files, sub-agents',
    accent: 'from-[#A855F7]/80 via-[#A855F7]/40 to-transparent',
  },
  {
    label: 'Pull requests',
    value: 'Auto',
    hint: 'Branched and opened for you',
    accent: 'from-[#8a5cff]/80 via-[#8a5cff]/40 to-transparent',
  },
]

export function Hero() {
  return (
    <section className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-[#05030b] px-4 pt-16">
      <div className="absolute inset-0 -z-20 opacity-45 [mask-image:radial-gradient(ellipse_85%_75%_at_50%_40%,black_10%,transparent_80%)] [filter:saturate(0.8)]">
        <ColorBends
          colors={['#ff5c7a', '#8a5cff', '#00ffd1']}
          rotation={90}
          speed={0.2}
          scale={1}
          frequency={1}
          warpStrength={1}
          mouseInfluence={1}
          noise={0.15}
          parallax={0.5}
          iterations={1}
          intensity={1.5}
          bandWidth={6}
          transparent
        />
      </div>

      <div className="absolute inset-0 -z-10 bg-[#05030b]/30" />

      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(5,3,11,0.1)_0%,rgba(5,3,11,0.55)_58%,#05030b_100%)]" />

      <div className="mx-auto flex w-full max-w-4xl flex-col items-center py-24 text-center">
        <h1 className="font-display text-5xl font-semibold leading-[1.02] tracking-tight text-white text-balance sm:text-6xl lg:text-7xl">
          Turn prompts into{' '}
          <span className="bg-gradient-to-r from-[#ff5c7a] via-[#A855F7] to-[#8a5cff] bg-clip-text text-transparent">
            pull requests.
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/60 text-pretty sm:text-lg">
          Drop a repo and a vibe. Rheo digs through your code in a secure
          sandbox, ships the change, and opens the PR — no babysitting
          required.
        </p>

        <div
          id="get-started"
          className="mt-10 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
        >
          <Button
            asChild
            size="lg"
            className="h-11 w-full rounded-full bg-white px-6 text-black hover:bg-white/90 sm:w-auto"
          >
            <Link to="/signup">Start building</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-11 w-full rounded-full border-white/15 bg-white/5 px-6 text-white backdrop-blur-md hover:bg-white/10 hover:text-white sm:w-auto"
          >
            <a href="https://github.com/micoshiii/Rheo-cloud-agent" target="_blank" rel="noreferrer">
              View on GitHub
            </a>
          </Button>
        </div>

        <dl className="mt-16 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-black/45 p-5 text-left backdrop-blur-xl transition hover:border-white/20 hover:bg-black/55"
            >
              <div
                className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${stat.accent}`}
              />
              <dt className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/40">
                {stat.label}
              </dt>
              <dd className="mt-3 font-display text-3xl font-semibold tracking-tight text-white">
                {stat.value}
              </dd>
              <p className="mt-1 text-xs text-white/45">{stat.hint}</p>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
