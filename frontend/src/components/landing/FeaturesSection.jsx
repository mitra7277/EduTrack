import { motion } from 'framer-motion';
import { Activity, BarChart4, ClipboardCheck, FileSpreadsheet, Shield, Users } from 'lucide-react';

const features = [
  {
    title: 'Student Management',
    icon: Users,
    gradient: 'from-indigo-500/20 to-purple-500/10',
    iconColor: 'text-indigo-300',
    iconBg: 'bg-indigo-500/15',
    border: 'hover:border-indigo-400/30',
    copy: 'Organize profiles, enrollment, branches, and academic identity without spreadsheet sprawl.',
  },
  {
    title: 'Result System',
    icon: FileSpreadsheet,
    gradient: 'from-cyan-500/20 to-sky-500/10',
    iconColor: 'text-cyan-300',
    iconBg: 'bg-cyan-500/15',
    border: 'hover:border-cyan-400/30',
    copy: 'Record, import, review, and export results with safer validation and cleaner workflows.',
  },
  {
    title: 'Attendance Tracking',
    icon: ClipboardCheck,
    gradient: 'from-emerald-500/20 to-teal-500/10',
    iconColor: 'text-emerald-300',
    iconBg: 'bg-emerald-500/15',
    border: 'hover:border-emerald-400/30',
    copy: 'Mark attendance quickly and monitor participation with live percentage visibility.',
  },
  {
    title: 'Analytics',
    icon: BarChart4,
    gradient: 'from-violet-500/20 to-purple-500/10',
    iconColor: 'text-violet-300',
    iconBg: 'bg-violet-500/15',
    border: 'hover:border-violet-400/30',
    copy: 'Turn operational data into trend lines, subject performance, and decision-ready summaries.',
  },
  {
    title: 'Secure Access',
    icon: Shield,
    gradient: 'from-amber-500/20 to-orange-500/10',
    iconColor: 'text-amber-300',
    iconBg: 'bg-amber-500/15',
    border: 'hover:border-amber-400/30',
    copy: 'Keep data separated by role with better control for admins, teachers, and students.',
  },
  {
    title: 'Performance Tracking',
    icon: Activity,
    gradient: 'from-rose-500/20 to-pink-500/10',
    iconColor: 'text-rose-300',
    iconBg: 'bg-rose-500/15',
    border: 'hover:border-rose-400/30',
    copy: 'Follow GPA, rank, attendance, and academic momentum from one unified experience.',
  },
];

export default function FeaturesSection() {
  return (
    <section id='features' className='px-5 py-24 md:px-8'>
      <div className='mx-auto max-w-7xl'>
        {/* Section header */}
        <div className='mb-14 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between'>
          <div className='max-w-2xl'>
            <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300'>
              Core Features
            </div>
            <h2 className='text-4xl font-black tracking-tight text-white md:text-5xl'>
              Tools built for{' '}
              <span className='bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent'>
                real campuses.
              </span>
            </h2>
          </div>
          <p className='max-w-md text-base leading-7 text-slate-400'>
            Every surface is designed to reduce admin friction, improve visibility, and make academic operations faster.
          </p>
        </div>

        <div className='grid gap-5 md:grid-cols-2 xl:grid-cols-3'>
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -6, transition: { duration: 0.25 } }}
                className={`group relative overflow-hidden rounded-[1.75rem] border border-white/8 bg-white/[0.04] p-6 backdrop-blur-xl transition-all duration-300 ${feature.border} hover:bg-white/[0.07] hover:shadow-xl hover:shadow-black/20`}
              >
                {/* Gradient bg on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />

                <div className='relative'>
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${feature.iconBg} ${feature.iconColor} transition-transform duration-300 group-hover:scale-110`}>
                    <Icon size={22} />
                  </div>
                  <h3 className='mt-5 text-xl font-bold text-white'>{feature.title}</h3>
                  <p className='mt-3 text-sm leading-7 text-slate-400 group-hover:text-slate-300 transition-colors'>{feature.copy}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
