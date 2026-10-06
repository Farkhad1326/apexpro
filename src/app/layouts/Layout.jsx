import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '@/client/components/layout/Navbar';
import Footer from '@/client/components/layout/Footer';
import BackgroundLayout from '@/client/components/layout/BackgroundLayout';

const Layout = () => {
  return (
    <BackgroundLayout>
      {/* 👇 DƏYİŞİKLİK BURADA: 'bg-black' sildik, 'bg-transparent' etdik */}
      <div className="min-h-screen bg-transparent flex flex-col relative z-10">
        
        <Navbar />
        
        <main id="apex-main" tabIndex={-1} className="flex-grow">
          <Outlet />
        </main>
        
        <Footer />
        
      </div>
    </BackgroundLayout>
  );
};

export default Layout;
