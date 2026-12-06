import { motion } from 'framer-motion';

const testimonials = [
  {
    role: 'Admin',
    name: 'Priya Nair',
    dept: 'Principal, City College',
    quote: 'EduTrack gave us a cleaner academic workflow overnight. Reports, attendance, and results finally feel connected.',
    accent: 'from-amber-400/20 to-orange-400/10',
    border: 'hover:border-amber-400/30',
    badge: 'bg-amber-400/10 text-amber-300 border-amber-400/20',
    avatar: 'from-amber-400 to-orange-400',
  },
  {
    role: 'Teacher',
    name: 'Rahul Mehta',
    dept: 'CS Department, IET',
    quote: 'The result upload flow and attendance tracking are fast enough that I actually use them daily without friction.',
    accent: 'from-indigo-400/20 to-cyan-400/10',
    border: 'hover:border-indigo-400/30',
    badge: 'bg-indigo-400/10 text-indigo-300 border-indigo-400/20',
    avatar: 'from-indigo-400 to-cyan-400',
  },
  {
    role: 'Student',
    name: 'Aisha Khan',
    dept: 'B.Tech CSE, Sem 5',
    quote: 'Seeing my results, GPA, and attendance trends in one place makes performance tracking feel much more transparent.',
    accent: 'from-emerald-400/20 to-teal-400/10',
    border: 'hover:border-emerald-400/30',
    badge: 'bg-emerald-400/10 text-emerald-300 border-emerald-400/20',
    avatar: 'from-emerald-400 to-teal-400',
  },
];

function Avatar({ name, gradient }) {
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${gradient} text-sm font-black text-slate-950 shadow-lg`}>
      {initials}
    </div>
  );
}

export default function TestimonialsSection() {
  return (
    <section id='testimonials' className='px-5 py-24 md:px-8'>
      <div className='mx-auto max-w-7xl'>
        <div className='mb-14 max-w-2xl'>
          <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-violet-300'>
            Testimonials
          </div>
          <h2 className='text-4xl font-black tracking-tight text-white md:text-5xl'>
            Trusted by{' '}
            <span className='bg-gradient-to-r from-violet-400 to-pink-300 bg-clip-text text-transparent'>
              educators every day.
            </span>
          </h2>
        </div>

        <div className='grid gap-6 lg:grid-cols-3'>
          {testimonials.map((item, index) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -6, transition: { duration: 0.25 } }}
              className={`group relative overflow-hidden rounded-[2rem] border border-white/8 bg-white/[0.04] p-7 backdrop-blur-xl transition-all duration-300 ${item.border} hover:bg-white/[0.07] hover:shadow-xl hover:shadow-black/20`}
            >
              {/* Gradient bg */}
              <div className={`absolute inset-0 bg-gradient-to-br ${item.accent} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />

              <div className='relative'>
                {/* Stars */}
                <div className='flex gap-0.5'>
                  {[...Array(5)].map((_, i) => (
                    <span key={i} className='text-amber-400 text-sm'>★</span>
                  ))}
                </div>

                {/* Quote mark */}
                <div className='mt-4 text-5xl font-black leading-none text-white/10'>"</div>

                <p className='mt-1 text-base leading-7 text-slate-300 group-hover:text-slate-200 transition-colors'>
                  {item.quote}
                </p>

                {/* Author */}
                <div className='mt-7 flex items-center gap-3 border-t border-white/8 pt-5'>
                  <Avatar name={item.name} gradient={item.avatar} />
                  <div>
                    <p className='font-bold text-white'>{item.name}</p>
                    <p className='text-xs text-slate-500'>{item.dept}</p>
                  </div>
                  <span className={`ml-auto rounded-full border px-2.5 py-1 text-xs font-semibold ${item.badge}`}>
                    {item.role}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
