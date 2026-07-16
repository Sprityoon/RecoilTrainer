/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum GunId {
  M416 = "M416",
  BERYL = "BERYL",
  AKM = "AKM",
  SCAR_L = "SCAR_L"
}

export enum FiringMode {
  AUTO = "AUTO",
  SINGLE = "SINGLE"
}

export enum Stance {
  STANDING = "STANDING",
  CROUCHING = "CROUCHING",
  PRONE = "PRONE"
}

export enum AttachmentType {
  MUZZLE = "MUZZLE",
  GRIP = "GRIP",
  STOCK = "STOCK",
  SIGHT = "SIGHT",
  MAGAZINE = "MAGAZINE"
}

export interface Attachment {
  id: string;
  name: string;
  type: AttachmentType;
  description: string;
  // Recoil multipliers (e.g., 0.85 means 15% reduction)
  verticalRecoilMult: number;
  horizontalRecoilMult: number;
  firstShotRecoilMult: number;
  adsSpeedMult: number; // For faster sight transitions
  swayMult: number; // Reduces camera sway
}

export interface GunConfig {
  id: GunId;
  name: string;
  ammoType: "5.56mm" | "7.62mm";
  baseDamage: number;
  rpm: number; // Rounds per minute
  magazineCapacity: number; // Base capacity
  extendedCapacity: number; // Capacity with Extended Mag
  reloadTimeMs: number; // Reload time in milliseconds
  bulletSpeed: number; // Visual velocity factor

  // Recoil characteristics
  baseVerticalRecoil: number; // Upward jump per shot (pixels)
  baseHorizontalRecoil: number; // Maximum horizontal offset deviation (pixels)
  horizontalSwayRecovery: number; // How quickly horizontal recoil centers back
  recoilRandomness: number; // Noise added to recoil
  firstShotMultiplier: number; // Initial shot kick factor
  maxVerticalRecoilLimit: number; // Clamping for continuous fire

  // Compatible attachment slots
  compatibleMuzzles: string[];
  compatibleGrips: string[];
  hasStockSlot: boolean;
}

export enum ScopeId {
  IRON_SIGHT = "IRON_SIGHT",
  RED_DOT = "RED_DOT",
  SCOPE_2X = "SCOPE_2X",
  SCOPE_3X = "SCOPE_3X",
  SCOPE_4X = "SCOPE_4X",
  SCOPE_6X = "SCOPE_6X"
}

export interface ScopeConfig {
  id: ScopeId;
  name: string;
  magnification: number; // Zoom multiplier (e.g. 1.0, 1.5, 3.0, etc.)
  reticleColor: string;
}

export interface Shot {
  id: string;
  timestamp: number;
  // Raw coordinate where the bullet landed relative to the center of the target (0,0) in target space
  targetX: number;
  targetY: number;
  // Whether this shot was controlled (meaning user held trigger)
  shotIndex: number; // Index in the current spray (e.g., 0, 1, 2, ..., 29)
  isHit: boolean; // Did it hit the target?
  ringScore: number; // Score from 0 to 10 based on distance from center
}

export interface SimulationStats {
  shotsFired: number;
  shotsHit: number;
  hitPercentage: number;
  averageScore: number; // Average ring score
  spraySequence: Shot[]; // Detailed info of current/last spray
  recoilControlScore: number; // Overlapping factor or pulling correction accuracy (0-100)
}

export interface SimulatorSettings {
  mouseSensitivity: number; // General sensitivity
  verticalSensitivityRatio: number; // PUBG vertical multiplier (typically 1.0, 1.2, etc.)
  targetDistance: number; // 5m, 10m, 15m, 20m, 30m, 50m
  isTargetMoving: boolean;
  targetMovementSpeed: number; // Pixels per frame or speed factor
  showBulletTrace: boolean;
  showRecoilPattern: boolean; // Overlay reference pattern
  volume: number; // Sound volume 0-1
  isMuted: boolean;
  usePointerLock: boolean; // Toggle between full FPS lock and desktop drag-aim
}
