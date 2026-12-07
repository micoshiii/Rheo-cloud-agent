import { Link } from 'react-router-dom'
import { AuthLayout } from '@/components/AuthLayout'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function Signin() {
  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up where your agent left off."
      footer={
        <>
          New to Rheo?{' '}
          <Link
            to="/signup"
            className="font-medium text-[#c084fc] transition hover:text-white"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <a
              href="#"
              className="text-xs text-white/40 transition hover:text-white/70"
            >
              Forgot password?
            </a>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="Your password"
            autoComplete="current-password"
            required
          />
        </div>

        <Button
          type="submit"
          className="h-11 w-full rounded-full bg-white text-black hover:bg-white/90"
        >
          Sign in
        </Button>
      </form>
    </AuthLayout>
  )
}
