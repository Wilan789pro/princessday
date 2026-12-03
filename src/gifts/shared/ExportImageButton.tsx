import { Download } from 'lucide-react';
import { useState } from 'react';
import { savePng } from '../../garden/exportImage';
import { sharedCopy } from '../../content/sharedGifts';
import './shared.css';

/**
 * "Save as image": renders a PNG on the device (Canvas) and opens the share
 * sheet on phones ("Save Image" → Photos) or downloads it. Nothing is uploaded.
 */
export function ExportImageButton({ label, filename, title, render, className = 'btn btn--ghost btn--small', disabled = false }: { label: string; filename: string; title: string; render: () => Promise<Blob>; className?: string; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const go = async () => {
    if (busy) return;
    setBusy(true);
    setStatus('');
    try {
      const r = await savePng(await render(), filename, title);
      setStatus(r === 'cancelled' ? sharedCopy.exportCancelled : r === 'shared' ? sharedCopy.exportShared : sharedCopy.exportDone);
    } catch {
      setStatus(sharedCopy.exportFailed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className="export-btn">
      <button type="button" className={className} onClick={go} disabled={busy || disabled}>
        <Download size={16} aria-hidden="true" /> {busy ? sharedCopy.exportBusy : label}
      </button>
      <span className="export-btn__status" aria-live="polite">
        {status}
      </span>
    </span>
  );
}
