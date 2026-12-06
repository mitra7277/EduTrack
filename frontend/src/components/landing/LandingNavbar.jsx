import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { motion } from 'framer-motion';

const navItems = [
  { label: 'Platform', href: '#roles' },
  { label: 'Features', href: '#features' },
  { label: 'Insights', href: '#insights' },
  { label: 'Reviews', href: '#testimonials' },
];

export default function LandingNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <motion.header
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className='sticky top-0 z-50 border-b border-white/8 bg-slate-950/80 backdrop-blur-xl'
    >
      <div className='mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8'>
        {/* Logo */}
        <Link to='/' className='flex items-center gap-3'>
          <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-500 text-sm font-black text-white shadow-lg shadow-indigo-500/30'>
            E
          </div>
          <div>
            <p className='text-sm font-black tracking-tight text-white'>EduTrack</p>
            <p className='text-xs text-slate-500'>College operations, unified</p>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className='hidden items-center gap-1 md:flex'>
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className='rounded-lg px-4 py-2 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white'
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className='hidden items-center gap-3 md:flex'>
          <Link
            to='/login'
            className='rounded-full border border-white/12 px-5 py-2.5 text-sm font-semibold text-slate-300 transition hover:border-white/25 hover:bg-white/5 hover:text-white'
          >
            Sign In
          </Link>
          <Link
            to='/register'
            className='rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:scale-[1.03] hover:shadow-indigo-500/40'
          >
            Get Started
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          type='button'
          onClick={() => setOpen((v) => !v)}
          className='rounded-xl border border-white/10 p-2 text-slate-300 transition hover:bg-white/5 md:hidden'
          aria-label='Toggle navigation'
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className='border-t border-white/8 bg-slate-950/95 px-5 py-4 md:hidden'
        >
          <div className='flex flex-col gap-1'>
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className='rounded-xl px-4 py-2.5 text-sm font-medium text-slate-400 transition hover:bg-white/5 hover:text-white'
              >
                {item.label}
              </a>
            ))}
            <div className='mt-3 grid grid-cols-2 gap-3 border-t border-white/8 pt-4'>
              <Link
                to='/login'
                onClick={() => setOpen(false)}
                className='rounded-full border border-white/15 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-white/5'
              >
                Sign In
              </Link>
              <Link
                to='/register'
                onClick={() => setOpen(false)}
                className='rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2.5 text-center text-sm font-bold text-white'
              >
                Get Started
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </motion.header>
  );
}
