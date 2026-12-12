import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import {
  createCityRoadSegments,
  createCollectibleMesh,
  SEGMENT_COUNT,
  SEGMENT_LENGTH,
} from '../game/models/cityWorld';
import { createObstacleMesh, OBSTACLE_SPECS } from '../game/models/obstacleModels';
import { createPlayerRig } from '../game/models/playerModel';
import { createGameTextures } from '../game/textures';
import {
  CHECKPOINTS,
  CollectibleKind,
  ControlCommand,
  GamePhase,
  HudSnapshot,
  JumpMode,
  ObstacleKind,
} from '../types/game';

interface ActiveObstacle {
  id: number;
  kind: ObstacleKind;
  mesh: THREE.Group;
  lane: number;
  x: number;
  z: number;
  speedZ: number;
  passed: boolean;
  qteTriggered: boolean;
}

interface ActiveCollectible {
  id: number;
  kind: CollectibleKind;
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

interface GameCanvasProps {
  commandRef: React.MutableRefObject<((cmd: ControlCommand) => void) | null>;
  phaseCommand: { phase: GamePhase; nonce: number } | null;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onTapVisual: (x: number, y: number, label: string) => void;
}

const LANE_X = [-2.55, 0, 2.55];
const HIGH_SCORE_KEY = 'otw_kantor_high_score_v1';

// Pre-allocated math helpers (Zero-GC render loop)
const _camPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();
const _currentLook = new THREE.Vector3();

function loadHighScore(): number {
  try {
    const val = localStorage.getItem(HIGH_SCORE_KEY);
    return val ? Math.max(0, parseInt(val, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(score: number): void {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // ignore storage errors
  }
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  commandRef,
  phaseCommand,
  onHudUpdate,
  onTapVisual,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hudCallbackRef = useRef(onHudUpdate);
  const tapVisualRef = useRef(onTapVisual);
  hudCallbackRef.current = onHudUpdate;
  tapVisualRef.current = onTapVisual;

  const enginePhaseSyncRef = useRef<((phase: GamePhase) => void) | null>(null);

  useEffect(() => {
    if (phaseCommand && enginePhaseSyncRef.current) {
      enginePhaseSyncRef.current(phaseCommand.phase);
    }
  }, [phaseCommand]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Detect software WebGL cleanly without touching scene logic
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x60c5f7);
    scene.background = skyColor;
    scene.fog = new THREE.Fog(0x7dd3fc, 28, 128);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 200);
    camera.position.set(0, 2.2, -3.5);

    // Bright Sunny Tropical Urban Lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0xfde68a, 0.95);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
    sunLight.position.set(16, 28, 14);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 75;
      sunLight.shadow.camera.left = -16;
      sunLight.shadow.camera.right = 16;
      sunLight.shadow.camera.top = 18;
      sunLight.shadow.camera.bottom = -18;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.65);
    rimLight.position.set(-14, 12, -20);
    scene.add(rimLight);

    // Decorative bright tropical sun sphere in sky
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(6.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
    );
    sunDisc.position.set(22, 34, -95);
    scene.add(sunDisc);

    const textures = createGameTextures(renderer);
    const roadSegments = createCityRoadSegments(textures);
    roadSegments.forEach((seg) => scene.add(seg.group));

    const playerRig = createPlayerRig(textures);
    scene.add(playerRig.root);

    // Dynamic state (kept mutable inside loop so React never triggers re-renders on WebGL)
    let phase: GamePhase = 'menu';
    let score = 0;
    let highScore = loadHighScore();
    let distanceMeters = 0;
    let coins = 0;
    let coffeeEnergy = 25;
    let isFever = false;
    let feverTimer = 0;
    let shieldActive = false;
    let runTime = 0;
    let baseSpeed = 14.5;

    // Smooth player kinematics
    let targetLane = 1; // 0=left, 1=center, 2=right
    let playerX = 0;
    let playerY = 0;
    let velocityY = 0;
    let playerZ = 0; // forward/back surge offset (-1.8 to +1.4)
    let forwardHeld = false;
    let backHeld = false;
    let forwardSurge = 0;
    let activeJump: JumpMode = 'none';
    let duckTimer = 0;
    let jumpBufferTimer = 0;
    let bufferedJumpMode: JumpMode = 'none';
    let lastJumpTapAt = 0;
    let tapCombo = 0;
    let tapComboDecay = 0;
    let crashTitle = '';
    let crashReason = '';
    let shakeAmount = 0;

    // QTE state for Ormas / Demo
    let qteProgress = 0;
    let qteTimeLeft = 1;
    let qteLabel = '';
    let qteObstacleRef: ActiveObstacle | null = null;

    // Spawn pools
    let obstacles: ActiveObstacle[] = [];
    let collectibles: ActiveCollectible[] = [];
    let nextEntityId = 1;
    let nextSpawnDistance = 24;
    let hudEmitAccum = 0;
    let lastTouchTapX = width * 0.5;
    let lastTouchTapY = height * 0.55;

    const clearEntities = () => {
      obstacles.forEach((o) => scene.remove(o.mesh));
      collectibles.forEach((c) => scene.remove(c.mesh));
      obstacles = [];
      collectibles = [];
    };

    const resetGame = (startPlaying: boolean) => {
      clearEntities();
      score = 0;
      distanceMeters = 0;
      coins = 0;
      coffeeEnergy = 30;
      isFever = false;
      feverTimer = 0;
      shieldActive = false;
      baseSpeed = 15.0;
      targetLane = 1;
      playerX = 0;
      playerY = 0;
      velocityY = 0;
      playerZ = 0;
      forwardHeld = false;
      backHeld = false;
      forwardSurge = 0;
      activeJump = 'none';
      duckTimer = 0;
      jumpBufferTimer = 0;
      tapCombo = 0;
      crashTitle = '';
      crashReason = '';
      shakeAmount = 0;
      qteProgress = 0;
      qteTimeLeft = 1;
      qteObstacleRef = null;
      nextSpawnDistance = 26;

      playerRig.root.position.set(0, 0, 0);
      roadSegments.forEach((seg, idx) => {
        seg.zCenter = -idx * SEGMENT_LENGTH;
        seg.group.position.z = seg.zCenter;
      });

      if (startPlaying) {
        phase = 'playing';
        soundEngine.startMusic();
      } else {
        phase = 'menu';
        soundEngine.stopMusic();
      }
      emitHud(true);
    };

    const getCheckpointInfo = (dist: number) => {
      let current = CHECKPOINTS[0];
      let next = CHECKPOINTS[1];
      for (let i = 0; i < CHECKPOINTS.length; i++) {
        if (dist >= CHECKPOINTS[i].meters) {
          current = CHECKPOINTS[i];
          next = CHECKPOINTS[Math.min(i + 1, CHECKPOINTS.length - 1)];
        }
      }
      return {
        checkpointName: current.name,
        nextCheckpointMeters: next.meters > current.meters ? next.meters : current.meters + 500,
      };
    };

    const emitHud = (force = false) => {
      if (!force && hudEmitAccum < 0.065) return;
      hudEmitAccum = 0;
      const cp = getCheckpointInfo(distanceMeters);
      const effectiveSpeed = baseSpeed * (1 + forwardSurge * 0.28) * (isFever ? 1.42 : 1);
      hudCallbackRef.current({
        phase,
        score: Math.floor(score),
        highScore: Math.floor(highScore),
        distanceMeters: Math.floor(distanceMeters),
        coins,
        coffeeEnergy: Math.round(coffeeEnergy),
        isFever,
        feverRemaining: isFever ? Math.max(0, feverTimer / 4.5) : 0,
        speedKmh: Math.round(effectiveSpeed * 2.4),
        checkpointName: cp.checkpointName,
        nextCheckpointMeters: cp.nextCheckpointMeters,
        crashReason,
        crashTitle,
        qteLabel,
        qteProgress: Math.round(qteProgress),
        qteTimeLeft,
        tapCombo,
        activeJump,
        isDucking: duckTimer > 0 || backHeld,
        forwardSurge,
        lane: targetLane - 1,
        shieldActive,
      });
    };

    const triggerJump = (mode: 'low' | 'high') => {
      if (phase !== 'playing') return;
      if (playerY <= 0.04) {
        activeJump = mode;
        velocityY = mode === 'high' ? 12.6 : 8.5;
        duckTimer = 0;
        if (mode === 'high') {
          soundEngine.playJumpHigh();
        } else {
          soundEngine.playJumpLow();
        }
      } else if (mode === 'high' && activeJump === 'low' && velocityY > 2.5) {
        // Double-tap mid-air boosts a low hop into a high jump!
        activeJump = 'high';
        velocityY = Math.max(velocityY + 4.4, 9.8);
        soundEngine.playJumpHigh();
      } else {
        jumpBufferTimer = 0.14;
        bufferedJumpMode = mode;
      }
    };

    const handleCommand = (cmd: ControlCommand) => {
      if (cmd.type === 'tap_screen') {
        if (phase === 'menu') {
          resetGame(true);
          return;
        }
        if (phase === 'qte_tap') {
          qteProgress = Math.min(100, qteProgress + 16);
          tapCombo++;
          tapComboDecay = 1.2;
          soundEngine.playTapTick(tapCombo);
          tapVisualRef.current(lastTouchTapX, lastTouchTapY, 'TEROBOS!');
          if (qteProgress >= 100) {
            phase = 'playing';
            if (qteObstacleRef) {
              qteObstacleRef.passed = true;
              scene.remove(qteObstacleRef.mesh);
              qteObstacleRef = null;
            }
            score += 150;
            coffeeEnergy = Math.min(100, coffeeEnergy + 20);
            soundEngine.playQteSuccess();
            emitHud(true);
          }
          return;
        }
        if (phase === 'playing') {
          tapCombo++;
          tapComboDecay = 0.85;
          soundEngine.playTapTick(tapCombo);
          if (!isFever) {
            coffeeEnergy = Math.min(100, coffeeEnergy + 4.5);
            score += 5;
            tapVisualRef.current(lastTouchTapX, lastTouchTapY, '+KOPI!');
            if (coffeeEnergy >= 100) {
              isFever = true;
              feverTimer = 4.5;
              coffeeEnergy = 100;
              soundEngine.playCoffeeBoost();
              tapVisualRef.current(width * 0.5, height * 0.35, 'KOPI TURBO!');
            }
          } else {
            score += 12;
            tapVisualRef.current(lastTouchTapX, lastTouchTapY, 'GAS!');
          }
          emitHud(true);
        }
        return;
      }

      if (phase !== 'playing') return;

      switch (cmd.type) {
        case 'left':
          if (targetLane > 0) {
            targetLane--;
            soundEngine.playLaneTurn();
          }
          break;
        case 'right':
          if (targetLane < 2) {
            targetLane++;
            soundEngine.playLaneTurn();
          }
          break;
        case 'forward_start':
          forwardHeld = true;
          backHeld = false;
          break;
        case 'forward_end':
          forwardHeld = false;
          break;
        case 'back_start':
          backHeld = true;
          forwardHeld = false;
          duckTimer = 0.72;
          if (playerY > 0.1) {
            // Fast-fall slam when pressing down/back in mid-air!
            velocityY = Math.min(velocityY, -16);
          }
          soundEngine.playDuckSlide();
          break;
        case 'back_end':
          backHeld = false;
          break;
        case 'jump_low': {
          const now = performance.now();
          if (now - lastJumpTapAt < 250) {
            triggerJump('high');
          } else {
            triggerJump('low');
          }
          lastJumpTapAt = now;
          break;
        }
        case 'jump_high':
          triggerJump('high');
          break;
      }
    };

    commandRef.current = handleCommand;
    enginePhaseSyncRef.current = (newPhase: GamePhase) => {
      if (newPhase === 'playing' && (phase === 'menu' || phase === 'gameover')) {
        resetGame(true);
      } else if (newPhase === 'playing' && phase === 'paused') {
        phase = 'playing';
        soundEngine.startMusic();
        emitHud(true);
      } else if (newPhase === 'paused' && phase === 'playing') {
        phase = 'paused';
        soundEngine.stopMusic();
        emitHud(true);
      } else if (newPhase === 'menu') {
        resetGame(false);
      }
    };

    const spawnWave = () => {
      const allKinds: ObstacleKind[] = [
        'bakso',
        'ojol',
        'koran',
        'ormas',
        'demo',
        'galian',
        'angkot',
        'spanduk',
      ];
      // Ensure at least 1 lane is always passable!
      const blockedCount = distanceMeters > 450 && Math.random() < 0.45 ? 2 : 1;
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      const chosenLanes = lanes.slice(0, blockedCount);
      const spawnZ = -96;

      chosenLanes.forEach((laneIdx) => {
        const kind = allKinds[Math.floor(Math.random() * allKinds.length)];
        const mesh = createObstacleMesh(kind, textures);
        const x = LANE_X[laneIdx];
        mesh.position.set(x, 0, spawnZ);
        scene.add(mesh);

        let speedZ = 0;
        if (kind === 'ojol') {
          speedZ = 8.5 + Math.random() * 4.5;
          if (Math.random() < 0.55) soundEngine.playHornOjol();
        } else if (kind === 'bakso') {
          speedZ = 2.6;
          if (Math.random() < 0.45) soundEngine.playBaksoTing();
        }

        obstacles.push({
          id: nextEntityId++,
          kind,
          mesh,
          lane: laneIdx,
          x,
          z: spawnZ,
          speedZ,
          passed: false,
          qteTriggered: false,
        });
      });

      // Spawn collectible coins / coffee / shield docs in an open lane
      const openLane = lanes[lanes.length - 1];
      const cx = LANE_X[openLane];
      const roll = Math.random();
      if (roll < 0.72) {
        const count = 3 + Math.floor(Math.random() * 3);
        const elevated = Math.random() < 0.35;
        for (let k = 0; k < count; k++) {
          const coinMesh = createCollectibleMesh('coin');
          const cy = elevated ? 1.85 : 0.75;
          const cz = spawnZ - k * 2.4;
          coinMesh.position.set(cx, cy, cz);
          scene.add(coinMesh);
          collectibles.push({
            id: nextEntityId++,
            kind: 'coin',
            mesh: coinMesh,
            x: cx,
            y: cy,
            z: cz,
            collected: false,
          });
        }
      } else if (roll < 0.9) {
        const coffeeMesh = createCollectibleMesh('coffee');
        coffeeMesh.position.set(cx, 0.9, spawnZ);
        scene.add(coffeeMesh);
        collectibles.push({
          id: nextEntityId++,
          kind: 'coffee',
          mesh: coffeeMesh,
          x: cx,
          y: 0.9,
          z: spawnZ,
          collected: false,
        });
      } else {
        const docMesh = createCollectibleMesh('briefcase_doc');
        docMesh.position.set(cx, 0.95, spawnZ);
        scene.add(docMesh);
        collectibles.push({
          id: nextEntityId++,
          kind: 'briefcase_doc',
          mesh: docMesh,
          x: cx,
          y: 0.95,
          z: spawnZ,
          collected: false,
        });
      }
    };

    // Keyboard controls
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && (e.code === 'Space' || e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
        return;
      }
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          handleCommand({ type: 'left' });
          break;
        case 'ArrowRight':
        case 'KeyD':
          handleCommand({ type: 'right' });
          break;
        case 'ArrowUp':
        case 'KeyW':
          handleCommand({ type: 'forward_start' });
          break;
        case 'ArrowDown':
        case 'KeyS':
          handleCommand({ type: 'back_start' });
          break;
        case 'Space':
          e.preventDefault();
          handleCommand({ type: e.shiftKey ? 'jump_high' : 'jump_low' });
          break;
        case 'KeyE':
        case 'KeyK':
          handleCommand({ type: 'jump_high' });
          break;
        case 'KeyF':
        case 'Enter':
          lastTouchTapX = width * 0.5;
          lastTouchTapY = height * 0.5;
          handleCommand({ type: 'tap_screen' });
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        handleCommand({ type: 'forward_end' });
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        handleCommand({ type: 'back_end' });
      }
    };

    // Touch & Swipe gesture recognizer directly on WebGL canvas
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let swipeHandled = false;

    const onPointerDown = (e: PointerEvent) => {
      touchStartX = e.clientX;
      touchStartY = e.clientY;
      lastTouchTapX = e.clientX;
      lastTouchTapY = e.clientY;
      touchStartTime = performance.now();
      swipeHandled = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (swipeHandled || touchStartTime === 0) return;
      const dx = e.clientX - touchStartX;
      const dy = e.clientY - touchStartY;
      const dist = Math.hypot(dx, dy);
      if (dist < 28) return;

      swipeHandled = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        handleCommand({ type: dx > 0 ? 'right' : 'left' });
      } else if (dy < 0) {
        // Fast upward swipe triggers High Jump; gentle short upward swipe triggers Low Jump
        const elapsed = performance.now() - touchStartTime;
        handleCommand({ type: dy < -72 || elapsed < 140 ? 'jump_high' : 'jump_low' });
      } else {
        handleCommand({ type: 'back_start' });
        window.setTimeout(() => handleCommand({ type: 'back_end' }), 520);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!swipeHandled && touchStartTime > 0) {
        lastTouchTapX = e.clientX;
        lastTouchTapY = e.clientY;
        handleCommand({ type: 'tap_screen' });
      }
      touchStartTime = 0;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove);
    canvasEl.addEventListener('pointerup', onPointerUp);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      runTime += dt;
      hudEmitAccum += dt;

      if (phase === 'playing') {
        // Progressive speed scaling as city gets denser
        baseSpeed = Math.min(31, 15.2 + distanceMeters * 0.0085);

        const targetSurge = forwardHeld ? 1 : backHeld ? -1 : 0;
        forwardSurge = THREE.MathUtils.damp(forwardSurge, targetSurge, 9, dt);
        playerZ = THREE.MathUtils.damp(playerZ, -forwardSurge * 1.45, 8, dt);

        if (isFever) {
          feverTimer -= dt;
          coffeeEnergy = Math.max(0, (feverTimer / 4.5) * 100);
          if (feverTimer <= 0) {
            isFever = false;
            coffeeEnergy = 15;
          }
        }

        if (tapComboDecay > 0) {
          tapComboDecay -= dt;
          if (tapComboDecay <= 0) tapCombo = 0;
        }

        const effectiveSpeed = baseSpeed * (1 + forwardSurge * 0.28) * (isFever ? 1.42 : 1);
        const dz = effectiveSpeed * dt;
        distanceMeters += dz;
        score += dz * (isFever ? 3 : 1.2);

        // Smooth lane switching
        const targetX = LANE_X[targetLane];
        const prevX = playerX;
        playerX = THREE.MathUtils.damp(playerX, targetX, 15, dt);
        const leanAmount = THREE.MathUtils.clamp((playerX - prevX) / Math.max(dt, 0.001) / 14, -1, 1);

        // Vertical jump physics
        if (playerY > 0 || velocityY > 0) {
          velocityY -= 31.5 * dt;
          playerY += velocityY * dt;
          if (playerY <= 0) {
            playerY = 0;
            velocityY = 0;
            activeJump = 'none';
            if (jumpBufferTimer > 0 && bufferedJumpMode !== 'none') {
              const mode = bufferedJumpMode;
              jumpBufferTimer = 0;
              bufferedJumpMode = 'none';
              triggerJump(mode);
            }
          }
        }
        if (jumpBufferTimer > 0) jumpBufferTimer -= dt;

        if (duckTimer > 0) duckTimer -= dt;
        const isDucking = duckTimer > 0 || backHeld;

        playerRig.root.position.set(playerX, playerY, playerZ);
        playerRig.contactShadow.position.y = -playerY + 0.025;
        playerRig.contactShadow.scale.setScalar(Math.max(0.45, 1 - playerY * 0.18));
        playerRig.updateAnimation(
          dt,
          runTime,
          effectiveSpeed / 16,
          playerY > 0.04,
          activeJump,
          isDucking,
          leanAmount,
          forwardSurge,
          false,
          shieldActive || isFever
        );

        // Recycle endless city road segments
        for (const seg of roadSegments) {
          seg.zCenter += dz;
          if (seg.zCenter > SEGMENT_LENGTH * 1.35) {
            seg.zCenter -= SEGMENT_COUNT * SEGMENT_LENGTH;
          }
          seg.group.position.z = seg.zCenter;
        }

        // Spawn obstacles & collectibles
        nextSpawnDistance -= dz;
        if (nextSpawnDistance <= 0) {
          spawnWave();
          nextSpawnDistance = Math.max(15, 25 - distanceMeters * 0.004) + Math.random() * 6;
        }

        // Move & collide obstacles
        const playerRadiusX = 0.38;
        const playerBottom = playerY;
        const playerTop = isDucking ? playerY + 0.92 : playerY + 1.85;

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.z += dz + obs.speedZ * dt;
          obs.mesh.position.z = obs.z;

          const spec = OBSTACLE_SPECS[obs.kind];
          const hitX = Math.abs(playerX - obs.x) < spec.width * 0.44 + playerRadiusX;
          const hitZ = Math.abs(playerZ - obs.z) < spec.depth * 0.42 + 0.36;

          if (hitX && hitZ && !obs.passed) {
            let cleared = false;
            if (obs.kind === 'spanduk') {
              if (isDucking || playerTop < 1.36) cleared = true;
            } else {
              if (playerBottom > spec.height - 0.18) cleared = true;
            }

            if (isFever) {
              // Coffee Fever blasts obstacles away!
              obs.passed = true;
              obs.mesh.position.y += 4;
              score += 75;
              shakeAmount = 0.18;
              soundEngine.playTapTick(5);
              scene.remove(obs.mesh);
              obstacles.splice(i, 1);
              continue;
            }

            if (!cleared) {
              if (shieldActive) {
                shieldActive = false;
                obs.passed = true;
                shakeAmount = 0.25;
                soundEngine.playQteSuccess();
                scene.remove(obs.mesh);
                obstacles.splice(i, 1);
                continue;
              }

              if (spec.triggersQte && !obs.qteTriggered) {
                obs.qteTriggered = true;
                phase = 'qte_tap';
                qteProgress = 22;
                qteTimeLeft = 1;
                qteObstacleRef = obs;
                qteLabel =
                  obs.kind === 'ormas'
                    ? 'TAP-TAP CEPAT! Negosiasi Posko Ormas!'
                    : 'TAP-TAP CEPAT! Terobos Massa Demo!';
                soundEngine.playCrash();
                emitHud(true);
                break;
              }

              // Crash -> GameOver
              phase = 'gameover';
              crashTitle = spec.crashTitle;
              crashReason = spec.crashReason;
              if (score > highScore) {
                highScore = score;
                saveHighScore(highScore);
              }
              soundEngine.stopMusic();
              soundEngine.playCrash();
              emitHud(true);
              break;
            }
          }

          if (obs.z > 12) {
            scene.remove(obs.mesh);
            obstacles.splice(i, 1);
          }
        }

        // Move & collect items
        for (let i = collectibles.length - 1; i >= 0; i--) {
          const item = collectibles[i];
          item.z += dz;
          item.mesh.position.z = item.z;
          item.mesh.rotation.y += dt * 3.4;

          if (
            !item.collected &&
            Math.abs(playerX - item.x) < 0.95 &&
            Math.abs(playerZ - item.z) < 0.95 &&
            Math.abs(playerY + 0.95 - item.y) < 1.15
          ) {
            item.collected = true;
            if (item.kind === 'coin') {
              coins++;
              score += 25;
              coffeeEnergy = Math.min(100, coffeeEnergy + 3);
              soundEngine.playCoin();
            } else if (item.kind === 'coffee') {
              coffeeEnergy = Math.min(100, coffeeEnergy + 35);
              score += 60;
              soundEngine.playCoffeeBoost();
              if (coffeeEnergy >= 100) {
                isFever = true;
                feverTimer = 4.5;
              }
            } else {
              shieldActive = true;
              score += 80;
              soundEngine.playQteSuccess();
            }
            scene.remove(item.mesh);
            collectibles.splice(i, 1);
            continue;
          }

          if (item.z > 10) {
            scene.remove(item.mesh);
            collectibles.splice(i, 1);
          }
        }

        // Chase camera with smooth turn follow & speed FOV
        if (shakeAmount > 0) shakeAmount = Math.max(0, shakeAmount - dt * 1.4);
        const shakeX = (Math.random() - 0.5) * shakeAmount;
        const shakeY = (Math.random() - 0.5) * shakeAmount;

        const targetFov = 58 + forwardSurge * 5 + (isFever ? 8 : 0);
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
        camera.updateProjectionMatrix();

        _camPos.set(playerX * 0.65 + shakeX, 3.65 + playerY * 0.45 + shakeY, playerZ + 5.65);
        camera.position.lerp(_camPos, 1 - Math.exp(-10 * dt));
        _lookAt.set(playerX * 0.45, 1.35 + playerY * 0.35, playerZ - 8.5);
        _currentLook.lerp(_lookAt, 1 - Math.exp(-12 * dt));
        camera.lookAt(_currentLook);
        camera.rotation.z = THREE.MathUtils.damp(camera.rotation.z, -leanAmount * 0.045, 8, dt);

        emitHud(false);
      } else if (phase === 'qte_tap') {
        qteTimeLeft -= dt / 2.4;
        playerRig.updateAnimation(dt, runTime, 0.9, false, 'none', false, 0, 1, false, false);
        // Dramatic close-up camera showing player's real face during tap-tap struggle!
        _camPos.set(playerX + 1.45, 1.85, playerZ - 2.65);
        camera.position.lerp(_camPos, 1 - Math.exp(-8 * dt));
        _lookAt.set(playerX, 1.4, playerZ - 0.4);
        _currentLook.lerp(_lookAt, 1 - Math.exp(-10 * dt));
        camera.lookAt(_currentLook);

        if (qteTimeLeft <= 0) {
          phase = 'gameover';
          crashTitle = qteObstacleRef ? OBSTACLE_SPECS[qteObstacleRef.kind].crashTitle : 'Terjebak di Jalan!';
          crashReason = qteObstacleRef ? OBSTACLE_SPECS[qteObstacleRef.kind].crashReason : 'Telat tap-tap layar!';
          if (score > highScore) {
            highScore = score;
            saveHighScore(highScore);
          }
          soundEngine.stopMusic();
          soundEngine.playCrash();
        }
        emitHud(true);
      } else if (phase === 'menu') {
        // Showcase orbit right in front of the user's character so face, suit, briefcase & coffee shine!
        playerRig.root.position.set(0, 0, 0);
        playerRig.updateAnimation(dt, runTime * 0.7, 0.7, false, 'none', false, 0, 0, false, false);

        const orbitX = Math.sin(runTime * 0.45) * 1.1;
        _camPos.set(orbitX, 1.72, -3.15);
        camera.position.lerp(_camPos, 1 - Math.exp(-6 * dt));
        _lookAt.set(0, 1.25, 0);
        camera.lookAt(_lookAt);
      } else if (phase === 'gameover') {
        playerRig.updateAnimation(dt, runTime, 0, false, 'none', false, 0, 0, true, false);
        _camPos.set(playerX + 1.7, 1.8, playerZ - 2.8);
        camera.position.lerp(_camPos, 1 - Math.exp(-5 * dt));
        _lookAt.set(playerX, 1.05, playerZ);
        camera.lookAt(_lookAt);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    emitHud(true);
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      soundEngine.stopMusic();

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);

      textures.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [commandRef]);

  return <div ref={mountRef} className="w-full h-full relative overflow-hidden" />;
};
