'use client';

import { useState, useEffect } from 'react';

interface CountdownTimerProps {
  targetDate: string;
}

export default function CountdownTimer({ targetDate }: CountdownTimerProps) {
  const calculateTimeLeft = () => {
    const target = new Date(targetDate).getTime();
    const now = Date.now();
    const difference = target - now;

    if (!Number.isFinite(target) || difference <= 0) {
      return { days: 0, hours: 0, minutes: 0, seconds: 0 };
    }

    return {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
      minutes: Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60)),
      seconds: Math.floor((difference % (1000 * 60)) / 1000),
    };
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft);

  useEffect(() => {
    setTimeLeft(calculateTimeLeft());
    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  const { days, hours, minutes, seconds } = timeLeft;

  const display = (() => {
    const totalMilliseconds =
      days * 24 * 60 * 60 * 1000 +
      hours * 60 * 60 * 1000 +
      minutes * 60 * 1000 +
      seconds * 1000;

    if (totalMilliseconds >= 24 * 60 * 60 * 1000) {
      return `${days} day${days === 1 ? '' : 's'}`;
    }

    if (totalMilliseconds >= 5 * 60 * 1000) {
      return `${hours}h ${minutes}m`;
    }

    if (totalMilliseconds >= 60 * 1000) {
      return `${minutes}m ${seconds}s`;
    }

    return `${seconds}s`;
  })();

  return (
    <span className="font-bold text-[var(--color-cream)]">
      {display}
    </span>
  );
}
