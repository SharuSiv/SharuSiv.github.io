import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import Laptop from './Laptop';
import NissanKicks, { KICKS_WHEEL_RADIUS } from './NissanKicks';
import { tourStops } from '../constants/tour';

// ---------------------------------------------------------------------------
// Road: a rounded rectangle around the laptop
// ---------------------------------------------------------------------------
const ROAD = { halfX: 8.6, halfZ: 6.6, radius: 3.2, width: 1.5 };

function buildRoadCurve() {
  const { halfX: a, halfZ: b, radius: r } = ROAD;
  const pts = [];
  const seg = 14;
  // Start at front centre (0, b) heading +X, counter-clockwise seen from above.
  pts.push(new THREE.Vector3(0, 0, b));
  const corner = (cx, cz, start) => {
    for (let i = 0; i <= seg; i++) {
      const ang = start - (i / seg) * (Math.PI / 2);
      pts.push(new THREE.Vector3(cx + Math.cos(ang) * r, 0, cz + Math.sin(ang) * r));
    }
  };
  corner(a - r, b - r, Math.PI / 2); // front-right
  pts.push(new THREE.Vector3(a, 0, 0));
  corner(a - r, -(b - r), 0); // back-right
  pts.push(new THREE.Vector3(0, 0, -b));
  corner(-(a - r), -(b - r), -Math.PI / 2); // back-left
  pts.push(new THREE.Vector3(-a, 0, 0));
  corner(-(a - r), b - r, -Math.PI); // front-left
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}

export const roadCurve = buildRoadCurve();

// Where each stop sits along the loop (0..1).
export const stopU = tourStops.map((s) => s.at);

const wrap = (u) => ((u % 1) + 1) % 1;

function ribbonGeometry(curve, width, offset = 0, samples = 400, y = 0) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const n = new THREE.Vector3();
  const length = curve.getLength();
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    curve.getPointAt(u % 1, p);
    curve.getTangentAt(u % 1, t);
    n.set(-t.z, 0, t.x).normalize(); // points outward (away from the laptop)
    const c = p.clone().addScaledVector(n, offset);
    const l = c.clone().addScaledVector(n, -width / 2);
    const r = c.clone().addScaledVector(n, width / 2);
    positions.push(l.x, y, l.z, r.x, y, r.z);
    uvs.push(0, u * length, 1, u * length);
    if (i < samples) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function dashTexture() {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 8, 30);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1.4);
  return tex;
}

const Road = ({ activeIndex }) => {
  const geo = useMemo(
    () => ({
      road: ribbonGeometry(roadCurve, ROAD.width, 0, 400, 0.004),
      edgeIn: ribbonGeometry(roadCurve, 0.035, -ROAD.width / 2 + 0.07, 400, 0.007),
      edgeOut: ribbonGeometry(roadCurve, 0.035, ROAD.width / 2 - 0.07, 400, 0.007),
      dash: ribbonGeometry(roadCurve, 0.05, 0, 400, 0.008),
    }),
    []
  );
  const dash = useMemo(dashTexture, []);
  return (
    <group>
      <mesh geometry={geo.road} receiveShadow>
        <meshStandardMaterial color="#1d2026" roughness={0.92} />
      </mesh>
      <mesh geometry={geo.edgeIn}>
        <meshBasicMaterial color="#545b68" />
      </mesh>
      <mesh geometry={geo.edgeOut}>
        <meshBasicMaterial color="#545b68" />
      </mesh>
      <mesh geometry={geo.dash}>
        <meshBasicMaterial map={dash} alphaMap={dash} transparent color="#c9ccd3" depthWrite={false} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Stations: a pad + holographic panel that rises when the car arrives
// ---------------------------------------------------------------------------
function panelTexture(stop, index) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 400;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 400);
  g.addColorStop(0, 'rgba(255,122,47,0.30)');
  g.addColorStop(1, 'rgba(255,122,47,0.04)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(4, 4, 632, 392, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,170,120,0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,190,0.9)';
  ctx.font = '600 30px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`0${index + 1}`, 44, 76);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 84px "Manrope", "Inter", system-ui, sans-serif';
  ctx.fillText(stop.label, 40, 190);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 3; i++) {
    ctx.fillRect(44, 240 + i * 36, 420 - i * 110, 12);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const Station = ({ stop, index, active }) => {
  const group = useRef();
  const panel = useRef();
  const beam = useRef();
  const pad = useRef();
  const reveal = useRef(0);
  const tex = useMemo(() => panelTexture(stop, index), [stop, index]);

  const { position, rotationY } = useMemo(() => {
    const p = roadCurve.getPointAt(stopU[index]);
    const t = roadCurve.getTangentAt(stopU[index]);
    const outward = new THREE.Vector3(-t.z, 0, t.x).normalize();
    // Place the station on the inside of the road, facing outward.
    const pos = p.clone().addScaledVector(outward, -(ROAD.width / 2 + 0.9));
    // Shift ahead of the car so it sits beside it on screen, clear of the info card.
    pos.addScaledVector(t, 2.4);
    return { position: pos, rotationY: Math.atan2(outward.x, outward.z) };
  }, [index]);

  useFrame((state, delta) => {
    reveal.current = THREE.MathUtils.damp(reveal.current, active ? 1 : 0, 4, delta);
    const r = reveal.current;
    const time = state.clock.elapsedTime;
    if (panel.current) {
      panel.current.scale.set(1, Math.max(r, 0.001), 1);
      panel.current.position.y = 1.15 + Math.sin(time * 1.5) * 0.04 * r;
      panel.current.material.opacity = r;
    }
    if (beam.current) beam.current.material.opacity = 0.18 * r;
    if (pad.current) pad.current.material.emissiveIntensity = 0.3 + r * 2.2 + Math.sin(time * 3) * 0.2 * r;
  });

  const isWelcome = stop.id === 'welcome';

  return (
    <group ref={group} position={position} rotation={[0, rotationY, 0]}>
      <mesh ref={pad} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34, 0.46, 48]} />
        <meshStandardMaterial color="#3a1c0c" emissive="#ff7a2f" emissiveIntensity={0.3} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.3, 48]} />
        <meshStandardMaterial color="#16181d" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh ref={beam} position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.3, 0.42, 1.2, 32, 1, true]} />
        <meshBasicMaterial
          color="#ff7a2f"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      {!isWelcome && (
        <mesh ref={panel} position={[0, 1.15, 0]}>
          <planeGeometry args={[1.6, 1.0]} />
          <meshBasicMaterial
            map={tex}
            transparent
            opacity={0}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Desk props
// ---------------------------------------------------------------------------
const Mug = (props) => (
  <group {...props}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <cylinderGeometry args={[0.45, 0.4, 0.9, 32]} />
      <meshStandardMaterial color="#e9e6e1" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.86, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.4, 32]} />
      <meshStandardMaterial color="#3b2416" roughness={0.2} />
    </mesh>
    <mesh position={[0.48, 0.48, 0]} castShadow>
      <torusGeometry args={[0.2, 0.06, 12, 24]} />
      <meshStandardMaterial color="#e9e6e1" roughness={0.35} />
    </mesh>
  </group>
);

const Plant = (props) => (
  <group {...props}>
    <mesh position={[0, 0.4, 0]} castShadow>
      <cylinderGeometry args={[0.55, 0.42, 0.8, 24]} />
      <meshStandardMaterial color="#2b2f36" roughness={0.6} />
    </mesh>
    {[
      [0, 1.25, 0, 0.55],
      [0.35, 1.0, 0.2, 0.42],
      [-0.3, 1.05, -0.15, 0.45],
      [0.1, 1.6, -0.2, 0.38],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} castShadow>
        <icosahedronGeometry args={[r, 0]} />
        <meshStandardMaterial color={i % 2 ? '#3f6b47' : '#4d7d55'} roughness={0.8} flatShading />
      </mesh>
    ))}
  </group>
);

const Notebook = (props) => (
  <group {...props}>
    <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.2, 0.16, 3]} />
      <meshStandardMaterial color="#232833" roughness={0.7} />
    </mesh>
    <mesh position={[0.3, 0.2, 0.2]} rotation={[0, 0.4, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.05, 0.05, 2.2, 12]} />
      <meshStandardMaterial color="#c9ced6" metalness={0.9} roughness={0.2} />
    </mesh>
  </group>
);

const Desk = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[120, 120]} />
      <meshStandardMaterial color="#14161b" roughness={0.85} metalness={0.05} />
    </mesh>
    <Mug position={[11.5, 0, -6]} />
    <Plant position={[-12, 0, -7]} />
    <Notebook position={[-12, 0, 5]} rotation={[0, 0.3, 0]} />
  </group>
);

// ---------------------------------------------------------------------------
// Car controller: tweens progress along the loop and animates the car
// ---------------------------------------------------------------------------
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Manual driving (holding an arrow): speeds in laps per second.
const MANUAL_MAX_SPEED = 0.065;
const MANUAL_ACCEL = 0.12;
const MANUAL_BRAKE = 0.45;

const CarAndCamera = ({ target, onArrive, onPark, drive, carState, snapCamera, compact }) => {
  const firstFrame = useRef(snapCamera);
  const car = useRef();
  const carGroup = useRef();
  const { camera, pointer } = useThree();

  const anim = useRef({
    progress: target.progress,
    from: target.progress,
    to: target.progress,
    start: 0,
    duration: 0,
    moving: false,
    arrivedIndex: target.index,
    wheelSpin: 0,
    steer: 0,
    manual: false,
    vel: 0,
  });
  const camPos = useRef(new THREE.Vector3(0, 9, 22));
  const camLook = useRef(new THREE.Vector3(0, 1, 0));
  const tmp = useMemo(
    () => ({
      p: new THREE.Vector3(),
      t: new THREE.Vector3(),
      t2: new THREE.Vector3(),
      out: new THREE.Vector3(),
      desiredPos: new THREE.Vector3(),
      desiredLook: new THREE.Vector3(),
    }),
    []
  );

  useEffect(() => {
    const a = anim.current;
    if (!target.tween) {
      // Parked by manual driving: just record where we are.
      a.to = a.progress;
      return;
    }
    if (Math.abs(target.progress - a.to) < 1e-6 && !a.manual) return;
    a.manual = false;
    a.vel = 0;
    a.from = a.progress;
    a.to = target.progress;
    a.start = performance.now() / 1000;
    const dist = Math.abs(a.to - a.from);
    a.duration = 1.4 + dist * 5.5;
    a.moving = true;
  }, [target]);

  useFrame((state, delta) => {
    const a = anim.current;
    const now = performance.now() / 1000;
    const prev = a.progress;

    if (a.moving) {
      const k = Math.min((now - a.start) / a.duration, 1);
      a.progress = a.from + (a.to - a.from) * ease(k);
      if (k >= 1) {
        a.moving = false;
        a.progress = a.to;
        onArrive(target.index);
      }
    }

    // Hold-to-drive: accelerate while an arrow is held, brake when released.
    const dir = drive.current;
    if (dir !== 0) {
      a.moving = false;
      a.manual = true;
    }
    if (a.manual) {
      const targetVel = dir * MANUAL_MAX_SPEED;
      const rate = dir !== 0 && Math.sign(a.vel) !== -dir ? MANUAL_ACCEL : MANUAL_BRAKE;
      const dv = targetVel - a.vel;
      const step = rate * delta;
      a.vel += Math.abs(dv) <= step ? dv : Math.sign(dv) * step;
      a.progress += a.vel * delta;
      if (dir === 0 && a.vel === 0) {
        a.manual = false;
        a.to = a.progress;
        onPark(a.progress);
      }
    }
    carState.current.progress = a.progress;
    const driving = a.moving || a.manual;

    const u = wrap(a.progress);
    const { p, t, t2, out } = tmp;
    roadCurve.getPointAt(u, p);
    roadCurve.getTangentAt(u, t);
    roadCurve.getTangentAt(wrap(u + 0.012), t2);
    out.set(-t.z, 0, t.x).normalize();

    const g = carGroup.current;
    // Drive in the right-hand lane.
    g.position.copy(p).addScaledVector(out, ROAD.width * 0.22);
    g.rotation.y = Math.atan2(t.x, t.z);

    // Wheels
    const moved = (a.progress - prev) * roadCurve.getLength();
    a.wheelSpin += moved / KICKS_WHEEL_RADIUS;
    const parts = car.current;
    if (parts) {
      parts.wheels.forEach((w) => w && (w.rotation.x = a.wheelSpin));
      const turn = Math.atan2(t.x * t2.z - t.z * t2.x, t.x * t2.x + t.z * t2.z);
      const steerTarget = THREE.MathUtils.clamp(-turn * 9, -0.5, 0.5) * (driving ? 1 : 0);
      a.steer = THREE.MathUtils.damp(a.steer, steerTarget, 6, delta);
      parts.frontPivots.forEach((fp) => fp && (fp.rotation.y = a.steer));

      // Body pitch/roll from acceleration, plus a tiny idle shake.
      const speed = delta > 0 ? moved / delta : 0;
      const idle = Math.sin(state.clock.elapsedTime * 38) * 0.0012;
      parts.body.rotation.x = THREE.MathUtils.damp(parts.body.rotation.x, -speed * 0.0025, 4, delta);
      parts.body.rotation.z = THREE.MathUtils.damp(parts.body.rotation.z, a.steer * Math.sign(speed) * 0.06, 4, delta);
      parts.body.position.y = idle;

      const reversing = moved < -1e-4;
      const braking =
        (a.moving && now - a.start > a.duration * 0.6) || (a.manual && drive.current === 0);
      if (parts.brake) parts.brake.emissiveIntensity = braking || !driving ? 3 : 1.2;
      if (parts.reverse) parts.reverse.emissiveIntensity = reversing ? 3 : 0;
    }

    // Camera: sits outside the loop, looking past the car at the laptop.
    const atStop = tourStops[target.index];
    const isWelcome = atStop.id === 'welcome' && !driving && target.parkedAt == null;
    const dist = (isWelcome ? 9.5 : driving ? 8.5 : 7.2) * (compact ? 1.45 : 1);
    const height = isWelcome ? 5.2 : driving ? 4.6 : 3.8;
    tmp.desiredPos
      .copy(g.position)
      .addScaledVector(out, dist)
      .addScaledVector(t, isWelcome ? 0 : -2.6)
      .add({ x: 0, y: height * (compact ? 1.7 : 1), z: 0 });
    tmp.desiredPos.x += pointer.x * 0.6;
    tmp.desiredPos.y += pointer.y * 0.3;
    tmp.desiredLook
      .copy(g.position)
      .lerp({ x: 0, y: 1.6, z: 0 }, isWelcome ? 0.75 : 0.42)
      .add({ x: 0, y: 0.5, z: 0 });
    // On phones the info card covers the lower half, so frame the car higher up.
    if (compact) tmp.desiredLook.addScaledVector(out, 2.5).y -= 2.5;

    if (firstFrame.current) {
      // Returning to the tour: start the camera on the car instead of flying in.
      firstFrame.current = false;
      camPos.current.copy(tmp.desiredPos);
      camLook.current.copy(tmp.desiredLook);
    }
    const lambda = driving ? 3.2 : 1.8;
    camPos.current.x = THREE.MathUtils.damp(camPos.current.x, tmp.desiredPos.x, lambda, delta);
    camPos.current.y = THREE.MathUtils.damp(camPos.current.y, tmp.desiredPos.y, lambda, delta);
    camPos.current.z = THREE.MathUtils.damp(camPos.current.z, tmp.desiredPos.z, lambda, delta);
    camLook.current.x = THREE.MathUtils.damp(camLook.current.x, tmp.desiredLook.x, lambda, delta);
    camLook.current.y = THREE.MathUtils.damp(camLook.current.y, tmp.desiredLook.y, lambda, delta);
    camLook.current.z = THREE.MathUtils.damp(camLook.current.z, tmp.desiredLook.z, lambda, delta);
    camera.position.copy(camPos.current);
    camera.lookAt(camLook.current);
  });

  return (
    <group ref={carGroup}>
      <NissanKicks ref={car} scale={1.15} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------
const TourWorld = ({
  target,
  arrivedIndex,
  onArrive,
  onPark,
  drive,
  carState,
  snapCamera,
  compact,
}) => {
  return (
    <>
      <color attach="background" args={['#0a0b0f']} />
      <fog attach="fog" args={['#0a0b0f', 22, 48]} />

      <ambientLight intensity={0.5} />
      <hemisphereLight args={['#c8d4ff', '#1a1410', 0.6]} />
      <directionalLight
        position={[8, 16, 10]}
        intensity={2.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-10, 6, -8]} intensity={0.8} color="#ffb48a" />
      <spotLight position={[0, 18, 0]} angle={0.6} penumbra={1} intensity={60} color="#ffffff" />

      <Desk />
      <Road activeIndex={arrivedIndex} />
      <Laptop stopIndex={target.index} />
      {tourStops.map((stop, i) => (
        <Station key={stop.id} stop={stop} index={i} active={arrivedIndex === i} />
      ))}
      <CarAndCamera
        target={target}
        onArrive={onArrive}
        onPark={onPark}
        drive={drive}
        carState={carState}
        snapCamera={snapCamera}
        compact={compact}
      />
    </>
  );
};

export default TourWorld;
