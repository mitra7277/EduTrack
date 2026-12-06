import { Link } from 'react-router-dom';

export default function LandingFooter() {
  return (
    <footer className='relative border-t border-white/8 px-5 py-16 md:px-8'>
      {/* Subtle top glow */}
      <div className='pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent' />

      <div className='mx-auto max-w-7xl'>
        <div className='grid gap-10 md:grid-cols-4'>
          {/* Brand */}
          <div className='md:col-span-1'>
            <div className='flex items-center gap-3'>
              <div className='flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-500 text-sm font-black text-white'>
                E
              </div>
              <span className='text-base font-black text-white'>EduTrack</span>
            </div>
            <p className='mt-4 max-w-xs text-sm leading-7 text-slate-500'>
              A polished college management system for students, faculty, and operations teams.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className='mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300'>Product</h3>
            <ul className='space-y-3 text-sm text-slate-500'>
              {[['#roles', 'Roles'], ['#features', 'Features'], ['#insights', 'Insights'], ['#testimonials', 'Reviews']].map(([href, label]) => (
                <li key={href}><a href={href} className='transition hover:text-white'>{label}</a></li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className='mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300'>Account</h3>
            <ul className='space-y-3 text-sm text-slate-500'>
              <li><Link to='/login' className='transition hover:text-white'>Sign In</Link></li>
              <li><Link to='/register' className='transition hover:text-white'>Create Account</Link></li>
              <li><Link to='/register' className='transition hover:text-white'>Get Started Free</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className='mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300'>Contact</h3>
            <ul className='space-y-3 text-sm text-slate-500'>
              <li><a href='mailto:support@edutrack.app' className='transition hover:text-white'>support@edutrack.app</a></li>
              <li><span>Bengaluru, India</span></li>
              <li>
                <a
                  href='https://github.com/Vikash863/EduTrack.git'
                  target='_blank'
                  rel='noreferrer'
                  className='transition hover:text-white'
                >
                  GitHub Repository ↗
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className='mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/8 pt-8 sm:flex-row'>
          <p className='text-sm text-slate-600'>© {new Date().getFullYear()} EduTrack. All rights reserved.</p>
          <div className='flex items-center gap-1'>
            <span className='h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse' />
            <span className='text-xs text-slate-600'>All systems operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
