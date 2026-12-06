import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Crown, GraduationCap, NotebookPen } from 'lucide-react';

const roles = [
  {
    title: 'Admin',
    icon: Crown,
    accent: 'from-amber-300/25 to-orange-300/15',
    ring: 'border-amber-300/20',
    copy: 'Manage students, subjects, results, and institution-wide controls from one executive command layer.',
    bullets: ['Manage students, subjects, results', 'Full analytics dashboard'],
  },
  {
    title: 'Teacher',
    icon: NotebookPen,
    accent: 'from-cyan-300/25 to-sky-300/15',
    ring: 'border-cyan-300/20',
    copy: 'Move from attendance to grading without friction, using focused workflows built for faculty teams.',
    bullets: ['Mark attendance', 'Upload results'],
  },
  {
    title: 'Student',
    icon: GraduationCap,
    accent: 'from-emerald-300/25 to-cyan-300/15',
    ring: 'border-emerald-300/20',
    copy: 'Give students a clean view of academic progress, result trends, and performance snapshots.',
    bullets: ['View results', 'Track performance'],
  },
];

export default function RolesSection() {
  return (
    <section id='roles' className='px-5 py-20 md:px-8'>
      <div className='mx-auto max-w-7xl'>
        <div className='mb-12 max-w-3xl'>
          <p className='text-sm font-semibold uppercase tracking-[0.25em] text-cyan-200'>Role-Based Experience</p>
          <h2 className='mt-4 text-4xl font-black tracking-tight text-white md:text-5xl'>
            One platform. Three tailored entry points.
          </h2>
          <p className='mt-4 text-lg leading-8 text-slate-300'>
            EduTrack adapts the interface around who is using it, so every role gets clarity without noise.
          </p>
        </div>

        <div className='grid gap-6 lg:grid-cols-3'>
          {roles.map((role, index) => {
            const Icon = role.icon;
            return (
              <motion.div
                key={role.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: index * 0.08 }}
                whileHover={{ y: -8, scale: 1.01 }}
                className={`group relative overflow-hidden rounded-[2rem] border ${role.ring} bg-white/7 p-7 shadow-xl shadow-black/10 backdrop-blur-xl`}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${role.accent} opacity-70 transition duration-300 group-hover:opacity-100`} />
                <div className='relative'>
                  <div className='flex items-center justify-between'>
                    <div className='rounded-3xl border border-white/10 bg-slate-950/45 p-4 text-white'>
                      <Icon size={24} />
                    </div>
                    <span className='rounded-full border border-white/10 bg-white/8 px-3 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-slate-300'>
                      {role.title}
                    </span>
                  </div>
                  <h3 className='mt-8 text-3xl font-black text-white'>{role.title}</h3>
                  <p className='mt-4 text-base leading-7 text-slate-300'>{role.copy}</p>

                  <div className='mt-6 space-y-3'>
                    {role.bullets.map((item) => (
                      <div key={item} className='rounded-2xl border border-white/10 bg-slate-950/35 px-4 py-3 text-sm font-medium text-slate-100'>
                        {item}
                      </div>
                    ))}
                  </div>

                  <Link
                    to='/login'
                    className='mt-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-slate-950 transition hover:gap-3'
                  >
                    Enter Dashboard
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
