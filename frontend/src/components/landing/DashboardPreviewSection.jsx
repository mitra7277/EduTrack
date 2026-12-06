import { motion } from 'framer-motion';
import { Download, FileText, TrendingUp, UsersRound } from 'lucide-react';

const metricCards = [
  { label: 'Total Students', value: '1200+', icon: UsersRound, tone: 'text-cyan-200' },
  { label: 'Attendance', value: '96%', icon: TrendingUp, tone: 'text-emerald-200' },
  { label: 'Result Reports', value: '10K+', icon: FileText, tone: 'text-sky-200' },
];

export default function DashboardPreviewSection() {
  return (
    <section className='px-5 py-20 md:px-8'>
      <div className='mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center'>
        <div>
          <p className='text-sm font-semibold uppercase tracking-[0.25em] text-cyan-200'>Dashboard Preview</p>
          <h2 className='mt-4 text-4xl font-black tracking-tight text-white md:text-5xl'>
            Real product energy, not a static mockup.
          </h2>
          <p className='mt-5 text-lg leading-8 text-slate-300'>
            Showcase your college operations through live-looking widgets, actionable status cards, and instant
            reporting moments that feel like a production SaaS dashboard.
          </p>

          <div className='mt-8 grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3'>
            {metricCards.map((card, index) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, delay: index * 0.08 }}
                  className='rounded-3xl border border-white/10 bg-white/7 p-5 backdrop-blur-xl'
                >
                  <Icon className={card.tone} size={22} />
                  <p className='mt-4 text-3xl font-black text-white'>{card.value}</p>
                  <p className='mt-1 text-sm text-slate-400'>{card.label}</p>
                </motion.div>
              );
            })}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 24 }}
          whileInView={{ opacity: 1, scale: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className='relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/8 p-4 shadow-2xl shadow-slate-950/25 backdrop-blur-2xl'
        >
          <div className='absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.14),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.14),transparent_30%)]' />
          <div className='relative rounded-[1.7rem] border border-white/10 bg-slate-950/82 p-5'>
            <div className='grid gap-4 lg:grid-cols-[1.1fr_0.9fr]'>
              <div className='rounded-3xl border border-white/10 bg-white/[0.04] p-5'>
                <div className='mb-4 flex items-center justify-between'>
                  <div>
                    <p className='text-sm text-slate-400'>Weekly Operations</p>
                    <p className='text-xl font-bold text-white'>Admin Overview</p>
                  </div>
                  <span className='rounded-full border border-cyan-300/20 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200'>
                    Live sync
                  </span>
                </div>
                <div className='flex h-52 items-end gap-3 rounded-3xl bg-gradient-to-b from-white/[0.04] to-transparent p-4'>
                  {[40, 58, 46, 72, 64, 86, 90].map((value, index) => (
                    <motion.div
                      key={value}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${value}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, delay: index * 0.06 }}
                      className='flex-1 rounded-t-2xl bg-gradient-to-t from-cyan-400 to-emerald-300'
                    />
                  ))}
                </div>
              </div>

              <div className='space-y-4'>
                <div className='rounded-3xl border border-white/10 bg-white/[0.04] p-5'>
                  <p className='text-sm text-slate-400'>Quick Reports</p>
                  <div className='mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3'>
                    <div>
                      <p className='font-semibold text-white'>Semester Summary</p>
                      <p className='text-sm text-slate-400'>Ready to export</p>
                    </div>
                    <div className='rounded-2xl bg-emerald-400/10 p-3 text-emerald-200'>
                      <Download size={18} />
                    </div>
                  </div>
                </div>

                <div className='rounded-3xl border border-white/10 bg-white/[0.04] p-5'>
                  <p className='text-sm text-slate-400'>Recent Activity</p>
                  <div className='mt-4 space-y-3'>
                    {[
                      ['Attendance submitted', 'Just now'],
                      ['Results uploaded', '8 min ago'],
                      ['Performance report exported', '24 min ago'],
                    ].map(([title, time]) => (
                      <div key={title} className='flex items-center justify-between rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3'>
                        <p className='text-sm font-medium text-slate-100'>{title}</p>
                        <span className='text-xs text-slate-400'>{time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
