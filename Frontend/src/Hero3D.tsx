import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, OrbitControls } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState } from "react";

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarsePointer = () => window.matchMedia("(pointer: coarse)").matches;

function Showcase() {
  // Shrink the scene on narrow screens so nothing is cropped.
  const width = useThree((state) => state.viewport.width);
  const scale = Math.min(1, width / 4.6);
  return (
    <group position={[0, 0.1, 0]} scale={scale}>
      <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.7}>
        <group position={[-1.25, 0.1, 0]} rotation={[0, 0.2, -0.15]}>
          <mesh>
            <torusGeometry args={[0.75, 0.22, 24, 64]} />
            <meshStandardMaterial color="#e6e1ff" metalness={0.5} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.1, 0.04]}>
            <torusGeometry args={[0.58, 0.13, 24, 64]} />
            <meshStandardMaterial color="#2a2250" roughness={0.3} metalness={0.2} />
          </mesh>
        </group>
      </Float>

      <Float speed={1.8} rotationIntensity={0.35} floatIntensity={0.5}>
        <group position={[0.45, 0.3, 0.3]} rotation={[0.3, 0.4, 0.15]}>
          <mesh>
            <boxGeometry args={[0.55, 0.85, 0.12]} />
            <meshStandardMaterial color="#7a4bff" metalness={0.55} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.07]}>
            <boxGeometry args={[0.46, 0.72, 0.02]} />
            <meshStandardMaterial color="#150f33" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.22, 0.09]}>
            <boxGeometry args={[0.24, 0.09, 0.015]} />
            <meshStandardMaterial color="#b9acff" emissive="#7a4bff" emissiveIntensity={0.4} />
          </mesh>
        </group>
      </Float>

      <Float speed={1.3} rotationIntensity={0.2} floatIntensity={0.6}>
        <group position={[1.5, -0.45, 0]} rotation={[0, -0.3, 0.1]}>
          <mesh>
            <boxGeometry args={[0.9, 0.25, 0.45]} />
            <meshStandardMaterial color="#f1eeff" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.08, 0.06]}>
            <boxGeometry args={[0.82, 0.05, 0.35]} />
            <meshStandardMaterial color="#c4b9ff" />
          </mesh>
        </group>
      </Float>

      <mesh position={[0, -1.15, 0]}>
        <cylinderGeometry args={[2.3, 2.3, 0.16, 96]} />
        <meshStandardMaterial color="#b8aaff" metalness={0.35} roughness={0.28} />
      </mesh>
      <ContactShadows position={[0, -1.06, 0]} opacity={0.35} scale={9} blur={2.6} far={2.4} />
    </group>
  );
}

/** Soft studio lighting built locally, so nothing is fetched from a third-party CDN. */
function Studio() {
  return (
    <Environment resolution={256}>
      <Lightformer form="rect" intensity={2.4} position={[0, 5, -4]} scale={[12, 6, 1]} />
      <Lightformer form="rect" intensity={1.6} position={[-5, 1, 3]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} color="#d6ccff" />
      <Lightformer form="rect" intensity={1.2} position={[5, 0.5, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} color="#ffffff" />
      <Lightformer form="ring" intensity={1.5} position={[0, 1, 6]} scale={3} color="#b9a6ff" />
    </Environment>
  );
}

export default function Hero3D() {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Stop rendering while scrolled out of view to save battery and CPU.
  useEffect(() => {
    const el = wrap.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="hero-canvas" aria-hidden="true">
      <Canvas camera={{ position: [0, 0.2, 5.8], fov: 40 }} dpr={[1, 1.7]} frameloop={visible ? "always" : "never"}>
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 4, 4]} intensity={1.6} />
        <Suspense fallback={null}>
          <Showcase />
          <Studio />
        </Suspense>
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          enableRotate={!coarsePointer()}
          autoRotate={!reduceMotion()}
          autoRotateSpeed={0.6}
          minPolarAngle={Math.PI / 2.6}
          maxPolarAngle={Math.PI / 1.9}
        />
      </Canvas>
    </div>
  );
}
