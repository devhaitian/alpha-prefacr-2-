import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 400) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          id="back-to-top-btn"
          initial={{ opacity: 0, scale: 0.5, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: 30 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 z-50 p-3.5 rounded-full bg-gold-gradient text-slate-900 shadow-gold-btn hover:shadow-[0_6px_25px_rgba(212,175,55,0.6)] cursor-pointer focus:outline-none transition-shadow duration-300 md:bottom-8 md:right-8"
          aria-label="Back to top"
          title="Retour en haut"
          whileHover={{ scale: 1.12, y: -4 }}
          whileTap={{ scale: 0.92 }}
        >
          <ArrowUp className="h-5 w-5 stroke-[2.5px] text-[#050D1F]" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
