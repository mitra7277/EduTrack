import { motion } from 'framer-motion';
import { AlertTriangle, Download, Star, UsersRound } from 'lucide-react';

const insightCards = [
  {
    title: 'Top Performer Student',
    icon: Star,
    accent: 'text-amber-200',
    copy: 'Identify toppers instantly with GPA, marks, and rank surfaced in one standout card.',
    footer: 'Aarav Sharma • GPA 9.4',
  },
  {
    title: 'Low Attendance Alert',
    icon: AlertTriangle,
    accent: 'text-rose-200',
    copy: 'Catch attendance risk early with proactive alerts before performance begins to slide.',
    footer: '12 students flagged below 75%',
  },
  {
    title: 'Quick Report Download',
    icon: Download,
    accent: 'text-cyan-200',
    copy: 'Generate polished PDF or Excel exports for committees, faculty, and student communication.',
    footer: 'Semester report ready to export',
  },
];

export default function InsightsSection() {
  return (
    <section id='insights' className='px-5 py-20 md:px-8'>
      <div className='mx-auto max-w-7xl rounded-[2.5rem] border border-white/10 bg-white/6 p-6 shadow-2xl shadow-slate-950/15 backdrop-blur-2xl md:p-8'>
        <div className='grid gap-10 lg:grid-cols-[0.86fr_1.14fr] lg:items-center'>
          <div>
            <p className='text-sm font-semibold uppercase tracking-[0.25em] text-cyan-200'>Smart Insights</p>
            <h2 className='mt-4 text-4xl font-black tracking-tight text-white md:text-5xl'>
              Analytics that lead to action, not just dashboards.
            </h2>
            <p className='mt-5 text-lg leading-8 text-slate-300'>
              Surface important moments automatically so admins can act faster, teachers can intervene earlier,
              and students can stay informed.
            </p>

            <div className='mt-8 rounded-[2rem] border border-white/10 bg-slate-950/45 p-5'>
              <div className='flex items-center gap-4'>
                <div className='rounded-3xl bg-cyan-400/10 p-4 text-cyan-200'>
                  <UsersRound size={24} />
                </div>
                <div>
                  <p className='text-sm uppercase tracking-[0.22em] text-slate-400'>Command Summary</p>
                  <p className='mt-1 text-2xl font-bold text-white'>3 critical insights ready today</p>
                </div>
              </div>
            </div>
          </div>

          <div className='grid gap-5 md:grid-cols-3'>
            {insightCards.map((card, index) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.6, delay: index * 0.08 }}
                  whileHover={{ y: -6 }}
                  className='rounded-[2rem] border border-white/10 bg-slate-950/55 p-5'
                >
                  <div className={`inline-flex rounded-3xl bg-white/5 p-4 ${card.accent}`}>
                    <Icon size={22} />
                  </div>
                  <h3 className='mt-6 text-xl font-bold text-white'>{card.title}</h3>
                  <p className='mt-4 text-sm leading-7 text-slate-300'>{card.copy}</p>
                  <div className='mt-6 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-slate-200'>
                    {card.footer}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
