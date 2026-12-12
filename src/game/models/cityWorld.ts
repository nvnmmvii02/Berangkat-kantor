import * as THREE from 'three';
import { CollectibleKind } from '../../types/game';
import { GameTextureSet } from '../textures';

export interface RoadSegment {
  group: THREE.Group;
  zCenter: number;
}

export const SEGMENT_LENGTH = 36;
export const SEGMENT_COUNT = 7;

export function createCityRoadSegments(textures: GameTextureSet): RoadSegment[] {
  const segments: RoadSegment[] = [];

  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.road,
    roughness: 0.82,
    metalness: 0.04,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    roughness: 0.88,
    metalness: 0.02,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.65,
    metalness: 0.05,
  });
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.92,
  });
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.9,
  });
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x16a34a,
    roughness: 0.82,
  });
  const viaductMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.72,
    metalness: 0.08,
  });
  const railAccentMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.4,
    metalness: 0.25,
  });

  const facades = [textures.facadeWarm, textures.facadeGlass, textures.facadeShop].map(
    (map) =>
      new THREE.MeshStandardMaterial({
        map,
        roughness: 0.48,
        metalness: 0.15,
      })
  );

  const awningColors = [0xef4444, 0xf59e0b, 0x0ea5e9, 0x10b981];

  for (let i = 0; i < SEGMENT_COUNT; i++) {
    const group = new THREE.Group();
    const zCenter = -i * SEGMENT_LENGTH;
    group.position.z = zCenter;

    // 1. Main 3-lane Asphalt Road (width 8.4m)
    const road = new THREE.Mesh(new THREE.PlaneGeometry(8.4, SEGMENT_LENGTH), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    group.add(road);

    // 2. Sidewalks & Raised Curbs (offset >= 0.04 on Y to avoid Z-fighting)
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.24, SEGMENT_LENGTH), sidewalkMat);
      sw.position.set(side * 6.5, 0.12, 0);
      sw.receiveShadow = true;
      group.add(sw);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, SEGMENT_LENGTH), curbMat);
      curb.position.set(side * 4.3, 0.14, 0);
      group.add(curb);

      // Extended outer urban ground plane so outdoor world never ends in void
      const outerGround = new THREE.Mesh(
        new THREE.PlaneGeometry(36, SEGMENT_LENGTH),
        grassMat
      );
      outerGround.rotation.x = -Math.PI / 2;
      outerGround.position.set(side * 26, -0.02, 0);
      group.add(outerGround);

      // Dense Urban Shophouses (Ruko) + Corporate Towers
      for (let b = 0; b < 3; b++) {
        const bz = -SEGMENT_LENGTH / 2 + 6 + b * 12;
        const height = 8 + ((i * 7 + b * 5 + (side > 0 ? 3 : 1)) % 14);
        const width = 6.5;
        const depth = 10.6;
        const mat = facades[(i + b + (side > 0 ? 1 : 0)) % facades.length];

        const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
        building.position.set(side * 12.2, height / 2, bz);
        building.castShadow = false;
        building.receiveShadow = true;
        group.add(building);

        // Bright colourful warung/ruko awning facing street
        const awningMat = new THREE.MeshStandardMaterial({
          color: awningColors[(i + b) % awningColors.length],
          roughness: 0.65,
        });
        const awning = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 6.2), awningMat);
        awning.position.set(side * 8.4, 3.1, bz);
        awning.rotation.z = side * 0.28;
        group.add(awning);
      }

      // Tropical street trees + street lamps along sidewalk
      for (let t = 0; t < 2; t++) {
        const tz = -9 + t * 18;
        const tree = new THREE.Group();
        tree.position.set(side * 5.2, 0.24, tz);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 2.2, 8), trunkMat);
        trunk.position.y = 1.1;
        tree.add(trunk);

        const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), foliageMat);
        crown1.position.y = 2.65;
        tree.add(crown1);

        const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), foliageMat);
        crown2.position.set(0.35, 3.15, 0.2);
        tree.add(crown2);

        group.add(tree);
      }
    }

    // 3. Elevated Jakarta LRT / Monorail Viaduct on alternate segments
    if (i % 2 === 0) {
      const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.8, 0.95), viaductMat);
      pillarL.position.set(-8.6, 3.4, 0);
      group.add(pillarL);

      const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.85, 6.8, 0.95), viaductMat);
      pillarR.position.set(8.6, 3.4, 0);
      group.add(pillarR);

      const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.85, 2.4), viaductMat);
      bridgeDeck.position.set(0, 6.9, 0);
      group.add(bridgeDeck);

      const bridgeStripe = new THREE.Mesh(new THREE.BoxGeometry(18.65, 0.22, 2.5), railAccentMat);
      bridgeStripe.position.set(0, 7.1, 0);
      group.add(bridgeStripe);
    }

    segments.push({ group, zCenter });
  }

  return segments;
}

export function createCollectibleMesh(kind: CollectibleKind): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'coin') {
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.85,
    });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 18), coinMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);

    const inner = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.25, metalness: 0.7 })
    );
    g.add(inner);
  } else if (kind === 'coffee') {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.19, 0.56, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xd97706,
        emissiveIntensity: 0.28,
        roughness: 0.4,
      })
    );
    g.add(cup);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.215, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })
    );
    g.add(sleeve);

    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
    );
    lid.position.y = 0.31;
    g.add(lid);
  } else {
    // Briefcase Document / Shield Bonus
    const folder = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.58, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.4,
        roughness: 0.3,
        metalness: 0.2,
      })
    );
    g.add(folder);
    const label = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    label.position.y = 0.1;
    g.add(label);
  }

  return g;
}
