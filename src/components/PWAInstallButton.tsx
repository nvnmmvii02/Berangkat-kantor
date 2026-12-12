import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-bold shadow-md hover:bg-sky-700 active:scale-95 transition-transform whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        Install App Android
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-800 border border-slate-300 text-sm font-semibold hover:bg-slate-200 active:scale-95 transition-transform whitespace-nowrap shrink-0"
      >
        <Smartphone className="w-4 h-4 text-sky-600" />
        {isIOS ? 'Pasang di iPhone' : 'Main Fullscreen Android'}
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-slate-900">
            <h3 className="text-lg font-extrabold">Pasang di Layar Utama HP</h3>
            {isIOS ? (
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                1. Ketuk tombol <strong>Bagikan (Share)</strong> di Safari.<br />
                2. Pilih <strong>Tambahkan ke Layar Utama</strong> agar game terbuka layar penuh seperti aplikasi asli.
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                1. Buka menu browser Chrome (ikon titik tiga di kanan atas).<br />
                2. Pilih <strong>Tambahkan ke layar utama / Install app</strong> untuk memainkannya dalam mode layar penuh Android (PWA).
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
