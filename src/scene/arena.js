import * as THREE from "three";
import { CreatureMesh } from "./creature.js";

// Owns the Three.js renderer, scene, lights, camera (gentle auto-orbit),
// and the two creature meshes. No combat logic here.

export class Arena {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c1024);
    this.scene.fog = new THREE.Fog(0x0c1024, 12, 30);

    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    this.camLookAt = new THREE.Vector3(0, 0.5, 0);

    // Lights.
    this.scene.add(new THREE.HemisphereLight(0x88aaff, 0x223044, 0.8));
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(5, 10, 6);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    this.scene.add(dir);

    // Arena disc.
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(7, 7, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x1b2547, roughness: 0.9 })
    );
    disc.position.y = -1.2;
    disc.receiveShadow = true;
    this.scene.add(disc);

    this.player = null;
    this.enemy = null;
    this.t = 0;
    this._resize();
    window.addEventListener("resize", () => this._resize());
  }

  spawn(playerDef, enemyDef) {
    if (this.player) this.scene.remove(this.player.group);
    if (this.enemy) this.scene.remove(this.enemy.group);
    this.player = new CreatureMesh(this.scene, {
      color: playerDef.color, position: new THREE.Vector3(-3, 0, 1.5), facing: 1
    });
    this.enemy = new CreatureMesh(this.scene, {
      color: enemyDef.color, position: new THREE.Vector3(3, 0, -1.5), facing: -1
    });
  }

  // Map a combat event onto scene feedback.
  onEvent(ev, playerId) {
    if (ev.type !== "hit") return;
    const mesh = ev.target === playerId ? this.player : this.enemy;
    mesh?.hit();
  }

  _resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    this.t += dt;
    // Gentle auto-orbit so the scene reads as 3D without manual controls.
    const r = 9, a = Math.sin(this.t * 0.15) * 0.4;
    this.camera.position.set(Math.sin(a) * r, 4.5, Math.cos(a) * r);
    this.camera.lookAt(this.camLookAt);
    this.player?.update(dt, this.t);
    this.enemy?.update(dt, this.t);
    this.renderer.render(this.scene, this.camera);
  }
}
