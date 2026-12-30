import {
  Banknote, Coins, Drama, EyeOff, Gem, HeartCrack, Mail, Map, Music, Package, Scale, Scroll, Shield, Ship, Swords, Watch,
  type LucideIcon,
} from 'lucide-react'

/** Motives cannot be photographed, so they use drawn icons. */
export const ICONS: Record<string, LucideIcon> = {
  banknote: Banknote, coins: Coins, drama: Drama, eyeoff: EyeOff, gem: Gem, heartcrack: HeartCrack, mail: Mail, map: Map,
  music: Music, package: Package, scale: Scale, scroll: Scroll, shield: Shield, ship: Ship, swords: Swords, watch: Watch,
}
