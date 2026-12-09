import { memo } from "react";
import type { GalaxyMouseGroupProps, GalaxyParticleProps, MilkyWayParticleProps } from "./GalaxyLayers.type";
import { useSmokeFlowView } from "./SmokeFlow.logic";
import { useGalaxyMouseGroupView } from "./GalaxyMouseGroup.logic";
import { useMilkyWayParticleView } from "./MilkyWayGPGPU.logic";
import { useBackgroundStarsView } from "./BackgroundStars.logic";
import { GALAXY_PARTICLE_ROTATION } from "./GalaxyParticles.logic";

export const SmokeFlow = memo(function SmokeFlow(props: GalaxyParticleProps) {
   const { geo, mat } = useSmokeFlowView(props)

   return (
      <group
         scale={1.65}
         position={[0, 0, 0]}
         rotation={GALAXY_PARTICLE_ROTATION}
      >
         <points geometry={geo} material={mat} dispose={null} />
      </group>
   )
})

export function GalaxyMouseGroup({ children, ...motion }: GalaxyMouseGroupProps) {
   const { groupRef, position, baseRotation } = useGalaxyMouseGroupView(motion)

   return (
      <group position={position}>
         <group ref={groupRef} rotation={baseRotation}>
            {children}
         </group>
      </group>
   )
}

export const MilkyWayGPGPU = memo(function MilkyWayGPGPU(props: MilkyWayParticleProps) {
   const { groupRef, geo, mat } = useMilkyWayParticleView(props)

   return (
      <group
         ref={groupRef}
         scale={1.65}
         position={[0, 0, 0]}
         rotation={GALAXY_PARTICLE_ROTATION}
      >
         <points geometry={geo} material={mat} dispose={null} />
      </group>
   )
})

export const BackgroundStars = memo(function BackgroundStars(props: { color: string }) {
   const mesh = useBackgroundStarsView(props)

   return <primitive object={mesh} />
})
