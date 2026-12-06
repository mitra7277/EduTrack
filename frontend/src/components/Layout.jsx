import Navbar from './Navbar';

const Layout = ({ children }) => {
  return (
    <div className='flex flex-col min-h-screen bg-gray-50'>
      <Navbar />
      <main className='flex-grow'>
        {children}
      </main>
      <footer className='border-t border-slate-200 bg-white py-3 px-6 text-center text-xs text-slate-400'>
        © {new Date().getFullYear()} EduTrack — Student Result Management System
      </footer>
    </div>
  );
};

export default Layout;
