import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, CheckCircle2, GraduationCap, ShieldCheck, Sparkles, Users, Zap } from 'lucide-react';

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 32 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1], delay },
});

const quickStats = [
  { label: 'Active Students', value: '1,284', icon: Users, color: 'text-cyan-300', bg: 'bg-cyan-400/10' },
  { label: 'Live Attendance', value: '96.4%', icon: CheckCircle2, color: 'text-emerald-300', bg: 'bg-emerald-400/10' },
  { label: 'Result Accuracy', value: '98.2%', icon: ShieldCheck, color: 'text-violet-300', bg: 'bg-violet-400/10' },
];

export default function HeroSection() {
  return (
    <section className='relative overflow-hidden px-5 pb-20 pt-16 md:px-8 md:pb-28 md:pt-24'>
      {/* Section-level glow */}
      <div className='pointer-events-none absolute inset-0 -z-10'>
        <div className='absolute left-[5%] top-0 h-72 w-72 rounded-full bg-indigo-500/25 blur-[90px]' />
        <div className='absolute right-[5%] top-16 h-80 w-80 rounded-full bg-purple-500/20 blur-[90px]' />
        <div className='absolute bottom-0 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-cyan-500/12 blur-[80px]' />
      </div>

      <div className='mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center'>
        {/* Left — copy */}
        <div>
          <motion.div {...fadeUp(0)} className='mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-200 backdrop-blur'>
            <Sparkles size={14} className='text-indigo-300' />
            Unified campus operations platform
          </motion.div>

          <motion.h1 {...fadeUp(0.08)} className='max-w-3xl text-5xl font-black leading-[0.92] tracking-tight text-white md:text-[4.5rem]'>
            Complete School
            <span className='mt-2 block bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent'>
              Management System
            </span>
          </motion.h1>

          <motion.p {...fadeUp(0.16)} className='mt-7 max-w-xl text-lg leading-8 text-slate-400 md:text-xl'>
            Manage students, attendance, results, and analytics from one intelligent platform — built for modern institutions.
          </motion.p>

          <motion.div {...fadeUp(0.24)} className='mt-10 flex flex-col gap-4 sm:flex-row'>
            <Link
              to='/register'
              className='group inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 px-8 py-4 text-base font-bold text-white shadow-xl shadow-indigo-500/30 transition hover:scale-[1.03] hover:shadow-indigo-500/50'
            >
              Get Started Free
              <ArrowRight size={18} className='transition-transform group-hover:translate-x-1' />
            </Link>
            <Link
              to='/login'
              className='inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-8 py-4 text-base font-semibold text-white backdrop-blur transition hover:border-indigo-400/40 hover:bg-white/10'
            >
              <Zap size={16} className='text-cyan-300' />
              Sign In
            </Link>
          </motion.div>

          {/* Quick stats */}
          <motion.div {...fadeUp(0.32)} className='mt-12 grid gap-3 sm:grid-cols-3'>
            {quickStats.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className='rounded-2xl border border-white/8 bg-white/[0.04] p-4 backdrop-blur-xl transition hover:border-white/15 hover:bg-white/[0.07]'
                >
                  <div className='flex items-center gap-3'>
                    <div className={`rounded-xl ${item.bg} p-2.5 ${item.color}`}>
                      <Icon size={16} />
                    </div>
                    <div>
                      <p className='text-xl font-black text-white'>{item.value}</p>
                      <p className='text-xs text-slate-500'>{item.label}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        </div>

        {/* Right — dashboard card */}
        <motion.div
          initial={{ opacity: 0, y: 32, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          className='relative'
        >
          {/* Glow behind card */}
          <div className='absolute inset-0 -z-10 rounded-[2.5rem] bg-gradient-to-br from-indigo-500/30 via-purple-500/20 to-cyan-500/20 blur-2xl' />

          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className='relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900/80 p-1 shadow-2xl shadow-indigo-900/40 backdrop-blur-2xl'
          >
            {/* Inner gradient overlay */}
            <div className='absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.2),transparent_40%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.15),transparent_35%)]' />

            <div className='relative rounded-[1.7rem] border border-white/8 bg-slate-950/70 p-5'>
              {/* Card header */}
              <div className='mb-5 flex items-center justify-between'>
                <div>
                  <p className='text-xs font-semibold uppercase tracking-[0.22em] text-indigo-300'>Live Command Center</p>
                  <h3 className='mt-1.5 text-xl font-bold text-white'>Campus Dashboard</h3>
                </div>
                <div className='flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300'>
                  <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400' />
                  Live
                </div>
              </div>

              <div className='grid gap-3 md:grid-cols-2'>
                {/* Students card */}
                <div className='rounded-2xl border border-white/8 bg-white/[0.03] p-4'>
                  <div className='flex items-center justify-between'>
                    <div>
                      <p className='text-xs text-slate-500'>Students</p>
                      <p className='mt-1.5 text-3xl font-black text-white'>1,284</p>
                    </div>
                    <div className='rounded-xl bg-indigo-400/10 p-2.5 text-indigo-300'>
                      <GraduationCap size={20} />
                    </div>
                  </div>
                  <div className='mt-4 h-1.5 rounded-full bg-white/8'>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '78%' }}
                      transition={{ duration: 1.2, delay: 0.6, ease: 'easeOut' }}
                      className='h-full rounded-full bg-gradient-to-r from-indigo-400 to-cyan-400'
                    />
                  </div>
                  <p className='mt-1.5 text-xs text-slate-500'>78% enrolled this semester</p>
                </div>

                {/* Attendance card */}
                <div className='rounded-2xl border border-white/8 bg-white/[0.03] p-4'>
                  <p className='text-xs text-slate-500'>Today's Attendance</p>
                  <p className='mt-1.5 text-3xl font-black text-white'>96.4%</p>
                  <div className='mt-4 flex items-end gap-1.5'>
                    {[72, 88, 64, 92, 84, 97, 78].map((h, i) => (
                      <motion.div
                        key={i}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.6, delay: 0.4 + i * 0.07, ease: 'easeOut' }}
                        style={{ height: `${h * 0.5}px`, transformOrigin: 'bottom' }}
                        className='flex-1 rounded-t-lg bg-gradient-to-t from-emerald-500 to-cyan-400'
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Department performance */}
              <div className='mt-3 rounded-2xl border border-white/8 bg-white/[0.03] p-4'>
                <div className='mb-3 flex items-center justify-between'>
                  <p className='text-sm font-semibold text-white'>Department Performance</p>
                  <span className='rounded-full bg-indigo-400/10 px-2.5 py-1 text-xs font-medium text-indigo-300'>Updated 2m ago</span>
                </div>
                <div className='space-y-2.5'>
                  {[['CSE', '92%', 'from-indigo-400 to-cyan-400', 92], ['ECE', '87%', 'from-purple-400 to-indigo-400', 87], ['ME', '81%', 'from-amber-400 to-orange-400', 81]].map(([label, value, colors, pct]) => (
                    <div key={label}>
                      <div className='mb-1 flex justify-between text-xs text-slate-400'>
                        <span>{label}</span><span className='font-semibold text-white'>{value}</span>
                      </div>
                      <div className='h-1.5 rounded-full bg-white/8'>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 1, delay: 0.8, ease: 'easeOut' }}
                          className={`h-full rounded-full bg-gradient-to-r ${colors}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
