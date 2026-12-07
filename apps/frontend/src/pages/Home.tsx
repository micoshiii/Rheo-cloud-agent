import { Hero } from '@/components/Hero'
import { Navbar } from '@/components/Navbar'

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#05030b]">
      <Navbar />
      <main>
        <Hero />
      </main>
    </div>
  )
}
