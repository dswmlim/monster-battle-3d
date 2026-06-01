import * as THREE from "three";

// Procedural "blob" creature: icosahedron body + two eyes.
// Exposes idle bob, hit flash, and shake — all engine-agnostic to combat.

export class CreatureMesh {
  constructor(scene, { color, position, facing = 1 }) {
    this.group = new THREE.Group();
    this.group.position.copy(position);
    this.basePos = position.clone();

    const bodyGeo = new THREE.IcosahedronGeometry(1, 1);
    this.bodyMat = new THREE.MeshStandardMaterial({
      color, roughness: 0.5, metalness: 0.1, flatShading: true, emissive: 0x000000
    });
    this.body = new THREE.Mesh(bodyGeo, this.bodyMat);
    this.body.castShadow = true;
    this.group.add(this.body);

    // Eyes.
    const eyeGeo = new THREE.SphereGeometry(0.16, 12, 12);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
    for (const dx of [-0.35, 0.35]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(dx, 0.25, 0.85 * facing);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), pupilMat);
      pupil.position.set(dx, 0.25, 0.98 * facing);
      this.group.add(eye, pupil);
    }

    this.phase = Math.random() * Math.PI * 2;
    this.shakeTime = 0;
    this.flashTime = 0;
    scene.add(this.group);
  }

  hit() { this.shakeTime = 0.35; this.flashTime = 0.35; }

  update(dt, t) {
    // Idle bob.
    const bob = Math.sin(t * 2 + this.phase) * 0.12;
    this.group.position.set(this.basePos.x, this.basePos.y + bob, this.basePos.z);

    // Shake on hit.
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      this.group.position.x += (Math.random() - 0.5) * 0.25;
      this.group.position.z += (Math.random() - 0.5) * 0.25;
    }
    // Emissive flash on hit.
    if (this.flashTime > 0) {
      this.flashTime -= dt;
      const k = Math.max(0, this.flashTime / 0.35);
      this.bodyMat.emissive.setRGB(k, k * 0.2, k * 0.2);
    } else {
      this.bodyMat.emissive.setRGB(0, 0, 0);
    }
  }
}
