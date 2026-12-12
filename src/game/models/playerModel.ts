import * as THREE from 'three';
import { GameTextureSet } from '../textures';

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  briefcase: THREE.Group;
  coffeeCup: THREE.Group;
  steamPuffs: THREE.Mesh[];
  shieldRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  updateAnimation: (
    dt: number,
    runTime: number,
    speedRatio: number,
    isJumping: boolean,
    jumpMode: 'none' | 'low' | 'high',
    isDucking: boolean,
    leanAmount: number,
    forwardSurge: number,
    isCrashed: boolean,
    shieldActive: boolean
  ) => void;
}

export function createPlayerRig(textures: GameTextureSet): PlayerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Materials with clear roughness/metalness contrast
  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.72,
    metalness: 0.05,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.5,
    metalness: 0.0,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xe0ac88,
    roughness: 0.58,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    roughness: 0.22,
    metalness: 0.25,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.42,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.2,
    metalness: 0.88,
  });
  const cupMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0.0,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.78,
    metalness: 0.0,
  });
  const lidMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.35,
    metalness: 0.1,
  });

  // 1. Contact shadow grounded at y = 0.02
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // 2. Legs (pivoted at hip y = 0.76)
  const makeLeg = (xPos: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xPos, 0.76, 0);

    const upperLeg = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.42, 0.21), suitMat);
    upperLeg.position.y = -0.21;
    upperLeg.castShadow = true;
    legPivot.add(upperLeg);

    const lowerLeg = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.3, 0.19), suitMat);
    lowerLeg.position.y = -0.53;
    lowerLeg.castShadow = true;
    legPivot.add(lowerLeg);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.3), shoeMat);
    shoe.position.set(0, -0.71, -0.04);
    shoe.castShadow = true;
    legPivot.add(shoe);

    bodyPivot.add(legPivot);
    return legPivot;
  };

  const leftLegPivot = makeLeg(-0.13);
  const rightLegPivot = makeLeg(0.13);

  // 3. Torso (Suit Jacket + White Shirt Collar + Black Tie)
  const torso = new THREE.Group();
  torso.position.set(0, 0.76, 0);
  bodyPivot.add(torso);

  const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.28), suitMat);
  jacket.position.y = 0.32;
  jacket.castShadow = true;
  torso.add(jacket);

  // White dress shirt front V-panel (facing -Z)
  const shirtFront = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.03), shirtMat);
  shirtFront.position.set(0, 0.41, -0.14);
  torso.add(shirtFront);

  // Black necktie
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.035), tieMat);
  tie.position.set(0, 0.38, -0.155);
  torso.add(tie);

  // Jacket pocket square accent
  const pocketTrim = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.02), shirtMat);
  pocketTrim.position.set(0.14, 0.46, -0.145);
  torso.add(pocketTrim);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 12), skinMat);
  neck.position.y = 0.68;
  torso.add(neck);

  // 4. Head with Unaltered Photo Face on -Z front
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.66, 0);
  bodyPivot.add(headGroup);

  const headBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.4), skinMat);
  headBase.castShadow = true;
  headGroup.add(headBase);

  // Unaltered photo face texture plane on front (-Z)
  const faceMat = new THREE.MeshStandardMaterial({
    map: textures.faceTexture,
    roughness: 0.55,
    metalness: 0.0,
  });
  const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.46), faceMat);
  facePlane.position.set(0, 0, -0.203);
  facePlane.rotation.y = Math.PI;
  headGroup.add(facePlane);

  // Ears
  const earGeo = new THREE.BoxGeometry(0.05, 0.13, 0.08);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.225, -0.02, 0.01);
  headGroup.add(leftEar);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.225, -0.02, 0.01);
  headGroup.add(rightEar);

  // Hair cap (top, back, sides, and messy bangs matching photo)
  const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.44), hairMat);
  hairTop.position.set(0, 0.22, 0.01);
  hairTop.castShadow = true;
  headGroup.add(hairTop);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.12), hairMat);
  hairBack.position.set(0, 0.05, 0.18);
  headGroup.add(hairBack);

  const hairSideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.28), hairMat);
  hairSideL.position.set(-0.21, 0.1, 0.06);
  headGroup.add(hairSideL);

  const hairSideR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.28), hairMat);
  hairSideR.position.set(0.21, 0.1, 0.06);
  headGroup.add(hairSideR);

  // 5. RIGHT ARM (+X): Holds Tas Kerja (Briefcase)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.32, 1.36, 0);
  bodyPivot.add(rightArmPivot);

  const rightSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.15), suitMat);
  rightSleeve.position.y = -0.22;
  rightSleeve.castShadow = true;
  rightArmPivot.add(rightSleeve);

  const rightHand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.11), skinMat);
  rightHand.position.y = -0.49;
  rightArmPivot.add(rightHand);

  // Briefcase in Right Hand
  const briefcase = new THREE.Group();
  briefcase.position.set(0.06, -0.62, -0.02);
  rightArmPivot.add(briefcase);

  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.46), leatherMat);
  caseBody.castShadow = true;
  briefcase.add(caseBody);

  const caseHandle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 8, 16, Math.PI), brassMat);
  caseHandle.position.set(0, 0.17, 0);
  caseHandle.rotation.y = Math.PI / 2;
  briefcase.add(caseHandle);

  const clasp1 = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.045, 0.05), brassMat);
  clasp1.position.set(0, 0.08, -0.11);
  briefcase.add(clasp1);

  const clasp2 = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.045, 0.05), brassMat);
  clasp2.position.set(0, 0.08, 0.11);
  briefcase.add(clasp2);

  // 6. LEFT ARM (-X): Holds Gelas Kopi (Coffee Cup)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.32, 1.36, 0);
  bodyPivot.add(leftArmPivot);

  const leftSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.15), suitMat);
  leftSleeve.position.y = -0.2;
  leftSleeve.castShadow = true;
  leftArmPivot.add(leftSleeve);

  const leftHand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.11), skinMat);
  leftHand.position.set(0, -0.44, -0.1);
  leftArmPivot.add(leftHand);

  // Coffee Cup in Left Hand (held slightly forward so player keeps coffee upright!)
  const coffeeCup = new THREE.Group();
  coffeeCup.position.set(-0.02, -0.4, -0.22);
  leftArmPivot.add(coffeeCup);

  const cupBody = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.054, 0.18, 14), cupMat);
  cupBody.castShadow = true;
  coffeeCup.add(cupBody);

  const cupSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.069, 0.061, 0.075, 14), sleeveMat);
  cupSleeve.position.y = -0.01;
  coffeeCup.add(cupSleeve);

  const cupLid = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.077, 0.028, 14), lidMat);
  cupLid.position.y = 0.102;
  coffeeCup.add(cupLid);

  // Rising coffee steam puffs
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.6,
  });
  const steamPuffs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), steamMat);
    puff.position.set(0, 0.16 + i * 0.08, 0);
    coffeeCup.add(puff);
    steamPuffs.push(puff);
  }

  // Shield Ring (Helm Ojol / Kopi Shield)
  const shieldRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.04, 12, 32),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.6,
      transparent: true,
      opacity: 0.75,
    })
  );
  shieldRing.rotation.x = Math.PI / 2;
  shieldRing.position.y = 0.95;
  shieldRing.visible = false;
  root.add(shieldRing);

  const updateAnimation: PlayerRig['updateAnimation'] = (
    dt,
    runTime,
    speedRatio,
    isJumping,
    jumpMode,
    isDucking,
    leanAmount,
    forwardSurge,
    isCrashed,
    shieldActive
  ) => {
    const strideFreq = 11.5 * Math.max(0.75, speedRatio);
    const phase = runTime * strideFreq;

    // Steam animation on left-hand coffee
    for (let i = 0; i < steamPuffs.length; i++) {
      const t = ((runTime * 1.4 + i * 0.33) % 1);
      steamPuffs[i].position.y = 0.14 + t * 0.24;
      steamPuffs[i].position.x = Math.sin(runTime * 4 + i * 2) * 0.025;
      steamPuffs[i].scale.setScalar(0.6 + t * 0.9);
    }

    // Shield visibility
    shieldRing.visible = shieldActive;
    if (shieldActive) {
      shieldRing.rotation.z += dt * 3.5;
      shieldRing.position.y = 0.95 + Math.sin(runTime * 5) * 0.08;
    }

    if (isCrashed) {
      // Slapstick Pepsiman-style tumble sit
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, -0.35, 10, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, -0.55, 10, dt);
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, 0.28, 10, dt);
      headGroup.rotation.y = Math.sin(runTime * 14) * 0.35;
      leftArmPivot.rotation.x = -1.1;
      rightArmPivot.rotation.x = 0.5;
      leftLegPivot.rotation.x = 0.95;
      rightLegPivot.rotation.x = 0.75;
      return;
    }

    headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, -leanAmount * 0.25, 12, dt);

    if (isDucking) {
      // Smooth crouch/slide under spanduk
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, -0.55, 16, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.75, 16, dt);
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, -leanAmount * 0.25, 14, dt);
      leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, -0.9, 16, dt);
      rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -0.3, 16, dt);
      leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, 0.35, 14, dt);
      rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, -0.55, 14, dt);
      return;
    }

    bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, 0, 14, dt);

    if (isJumping) {
      if (jumpMode === 'high') {
        // Dramatic high-jump tuck + raised briefcase!
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.22, 12, dt);
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0.85, 14, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -0.45, 14, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, 1.35, 14, dt);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, 0.85, 14, dt);
      } else {
        // Crisp low hop
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.14, 12, dt);
        leftLegPivot.rotation.x = THREE.MathUtils.damp(leftLegPivot.rotation.x, 0.45, 14, dt);
        rightLegPivot.rotation.x = THREE.MathUtils.damp(rightLegPivot.rotation.x, -0.35, 14, dt);
        rightArmPivot.rotation.x = THREE.MathUtils.damp(rightArmPivot.rotation.x, 0.65, 14, dt);
        leftArmPivot.rotation.x = THREE.MathUtils.damp(leftArmPivot.rotation.x, 0.55, 14, dt);
      }
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, -leanAmount * 0.35, 12, dt);
      return;
    }

    // Standard running cycle
    const legSwing = Math.sin(phase) * 0.85;
    leftLegPivot.rotation.x = legSwing;
    rightLegPivot.rotation.x = -legSwing;

    // Right hand swings briefcase energetically; left hand keeps coffee relatively steady!
    rightArmPivot.rotation.x = -legSwing * 0.72;
    leftArmPivot.rotation.x = 0.52 + Math.sin(phase) * 0.15;
    coffeeCup.rotation.x = -leftArmPivot.rotation.x * 0.7; // keep coffee upright!

    // Forward/backward body pitch & lateral turn banking
    const targetPitch = 0.16 + forwardSurge * 0.16;
    bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, targetPitch, 12, dt);
    bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, -leanAmount * 0.38, 12, dt);
    bodyPivot.position.y = Math.abs(Math.sin(phase)) * 0.08;
  };

  return {
    root,
    bodyPivot,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    briefcase,
    coffeeCup,
    steamPuffs,
    shieldRing,
    contactShadow,
    updateAnimation,
  };
}
