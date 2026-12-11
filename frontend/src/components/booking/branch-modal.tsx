/** Branch picker popup for the public booking flow.
 * Shows one button per active branch (Central / Norte / Sur) so a client can
 * message the exact sucursal. When only one branch is active the button opens
 * that branch's wa.me link directly. Uses config.branches (already fetched by
 * app/agendar/page.tsx) so no extra /api/branches call is needed.
 */
import { useState } from 'react';
import type { BookingBranch } from '@/lib/booking-types';
import { t, type Lang } from '@/lib/i18n';

interface Props {
  branches: BookingBranch[];
  lang: Lang;
  onClose: () => void;
}

const ESCAPE_KEY = 'Escape';

export function BranchModal({ branches, lang, onClose }: Props) {
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const openDirect = (branch: BookingBranch): void => {
    window.open(branch.whatsappUrl, '_blank', 'noopener,noreferrer');
    onClose();
  };

  const openDirections = (branch: BookingBranch): void => {
    window.open(branch.mapsUrl, '_blank', 'noopener,noreferrer');
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === ESCAPE_KEY) onClose();
  };

  document.addEventListener('keydown', handleKeyDown);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('chooseBranch', lang)}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg font-medium" style={{ color: 'var(--text-primary)' }}>
            {t('chooseBranch', lang)}
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-2 transition-all hover:bg-[var(--bg-surface-hover)]"
            aria-label={t('close', lang)}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-primary)' }}>
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {branches.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">{t('talkWhatsapp', lang)}</p>
        ) : (
          <ul className="space-y-3">
            {branches.map((branch) => (
              <li key={branch.id}>
                <button
                  className="w-full flex items-center gap-3 rounded-2xl p-4 text-left transition-all hover:bg-[var(--bg-surface-hover)]"
                  onClick={() => openDirect(branch)}
                  onFocus={() => setFocusedId(branch.id)}
                  onBlur={() => setFocusedId(null)}
                  style={{
                    border: focusedId === branch.id ? '2px solid var(--brand-accent)' : '1px solid var(--border-subtle)',
                  }}
                >
                  <div
                    className="flex-1 min-w-0"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span className="block text-sm font-semibold truncate">{branch.name}</span>
                    {branch.zone && <span className="block text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>{branch.zone}</span>}
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--brand-accent)', flexShrink: 0 }}>
                    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                  </svg>
                </button>
                <button
                  className="w-full mt-1 flex items-center gap-3 rounded-2xl p-3 text-left transition-all hover:bg-[var(--bg-surface-hover)]"
                  onClick={() => openDirections(branch)}
                  style={{
                    border: `1px solid var(--border-subtle)`,
                  }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-secondary)', flexShrink: 0 }}>
                    <polygon points="3 11 22 2 13 21 11 13 3 11" />
                  </svg>
                  <span className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>{t('directions', lang)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
