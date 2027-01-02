import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export interface CustomGltfCharacter {
  heroId: string;
  fileName: string;
  root: THREE.Group;
  animations: THREE.AnimationClip[];
  url: string;
}

const customRegistry = new Map<string, CustomGltfCharacter>();
const listeners = new Set<() => void>();

export function subscribeCustomModels(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function notify(): void {
  for (const cb of listeners) cb();
}

export function getCustomModelMeta(heroId: string): { fileName: string; clipCount: number } | null {
  const entry = customRegistry.get(heroId);
  if (!entry) return null;
  return { fileName: entry.fileName, clipCount: entry.animations.length };
}

export function clearCustomModel(heroId: string): void {
  const existing = customRegistry.get(heroId);
  if (!existing) return;
  URL.revokeObjectURL(existing.url);
  customRegistry.delete(heroId);
  notify();
}

/**
 * Loads a user-supplied, properly licensed .glb / .gltf humanoid character file
 * and auto-normalizes height to ~1.88m grounded at Y = 0 with PBR shadow casting.
 */
export async function importCustomHeroGltf(heroId: string, file: File): Promise<{ fileName: string; clipCount: number }> {
  const url = URL.createObjectURL(file);
  const loader = new GLTFLoader();
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const root = new THREE.Group();
        const model = gltf.scene;

        model.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) {
              const std = m as THREE.MeshStandardMaterial;
              if (std && 'envMapIntensity' in std) {
                std.envMapIntensity = 0.9;
              }
            }
          }
        });

        // Normalize bounding box to realistic 1.88m human height grounded at y=0
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const targetHeight = 1.88;
        const scale = size.y > 0.05 ? targetHeight / size.y : 1;
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        root.add(model);

        const prev = customRegistry.get(heroId);
        if (prev) URL.revokeObjectURL(prev.url);

        customRegistry.set(heroId, {
          heroId,
          fileName: file.name,
          root,
          animations: gltf.animations ?? [],
          url,
        });
        notify();
        resolve({ fileName: file.name, clipCount: (gltf.animations ?? []).length });
      },
      undefined,
      (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      },
    );
  });
}

export interface BoundGltfInstance {
  group: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  actions: Record<string, THREE.AnimationAction>;
  activeAction: string;
}

/**
 * Clones a loaded custom GLB character if available and binds common shooter animation clip names
 * (idle, walk, run, sprint, crouch, jump, shoot, reload, death).
 */
export function instantiateCustomHeroGltf(heroId: string): BoundGltfInstance | null {
  const entry = customRegistry.get(heroId);
  if (!entry) return null;
  const group = entry.root.clone(true);
  const mixer = entry.animations.length > 0 ? new THREE.AnimationMixer(group) : null;
  const actions: Record<string, THREE.AnimationAction> = {};

  if (mixer) {
    for (const clip of entry.animations) {
      const name = clip.name.toLowerCase();
      const action = mixer.clipAction(clip);
      if (name.includes('death') || name.includes('die')) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        actions.death = action;
      } else if (name.includes('sprint')) actions.sprint = action;
      else if (name.includes('run')) actions.run = action;
      else if (name.includes('walk')) actions.walk = action;
      else if (name.includes('crouch')) actions.crouch = action;
      else if (name.includes('jump')) actions.jump = action;
      else if (name.includes('shoot') || name.includes('fire') || name.includes('attack')) actions.shoot = action;
      else if (name.includes('reload')) actions.reload = action;
      else if (name.includes('idle') || !actions.idle) actions.idle = action;
    }
    const startKey = actions.idle ? 'idle' : Object.keys(actions)[0];
    if (startKey) actions[startKey].play();
    return { group, mixer, actions, activeAction: startKey ?? '' };
  }
  return { group, mixer: null, actions, activeAction: '' };
}
