import type { ReactNode } from 'react'
import { Brand } from '@/components/Brand'

type AuthLayoutProps = {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#05030b] px-4 py-16">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_15%_10%,rgba(168,85,247,0.16),transparent_45%),radial-gradient(circle_at_85%_0%,rgba(255,92,122,0.1),transparent_40%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,transparent_0%,#05030b_85%)]" />

      <div className="w-full max-w-md">
        <div className="flex justify-center">
          <Brand />
        </div>

        <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.035] p-6 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-white/45">
            {subtitle}
          </p>

          <div className="mt-7">{children}</div>
        </div>

        <div className="mt-6 text-center text-sm text-white/45">{footer}</div>
      </div>
    </div>
  )
}
