import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';

export default function CTASection() {
  return (
    <section className='px-5 py-24 md:px-8'>
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className='relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] border border-white/10 p-10 md:p-16'
      >
        {/* Rich gradient background */}
        <div className='absolute inset-0 bg-gradient-to-br from-indigo-600/30 via-purple-700/20 to-cyan-600/20' />
        <div className='absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.35),transparent_45%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.25),transparent_45%)]' />

        {/* Animated glow orbs */}
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className='absolute -left-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/30 blur-3xl'
        />
        <motion.div
          animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className='absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-emerald-500/25 blur-3xl'
        />

        {/* Grid overlay */}
        <div className='absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:48px_48px]' />

        <div className='relative max-w-3xl'>
          <div className='mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200'>
            <Sparkles size={14} />
            Start for free today
          </div>

          <h2 className='text-4xl font-black tracking-tight text-white md:text-6xl'>
            Start Managing Your{' '}
            <span className='bg-gradient-to-r from-indigo-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent'>
              School Today
            </span>
          </h2>

          <p className='mt-5 max-w-xl text-lg leading-8 text-slate-300'>
            Replace disconnected spreadsheets and generic portals with one refined operating system for your campus.
          </p>

          <div className='mt-10 flex flex-col gap-4 sm:flex-row'>
            <Link
              to='/register'
              className='group inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-8 py-4 text-base font-bold text-white shadow-xl shadow-indigo-500/30 transition hover:scale-[1.03] hover:shadow-indigo-500/50'
            >
              Get Started Free
              <ArrowRight size={18} className='transition-transform group-hover:translate-x-1' />
            </Link>
            <Link
              to='/login'
              className='inline-flex items-center justify-center rounded-full border border-white/20 bg-white/8 px-8 py-4 text-base font-semibold text-white backdrop-blur transition hover:border-white/35 hover:bg-white/15'
            >
              Sign In
            </Link>
          </div>

          {/* Trust badges */}
          <div className='mt-10 flex flex-wrap items-center gap-6 text-sm text-slate-500'>
            {['No credit card required', 'Free to use', 'Role-based access'].map((item) => (
              <span key={item} className='flex items-center gap-2'>
                <span className='h-1.5 w-1.5 rounded-full bg-emerald-400' />
                {item}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
