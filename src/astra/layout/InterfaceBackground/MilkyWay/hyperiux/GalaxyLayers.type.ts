import type { ReactNode } from "react";

export interface GalaxyParticleProps {
   particleSize: number
   coreColor: string
   accentColor: string
   outerColor: string
   rotationSpeed: number
}

export interface MilkyWayParticleProps extends GalaxyParticleProps {
   texSize?: number
}

export interface GalaxyMouseGroupProps {
   children: ReactNode
   mouseInfluence: boolean
   rotation: number
   rotationSpeed: number
}
