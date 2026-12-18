import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import * as THREE from 'three';

// A stylised, low-poly compact crossover modelled on the Nissan Kicks:
// floating two-tone roof, V-shaped grille, boomerang lamps and black
// wheel-arch cladding. Change the paint here.
export const KICKS_PAINT = {
  body: '#d8551c', // Monarch Orange-style body
  roof: '#101114', // Super Black floating roof
};

// Car faces +Z. Units: length ≈ 1.64, width ≈ 0.74.
const L = 0.82; // half length
const W = 0.74; // width
const WHEEL_R = 0.15;
const WHEEL_Z = 0.52;
const WHEEL_Y = 0.15;

function sideShape(points, arches = []) {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => s.lineTo(x, y));
  return s;
}

function extrude(shape, depth, bevel = 0.03) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 18,
  });
  g.translate(0, 0, -depth / 2);
  g.rotateY(-Math.PI / 2); // shape X -> world Z, extrusion -> world X
  g.computeVertexNormals();
  return g;
}

function bodyGeometry() {
  const s = new THREE.Shape();
  const archR = 0.195;
  // Bottom edge, rear to front, with wheel arches cut out.
  s.moveTo(-L + 0.02, 0.13);
  s.lineTo(-WHEEL_Z - archR, 0.13);
  s.absarc(-WHEEL_Z, WHEEL_Y, archR, Math.PI, 0, true);
  s.lineTo(WHEEL_Z - archR, 0.13);
  s.absarc(WHEEL_Z, WHEEL_Y, archR, Math.PI, 0, true);
  s.lineTo(L - 0.04, 0.13);
  // Front bumper and rounded nose
  s.quadraticCurveTo(L + 0.03, 0.15, L + 0.02, 0.32);
  s.quadraticCurveTo(L + 0.01, 0.45, L - 0.08, 0.47);
  // Long hood rising to the cowl
  s.quadraticCurveTo(0.5, 0.52, 0.28, 0.545);
  // Beltline rising toward the rear (Kicks-style kick-up)
  s.lineTo(-0.62, 0.585);
  // Tailgate and rear bumper
  s.quadraticCurveTo(-L + 0.01, 0.585, -L - 0.01, 0.48);
  s.lineTo(-L - 0.02, 0.22);
  s.quadraticCurveTo(-L - 0.01, 0.13, -L + 0.02, 0.13);
  return extrude(s, W - 0.06, 0.03);
}

const GH_HALF = (W - 0.2) / 2 + 0.02; // greenhouse side, incl. bevel

function glassGeometry() {
  const s = sideShape([
    [0.29, 0.545],
    [-0.01, 0.82],
    [-0.52, 0.83],
    [-0.71, 0.585],
  ]);
  return extrude(s, W - 0.2, 0.02);
}

function roofGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0.02, 0.82);
  s.quadraticCurveTo(0.05, 0.86, -0.03, 0.865);
  s.lineTo(-0.55, 0.858);
  s.quadraticCurveTo(-0.6, 0.85, -0.56, 0.82);
  s.lineTo(0.02, 0.82);
  return extrude(s, W - 0.14, 0.015);
}

// Flat polygon in the car's side plane (points are [z, y]).
function sidePane(points) {
  const g = new THREE.ShapeGeometry(sideShape(points));
  g.rotateY(-Math.PI / 2);
  return g;
}

// Quad across the car's width between two [z, y] points (windshield / rear glass).
function crossPane([z1, y1], [z2, y2], half) {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-half, y1, z1, half, y1, z1, -half, y2, z2, half, y2, z2],
      3
    )
  );
  g.setIndex([0, 1, 2, 1, 3, 2]);
  g.computeVertexNormals();
  return g;
}

const Wheel = forwardRef(function Wheel(props, ref) {
  return (
    <group {...props}>
      <group ref={ref}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[WHEEL_R, WHEEL_R, 0.12, 24]} />
          <meshStandardMaterial color="#111214" roughness={0.9} />
        </mesh>
        {/* Rim */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[Math.sign(props.position[0]) * 0.062, 0, 0]}>
          <cylinderGeometry args={[0.095, 0.095, 0.01, 20]} />
          <meshStandardMaterial color="#c9ced6" metalness={0.9} roughness={0.25} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            position={[Math.sign(props.position[0]) * 0.066, 0, 0]}
            rotation={[(i / 5) * Math.PI * 2, 0, 0]}
          >
            <boxGeometry args={[0.008, 0.17, 0.022]} />
            <meshStandardMaterial color="#2b2e33" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
      </group>
    </group>
  );
});

/**
 * Exposes { wheels, frontPivots, body, brake, reverse, headlights } via ref
 * so the driving controller can animate parts without re-rendering.
 */
const NissanKicks = forwardRef(function NissanKicks({ paint = KICKS_PAINT, ...props }, ref) {
  const geo = useMemo(
    () => ({
      body: bodyGeometry(),
      glass: glassGeometry(),
      roof: roofGeometry(),
      frontWin: sidePane([[0.25, 0.58], [0.0, 0.795], [-0.16, 0.8], [-0.16, 0.58]]),
      rearWin: sidePane([[-0.21, 0.585], [-0.21, 0.8], [-0.47, 0.805], [-0.62, 0.6]]),
      windshield: crossPane([0.3, 0.56], [0.0, 0.81], GH_HALF - 0.04),
      rearGlass: crossPane([-0.71, 0.6], [-0.53, 0.81], GH_HALF - 0.05),
    }),
    []
  );

  const wheelRefs = [useRef(), useRef(), useRef(), useRef()];
  const frontLeft = useRef();
  const frontRight = useRef();
  const body = useRef();
  const brakeMat = useRef();
  const reverseMat = useRef();
  const beam = useRef();

  useImperativeHandle(ref, () => ({
    get wheels() {
      return wheelRefs.map((r) => r.current);
    },
    get frontPivots() {
      return [frontLeft.current, frontRight.current];
    },
    get body() {
      return body.current;
    },
    get brake() {
      return brakeMat.current;
    },
    get reverse() {
      return reverseMat.current;
    },
    get beam() {
      return beam.current;
    },
  }));

  const paintMat = (
    <meshPhysicalMaterial
      color={paint.body}
      metalness={0.45}
      roughness={0.32}
      clearcoat={1}
      clearcoatRoughness={0.08}
    />
  );
  const glassMat = (
    <meshPhysicalMaterial
      color="#2c3a4c"
      metalness={0.6}
      roughness={0.08}
      clearcoat={1}
      side={THREE.DoubleSide}
    />
  );
  const black = <meshStandardMaterial color="#141518" roughness={0.75} />;
  const chrome = <meshStandardMaterial color="#e6e9ee" metalness={1} roughness={0.15} />;

  const side = W / 2;

  return (
    <group {...props}>
      <group ref={body}>
        {/* Painted body */}
        <mesh geometry={geo.body} castShadow receiveShadow>
          {paintMat}
        </mesh>
        {/* Glasshouse (black glass) */}
        <mesh geometry={geo.glass} castShadow>
          <meshPhysicalMaterial color="#0b0d12" metalness={0.2} roughness={0.05} clearcoat={1} />
        </mesh>
        {/* Window glass (lighter than the black pillars so the windows read) */}
        {[-1, 1].map((sd) => (
          <group key={`w${sd}`} position={[sd * (GH_HALF + 0.004), 0, 0]}>
            <mesh geometry={geo.frontWin}>{glassMat}</mesh>
            <mesh geometry={geo.rearWin}>{glassMat}</mesh>
          </group>
        ))}
        <mesh geometry={geo.windshield} position={[0, 0.006, 0.006]}>{glassMat}</mesh>
        <mesh geometry={geo.rearGlass} position={[0, 0.006, -0.006]}>{glassMat}</mesh>
        {/* Floating roof */}
        <mesh geometry={geo.roof} castShadow>
          <meshPhysicalMaterial color={paint.roof} metalness={0.5} roughness={0.25} clearcoat={1} />
        </mesh>
        {/* Body-coloured B-pillar strip under the floating roof */}
        {[-1, 1].map((s) => (
          <mesh key={`b${s}`} position={[s * (GH_HALF + 0.006), 0.69, -0.185]}>
            <boxGeometry args={[0.006, 0.23, 0.04]} />
            {black}
          </mesh>
        ))}
        {/* Roof rails */}
        {[-1, 1].map((s) => (
          <mesh key={`r${s}`} position={[s * (side - 0.1), 0.885, -0.27]}>
            <boxGeometry args={[0.025, 0.025, 0.56]} />
            {chrome}
          </mesh>
        ))}
        {/* Chrome beltline trim */}
        {[-1, 1].map((s) => (
          <mesh key={`t${s}`} position={[s * (side - 0.03), 0.57, -0.17]} rotation={[0.04, 0, 0]}>
            <boxGeometry args={[0.012, 0.012, 0.98]} />
            {chrome}
          </mesh>
        ))}
        {/* Lower body cladding */}
        {[-1, 1].map((s) => (
          <mesh key={`c${s}`} position={[s * (side - 0.02), 0.17, 0]}>
            <boxGeometry args={[0.03, 0.07, 0.62]} />
            {black}
          </mesh>
        ))}
        {/* Wheel-arch cladding */}
        {[-1, 1].flatMap((s) =>
          [-WHEEL_Z, WHEEL_Z].map((z) => (
            <mesh key={`a${s}${z}`} position={[s * (side - 0.015), WHEEL_Y, z]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.2, 0.028, 8, 24, Math.PI]} />
              {black}
            </mesh>
          ))
        )}
        {/* Mirrors */}
        {[-1, 1].map((s) => (
          <mesh key={`m${s}`} position={[s * (side + 0.04), 0.58, 0.22]} castShadow>
            <boxGeometry args={[0.08, 0.06, 0.08]} />
            {black}
          </mesh>
        ))}
        {/* Door handles */}
        {[-1, 1].flatMap((s) =>
          [0.05, -0.32].map((z) => (
            <mesh key={`h${s}${z}`} position={[s * (side - 0.022), 0.52, z]}>
              <boxGeometry args={[0.01, 0.018, 0.07]} />
              {chrome}
            </mesh>
          ))
        )}

        {/* Front: dark grille plate + chrome V-motion */}
        <mesh position={[0, 0.3, L + 0.03]}>
          <boxGeometry args={[0.36, 0.16, 0.02]} />
          <meshStandardMaterial color="#0c0d10" roughness={0.5} metalness={0.3} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`v${s}`} position={[s * 0.09, 0.33, L + 0.045]} rotation={[0, 0, s * 0.62]}>
            <boxGeometry args={[0.025, 0.22, 0.015]} />
            {chrome}
          </mesh>
        ))}
        <mesh position={[0, 0.405, L + 0.02]}>
          <boxGeometry args={[0.18, 0.02, 0.02]} />
          {chrome}
        </mesh>
        {/* Boomerang headlights */}
        {[-1, 1].map((s) => (
          <group key={`hl${s}`} position={[s * 0.25, 0.42, L - 0.01]}>
            <mesh rotation={[0, s * -0.35, s * 0.12]}>
              <boxGeometry args={[0.2, 0.045, 0.04]} />
              <meshStandardMaterial color="#ffffff" emissive="#eaf2ff" emissiveIntensity={2.2} toneMapped={false} />
            </mesh>
            <mesh position={[s * 0.07, -0.05, 0]} rotation={[0, 0, s * -0.9]}>
              <boxGeometry args={[0.08, 0.02, 0.04]} />
              <meshStandardMaterial color="#ffffff" emissive="#eaf2ff" emissiveIntensity={1.6} toneMapped={false} />
            </mesh>
          </group>
        ))}
        {/* Front lower bumper / skid plate */}
        <mesh position={[0, 0.17, L + 0.01]}>
          <boxGeometry args={[0.6, 0.06, 0.03]} />
          <meshStandardMaterial color="#a7adb5" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Rear: boomerang tail lights */}
        {[-1, 1].map((s) => (
          <group key={`tl${s}`} position={[s * 0.27, 0.5, -L - 0.01]}>
            <mesh rotation={[0, 0, s * 0.2]}>
              <boxGeometry args={[0.16, 0.04, 0.03]} />
              <meshStandardMaterial
                ref={s === 1 ? brakeMat : undefined}
                color="#5a0a0a"
                emissive="#ff1a1a"
                emissiveIntensity={1.2}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[s * 0.06, -0.05, 0]} rotation={[0, 0, s * 1.1]}>
              <boxGeometry args={[0.08, 0.02, 0.03]} />
              <meshStandardMaterial color="#5a0a0a" emissive="#ff1a1a" emissiveIntensity={1.2} toneMapped={false} />
            </mesh>
          </group>
        ))}
        {/* Reverse light */}
        <mesh position={[0, 0.25, -L - 0.03]}>
          <boxGeometry args={[0.1, 0.02, 0.02]} />
          <meshStandardMaterial ref={reverseMat} color="#333" emissive="#ffffff" emissiveIntensity={0} toneMapped={false} />
        </mesh>
        {/* Rear bumper */}
        <mesh position={[0, 0.2, -L - 0.02]}>
          <boxGeometry args={[0.66, 0.08, 0.03]} />
          {black}
        </mesh>
        {/* Rear spoiler lip */}
        <mesh position={[0, 0.84, -0.57]}>
          <boxGeometry args={[W - 0.14, 0.02, 0.08]} />
          <meshStandardMaterial color={paint.roof} metalness={0.5} roughness={0.3} />
        </mesh>

        {/* Headlight glow on the ground */}
        <mesh ref={beam} position={[0, 0.012, L + 0.75]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.55, 32]} />
          <meshBasicMaterial
            color="#dfe8ff"
            transparent
            opacity={0.12}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Wheels: front pair steers, all four spin */}
      <group ref={frontLeft} position={[-side + 0.03, WHEEL_Y, WHEEL_Z]}>
        <Wheel ref={wheelRefs[0]} position={[-0.001, 0, 0]} />
      </group>
      <group ref={frontRight} position={[side - 0.03, WHEEL_Y, WHEEL_Z]}>
        <Wheel ref={wheelRefs[1]} position={[0.001, 0, 0]} />
      </group>
      <Wheel ref={wheelRefs[2]} position={[-side + 0.03, WHEEL_Y, -WHEEL_Z]} />
      <Wheel ref={wheelRefs[3]} position={[side - 0.03, WHEEL_Y, -WHEEL_Z]} />
    </group>
  );
});

export const KICKS_WHEEL_RADIUS = WHEEL_R;
export default NissanKicks;
