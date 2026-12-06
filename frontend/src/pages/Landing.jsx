import LandingNavbar from '../components/landing/LandingNavbar.jsx';
import HeroSection from '../components/landing/HeroSection.jsx';
import RolesSection from '../components/landing/RolesSection.jsx';
import DashboardPreviewSection from '../components/landing/DashboardPreviewSection.jsx';
import FeaturesSection from '../components/landing/FeaturesSection.jsx';
import InsightsSection from '../components/landing/InsightsSection.jsx';
import StatsSection from '../components/landing/StatsSection.jsx';
import TestimonialsSection from '../components/landing/TestimonialsSection.jsx';
import CTASection from '../components/landing/CTASection.jsx';
import LandingFooter from '../components/landing/LandingFooter.jsx';

export default function Landing() {
  return (
    <div className='relative min-h-screen overflow-hidden bg-[#030712] text-white'>
      {/* Base gradient */}
      <div className='pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(160deg,#0a0f1e_0%,#060b18_40%,#030712_100%)]' />

      {/* Ambient orbs — give depth across the full page */}
      <div className='pointer-events-none absolute -z-10'>
        {/* Top-left indigo orb */}
        <div className='absolute -left-32 -top-32 h-[600px] w-[600px] rounded-full bg-indigo-600/20 blur-[120px]' />
        {/* Top-right purple orb */}
        <div className='absolute -right-40 top-10 h-[500px] w-[500px] rounded-full bg-purple-700/15 blur-[100px]' />
        {/* Mid cyan accent */}
        <div className='absolute left-1/2 top-[30%] h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-cyan-500/8 blur-[120px]' />
        {/* Bottom emerald glow */}
        <div className='absolute bottom-0 left-1/4 h-[500px] w-[600px] rounded-full bg-emerald-600/10 blur-[130px]' />
        {/* Bottom-right violet */}
        <div className='absolute bottom-20 right-0 h-[400px] w-[400px] rounded-full bg-violet-700/12 blur-[100px]' />
      </div>

      {/* Subtle grid overlay */}
      <div className='pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:72px_72px]' />

      <LandingNavbar />
      <main>
        <HeroSection />
        <RolesSection />
        <DashboardPreviewSection />
        <FeaturesSection />
        <InsightsSection />
        <StatsSection />
        <TestimonialsSection />
        <CTASection />
      </main>
      <LandingFooter />
    </div>
  );
}
