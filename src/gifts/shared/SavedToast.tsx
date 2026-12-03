import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import './shared.css';

/**
 * A small "Saved" pill. Change `signal` (e.g. a counter) to show it again;
 * it fades after ~2 s. Announced politely to screen readers.
 */
export function SavedToast({ signal, text }: { signal: number; text: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!signal) return;
    setShown(true);
    const id = setTimeout(() => setShown(false), 2200);
    return () => clearTimeout(id);
  }, [signal]);
  return (
    <div className="saved-toast" aria-live="polite">
      <AnimatePresence>
        {shown && (
          <motion.span key={signal} className="saved-toast__pill" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <Check size={14} aria-hidden="true" /> {text}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
