import React, { useEffect, useState } from 'react';
import { Diamond } from './diamond';

interface SplashScreenProps {
  ready: boolean;
  onDone: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ ready, onDone }) => {
  const [minElapsed, setMinElapsed] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMinElapsed(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!minElapsed || !ready) return;
    setFading(true);
    const doneTimer = window.setTimeout(onDone, 360);
    return () => window.clearTimeout(doneTimer);
  }, [minElapsed, ready, onDone]);

  return (
    <div
      aria-label="Loading KapitalWerk"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#F8F6FF] transition-opacity duration-350 ease-out ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <img
        src="/Feednexa%20hahaha.png"
        alt="KapitalWerk"
        className="h-20 w-20 object-contain"
      />

      <div className="mt-5 flex items-center gap-2">
        <Diamond className="h-4 w-4 text-[#A78BFA]" />
        <p className="font-['IBM_Plex_Sans'] text-base font-bold tracking-tight text-[#35168A]">
          Get Started
        </p>
      </div>
    </div>
  );
};
