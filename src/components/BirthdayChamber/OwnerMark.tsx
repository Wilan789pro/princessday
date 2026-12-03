import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { project25 } from '../../content/birthday';
import { checkOwnerCode, ownerMarkDisabled, recordWrongCode, setOwnerKey } from '../../utils/ownerKey';

const HOLD_MS = 2000;

/**
 * A tiny engraved star beneath the chamber door. Purely ornamental to anyone
 * else: no label, no tooltip, no pointer cursor, and a normal tap does
 * nothing. Held for about 2 s it opens a small code field for the owner.
 */
export function OwnerMark({ onUnlocked }: { onUnlocked: () => void }) {
  const reduced = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const [disabled, setDisabled] = useState(ownerMarkDisabled);
  const [code, setCode] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const cancelHold = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => cancelHold, []);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus({ preventScroll: true }), 50);
  }, [open]);

  const startHold = () => {
    if (disabled || open) return;
    cancelHold();
    timer.current = setTimeout(() => {
      timer.current = null;
      setReply('');
      setCode('');
      setOpen(true);
    }, HOLD_MS);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !code) return;
    setBusy(true);
    const ok = await checkOwnerCode(code);
    setBusy(false);
    setCode('');
    if (ok) {
      setOwnerKey();
      setOpen(false);
      onUnlocked();
      return;
    }
    // Wrong: one of the chamber's own playful refusals – no hint, no counter.
    const lines = project25.chamber.refusals;
    setReply(lines[Math.floor(Math.random() * lines.length)]);
    if (recordWrongCode()) {
      setDisabled(true);
      setTimeout(() => setOpen(false), 1800);
    }
  };

  if (disabled && !open) return <span className="owner-mark owner-mark--still" aria-hidden="true" />;

  return (
    <>
      <span
        className="owner-mark"
        aria-hidden="true"
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerLeave={cancelHold}
        onPointerCancel={cancelHold}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg viewBox="-6 -6 12 12" className="owner-mark__glyph">
          <path d="M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z" />
        </svg>
      </span>

      <AnimatePresence>
        {open && (
          <motion.form
            className="owner-panel glass"
            onSubmit={submit}
            initial={{ opacity: 0, y: reduced ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.15 : 0.3 }}
          >
            <input
              ref={input}
              className="owner-panel__input mono"
              type="password"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="Code"
              disabled={busy || disabled}
            />
            <button type="submit" className="owner-panel__go mono" disabled={busy || disabled || !code} aria-label="Enter">
              ↵
            </button>
            <button type="button" className="owner-panel__x" onClick={() => setOpen(false)} aria-label="Close">
              ×
            </button>
            {reply && (
              <p className="owner-panel__reply serif" role="status">
                {reply}
              </p>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    </>
  );
}
