import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';

const stats = [
  { label: 'Students Managed', value: 1200, suffix: '+', gradient: 'from-indigo-400 to-cyan-300', glow: 'shadow-indigo-500/20' },
  { label: 'Results Generated', value: 10000, suffix: '+', gradient: 'from-emerald-400 to-cyan-300', glow: 'shadow-emerald-500/20' },
  { label: 'Accuracy Rate', value: 98, suffix: '%', gradient: 'from-amber-400 to-orange-300', glow: 'shadow-amber-500/20' },
  { label: 'Uptime Support', value: 24, suffix: '/7', gradient: 'from-violet-400 to-purple-300', glow: 'shadow-violet-500/20' },
];

function StatCard({ item, index }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const duration = 1400;
    const stepTime = 20;
    const increment = item.value / (duration / stepTime);
    const timer = setInterval(() => {
      start += increment;
      if (start >= item.value) { setCount(item.value); clearInterval(timer); return; }
      setCount(Math.floor(start));
    }, stepTime);
    return () => clearInterval(timer);
  }, [inView, item.value]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.6, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6, transition: { duration: 0.25 } }}
      className={`group relative overflow-hidden rounded-[2rem] border border-white/8 bg-white/[0.04] p-8 text-center backdrop-blur-xl transition-all duration-300 hover:border-white/15 hover:bg-white/[0.07] hover:shadow-2xl ${item.glow}`}
    >
      {/* Subtle radial glow */}
      <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient.replace('from-', 'from-').replace('to-', 'to-')}/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />

      <p className={`relative bg-gradient-to-r ${item.gradient} bg-clip-text text-5xl font-black text-transparent md:text-6xl`}>
        {count.toLocaleString()}{item.suffix}
      </p>
      <p className='relative mt-3 text-sm font-semibold uppercase tracking-[0.2em] text-slate-500'>{item.label}</p>
    </motion.div>
  );
}

export default function StatsSection() {
  return (
    <section className='px-5 py-24 md:px-8'>
      <div className='mx-auto max-w-7xl'>
        <div className='mb-14 text-center'>
          <div className='mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300'>
            Proof of Scale
          </div>
          <h2 className='text-4xl font-black tracking-tight text-white md:text-5xl'>
            Built to handle{' '}
            <span className='bg-gradient-to-r from-emerald-400 to-cyan-300 bg-clip-text text-transparent'>
              real institutional volume.
            </span>
          </h2>
        </div>

        <div className='grid gap-5 md:grid-cols-2 xl:grid-cols-4'>
          {stats.map((item, index) => (
            <StatCard key={item.label} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
