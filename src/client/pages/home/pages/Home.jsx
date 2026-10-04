import React from 'react';
import Hero from '@/client/pages/home/components/Hero';
import Marquee from '@/client/pages/home/components/Marquee';
import Features from '@/client/pages/home/components/Features';
import Results from '@/client/pages/home/components/Results';
import Pricing from '@/client/pages/home/components/Pricing';
import CTA from '@/client/pages/home/components/CTA';
import LatestBlog from '@/client/pages/home/components/LatestBlogs';
import BmiScanner from '@/client/pages/home/components/BmiScanner';

const Home = () => {
  return (
    <>
      <Hero />
      <Marquee />
      <Features />
      <BmiScanner />
      <Results />
      <Pricing />
      <LatestBlog />
      <CTA />

      
      </>
     
  );
};

export default Home;