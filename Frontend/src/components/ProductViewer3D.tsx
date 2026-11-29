import { Canvas } from "@react-three/fiber";
import { Bounds, Center, Environment, Html, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense } from "react";

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return (
    <Bounds fit clip observe margin={1.25}>
      <Center>
        <primitive object={scene} />
      </Center>
    </Bounds>
  );
}

/** Interactive viewer for a product's .glb/.gltf model (drag to rotate, scroll or pinch to zoom). */
export default function ProductViewer3D({ url }: { url: string }) {
  return (
    <div className="viewer-3d">
      <Canvas camera={{ position: [0, 0, 4], fov: 40 }} dpr={[1, 1.7]}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[3, 4, 4]} intensity={1.4} />
        <Suspense
          fallback={
            <Html center>
              <span className="viewer-loading">Loading 3D model…</span>
            </Html>
          }
        >
          <Model url={url} />
          <Environment resolution={256}>
            <Lightformer form="rect" intensity={2.2} position={[0, 5, -4]} scale={[12, 6, 1]} />
            <Lightformer form="rect" intensity={1.4} position={[-5, 1, 3]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} />
            <Lightformer form="rect" intensity={1.1} position={[5, 0.5, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
          </Environment>
        </Suspense>
        <OrbitControls makeDefault enablePan={false} autoRotate autoRotateSpeed={1.2} />
      </Canvas>
      <span className="viewer-hint">Drag to rotate</span>
    </div>
  );
}
