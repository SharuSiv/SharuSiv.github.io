import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { tourStops } from '../constants/tour';

// Laptop dimensions (world units). The laptop sits centred on the origin.
export const LAPTOP = {
  width: 9,
  depth: 6,
  baseHeight: 0.32,
  lidThickness: 0.16,
  lidAngle: 0.28, // radians tilted back past vertical
};

const SCREEN_W = 1280;
const SCREEN_H = 800;

const COLORS = {
  comment: '#6b7385',
  plain: '#d7dbe4',
  string: '#9fd9a3',
  fn: '#ffb072',
};

const files = ['welcome.js', 'about.md', 'experience.log', 'projects/', 'contact.js'];

function drawScreen(ctx, stop, stopIndex, chars) {
  const w = SCREEN_W;
  const h = SCREEN_H;
  ctx.fillStyle = '#0d1016';
  ctx.fillRect(0, 0, w, h);

  // Title bar
  ctx.fillStyle = '#151a22';
  ctx.fillRect(0, 0, w, 56);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(32 + i * 28, 28, 9, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });
  ctx.fillStyle = '#8a93a6';
  ctx.font = '500 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('sharujan — portfolio', w / 2, 36);
  ctx.textAlign = 'left';

  // Sidebar
  ctx.fillStyle = '#11151c';
  ctx.fillRect(0, 56, 260, h - 56);
  ctx.fillStyle = '#5c6476';
  ctx.font = '600 18px "Inter", system-ui, sans-serif';
  ctx.fillText('EXPLORER', 28, 100);
  files.forEach((f, i) => {
    const y = 148 + i * 46;
    if (i === stopIndex) {
      ctx.fillStyle = 'rgba(255,122,47,0.14)';
      ctx.fillRect(0, y - 30, 260, 44);
      ctx.fillStyle = '#ff7a2f';
      ctx.fillRect(0, y - 30, 4, 44);
    }
    ctx.fillStyle = i === stopIndex ? '#f2f4f8' : '#8a93a6';
    ctx.font = '400 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(f, 32, y);
  });

  // Code with a typing effect
  ctx.font = '400 30px "JetBrains Mono", ui-monospace, monospace';
  let remaining = chars;
  let cursor = null;
  stop.screen.forEach((line, i) => {
    const y = 130 + i * 52;
    ctx.fillStyle = '#3f4656';
    ctx.fillText(String(i + 1).padStart(2, ' '), 300, y);
    if (remaining <= 0) return;
    const shown = line.t.slice(0, remaining);
    remaining -= line.t.length + 1;
    ctx.fillStyle = COLORS[line.c] || COLORS.plain;
    ctx.fillText(shown, 370, y);
    cursor = { x: 370 + ctx.measureText(shown).width + 4, y };
  });
  if (cursor && Math.floor(performance.now() / 500) % 2 === 0) {
    ctx.fillStyle = '#ff7a2f';
    ctx.fillRect(cursor.x, cursor.y - 26, 14, 32);
  }

  // Status bar
  ctx.fillStyle = '#ff7a2f';
  ctx.fillRect(0, h - 36, w, 36);
  ctx.fillStyle = '#1a0f08';
  ctx.font = '600 18px "Inter", system-ui, sans-serif';
  ctx.fillText(`STOP ${stopIndex + 1} / ${files.length}  ·  ${stop.label.toUpperCase()}`, 24, h - 12);
}

function makeLogoTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2a2e36';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(256, 256, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 96px "Manrope", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SS', 256, 262);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const Keyboard = ({ width, depth, y }) => {
  const ref = useRef();
  const keys = useMemo(() => {
    const out = [];
    const rows = [14, 14, 13, 12, 11];
    const keyW = 0.46;
    const gap = 0.08;
    rows.forEach((count, r) => {
      const rowWidth = count * keyW + (count - 1) * gap;
      for (let i = 0; i < count; i++) {
        out.push([
          -rowWidth / 2 + keyW / 2 + i * (keyW + gap),
          -depth * 0.36 + r * (keyW + gap),
          keyW,
        ]);
      }
    });
    // Space bar row
    out.push([0, -depth * 0.36 + 5 * (keyW + gap), keyW * 5]);
    return out;
  }, [depth]);

  useEffect(() => {
    const m = new THREE.Matrix4();
    keys.forEach(([x, z, w], i) => {
      m.makeScale(w / 0.46, 1, 1);
      m.setPosition(x, y + 0.025, z);
      ref.current.setMatrixAt(i, m);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [keys, y]);

  return (
    <instancedMesh ref={ref} args={[null, null, keys.length]} castShadow receiveShadow>
      <boxGeometry args={[0.46, 0.05, 0.46]} />
      <meshStandardMaterial color="#1b1e24" roughness={0.6} metalness={0.1} />
    </instancedMesh>
  );
};

const Laptop = ({ stopIndex = 0 }) => {
  const { width, depth, baseHeight, lidThickness, lidAngle } = LAPTOP;
  const lidHeight = depth * 0.95;

  const canvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = SCREEN_W;
    c.height = SCREEN_H;
    return c;
  }, []);
  const screenTex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [canvas]);
  const logoTex = useMemo(makeLogoTexture, []);

  const typing = useRef({ start: 0, index: -1, lastDraw: 0 });
  const screenLight = useRef();

  useFrame((state) => {
    const now = state.clock.elapsedTime;
    const tState = typing.current;
    if (tState.index !== stopIndex) {
      tState.index = stopIndex;
      tState.start = now;
    }
    // Redraw at ~30fps; that's plenty for a typing animation.
    if (now - tState.lastDraw < 1 / 30) return;
    tState.lastDraw = now;
    const chars = Math.floor((now - tState.start) * 38);
    drawScreen(canvas.getContext('2d'), tourStops[stopIndex], stopIndex, chars);
    screenTex.needsUpdate = true;
    if (screenLight.current) {
      screenLight.current.intensity = 6 + Math.sin(now * 2) * 0.4;
    }
  });

  return (
    <group>
      {/* Base */}
      <mesh position={[0, baseHeight / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, baseHeight, depth]} />
        <meshStandardMaterial color="#9aa0a9" metalness={0.75} roughness={0.32} />
      </mesh>
      {/* Keyboard well */}
      <mesh position={[0, baseHeight + 0.002, -depth * 0.12]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width * 0.86, depth * 0.48]} />
        <meshStandardMaterial color="#2a2e35" roughness={0.8} />
      </mesh>
      <Keyboard width={width} depth={depth} y={baseHeight} />
      {/* Trackpad */}
      <mesh position={[0, baseHeight + 0.003, depth * 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width * 0.34, depth * 0.28]} />
        <meshStandardMaterial color="#8c929b" metalness={0.6} roughness={0.25} />
      </mesh>
      {/* Hinge */}
      <mesh position={[0, baseHeight + 0.05, -depth / 2 + 0.06]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.1, 0.1, width * 0.7, 16]} />
        <meshStandardMaterial color="#2b2f36" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Lid, pivoting at the back edge */}
      <group position={[0, baseHeight + 0.05, -depth / 2 + 0.06]} rotation={[-lidAngle, 0, 0]}>
        <mesh position={[0, lidHeight / 2, -lidThickness / 2]} castShadow>
          <boxGeometry args={[width, lidHeight, lidThickness]} />
          <meshStandardMaterial color="#9aa0a9" metalness={0.75} roughness={0.32} />
        </mesh>
        {/* Bezel */}
        <mesh position={[0, lidHeight / 2, 0.002]}>
          <planeGeometry args={[width - 0.12, lidHeight - 0.12]} />
          <meshStandardMaterial color="#07080a" roughness={0.3} />
        </mesh>
        {/* Display */}
        <mesh position={[0, lidHeight / 2 + 0.08, 0.004]}>
          <planeGeometry args={[width - 0.55, lidHeight - 0.65]} />
          <meshBasicMaterial map={screenTex} toneMapped={false} />
        </mesh>
        {/* Back logo */}
        <mesh position={[0, lidHeight / 2, -lidThickness - 0.002]} rotation={[0, Math.PI, 0]}>
          <circleGeometry args={[0.75, 48]} />
          <meshStandardMaterial map={logoTex} metalness={0.4} roughness={0.35} />
        </mesh>
        <pointLight
          ref={screenLight}
          position={[0, lidHeight / 2, 1.6]}
          color="#9fb8ff"
          intensity={6}
          distance={9}
          decay={1.6}
        />
      </group>
    </group>
  );
};

export default Laptop;
