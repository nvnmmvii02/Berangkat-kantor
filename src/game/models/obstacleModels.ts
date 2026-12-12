import * as THREE from 'three';
import { ObstacleKind } from '../../types/game';
import { GameTextureSet } from '../textures';

export interface ObstacleTemplateData {
  kind: ObstacleKind;
  width: number;
  height: number;
  depth: number;
  canLowJump: boolean;
  canHighJump: boolean;
  canDuckUnder: boolean;
  triggersQte?: boolean;
  crashTitle: string;
  crashReason: string;
}

export const OBSTACLE_SPECS: Record<ObstacleKind, ObstacleTemplateData> = {
  bakso: {
    kind: 'bakso',
    width: 1.55,
    height: 1.95,
    depth: 1.9,
    canLowJump: false,
    canHighJump: true,
    canDuckUnder: false,
    crashTitle: 'Nabrak Gerobak Bakso!',
    crashReason: 'Kuah bakso tumpah ke jas kantormu. Mas Joko ikutan panik!',
  },
  ojol: {
    kind: 'ojol',
    width: 1.15,
    height: 1.65,
    depth: 2.1,
    canLowJump: false,
    canHighJump: true,
    canDuckUnder: false,
    crashTitle: 'Diserempet Ojek Online!',
    crashReason: 'Abang ojol ngebut nyari orderan pagi — untung helmnya aman!',
  },
  koran: {
    kind: 'koran',
    width: 1.45,
    height: 1.0,
    depth: 1.0,
    canLowJump: true,
    canHighJump: true,
    canDuckUnder: false,
    crashTitle: 'Kesandung Lapak Tukang Koran!',
    crashReason: 'Koran pagi berhamburan di trotoar. Lompat rendah aja bisa lewat!',
  },
  ormas: {
    kind: 'ormas',
    width: 1.85,
    height: 1.15,
    depth: 1.1,
    canLowJump: true,
    canHighJump: true,
    canDuckUnder: false,
    triggersQte: true,
    crashTitle: 'Dicegat Barikade Ormas!',
    crashReason: 'Dimintain uang keamanan jalan! Tap-tap layar cepat atau lompat tinggi!',
  },
  demo: {
    kind: 'demo',
    width: 1.95,
    height: 1.85,
    depth: 1.4,
    canLowJump: false,
    canHighJump: true,
    canDuckUnder: false,
    triggersQte: true,
    crashTitle: 'Terjebak Massa Demo!',
    crashReason: 'Orasi jalanan menutup jalur! Tap-tap layar untuk menerobos kerumunan!',
  },
  galian: {
    kind: 'galian',
    width: 1.65,
    height: 0.9,
    depth: 1.35,
    canLowJump: true,
    canHighJump: true,
    canDuckUnder: false,
    crashTitle: 'Nyemplung Galian Proyek!',
    crashReason: 'Proyek galian kabel pagi-pagi bikin sepatu kinclong kotor!',
  },
  angkot: {
    kind: 'angkot',
    width: 1.95,
    height: 2.35,
    depth: 3.4,
    canLowJump: false,
    canHighJump: false,
    canDuckUnder: false,
    crashTitle: 'Nabrak Angkot Ngetem!',
    crashReason: 'Angkot berhenti mendadak cari penumpang — wajib belok kiri/kanan!',
  },
  spanduk: {
    kind: 'spanduk',
    width: 2.1,
    height: 2.55,
    depth: 0.55,
    canLowJump: false,
    canHighJump: false,
    canDuckUnder: true,
    crashTitle: 'Kejedot Spanduk Rendah!',
    crashReason: 'Tekan Belakang / Tunduk (atau swipe ke bawah) buat meluncur di bawahnya!',
  },
};

export function createObstacleMesh(kind: ObstacleKind, textures: GameTextureSet): THREE.Group {
  const g = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 2.0),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);

  if (kind === 'bakso') {
    const cartBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4, metalness: 0.2 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78, metalness: 0.02 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.88 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.55,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.82, 1.75), cartBlue);
    base.position.y = 0.65;
    base.castShadow = true;
    g.add(base);

    const woodTrim = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 1.8), woodMat);
    woodTrim.position.y = 1.08;
    g.add(woodTrim);

    const glassCase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.85), glassMat);
    glassCase.position.set(0, 1.44, -0.35);
    g.add(glassCase);

    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.34, 16), steelMat);
    pot.position.set(0.22, 1.28, 0.42);
    g.add(pot);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.42, 0.08),
      new THREE.MeshStandardMaterial({ map: textures.signBakso, roughness: 0.4 })
    );
    signBoard.position.set(0, 1.85, -0.78);
    g.add(signBoard);

    for (const sx of [-0.66, 0.66]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 16), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.28, 0.15);
      g.add(wheel);
    }

    // Vendor behind cart
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.72, 0.34), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 }));
    apron.position.set(-0.22, 0.98, 0.65);
    g.add(apron);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.6 }));
    head.position.set(-0.22, 1.54, 0.65);
    g.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 }));
    cap.position.set(-0.22, 1.72, 0.65);
    g.add(cap);
  } else if (kind === 'ojol') {
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.38, metalness: 0.15 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.65, metalness: 0.2 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.18, metalness: 0.85 });
    const lightMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.6 });

    // Scooter chassis
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 1.55), darkMat);
    body.position.set(0, 0.55, 0);
    body.castShadow = true;
    g.add(body);

    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.32), greenMat);
    frontShield.position.set(0, 0.78, 0.68);
    frontShield.rotation.x = -0.22;
    g.add(frontShield);

    const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), lightMat);
    headlight.position.set(0, 0.82, 0.84);
    g.add(headlight);

    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 10), chromeMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.12, 0.56);
    g.add(handleBar);

    for (const wz of [-0.62, 0.68]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 14), darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.26, wz);
      g.add(wheel);
    }

    // Rider with green jacket & green helmet
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.36), greenMat);
    torso.position.set(0, 1.08, 0.05);
    torso.rotation.x = 0.25;
    torso.castShadow = true;
    g.add(torso);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), greenMat);
    helmet.position.set(0, 1.52, 0.12);
    g.add(helmet);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), darkMat);
    visor.position.set(0, 1.5, 0.28);
    g.add(visor);
  } else if (kind === 'koran') {
    const rackMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5, metalness: 0.3 });
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const paperAccent = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.85 });

    const table = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 0.82), rackMat);
    table.position.y = 0.28;
    table.castShadow = true;
    g.add(table);

    for (let i = 0; i < 3; i++) {
      const stack = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.22, 0.44),
        i % 2 === 0 ? paperMat : paperAccent
      );
      stack.position.set(-0.42 + i * 0.42, 0.66, 0.06);
      stack.rotation.x = -0.15;
      g.add(stack);
    }

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.38, 0.08),
      new THREE.MeshStandardMaterial({ map: textures.signKoran, roughness: 0.4 })
    );
    sign.position.set(0, 0.92, -0.34);
    g.add(sign);
  } else if (kind === 'ormas') {
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.15 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.2 });

    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.26), orangeMat);
    leftPost.position.set(-0.78, 0.525, 0);
    leftPost.castShadow = true;
    g.add(leftPost);

    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.26), blackMat);
    rightPost.position.set(0.78, 0.525, 0);
    rightPost.castShadow = true;
    g.add(rightPost);

    const barrier = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.56, 0.16),
      new THREE.MeshStandardMaterial({ map: textures.signOrmas, roughness: 0.4 })
    );
    barrier.position.set(0, 0.78, 0);
    barrier.castShadow = true;
    g.add(barrier);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 12), orangeMat);
    cone.position.set(0.55, 1.24, 0);
    g.add(cone);
  } else if (kind === 'demo') {
    const colors = [0xef4444, 0xfacc15, 0x3b82f6, 0xf97316];
    const skin = new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.6 });

    for (let i = 0; i < 3; i++) {
      const px = (i - 1) * 0.62;
      const shirt = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.66, 0.28),
        new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.7 })
      );
      shirt.position.set(px, 0.72, (i % 2) * 0.22);
      shirt.castShadow = true;
      g.add(shirt);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), skin);
      head.position.set(px, 1.22, (i % 2) * 0.22);
      g.add(head);

      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
      );
      stick.position.set(px + 0.18, 1.35, (i % 2) * 0.22);
      g.add(stick);
    }

    const placard = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.58, 0.08),
      new THREE.MeshStandardMaterial({ map: textures.signDemo, roughness: 0.45 })
    );
    placard.position.set(0, 1.58, 0.12);
    placard.castShadow = true;
    g.add(placard);
  } else if (kind === 'galian') {
    const dirtMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 });
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });

    const mound = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.24, 1.15), dirtMat);
    mound.position.y = 0.12;
    g.add(mound);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.26, 0.12), stripeMat);
    rail.position.set(0, 0.68, 0);
    rail.castShadow = true;
    g.add(rail);

    for (const cx of [-0.66, 0.66]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.56, 12), coneMat);
      cone.position.set(cx, 0.28, 0.35);
      cone.castShadow = true;
      g.add(cone);
    }
  } else if (kind === 'angkot') {
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.28, metalness: 0.25 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.5 });
    const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.4 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.22, 3.25), tealMat);
    chassis.position.y = 0.94;
    chassis.castShadow = true;
    g.add(chassis);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.65, 2.95), whiteMat);
    roof.position.y = 1.85;
    roof.castShadow = true;
    g.add(roof);

    const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 0.08), glassMat);
    rearWin.position.set(0, 1.82, 1.49);
    g.add(rearWin);

    for (const lx of [-0.68, 0.68]) {
      const light = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), tailLightMat);
      light.position.set(lx, 0.72, 1.63);
      g.add(light);

      for (const lz of [-1.05, 1.05]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(lx * 1.25, 0.32, lz);
        g.add(w);
      }
    }
  } else if (kind === 'spanduk') {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7 });
    for (const px of [-0.95, 0.95]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.55, 10), poleMat);
      pole.position.set(px, 1.275, 0);
      pole.castShadow = true;
      g.add(pole);
    }

    // Overhead banner — clearance y < 1.28m so duck/slide passes safely underneath!
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.85, 0.12),
      new THREE.MeshStandardMaterial({ map: textures.signSpanduk, roughness: 0.45 })
    );
    banner.position.set(0, 1.98, 0);
    banner.castShadow = true;
    g.add(banner);
  }

  return g;
}
