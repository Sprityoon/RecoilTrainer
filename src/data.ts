/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GunConfig, GunId, Attachment, AttachmentType, ScopeConfig, ScopeId } from "./types";

export const GUNS: Record<GunId, GunConfig> = {
  [GunId.M416]: {
    id: GunId.M416,
    name: "M416 (엠포)",
    ammoType: "5.56mm",
    baseDamage: 41,
    rpm: 750,
    magazineCapacity: 30,
    extendedCapacity: 40,
    reloadTimeMs: 2100,
    bulletSpeed: 14,
    baseVerticalRecoil: 5.2, // vertical climb per shot in pixels
    baseHorizontalRecoil: 3.5, // horizontal deviation limit (left/right)
    horizontalSwayRecovery: 0.15,
    recoilRandomness: 1.5,
    firstShotMultiplier: 1.35, // first shot jumps higher
    maxVerticalRecoilLimit: 140,
    compatibleMuzzles: ["comp", "flash", "supp"],
    compatibleGrips: ["vert", "half", "thumb", "angled", "light"],
    hasStockSlot: true
  },
  [GunId.BERYL]: {
    id: GunId.BERYL,
    name: "Beryl M762 (베릴)",
    ammoType: "7.62mm",
    baseDamage: 44,
    rpm: 700,
    magazineCapacity: 30,
    extendedCapacity: 40,
    reloadTimeMs: 2500,
    bulletSpeed: 12,
    baseVerticalRecoil: 7.2, // very high vertical climb
    baseHorizontalRecoil: 4.8, // wide horizontal swing
    horizontalSwayRecovery: 0.1,
    recoilRandomness: 2.2,
    firstShotMultiplier: 1.5,
    maxVerticalRecoilLimit: 190,
    compatibleMuzzles: ["comp", "flash", "supp"],
    compatibleGrips: ["vert", "half", "thumb", "angled", "light"],
    hasStockSlot: false
  },
  [GunId.AKM]: {
    id: GunId.AKM,
    name: "AKM (에이케이)",
    ammoType: "7.62mm",
    baseDamage: 47,
    rpm: 600,
    magazineCapacity: 30,
    extendedCapacity: 40,
    reloadTimeMs: 2400,
    bulletSpeed: 11,
    baseVerticalRecoil: 8.2, // high vertical climb
    baseHorizontalRecoil: 3.2, // moderate horizontal, but unpredictable
    horizontalSwayRecovery: 0.12,
    recoilRandomness: 2.0,
    firstShotMultiplier: 1.4,
    maxVerticalRecoilLimit: 200,
    compatibleMuzzles: ["comp", "flash", "supp"],
    compatibleGrips: [], // AKM cannot equip foregrips in PUBG
    hasStockSlot: false
  },
  [GunId.SCAR_L]: {
    id: GunId.SCAR_L,
    name: "SCAR-L (스카)",
    ammoType: "5.56mm",
    baseDamage: 42,
    rpm: 700,
    magazineCapacity: 30,
    extendedCapacity: 40,
    reloadTimeMs: 2200,
    bulletSpeed: 13,
    baseVerticalRecoil: 4.6, // friendly vertical recoil
    baseHorizontalRecoil: 3.8, // but has slightly more horizontal sway
    horizontalSwayRecovery: 0.18,
    recoilRandomness: 1.2,
    firstShotMultiplier: 1.2,
    maxVerticalRecoilLimit: 125,
    compatibleMuzzles: ["comp", "flash", "supp"],
    compatibleGrips: ["vert", "half", "thumb", "angled", "light"],
    hasStockSlot: false
  }
};

export const ATTACHMENTS: Record<string, Attachment> = {
  // --- Muzzles ---
  comp: {
    id: "comp",
    name: "보정기 (Compensator)",
    type: AttachmentType.MUZZLE,
    description: "수직 반동 -25%, 수평 반동 -20%",
    verticalRecoilMult: 0.75,
    horizontalRecoilMult: 0.80,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.0,
    swayMult: 0.9
  },
  flash: {
    id: "flash",
    name: "소염기 (Flash Hider)",
    type: AttachmentType.MUZZLE,
    description: "수직 반동 -10%, 수평 반동 -10%, 총구 화염 제거",
    verticalRecoilMult: 0.90,
    horizontalRecoilMult: 0.90,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.0,
    swayMult: 0.95
  },
  supp: {
    id: "supp",
    name: "소음기 (Suppressor)",
    type: AttachmentType.MUZZLE,
    description: "총기 소음 대폭 감소, 반동 감소 효과 없음",
    verticalRecoilMult: 1.0,
    horizontalRecoilMult: 1.0,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.0,
    swayMult: 1.0
  },

  // --- Grips ---
  vert: {
    id: "vert",
    name: "수직 손잡이 (Vertical)",
    type: AttachmentType.GRIP,
    description: "수직 반동 -15%",
    verticalRecoilMult: 0.85,
    horizontalRecoilMult: 1.0,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.0,
    swayMult: 1.0
  },
  half: {
    id: "half",
    name: "하프 그립 (Half Grip)",
    type: AttachmentType.GRIP,
    description: "수직 반동 -8%, 수평 반동 -8%, 조준 흔들림 제어",
    verticalRecoilMult: 0.92,
    horizontalRecoilMult: 0.92,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.0,
    swayMult: 0.85
  },
  thumb: {
    id: "thumb",
    name: "엄지 손잡이 (Thumb)",
    type: AttachmentType.GRIP,
    description: "수직 반동 -5%, 정조준(ADS) 속도 +20%",
    verticalRecoilMult: 0.95,
    horizontalRecoilMult: 1.0,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.20,
    swayMult: 1.0
  },
  angled: {
    id: "angled",
    name: "앵글 손잡이 (Angled)",
    type: AttachmentType.GRIP,
    description: "수평 반동 -15%, 정조준(ADS) 속도 +10%",
    verticalRecoilMult: 1.0,
    horizontalRecoilMult: 0.85,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.10,
    swayMult: 1.0
  },
  light: {
    id: "light",
    name: "라이트 그립 (Lightweight)",
    type: AttachmentType.GRIP,
    description: "초탄(첫 발) 반동 -20%, 사격 후 반동 회복 속도 증가",
    verticalRecoilMult: 1.0,
    horizontalRecoilMult: 1.0,
    firstShotRecoilMult: 0.80,
    adsSpeedMult: 1.0,
    swayMult: 0.80
  },

  // --- Stock ---
  tactical_stock: {
    id: "tactical_stock",
    name: "전술 개리판 (Tactical Stock)",
    type: AttachmentType.STOCK,
    description: "반동 회복 속도 증가, 조준 흔들림 -10%",
    verticalRecoilMult: 0.95,
    horizontalRecoilMult: 0.95,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.05,
    swayMult: 0.90
  },

  // --- Magazines ---
  mag_quick: {
    id: "mag_quick",
    name: "퀵드로우 탄창",
    type: AttachmentType.MAGAZINE,
    description: "장전 시간 -30%",
    verticalRecoilMult: 1.0,
    horizontalRecoilMult: 1.0,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.0,
    swayMult: 1.0
  },
  mag_ext: {
    id: "mag_ext",
    name: "대용량 탄창",
    type: AttachmentType.MAGAZINE,
    description: "탄창 용량 +10발",
    verticalRecoilMult: 1.0,
    horizontalRecoilMult: 1.0,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.0,
    swayMult: 1.0
  },
  mag_ext_quick: {
    id: "mag_ext_quick",
    name: "대용량 퀵드로우 탄창",
    type: AttachmentType.MAGAZINE,
    description: "탄창 용량 +10발, 장전 시간 -30%",
    verticalRecoilMult: 1.0,
    horizontalRecoilMult: 1.0,
    firstShotRecoilMult: 1.0,
    adsSpeedMult: 1.0,
    swayMult: 1.0
  }
};

export const SCOPES: Record<ScopeId, ScopeConfig> = {
  [ScopeId.IRON_SIGHT]: {
    id: ScopeId.IRON_SIGHT,
    name: "아이언 사이트",
    magnification: 1.0,
    reticleColor: "#cccccc"
  },
  [ScopeId.RED_DOT]: {
    id: ScopeId.RED_DOT,
    name: "레드도트 사이트 (1x)",
    magnification: 1.2,
    reticleColor: "#ff0033"
  },
  [ScopeId.SCOPE_2X]: {
    id: ScopeId.SCOPE_2X,
    name: "2배율 스코프 (2x)",
    magnification: 1.8,
    reticleColor: "#33ff33"
  },
  [ScopeId.SCOPE_3X]: {
    id: ScopeId.SCOPE_3X,
    name: "3배율 스코프 (3x)",
    magnification: 2.5,
    reticleColor: "#ff0033"
  },
  [ScopeId.SCOPE_4X]: {
    id: ScopeId.SCOPE_4X,
    name: "4배율 스코프 (4x)",
    magnification: 3.5,
    reticleColor: "#ff0033"
  },
  [ScopeId.SCOPE_6X]: {
    id: ScopeId.SCOPE_6X,
    name: "6배율 스코프 (6x)",
    magnification: 5.0,
    reticleColor: "#ff0033"
  }
};
