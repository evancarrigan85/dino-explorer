// The living 3D scene of a site (unlisted, #/site/<id>/3d; Evan, 1 Dec 2026: “no 3d models for now”): a piece of its own, so that a site's painting does not bring a 3D engine with it.
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitImpl } from 'three-stdlib';
import { makeLand, type Land } from './land';
import { hashString } from './rng';
import { clock, LIGHT } from './shared';
import { Terrain } from './Terrain';
import { Water } from './Water';
import { Sky } from './Sky';
import { Plants } from './Plants';
import { Animals, placeAnimals, type AnimalStyle } from './Animals';
import { Logs } from './Logs';
import { Look } from './Look';
import type { Site } from '../types';
import type { Units } from '../size';

const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHONE = typeof window !== 'undefined' && window.innerWidth < 768;
type View = { pos: THREE.Vector3; target: THREE.Vector3 };
// The scenes are seen from the sky (Evan, 25 Nov: "stay with the sky view … the ground level ones are bad"): an
// overview of the whole place, and the reader can turn, tilt and zoom within the sky but never come down to the ground.
const OVERVIEW: View = PHONE
  ? { pos: new THREE.Vector3(30, 175, 95), target: new THREE.Vector3(-5, 0, -35) }
  : { pos: new THREE.Vector3(75, 100, 125), target: new THREE.Vector3(0, 0, -28) };
const SKY = { minDistance: 45, maxDistance: 420, minPolar: Math.PI * 0.12, maxPolar: Math.PI * 0.36, clearance: 20 };

/** Runs the scene's clock (still for reduced motion), keeps the camera in the sky, and glides between views. */
function Director({ land, goal, onArrive, controls }: { land: Land; goal: { pos: THREE.Vector3; target: THREE.Vector3 } | null; onArrive: () => void; controls: React.RefObject<OrbitImpl | null> }) {
  const { camera } = useThree(), still = useMemo(reduceMotion, []);
  // for the checks (app/scripts/check.cjs): how high the camera is above the ground under it
  useEffect(() => { (window as unknown as { __sky: () => number }).__sky = () => camera.position.y - land.height(camera.position.x, camera.position.z); }, [camera, land]);
  useFrame((_, dt) => {
    if (!still) clock.value += Math.min(dt, 0.1);
    const c = controls.current;
    if (goal && c) {
      const k = still ? 1 : 1 - Math.pow(0.04, Math.min(dt, 0.1));
      camera.position.lerp(goal.pos, k); c.target.lerp(goal.target, k);
      if (camera.position.distanceTo(goal.pos) < 0.3) onArrive();
    }
    const floor = land.height(camera.position.x, camera.position.z) + SKY.clearance;
    if (camera.position.y < floor) camera.position.y = floor;
    c?.update();
  });
  return null;
}

/** what the page around it may ask of it: fly to an animal, or back to the whole place */
export interface WorldApi { focus: (name: string) => void; overview: () => void }
export function World({ site, phone, selected, onSelect, labels, units, style, api }: { site: Site; phone: boolean; selected: string | null; onSelect: (name: string | null) => void; labels: boolean; units: Units; style: AnimalStyle; api: RefObject<WorldApi | null> }) {
  const seed = useMemo(() => hashString(site.id), [site.id]);
  const land = useMemo(() => makeLand(seed), [seed]);
  const placed = useMemo(() => placeAnimals(site, land), [site, land]);
  // the fly-in: from high above and further out, down to the overview
  const start = useMemo(() => OVERVIEW.target.clone().add(OVERVIEW.pos.clone().sub(OVERVIEW.target).multiplyScalar(1.9)), []);
  const [goal, setGoal] = useState<View | null>(null), controls = useRef<OrbitImpl | null>(null);
  /** fly to an animal: still from the sky, keeping the direction the reader is looking from, closer in */
  const focus = (name: string) => {
    const p = placed.find(x => x.c.name === name), c = controls.current; if (!p || !c) return;
    const t = p.pos.clone().setY(Math.max(p.pos.y, 0) + (p.c.zone === 'air' ? 0 : p.h * 0.4));
    const from = c.object.position.clone().sub(c.target); from.y = 0; if (from.lengthSq() < 1) from.set(0, 0, 1); from.normalize();
    const dist = Math.min(110, Math.max(SKY.minDistance + 5, p.w * 5)), tilt = Math.PI * 0.27;
    const pos = t.clone().add(from.multiplyScalar(dist * Math.sin(tilt))).add(new THREE.Vector3(0, dist * Math.cos(tilt), 0));
    setGoal({ pos, target: t });
  };
  useEffect(() => { let id = 0; const up = () => { if (controls.current) api.current = { focus, overview: () => setGoal(OVERVIEW) }; else id = requestAnimationFrame(up); }; up(); return () => { cancelAnimationFrame(id); api.current = null; }; }, [placed]);
  return <Canvas shadows={phone ? false : 'percentage'} dpr={phone ? [1, 1.6] : [1, 2]} gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ position: reduceMotion() ? OVERVIEW.pos.toArray() : start.toArray(), fov: phone ? 55 : 45, near: 0.5, far: 2500 }}
      onPointerMissed={() => onSelect(null)}
      onCreated={({ gl, scene, camera }) => { (window as unknown as { __three?: unknown }).__three = { gl, scene, camera };   // for app/scripts (scene-regions.cjs)
        gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; scene.fog = new THREE.Fog(LIGHT.haze, LIGHT.fogNear, LIGHT.fogFar); }}>
      <Sky />
      <hemisphereLight args={['#dfe6ec', '#b39a72', 0.9]} />
      <directionalLight position={LIGHT.sunDir.clone().multiplyScalar(300).toArray()} color={LIGHT.sunColor} intensity={2.4} castShadow={!phone}
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-160} shadow-camera-right={160} shadow-camera-top={160} shadow-camera-bottom={-160} shadow-camera-far={900} shadow-bias={-0.0004} />
      <Terrain land={land} seed={seed} phone={phone} ground={site.ground ? site.ground.f : null} />
      <Water land={land} phone={phone} />
      <Plants land={land} seed={seed} phone={phone} sprites={site.plantSprites} />
      <Logs land={land} seed={seed} phone={phone} />
      <Look phone={phone} />
      <Suspense fallback={null}><Animals site={site} land={land} selected={selected} onSelect={onSelect} labels={labels} phone={phone} units={units} style={style} /></Suspense>
      <OrbitControls ref={controls as never} makeDefault enableDamping dampingFactor={0.08} minDistance={SKY.minDistance} maxDistance={SKY.maxDistance}
        minPolarAngle={SKY.minPolar} maxPolarAngle={SKY.maxPolar} screenSpacePanning={false}
        target={OVERVIEW.target.toArray()} onStart={() => setGoal(null)} />
      <Director land={land} goal={goal} onArrive={() => setGoal(null)} controls={controls} />
    </Canvas>;
}
