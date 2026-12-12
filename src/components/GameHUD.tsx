import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ControlCommand, GamePhase, HudSnapshot, USER_FACE_PHOTO_PATH } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface TapRipple {
  id: number;
  x: number;
  y: number;
  label: string;
}

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  ripples: TapRipple[];
  onToggleMute: () => void;
  onCommand: (cmd: ControlCommand) => void;
  onSetPhase: (phase: GamePhase) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  muted,
  ripples,
  onToggleMute,
  onCommand,
  onSetPhase,
}) => {
  const [showTouchPad, setShowTouchPad] = useState(true);

  const progressPct = Math.min(
    100,
    Math.round((hud.distanceMeters / Math.max(1, hud.nextCheckpointMeters)) * 100)
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Tap-tap visual ripple layer */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-30">
        {ripples.map((r) => (
          <div
            key={r.id}
            style={{ left: r.x, top: r.y }}
            className="animate-tap-ripple absolute flex items-center justify-center"
          >
            <div className="w-16 h-16 rounded-full border-4 border-amber-300 bg-amber-400/20 flex items-center justify-center">
              <span className="text-xs font-extrabold text-white drop-shadow">{r.label}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Top Bar HUD (compact <= 12% viewport height, solid contrast, zero backdrop-blur) */}
      <header className="pointer-events-auto flex items-center justify-between gap-2 px-3 pt-2.5 pb-2 bg-slate-950/80 border-b border-white/10 text-white">
        {/* Left: Player Avatar + Checkpoint */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={USER_FACE_PHOTO_PATH}
            alt="Foto Pemain"
            className="w-10 h-10 rounded-xl object-cover object-top border-2 border-amber-400 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-bold text-amber-300 truncate">{hud.checkpointName}</div>
            <div className="flex items-center gap-2 text-xs text-slate-200 font-mono-tabular">
              <span>{hud.distanceMeters} m</span>
              <span aria-hidden="true">·</span>
              <span>{hud.speedKmh} km/j</span>
            </div>
          </div>
        </div>

        {/* Center: Score & Coffee Energy */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <div className="text-[11px] text-slate-300 font-semibold">SKOR</div>
            <div className="text-base sm:text-lg font-extrabold text-white font-mono-tabular leading-tight">
              {hud.score.toLocaleString('id-ID')}
            </div>
          </div>

          <div className="hidden sm:flex flex-col w-28">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className={hud.isFever ? 'text-amber-300' : 'text-sky-300'}>
                {hud.isFever ? 'KOPI TURBO!' : 'Energi Kopi'}
              </span>
              <span className="font-mono-tabular">{hud.coffeeEnergy}%</span>
            </div>
            <div className="mt-1 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${
                  hud.isFever ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ width: `${hud.coffeeEnergy}%` }}
              />
            </div>
          </div>

          {hud.shieldActive && (
            <div className="flex items-center gap-1 text-emerald-300 text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden md:inline">Berkas Aman</span>
            </div>
          )}
        </div>

        {/* Right: Sound + Pause */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Aktifkan Suara' : 'Matikan Suara'}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white active:scale-95 transition-transform"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          {hud.phase === 'playing' && (
            <button
              type="button"
              onClick={() => onSetPhase('paused')}
              aria-label="Jeda Game"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold active:scale-95 transition-transform"
            >
              <Pause className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {/* Center Overlay Area (Menu / QTE / Pause / GameOver) */}
      <main className="flex-1 flex items-center justify-center p-4 pointer-events-none">
        {hud.phase === 'menu' && (
          <div className="pointer-events-auto w-full max-w-md mt-auto mb-2 rounded-2xl bg-white/95 border border-slate-200 p-5 shadow-2xl text-slate-900">
            <div className="flex items-center gap-3">
              <img
                src={USER_FACE_PHOTO_PATH}
                alt="Karakter Kamu"
                className="w-14 h-14 rounded-2xl object-cover object-top border-2 border-sky-500 shrink-0"
              />
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                  OTW Kantor: Jakarta Rush
                </h1>
                <p className="text-xs sm:text-sm text-slate-600">
                  Tas kerja di tangan kanan · Kopi panas di tangan kiri · Rekor {hud.highScore.toLocaleString('id-ID')}
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div>
                <strong className="text-slate-900">Kiri / Kanan / Maju / Tunduk:</strong>
                <div>Swipe atau tombol panah / WASD</div>
              </div>
              <div>
                <strong className="text-slate-900">Lompat Rendah & Tinggi:</strong>
                <div>Tap Lompat / Hold / Swipe Atas</div>
              </div>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => onSetPhase('playing')}
                className="flex-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-base shadow-md active:scale-95 transition-transform whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                Berangkat ke Kantor!
              </button>
              <PWAInstallButton />
            </div>
          </div>
        )}

        {hud.phase === 'qte_tap' && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl bg-red-600 border-2 border-amber-300 p-5 shadow-2xl text-white text-center">
            <div className="text-xs font-extrabold tracking-wider text-amber-200">
              HADANGAN JALANAN!
            </div>
            <h2 className="mt-1 text-xl font-extrabold">{hud.qteLabel}</h2>
            <div className="mt-3 h-4 w-full rounded-full bg-red-950 overflow-hidden border border-white/30">
              <div
                className="h-full bg-amber-400 transition-all duration-75"
                style={{ width: `${hud.qteProgress}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-mono-tabular">
              <span>Tenaga: {hud.qteProgress}%</span>
              <span>Waktu: {Math.max(0, hud.qteTimeLeft * 2.4).toFixed(1)} dtk</span>
            </div>
            <button
              type="button"
              onPointerDown={() => onCommand({ type: 'tap_screen' })}
              className="mt-4 w-full min-h-[56px] rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-lg shadow-lg active:scale-95 transition-transform"
            >
              TAP-TAP LAYAR SEKARANG!
            </button>
          </div>
        )}

        {hud.phase === 'paused' && (
          <div className="pointer-events-auto w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-slate-900 text-center">
            <h2 className="text-xl font-extrabold">Istirahat Sebentar</h2>
            <p className="mt-1 text-sm text-slate-600">
              Jarak {hud.distanceMeters} m · Skor {hud.score.toLocaleString('id-ID')}
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onSetPhase('playing')}
                className="min-h-[46px] rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold"
              >
                Lanjut Lari
              </button>
              <button
                type="button"
                onClick={() => onSetPhase('menu')}
                className="min-h-[46px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        )}

        {hud.phase === 'gameover' && (
          <div className="pointer-events-auto w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200 text-slate-900">
            <div className="flex items-center gap-3">
              <img
                src={USER_FACE_PHOTO_PATH}
                alt="Foto Pemain"
                className="w-12 h-12 rounded-xl object-cover object-top border-2 border-red-500 shrink-0"
              />
              <div>
                <h2 className="text-lg font-extrabold text-red-600">{hud.crashTitle}</h2>
                <p className="text-xs text-slate-600">{hud.crashReason}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div>
                <div className="text-[11px] text-slate-500 font-semibold">Skor</div>
                <div className="text-base font-extrabold font-mono-tabular">
                  {hud.score.toLocaleString('id-ID')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 font-semibold">Jarak</div>
                <div className="text-base font-extrabold font-mono-tabular">
                  {hud.distanceMeters} m
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 font-semibold">Rekor</div>
                <div className="text-base font-extrabold text-amber-600 font-mono-tabular">
                  {hud.highScore.toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => onSetPhase('playing')}
                className="flex-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold active:scale-95 transition-transform"
              >
                <RotateCcw className="w-4 h-4" />
                Lari Lagi!
              </button>
              <button
                type="button"
                onClick={() => onSetPhase('menu')}
                className="min-h-[48px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold"
              >
                Menu
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Ergonomic Touch Thumb Zone (Active during gameplay) */}
      {hud.phase === 'playing' && (
        <footer className="pointer-events-none px-3 pb-3 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            {/* Mobile Coffee Energy bar */}
            <div className="sm:hidden pointer-events-auto flex items-center gap-2 bg-slate-950/80 border border-white/10 rounded-xl px-2.5 py-1.5 text-white text-xs">
              <Coffee className={`w-4 h-4 ${hud.isFever ? 'text-amber-400' : 'text-emerald-400'}`} />
              <div className="w-20 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full ${hud.isFever ? 'bg-amber-400' : 'bg-emerald-400'}`}
                  style={{ width: `${hud.coffeeEnergy}%` }}
                />
              </div>
              <span className="font-mono-tabular font-bold">{progressPct}%</span>
            </div>

            <button
              type="button"
              onClick={() => setShowTouchPad((v) => !v)}
              className="pointer-events-auto ml-auto min-h-[36px] px-3 py-1 rounded-xl bg-slate-950/75 text-white text-xs font-semibold border border-white/15"
            >
              {showTouchPad ? 'Sembunyikan Tombol' : 'Tampilkan Tombol'}
            </button>
          </div>

          {showTouchPad && (
            <div className="flex items-end justify-between gap-2">
              {/* Left Thumb: Smooth 4-way movement (Kiri, Kanan, Depan, Belakang/Tunduk) */}
              <div className="pointer-events-auto grid grid-cols-3 gap-1.5 w-[156px]">
                <div />
                <button
                  type="button"
                  aria-label="Maju Depan"
                  onPointerDown={() => onCommand({ type: 'forward_start' })}
                  onPointerUp={() => onCommand({ type: 'forward_end' })}
                  onPointerCancel={() => onCommand({ type: 'forward_end' })}
                  onPointerLeave={() => onCommand({ type: 'forward_end' })}
                  className="min-h-[48px] min-w-[48px] flex flex-col items-center justify-center rounded-xl bg-slate-950/80 active:bg-sky-500 text-white border border-white/20"
                >
                  <ArrowUp className="w-5 h-5" />
                  <span className="text-[9px] font-bold">DEPAN</span>
                </button>
                <div />

                <button
                  type="button"
                  aria-label="Belok Kiri"
                  onPointerDown={() => onCommand({ type: 'left' })}
                  className="min-h-[48px] min-w-[48px] flex flex-col items-center justify-center rounded-xl bg-slate-950/80 active:bg-sky-500 text-white border border-white/20"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span className="text-[9px] font-bold">KIRI</span>
                </button>

                <button
                  type="button"
                  aria-label="Mundur Tunduk"
                  onPointerDown={() => onCommand({ type: 'back_start' })}
                  onPointerUp={() => onCommand({ type: 'back_end' })}
                  onPointerCancel={() => onCommand({ type: 'back_end' })}
                  onPointerLeave={() => onCommand({ type: 'back_end' })}
                  className="min-h-[48px] min-w-[48px] flex flex-col items-center justify-center rounded-xl bg-slate-950/80 active:bg-amber-500 text-white border border-white/20"
                >
                  <ArrowDown className="w-5 h-5" />
                  <span className="text-[9px] font-bold">TUNDUK</span>
                </button>

                <button
                  type="button"
                  aria-label="Belok Kanan"
                  onPointerDown={() => onCommand({ type: 'right' })}
                  className="min-h-[48px] min-w-[48px] flex flex-col items-center justify-center rounded-xl bg-slate-950/80 active:bg-sky-500 text-white border border-white/20"
                >
                  <ArrowRight className="w-5 h-5" />
                  <span className="text-[9px] font-bold">KANAN</span>
                </button>
              </div>

              {/* Center-Right: Tap-Tap Fever + Lompat Rendah + Lompat Tinggi */}
              <div className="pointer-events-auto flex items-end gap-2">
                <button
                  type="button"
                  onPointerDown={() => onCommand({ type: 'tap_screen' })}
                  className={`min-h-[52px] px-3.5 rounded-2xl font-extrabold text-xs border-2 active:scale-95 transition-transform flex flex-col items-center justify-center ${
                    hud.isFever
                      ? 'bg-amber-400 border-white text-slate-950'
                      : 'bg-emerald-600/90 border-emerald-300 text-white'
                  }`}
                >
                  <Zap className="w-4 h-4" />
                  <span>TAP-TAP!</span>
                </button>

                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    onPointerDown={() => onCommand({ type: 'jump_high' })}
                    className="min-h-[48px] px-3.5 rounded-xl bg-amber-500 active:bg-amber-400 text-slate-950 font-extrabold text-xs border border-amber-200 shadow-md whitespace-nowrap"
                  >
                    LOMPAT TINGGI
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onCommand({ type: 'jump_low' })}
                    className="min-h-[48px] px-3.5 rounded-xl bg-sky-500 active:bg-sky-400 text-white font-extrabold text-xs border border-sky-200 shadow-md whitespace-nowrap"
                  >
                    LOMPAT RENDAH
                  </button>
                </div>
              </div>
            </div>
          )}
        </footer>
      )}
    </div>
  );
};
