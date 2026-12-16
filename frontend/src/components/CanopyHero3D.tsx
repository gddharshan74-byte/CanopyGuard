"use client";

import React, { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float } from "@react-three/drei";
import * as THREE from "three";

function UrbanTreeScene({ scrollProgress }: { scrollProgress: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const canopyRef = useRef<THREE.Group>(null);

  const leafClusters = useMemo(
    () => [
      { pos: [0, 2.7, 0] as [number, number, number], scale: 1.35, color: "#2e6f40" },
      { pos: [-1.1, 2.3, 0.5] as [number, number, number], scale: 0.95, color: "#3b844f" },
      { pos: [1.15, 2.4, -0.4] as [number, number, number], scale: 1.0, color: "#275e36" },
      { pos: [0.3, 3.2, -0.7] as [number, number, number], scale: 0.9, color: "#4c9a5e" },
      { pos: [-0.6, 2.9, -0.8] as [number, number, number], scale: 0.85, color: "#2e6f40" },
      { pos: [0.7, 2.1, 0.9] as [number, number, number], scale: 0.8, color: "#3b844f" },
    ],
    []
  );

  useFrame(({ camera, clock }) => {
    const t = clock.getElapsedTime();
    if (canopyRef.current) {
      canopyRef.current.rotation.y = Math.sin(t * 0.25) * 0.04;
    }
    // Smooth camera glide driven by scrollProgress (0 -> 1)
    const targetY = 2.2 + scrollProgress * 6.5;
    const targetZ = 7.5 - scrollProgress * 2.0;
    camera.position.lerp(new THREE.Vector3(scrollProgress * 2.2, targetY, targetZ), 0.08);
    camera.lookAt(0, 1.8 - scrollProgress * 1.2, 0);
  });

  return (
    <group ref={groupRef}>
      {/* Subtle Bengaluru-inspired urban ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <circleGeometry args={[12, 48]} />
        <meshStandardMaterial color="#162920" roughness={0.95} />
      </mesh>

      {/* Road/footpath ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[2.2, 2.6, 48]} />
        <meshStandardMaterial color="#2a3a32" roughness={0.9} />
      </mesh>

      {/* Mature native urban tree trunk & primary branches */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.38, 2.2, 12]} />
        <meshStandardMaterial color="#4a3728" roughness={0.9} />
      </mesh>
      <mesh position={[-0.55, 1.8, 0.2]} rotation={[0, 0, 0.55]}>
        <cylinderGeometry args={[0.09, 0.14, 1.2, 8]} />
        <meshStandardMaterial color="#4a3728" roughness={0.9} />
      </mesh>
      <mesh position={[0.6, 1.85, -0.2]} rotation={[0, 0, -0.5]}>
        <cylinderGeometry args={[0.09, 0.14, 1.2, 8]} />
        <meshStandardMaterial color="#4a3728" roughness={0.9} />
      </mesh>

      {/* Layered canopy */}
      <group ref={canopyRef}>
        <Float speed={1.2} rotationIntensity={0.05} floatIntensity={0.12}>
          {leafClusters.map((c, idx) => (
            <mesh key={idx} position={c.pos} scale={c.scale} castShadow>
              <dodecahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color={c.color} roughness={0.78} flatShading />
            </mesh>
          ))}
        </Float>
      </group>
    </group>
  );
}

export function CanopyHero3D({ scrollProgress = 0 }: { scrollProgress?: number }) {
  return (
    <div className="absolute inset-0 h-full w-full pointer-events-none" aria-hidden="true">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 2.2, 7.5], fov: 42 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#0b1912"]} />
        <fog attach="fog" args={["#0b1912", 8, 22]} />
        <ambientLight intensity={0.65} />
        <directionalLight position={[6, 10, 5]} intensity={1.4} color="#fff5e0" castShadow />
        <UrbanTreeScene scrollProgress={scrollProgress} />
        <Environment preset="forest" />
      </Canvas>
    </div>
  );
}
