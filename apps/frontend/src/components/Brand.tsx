import { Link } from 'react-router-dom'

export function Brand() {
  return (
    <Link to="/" className="group inline-flex items-center gap-3">
      <span className="relative flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7]/40 via-white/10 to-white/[0.04] ring-1 ring-white/15 transition group-hover:ring-white/30">
        <span className="font-display text-lg font-bold text-white">R</span>
      </span>
      <span className="flex flex-col items-start leading-none">
        <span className="font-display text-xl font-semibold tracking-tight text-white">
          Rheo
        </span>
        <span className="mt-1 text-[9px] font-medium uppercase tracking-[0.24em] text-white/35">
          cloud agent
        </span>
      </span>
    </Link>
  )
}
