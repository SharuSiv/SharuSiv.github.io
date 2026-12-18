import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// A 3D envelope that reacts to the contact form, in place of the old fox:
//  idle    – floats and sways gently, flap closed
//  typing  – flap opens and the letter slides out; lines appear as you type
//  sending – letter tucks in, flap seals, and the envelope flies off
const W = 2.4;
const H = 1.5;
const T = 0.08;

function foldTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ebe6dd';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = 'rgba(80,60,40,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.lineTo(256, 150);
  ctx.lineTo(512, 320);
  ctx.moveTo(0, 0);
  ctx.lineTo(210, 175);
  ctx.moveTo(512, 0);
  ctx.lineTo(302, 175);
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function frontTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ebe6dd';
  ctx.fillRect(0, 0, 512, 320);
  // Stamp
  ctx.fillStyle = '#ff7a2f';
  ctx.fillRect(410, 28, 70, 84);
  ctx.strokeStyle = '#ebe6dd';
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 3;
  ctx.strokeRect(416, 34, 58, 72);
  ctx.setLineDash([]);
  ctx.fillStyle = '#ebe6dd';
  ctx.font = '700 26px "Manrope", "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SS', 445, 80);
  // Address
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(30,34,44,0.75)';
  ctx.font = '600 24px "Inter", system-ui, sans-serif';
  ctx.fillText('Sharujan Sivanandam', 150, 190);
  ctx.fillStyle = 'rgba(30,34,44,0.25)';
  ctx.fillRect(150, 210, 210, 9);
  ctx.fillRect(150, 232, 160, 9);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function drawLetter(ctx, fill) {
  ctx.fillStyle = '#fbfaf7';
  ctx.fillRect(0, 0, 512, 340);
  ctx.fillStyle = '#ff7a2f';
  ctx.fillRect(40, 36, 90, 8);
  ctx.fillStyle = 'rgba(30,34,44,0.55)';
  ctx.font = '600 22px "Inter", system-ui, sans-serif';
  ctx.fillText('Hi Sharujan,', 40, 88);
  const lines = Math.round(fill * 6);
  for (let i = 0; i < lines; i++) {
    const w = i === lines - 1 ? 180 + ((i * 97) % 200) : 400 - ((i * 53) % 70);
    ctx.fillStyle = 'rgba(30,34,44,0.22)';
    ctx.fillRect(40, 120 + i * 32, w, 10);
  }
}

const Envelope = ({ state = 'idle', fill = 0, ...props }) => {
  const root = useRef();
  const flap = useRef();
  const letter = useRef();
  const anim = useRef({ flap: 0, letter: 0, fly: 0, sendStart: null, lastFill: -1 });

  const fold = useMemo(foldTexture, []);
  const front = useMemo(frontTexture, []);
  const letterCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 340;
    return c;
  }, []);
  const letterTex = useMemo(() => {
    const t = new THREE.CanvasTexture(letterCanvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [letterCanvas]);

  const flapShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-W / 2, 0);
    s.lineTo(W / 2, 0);
    s.lineTo(0.12, -H * 0.58);
    s.quadraticCurveTo(0, -H * 0.62, -0.12, -H * 0.58);
    s.lineTo(-W / 2, 0);
    return s;
  }, []);

  useFrame((s, delta) => {
    const a = anim.current;
    const time = s.clock.elapsedTime;

    if (state === 'sending') {
      if (a.sendStart === null) a.sendStart = time;
    } else {
      a.sendStart = null;
    }
    const sendT = a.sendStart === null ? 0 : time - a.sendStart;

    const flapTarget = state === 'typing' ? 1 : 0;
    const letterTarget = state === 'typing' ? 1 : 0;
    const flyTarget = state === 'sending' && sendT > 0.55 ? 1 : 0;

    a.flap = THREE.MathUtils.damp(a.flap, flapTarget, state === 'sending' ? 10 : 5, delta);
    a.letter = THREE.MathUtils.damp(a.letter, letterTarget, state === 'sending' ? 12 : 4, delta);
    a.fly = THREE.MathUtils.damp(a.fly, flyTarget, flyTarget ? 2.2 : 3, delta);

    // Flap opens up and back over the top edge
    flap.current.rotation.x = -a.flap * Math.PI * 0.88;
    letter.current.position.y = -0.1 + a.letter * 0.95;

    if (Math.abs(fill - a.lastFill) > 0.01) {
      a.lastFill = fill;
      drawLetter(letterCanvas.getContext('2d'), fill);
      letterTex.needsUpdate = true;
    }

    const f = a.fly;
    const bob = Math.sin(time * 1.4) * 0.08 * (1 - f);
    root.current.position.set(f * 7, bob + f * 4.5 + (state === 'typing' ? 0.15 : 0), -f * 6);
    root.current.rotation.set(
      Math.sin(time * 0.9) * 0.06 - f * 0.6,
      Math.sin(time * 0.6) * 0.22 + f * 1.4 - 0.25,
      Math.sin(time * 0.8) * 0.03 - f * 0.5
    );
  });

  return (
    <group {...props}>
      <group ref={root}>
       {/* Turned so the addressed front faces the viewer; the flap opens behind the letter. */}
       <group rotation={[0, Math.PI, 0]}>
        {/* Body */}
        <mesh castShadow>
          <boxGeometry args={[W, H, T]} />
          <meshStandardMaterial color="#e4ded3" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, T / 2 + 0.001]}>
          <planeGeometry args={[W, H]} />
          <meshStandardMaterial map={fold} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, -T / 2 - 0.001]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[W, H]} />
          <meshStandardMaterial map={front} roughness={0.9} />
        </mesh>

        {/* Letter, sits inside the body and slides out the top */}
        <mesh ref={letter} position={[0, -0.1, 0]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[W - 0.25, H - 0.15]} />
          <meshStandardMaterial map={letterTex} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>

        {/* Flap, hinged on the top edge */}
        <group ref={flap} position={[0, H / 2, T / 2 + 0.006]}>
          <mesh castShadow>
            <shapeGeometry args={[flapShape]} />
            <meshStandardMaterial color="#ddd6c9" roughness={0.85} side={THREE.DoubleSide} />
          </mesh>
          {/* Seal */}
          <mesh position={[0, -H * 0.5, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 0.03, 32]} />
            <meshStandardMaterial color="#d8551c" roughness={0.45} metalness={0.1} />
          </mesh>
          <mesh position={[0, -H * 0.5, 0.03]}>
            <torusGeometry args={[0.1, 0.012, 8, 32]} />
            <meshStandardMaterial color="#ffb072" roughness={0.4} />
          </mesh>
        </group>
       </group>
      </group>
    </group>
  );
};

export default Envelope;
