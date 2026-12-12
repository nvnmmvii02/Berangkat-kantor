/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { ControlCommand, GamePhase, HudSnapshot } from './types/game';

interface TapRipple {
  id: number;
  x: number;
  y: number;
  label: string;
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'menu',
  score: 0,
  highScore: 0,
  distanceMeters: 0,
  coins: 0,
  coffeeEnergy: 30,
  isFever: false,
  feverRemaining: 0,
  speedKmh: 36,
  checkpointName: 'Halte Awal Komplek',
  nextCheckpointMeters: 250,
  crashReason: '',
  crashTitle: '',
  qteLabel: '',
  qteProgress: 0,
  qteTimeLeft: 1,
  tapCombo: 0,
  activeJump: 'none',
  isDucking: false,
  forwardSurge: 0,
  lane: 0,
  shieldActive: false,
};

export default function App() {
  const commandRef = useRef<((cmd: ControlCommand) => void) | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [phaseCommand, setPhaseCommand] = useState<{ phase: GamePhase; nonce: number } | null>(null);
  const [muted, setMuted] = useState(false);
  const [ripples, setRipples] = useState<TapRipple[]>([]);
  const rippleIdRef = useRef(1);

  const handleTapVisual = useCallback((x: number, y: number, label: string) => {
    const id = rippleIdRef.current++;
    setRipples((prev) => [...prev.slice(-5), { id, x, y, label }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 440);
  }, []);

  const handleCommand = useCallback(
    (cmd: ControlCommand) => {
      if (cmd.type === 'tap_screen') {
        handleTapVisual(window.innerWidth * 0.5, window.innerHeight * 0.5, 'TAP!');
      }
      commandRef.current?.(cmd);
    },
    [handleTapVisual]
  );

  const handleSetPhase = useCallback((phase: GamePhase) => {
    setPhaseCommand((prev) => ({ phase, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-500">
      <GameCanvas
        commandRef={commandRef}
        phaseCommand={phaseCommand}
        onHudUpdate={setHud}
        onTapVisual={handleTapVisual}
      />
      <GameHUD
        hud={hud}
        muted={muted}
        ripples={ripples}
        onToggleMute={handleToggleMute}
        onCommand={handleCommand}
        onSetPhase={handleSetPhase}
      />
    </div>
  );
}
