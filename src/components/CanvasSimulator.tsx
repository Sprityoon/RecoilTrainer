/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState, useCallback } from "react";
import { GunConfig, GunId, Attachment, ScopeConfig, ScopeId, Stance, Shot, SimulatorSettings, SimulationStats } from "../types";
import { audio } from "./AudioEngine";
import { MoveRight, Shield, ShieldAlert, Target, Crosshair, HelpCircle, RefreshCw } from "lucide-react";

interface CanvasSimulatorProps {
  gun: GunConfig;
  scopes: Record<ScopeId, ScopeConfig>;
  activeScopeId: ScopeId;
  attachments: Record<string, Attachment | null>;
  settings: SimulatorSettings;
  stance: Stance;
  setStance: (stance: Stance) => void;
  onStatsUpdate: (stats: SimulationStats) => void;
  onFire: (currentAmmo: number) => void;
  onReloadStart: () => void;
  onReloadComplete: (ammoCount: number) => void;
  currentAmmo: number;
  setCurrentAmmo: React.Dispatch<React.SetStateAction<number>>;
  isReloading: boolean;
  setIsReloading: React.Dispatch<React.SetStateAction<boolean>>;
  clearStatsTrigger: number;
}

export const CanvasSimulator: React.FC<CanvasSimulatorProps> = ({
  gun,
  scopes,
  activeScopeId,
  attachments,
  settings,
  stance,
  setStance,
  onStatsUpdate,
  onFire,
  onReloadStart,
  onReloadComplete,
  currentAmmo,
  setCurrentAmmo,
  isReloading,
  setIsReloading,
  clearStatsTrigger
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Input states
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [isADS, setIsADS] = useState(false); // Aim Down Sights (정조준)
  const [isFiring, setIsFiring] = useState(false);
  const [isHoldingBreath, setIsHoldingBreath] = useState(false); // Shift key

  // Simulation physics coordinates
  // targetOffset tracks where the target center is relative to the center of the screen
  const targetOffsetRef = useRef({ x: 0, y: 0 });
  const movingTargetXRef = useRef(0); // Offset for moving targets
  const movingTargetDirectionRef = useRef(1); // 1 = right, -1 = left
  
  // Recoil system tracker
  const shotIndexRef = useRef(0);
  const lastShotTimeRef = useRef(0);
  const currentSprayShotsRef = useRef<Shot[]>([]);
  
  // Animation factors
  const muzzleFlashTimerRef = useRef(0); // in frames / ms
  const cameraShakeRef = useRef({ x: 0, y: 0 });
  const idleSwayTimerRef = useRef(0);

  // Target types
  const [targetType, setTargetType] = useState<"circular" | "silhouette">("silhouette");

  // Multipliers computed from attachments and stances
  const getRecoilMultipliers = useCallback(() => {
    let vertMult = 1.0;
    let horizMult = 1.0;
    let firstShotMult = 1.0;
    let swayMult = 1.0;

    // Apply attachments
    (Object.values(attachments) as (Attachment | null)[]).forEach((att) => {
      if (att) {
        vertMult *= att.verticalRecoilMult;
        horizMult *= att.horizontalRecoilMult;
        firstShotMult *= att.firstShotRecoilMult;
        swayMult *= att.swayMult;
      }
    });

    // Apply stance
    if (stance === Stance.CROUCHING) {
      vertMult *= 0.80; // 20% vertical reduction
      horizMult *= 0.85; // 15% horizontal reduction
      swayMult *= 0.70;
    } else if (stance === Stance.PRONE) {
      vertMult *= 0.60; // 40% vertical reduction
      horizMult *= 0.65; // 35% horizontal reduction
      swayMult *= 0.40;
    }

    // Hold breath reduces sway to 0.15 of base
    if (isHoldingBreath) {
      swayMult *= 0.15;
    }

    return { vertMult, horizMult, firstShotMult, swayMult };
  }, [attachments, stance, isHoldingBreath]);

  // Clean / reset simulation shots
  const clearSpray = useCallback(() => {
    currentSprayShotsRef.current = [];
    shotIndexRef.current = 0;
    targetOffsetRef.current = { x: 0, y: 0 };
    onStatsUpdate({
      shotsFired: 0,
      shotsHit: 0,
      hitPercentage: 0,
      averageScore: 0,
      spraySequence: [],
      recoilControlScore: 100
    });
  }, [onStatsUpdate]);

  // Reload action
  const handleReload = useCallback(() => {
    if (isReloading) return;
    
    // Check if we need a reload
    const maxCapacity = attachments.mag_ext || attachments.mag_ext_quick 
      ? gun.extendedCapacity 
      : gun.magazineCapacity;
      
    if (currentAmmo === maxCapacity) return;

    setIsReloading(true);
    setIsFiring(false);
    onReloadStart();
    audio.playReload();

    let reloadTime = gun.reloadTimeMs;
    // Apply quickdraw magazine reduction (30% faster reload)
    if (attachments.mag_quick || attachments.mag_ext_quick) {
      reloadTime *= 0.7;
    }

    setTimeout(() => {
      setCurrentAmmo(maxCapacity);
      setIsReloading(false);
      onReloadComplete(maxCapacity);
    }, reloadTime);
  }, [gun, currentAmmo, attachments, isReloading, onReloadStart, onReloadComplete, setCurrentAmmo, setIsReloading]);

  // Monitor clear triggers from parent
  const lastClearTriggerRef = useRef(0);
  useEffect(() => {
    if (clearStatsTrigger > lastClearTriggerRef.current) {
      clearSpray();
      lastClearTriggerRef.current = clearStatsTrigger;
    }
  }, [clearStatsTrigger, clearSpray]);

  // Handle pointer lock state changes
  useEffect(() => {
    const handleLockChange = () => {
      const locked = document.pointerLockElement === canvasRef.current;
      setIsPointerLocked(locked);
      if (!locked) {
        setIsFiring(false);
        setIsADS(false);
      }
    };
    document.addEventListener("pointerlockchange", handleLockChange);
    return () => {
      document.removeEventListener("pointerlockchange", handleLockChange);
    };
  }, []);

  // Set up Keyboard controls (R for reload, C for crouch, Z for prone, Shift for hold breath)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      
      // Don't intercept shortcuts if typing elsewhere
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA") {
        return;
      }

      if (key === "r") {
        handleReload();
      } else if (key === "c") {
        audio.playClick();
        setStance(stance === Stance.CROUCHING ? Stance.STANDING : Stance.CROUCHING);
      } else if (key === "z") {
        audio.playClick();
        setStance(stance === Stance.PRONE ? Stance.STANDING : Stance.PRONE);
      } else if (e.key === "Shift") {
        setIsHoldingBreath(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        setIsHoldingBreath(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [stance, handleReload, setStance]);

  // Calculate ring score or silhouette score for hit coordinates
  const calculateScore = (x: number, y: number): { hit: boolean; score: number } => {
    if (targetType === "circular") {
      const distance = Math.sqrt(x * x + y * y);
      // Let's assume the outer ring (1 point) is at radius 160px, bullseye is within 16px
      const maxRadius = 160;
      if (distance > maxRadius) {
        return { hit: false, score: 0 };
      }
      // Linear score from 10 to 1
      const score = Math.max(1, Math.min(10, Math.ceil(10 - (distance / maxRadius) * 10)));
      return { hit: true, score };
    } else {
      // Silhouette Target Scoring
      // Human shape approximated by boxes
      // x, y are relative to target center

      // Head: Circle around (0, -110) with radius 28
      const headDist = Math.sqrt(x * x + (y + 110) * (y + 110));
      if (headDist <= 28) {
        return { hit: true, score: 10 }; // Headshot!
      }

      // Torso High: Box from x: -45 to 45, y: -80 to 0
      if (x >= -45 && x <= 45 && y >= -80 && y <= 0) {
        // Closer to center (0, -40) gives 9, otherwise 8
        const coreDist = Math.sqrt(x * x + (y + 40) * (y + 40));
        return { hit: true, score: coreDist < 25 ? 9 : 8 };
      }

      // Torso Low/Hips: Box from x: -40 to 40, y: 0 to 70
      if (x >= -40 && x <= 40 && y >= 0 && y <= 70) {
        return { hit: true, score: 7 };
      }

      // Limbs: Neck / shoulders / thigh boxes
      // Left shoulder: x: -65 to -45, y: -70 to -20
      // Right shoulder: x: 45 to 65, y: -70 to -20
      if (((x >= -65 && x <= -45) || (x >= 45 && x <= 65)) && y >= -70 && y <= -20) {
        return { hit: true, score: 6 };
      }

      // Thighs: x: -35 to 35, y: 70 to 140
      if (x >= -35 && x <= 35 && y >= 70 && y <= 140) {
        return { hit: true, score: 5 };
      }

      return { hit: false, score: 0 };
    }
  };

  // Fire a single bullet
  const fireShot = () => {
    if (isReloading || currentAmmo <= 0) {
      if (currentAmmo <= 0) {
        handleReload();
      }
      return;
    }

    const now = Date.now();
    const activeScope = scopes[activeScopeId];
    const { vertMult, horizMult, firstShotMult } = getRecoilMultipliers();

    // 1. Decrement ammo
    const nextAmmo = currentAmmo - 1;
    setCurrentAmmo(nextAmmo);
    onFire(nextAmmo);

    // 2. Play gun sound
    const hasSuppressor = attachments.muzzle?.id === "supp";
    audio.playShot(gun.ammoType, hasSuppressor);

    // 3. Compute recoil increments for this shot index
    const shotIdx = shotIndexRef.current;
    
    // Recoil gets progressively stronger or slightly plateaus
    // PUBG pattern: initial shots have stable vertical, middle shots jump, horizontal gets wider
    const baseVert = gun.baseVerticalRecoil;
    let vertRecoilIncrement = baseVert * (1 + Math.min(10, shotIdx) * 0.04);
    
    // First shot multiplier (초탄 반동)
    if (shotIdx === 0) {
      vertRecoilIncrement *= gun.firstShotMultiplier * firstShotMult;
    }

    // Apply scope magnification to recoil. In PUBG, higher magnification scopes
    // make recoil look much larger on screen because everything is zoomed in!
    // We scale the visual recoil jump proportionally to scope magnification.
    const magFactor = activeScope.magnification;
    
    // Apply final multipliers (attachments + stance)
    const finalVertRecoil = vertRecoilIncrement * vertMult * magFactor;
    
    // Horizontal recoil is alternating left/right with noise
    // We use a random walk with high-frequency alternation
    const randomSide = Math.random() > 0.5 ? 1 : -1;
    const baseHoriz = gun.baseHorizontalRecoil;
    // Horizontal gets wider as spray goes on
    const horizProgressFactor = 1.0 + Math.min(25, shotIdx) * 0.03;
    const horizSwayIncrement = baseHoriz * horizProgressFactor * (0.3 + Math.random() * 0.7) * randomSide;
    const finalHorizRecoil = horizSwayIncrement * horizMult * magFactor;

    // Apply the recoil push directly to the targetOffset
    // Recoil pushes crosshair UP and sideways, which means target moves DOWN and opposite sideways on screen
    targetOffsetRef.current.y += finalVertRecoil;
    targetOffsetRef.current.x -= finalHorizRecoil;

    // Camera kick / recoil shock shake (temporary camera displacement)
    cameraShakeRef.current = {
      x: (Math.random() - 0.5) * 4 * magFactor,
      y: (1 + Math.random()) * 3 * magFactor
    };

    // Muzzle flash trigger
    muzzleFlashTimerRef.current = 4; // visible for 4 frames

    // 4. Record bullet hit location relative to target center
    // We factor in standard bullet spread (randomness from barrel accuracy)
    const spreadAngle = (1.5 / magFactor) * (isADS ? 0.2 : 1.5); // Spread is huge in hip-fire, tiny in ADS
    const spreadX = (Math.random() - 0.5) * spreadAngle * gun.recoilRandomness;
    const spreadY = (Math.random() - 0.5) * spreadAngle * gun.recoilRandomness;

    // The shot landing position on the target is the negation of targetOffset (reticle is at screen center)
    // plus moving target's current horizontal offset!
    const hitX = -targetOffsetRef.current.x + spreadX - movingTargetXRef.current;
    const hitY = -targetOffsetRef.current.y + spreadY;

    // Scale back to target distance (meters) relative coordinate system for correct scoring.
    // At higher distances, the target is visually smaller, so a visual pixel displacement corresponds
    // to a much larger physical coordinate displacement on the actual target.
    // Target base reference is at 10 meters.
    const physicalX = hitX * (settings.targetDistance / 10) / magFactor;
    const physicalY = hitY * (settings.targetDistance / 10) / magFactor;

    const { hit, score } = calculateScore(physicalX, physicalY);

    if (hit) {
      audio.playTargetHit(score);
    }

    const shotRecord: Shot = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: now,
      targetX: physicalX,
      targetY: physicalY,
      shotIndex: shotIdx,
      isHit: hit,
      ringScore: score
    };

    currentSprayShotsRef.current.push(shotRecord);
    shotIndexRef.current += 1;
    lastShotTimeRef.current = now;

    // 5. Update parent statistics
    const seq = currentSprayShotsRef.current;
    const shotsFired = seq.length;
    const shotsHit = seq.filter((s) => s.isHit).length;
    const hitPercentage = shotsFired > 0 ? Math.round((shotsHit / shotsFired) * 100) : 0;
    const averageScore = shotsHit > 0 ? parseFloat((seq.reduce((sum, s) => sum + s.ringScore, 0) / shotsFired).toFixed(1)) : 0;

    // Recoil control score formula: based on dispersion of the shot grouping
    // High control score means shots are tightly clustered around center (0,0)
    const dispersionSum = seq.reduce((sum, s) => {
      const dist = Math.sqrt(s.targetX * s.targetX + s.targetY * s.targetY);
      return sum + dist;
    }, 0);
    const avgDispersion = shotsFired > 0 ? dispersionSum / shotsFired : 0;
    // 0 dispersion = 100%, 150px physical dispersion = 0%
    const recoilControlScore = Math.max(0, Math.min(100, Math.round(100 - (avgDispersion / 1.8))));

    onStatsUpdate({
      shotsFired,
      shotsHit,
      hitPercentage,
      averageScore,
      spraySequence: [...seq],
      recoilControlScore
    });
  };

  // Handle Mouse movement (Pointer Lock) or drag-aim
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isPointerLocked && !isFiring) return;

    let dx = 0;
    let dy = 0;

    if (isPointerLocked) {
      dx = e.movementX;
      dy = e.movementY;
    }

    if (dx === 0 && dy === 0) return;

    // Apply sensitivities
    const sens = settings.mouseSensitivity * 0.06;
    const vertSens = sens * settings.verticalSensitivityRatio;

    // When we move mouse down (positive dy), we pull the reticle down,
    // which visually moves the target UP relative to the screen center reticle.
    // Hence: targetOffset.y -= dy * vertSens
    // And targetOffset.x += dx * sens (moving mouse right moves target left, so targetOffset.x -= dx * sens)
    targetOffsetRef.current.x -= dx * sens;
    targetOffsetRef.current.y -= dy * vertSens;
  }, [isPointerLocked, isFiring, settings]);

  // Hook up document mousemove listener when pointer lock is active
  useEffect(() => {
    if (isPointerLocked) {
      document.addEventListener("mousemove", handleMouseMove);
    }
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
    };
  }, [isPointerLocked, handleMouseMove]);

  // Handle click-drag fallback for non-pointerlock users
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    audio.playClick();
    
    // Left click
    if (e.button === 0) {
      if (settings.usePointerLock) {
        // Request pointer lock
        canvasRef.current?.requestPointerLock();
      } else {
        // Fallback drag-aim shooting mode
        setIsFiring(true);
      }
    } 
    // Right click - Hold for ADS
    else if (e.button === 2) {
      e.preventDefault();
      setIsADS(true);
    }
  };

  const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 0 && !settings.usePointerLock) {
      setIsFiring(false);
    } else if (e.button === 2) {
      e.preventDefault();
      setIsADS(false);
    }
  };

  // Set up pointer lock mouse click trigger for firing
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvasRef.current) return;
      if (e.button === 0) {
        setIsFiring(true);
      } else if (e.button === 2) {
        setIsADS(true);
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (document.pointerLockElement !== canvasRef.current) return;
      if (e.button === 0) {
        setIsFiring(false);
      } else if (e.button === 2) {
        setIsADS(false);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  // Frame tick loop for handling:
  // - Fully Automatic firing cadence
  // - Camera centering / recoil recovery decay
  // - Moving target animations
  // - Canvas redraws
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Update canvas size responsive to parent container
    const resizeCanvas = () => {
      if (containerRef.current && canvasRef.current) {
        canvasRef.current.width = containerRef.current.clientWidth;
        canvasRef.current.height = containerRef.current.clientHeight;
      }
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const fireInterval = 60000 / gun.rpm;

    const tick = () => {
      const now = Date.now();
      const activeScope = scopes[activeScopeId];
      const { swayMult } = getRecoilMultipliers();

      // 1. Core Firing Cadence (Auto vs Single)
      if (isFiring && !isReloading && currentAmmo > 0) {
        if (gun.id === GunId.AKM || gun.id === GunId.BERYL || gun.id === GunId.M416 || gun.id === GunId.SCAR_L) {
          // Automatic or Single
          const timeSinceLast = now - lastShotTimeRef.current;
          if (timeSinceLast >= fireInterval) {
            fireShot();
          }
        }
      }

      // 2. Moving target calculations
      if (settings.isTargetMoving) {
        const bound = 150; // boundary of horizontal target track
        movingTargetXRef.current += settings.targetMovementSpeed * movingTargetDirectionRef.current;
        if (Math.abs(movingTargetXRef.current) > bound) {
          movingTargetDirectionRef.current *= -1; // bounce back
        }
      } else {
        // smoothly recenter moving target
        movingTargetXRef.current *= 0.9;
      }

      // 3. Camera Idle Sway (breathing simulation)
      idleSwayTimerRef.current += 0.03;
      let swayX = 0;
      let swayY = 0;
      if (isADS) {
        // Gentle breathing sway, influenced by scope magnification, attachments, hold breath, and stance
        const baseSwayAmplitude = 1.2 * activeScope.magnification * swayMult;
        swayX = Math.sin(idleSwayTimerRef.current * 1.5) * baseSwayAmplitude;
        swayY = Math.cos(idleSwayTimerRef.current * 0.9) * baseSwayAmplitude * 1.3;
      }

      // 4. Dampen camera recoil kick back to zero over time
      cameraShakeRef.current.x *= 0.85;
      cameraShakeRef.current.y *= 0.85;

      // 5. Muzzle Flash Decay
      if (muzzleFlashTimerRef.current > 0) {
        muzzleFlashTimerRef.current--;
      }

      // -----------------------------------------------------------
      // CANVAS RENDERING
      // -----------------------------------------------------------
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      // Clear Screen
      ctx.fillStyle = "#0c111d"; // Dark tactical theme background
      ctx.fillRect(0, 0, w, h);

      // Draw Grid on Background to give visual feedback of aiming movement
      ctx.strokeStyle = "rgba(100, 116, 139, 0.08)";
      ctx.lineWidth = 1;
      const gridSize = 40;
      // Apply offset to background grid for immersive spatial feeling!
      const gridOffsetX = (targetOffsetRef.current.x + movingTargetXRef.current * activeScope.magnification) % gridSize;
      const gridOffsetY = (targetOffsetRef.current.y) % gridSize;
      
      for (let x = gridOffsetX; x < w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = gridOffsetY; y < h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, h);
        ctx.stroke();
      }

      // DRAW THE RANGE BACKGROUND & STANDS
      // Firing lane lines
      ctx.strokeStyle = "rgba(71, 85, 105, 0.15)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 300, h);
      ctx.lineTo(cx + targetOffsetRef.current.x - 100, cy + targetOffsetRef.current.y + 150);
      ctx.moveTo(cx + 300, h);
      ctx.lineTo(cx + targetOffsetRef.current.x + 100, cy + targetOffsetRef.current.y + 150);
      ctx.stroke();

      // Draw Target track for moving targets
      if (settings.isTargetMoving) {
        ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        const startTrackX = cx + targetOffsetRef.current.x - 150 * activeScope.magnification;
        const endTrackX = cx + targetOffsetRef.current.x + 150 * activeScope.magnification;
        const trackY = cy + targetOffsetRef.current.y + 160;
        ctx.moveTo(startTrackX, trackY);
        ctx.lineTo(endTrackX, trackY);
        ctx.stroke();
        
        // draw track supports
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(startTrackX - 4, trackY, 8, 30);
        ctx.fillRect(endTrackX - 4, trackY, 8, 30);
      }

      // Visual scaling factors based on DISTANCE and SCOPE ZOOM
      // Distance scale: At 5m, size is huge (scaled up). At 50m, target is tiny.
      // Base reference distance is 10m.
      const baseDistanceScale = 10 / settings.targetDistance;
      
      // ADS Scope zoom scales the entire image inside the optic!
      const scopeZoomScale = isADS ? activeScope.magnification : 1.0;
      const finalVisualScale = baseDistanceScale * scopeZoomScale;

      // Draw active targets
      // Calculate target screen position factoring in camera displacement, sway, and shake
      const targetScreenX = cx + targetOffsetRef.current.x + (movingTargetXRef.current * scopeZoomScale) + cameraShakeRef.current.x + swayX;
      const targetScreenY = cy + targetOffsetRef.current.y + cameraShakeRef.current.y + swayY;

      // Draw main target stands
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(targetScreenX - 3, targetScreenY, 6, 180 * baseDistanceScale);

      // Save context to apply scale transformations
      ctx.save();
      ctx.translate(targetScreenX, targetScreenY);
      ctx.scale(finalVisualScale, finalVisualScale);

      // --- Draw target board ---
      if (targetType === "circular") {
        // Standard Bullseye Ring Target
        const ringColors = ["#ffffff", "#ffffff", "#000000", "#000000", "#3b82f6", "#3b82f6", "#ef4444", "#ef4444", "#eab308", "#eab308"];
        const ringRadii = [160, 144, 128, 112, 96, 80, 64, 48, 32, 16];

        ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#020617"; // back backing plate
        ctx.beginPath();
        ctx.arc(0, 0, 165, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0; // reset

        // Draw circles from outer to inner
        ringRadii.forEach((radius, index) => {
          ctx.fillStyle = ringColors[index];
          ctx.beginPath();
          ctx.arc(0, 0, radius, 0, Math.PI * 2);
          ctx.fill();
          
          // Draw thin rings outline
          ctx.strokeStyle = index < 2 ? "rgba(0,0,0,0.15)" : "rgba(255,255,255,0.2)";
          ctx.lineWidth = 1;
          ctx.stroke();

          // Write ring numbers on x axis
          if (index % 2 === 0 && radius > 30) {
            ctx.fillStyle = index < 4 ? "#94a3b8" : "#ffffff";
            ctx.font = "bold 9px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText((index + 1).toString(), radius - 8, 0);
            ctx.fillText((index + 1).toString(), -radius + 8, 0);
          }
        });

        // Bullseye tiny black dot
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();

      } else {
        // Detailed Silhouette Target (PUBG training style human dummy)
        ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
        ctx.shadowBlur = 12;

        // Silhouette Board outer silhouette (Muted grey-slate military body)
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 3;

        ctx.beginPath();
        // Head
        ctx.arc(0, -110, 28, 0, Math.PI * 2);
        // Neck/Shoulders and Torso
        ctx.moveTo(-15, -85);
        ctx.lineTo(-45, -80); // shoulder left
        ctx.lineTo(-45, 0);   // left side torso
        ctx.lineTo(-40, 70);  // left hip
        ctx.lineTo(-30, 140); // left thigh bottom
        ctx.lineTo(30, 140);  // right thigh bottom
        ctx.lineTo(40, 70);   // right hip
        ctx.lineTo(45, 0);    // right side torso
        ctx.lineTo(45, -80);  // shoulder right
        ctx.lineTo(15, -85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0; // reset

        // Draw Scoring Areas within silhouette
        // Head center circle
        ctx.fillStyle = "rgba(239, 68, 68, 0.15)";
        ctx.strokeStyle = "#f87171";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, -110, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("HEAD", 0, -110);

        // Core Chest/Heart high score circle
        ctx.fillStyle = "rgba(249, 115, 22, 0.1)";
        ctx.strokeStyle = "#fb923c";
        ctx.beginPath();
        ctx.arc(0, -40, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillText("X", 0, -40);

        // Grid lines inside silhouette for training texture
        ctx.strokeStyle = "rgba(100, 116, 139, 0.3)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-45, -30);
        ctx.lineTo(45, -30);
        ctx.moveTo(-45, 20);
        ctx.lineTo(45, 20);
        ctx.moveTo(0, -80);
        ctx.lineTo(0, 140);
        ctx.stroke();

        // Label scoring rings
        ctx.fillStyle = "#cbd5e1";
        ctx.font = "10px monospace";
        ctx.fillText("8", 0, -60);
        ctx.fillText("9", 0, -15);
        ctx.fillText("7", 0, 45);
        ctx.fillText("5", 0, 105);
      }

      // Draw shot placement references (Bullet Holes) on Target Board
      currentSprayShotsRef.current.forEach((shot, index) => {
        // Bullet hole center
        ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
        ctx.strokeStyle = "rgba(248, 250, 252, 0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(shot.targetX, shot.targetY, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Draw shot index sequence number next to bullet hole (helps track recoil progress)
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 6.5px monospace";
        ctx.fillText((index + 1).toString(), shot.targetX + 6, shot.targetY - 1);
      });

      // Restore target context scale transformations
      ctx.restore();

      // -----------------------------------------------------------
      // DRAW REFERENCE RECOIL PATTERN OVERLAY
      // -----------------------------------------------------------
      if (settings.showRecoilPattern) {
        ctx.strokeStyle = "rgba(249, 115, 22, 0.45)"; // Orange guideline
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();

        // Start drawing from targetScreenX, targetScreenY
        let patternX = targetScreenX;
        let patternY = targetScreenY;
        ctx.moveTo(patternX, patternY);

        const baseVert = gun.baseVerticalRecoil;
        const baseHoriz = gun.baseHorizontalRecoil;
        const { vertMult, horizMult } = getRecoilMultipliers();

        // Simulate a standard uncompensated 30-round spray pattern
        // (climbing up, slightly drifting left/right as a general trend)
        let simulatedHorizWalk = 0;
        for (let i = 0; i < Math.min(30, gun.magazineCapacity); i++) {
          let vStep = baseVert * (1 + Math.min(10, i) * 0.04);
          if (i === 0) vStep *= gun.firstShotMultiplier;
          
          patternY -= vStep * vertMult * scopeZoomScale * baseDistanceScale;
          
          // Pattern guideline drifts slightly to give user sense of horizontal jump
          const stepHorizTrend = Math.sin(i * 0.3) * baseHoriz * 0.4;
          simulatedHorizWalk += stepHorizTrend;
          const currentPatternX = targetScreenX - (simulatedHorizWalk * horizMult * scopeZoomScale * baseDistanceScale);
          
          ctx.lineTo(currentPatternX, patternY);
        }
        ctx.stroke();
        ctx.setLineDash([]); // reset

        // Draw indicator label
        ctx.fillStyle = "rgba(249, 115, 22, 0.8)";
        ctx.font = "9px monospace";
        ctx.fillText("← 무제어 반동 패턴 가이드 (Uncontrolled Recoil Pattern)", targetScreenX + 35, patternY - 10);
      }

      // -----------------------------------------------------------
      // DRAW VISUAL BULLET IMPACT SPARK EFFECTS
      // -----------------------------------------------------------
      if (muzzleFlashTimerRef.current > 0) {
        // Draw Muzzle Flash at center if ADS, or slightly offset representing the gun nozzle
        ctx.save();
        ctx.translate(cx, cy);

        // draw fiery flash
        const flashRadius = (20 + Math.random() * 25) * (isADS ? 0.75 : 1.2);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, flashRadius);
        grad.addColorStop(0, "rgba(255, 244, 200, 0.95)");
        grad.addColorStop(0.3, "rgba(253, 186, 116, 0.8)");
        grad.addColorStop(0.7, "rgba(239, 68, 68, 0.3)");
        grad.addColorStop(1, "rgba(239, 68, 68, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        // Star shape for muzzle flare
        const spikes = 6;
        const outerRad = flashRadius;
        const innerRad = flashRadius * 0.4;
        let rot = (Math.PI / 2) * 3;
        let x = 0;
        let y = 0;
        const step = Math.PI / spikes;

        ctx.moveTo(0, -outerRad);
        for (let i = 0; i < spikes; i++) {
          x = Math.cos(rot) * outerRad;
          y = Math.sin(rot) * outerRad;
          ctx.lineTo(x, y);
          rot += step;

          x = Math.cos(rot) * innerRad;
          y = Math.sin(rot) * innerRad;
          ctx.lineTo(x, y);
          rot += step;
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // -----------------------------------------------------------
      // DRAW SCOPE / WEAPON RETICLE OVERLAYS
      // -----------------------------------------------------------
      if (!isADS) {
        // --- HIP-FIRE RETICLE ---
        ctx.strokeStyle = "rgba(0, 255, 102, 0.7)"; // Glowing neon green
        ctx.lineWidth = 1.8;
        
        // Reticle moves wider based on movement or firing
        const hipSpread = 14 + (isFiring ? 25 : 0) + (stance === Stance.STANDING ? 4 : 0);

        ctx.beginPath();
        // Left
        ctx.moveTo(cx - hipSpread - 8, cy);
        ctx.lineTo(cx - hipSpread, cy);
        // Right
        ctx.moveTo(cx + hipSpread, cy);
        ctx.lineTo(cx + hipSpread + 8, cy);
        // Top
        ctx.moveTo(cx, cy - hipSpread - 8);
        ctx.lineTo(cx, cy - hipSpread);
        // Bottom
        ctx.moveTo(cx, cy + hipSpread);
        ctx.lineTo(cx, cy + hipSpread + 8);
        ctx.stroke();

        // Center tiny dot
        ctx.fillStyle = "rgba(0, 255, 102, 0.8)";
        ctx.beginPath();
        ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Display ADS notification hint
        ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("우클릭: 정조준(ADS) | 좌클릭 유지: 사격 및 마우스 내리기", cx, cy + 120);

      } else {
        // --- ADS OPTICS HOUSING & RETICLES ---
        const retColor = activeScope.reticleColor;

        if (activeScopeId === ScopeId.IRON_SIGHT) {
          // Iron Sight: draw stylized metallic gun barrel sights
          ctx.strokeStyle = "#475569";
          ctx.fillStyle = "#1e293b";
          ctx.lineWidth = 3;

          // Rear notches (left and right sides of view)
          ctx.beginPath();
          ctx.moveTo(cx - 90, h);
          ctx.lineTo(cx - 40, cy + 40);
          ctx.lineTo(cx - 20, cy + 40);
          ctx.lineTo(cx - 20, h);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(cx + 90, h);
          ctx.lineTo(cx + 40, cy + 40);
          ctx.lineTo(cx + 20, cy + 40);
          ctx.lineTo(cx + 20, h);
          ctx.fill();
          ctx.stroke();

          // Front Sight post (pin in center)
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.moveTo(cx - 5, h);
          ctx.lineTo(cx - 4, cy + 10);
          ctx.lineTo(cx + 4, cy + 10);
          ctx.lineTo(cx + 5, h);
          ctx.fill();

          // Highlight tip
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(cx - 2, cy + 10, 4, 3);

        } else if (activeScopeId === ScopeId.RED_DOT) {
          // --- RED DOT SIGHT (1x) ---
          ctx.strokeStyle = "rgba(30, 41, 59, 0.85)";
          ctx.lineWidth = 20;
          ctx.beginPath();
          ctx.arc(cx, cy, 190, 0, Math.PI * 2);
          ctx.stroke();

          // Thin inner glass ring
          ctx.strokeStyle = "rgba(56, 189, 248, 0.25)"; // Cyan glass reflection
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 180, 0, Math.PI * 2);
          ctx.stroke();

          // Red Dot Center Point
          ctx.shadowColor = retColor;
          ctx.shadowBlur = 10;
          ctx.fillStyle = retColor;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0; // reset

        } else {
          // --- HIGH POWER MAGNIFIED SCOPES (2x, 3x, 4x, 6x) ---
          const scopeRadius = Math.min(w, h) * 0.44;

          // Scope Outer Black Housing (Vignette frame)
          ctx.fillStyle = "rgba(2, 6, 23, 0.95)";
          ctx.beginPath();
          ctx.rect(0, 0, w, h);
          // Punch a circular hole in the center for the scope view
          ctx.arc(cx, cy, scopeRadius, 0, Math.PI * 2, true);
          ctx.fill();

          // Scope inner metallic rim
          ctx.strokeStyle = "#1e293b";
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(cx, cy, scopeRadius, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = "#334155";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, scopeRadius - 4, 0, Math.PI * 2);
          ctx.stroke();

          // Magnification label
          ctx.fillStyle = "#64748b";
          ctx.font = "bold 11px monospace";
          ctx.textAlign = "center";
          ctx.fillText(`${activeScope.name.split(" ")[0]}`, cx, cy - scopeRadius + 22);

          // DRAW RETICLE SPECIFICS
          ctx.strokeStyle = retColor;
          ctx.fillStyle = retColor;
          ctx.shadowColor = "rgba(0,0,0,0.5)";
          ctx.shadowBlur = 2;

          if (activeScopeId === ScopeId.SCOPE_2X) {
            // 2x: Circle with center dot
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 35, 0, Math.PI * 2);
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(cx, cy, 2, 0, Math.PI * 2);
            ctx.fill();

          } else if (activeScopeId === ScopeId.SCOPE_3X) {
            // 3x: Red Chevron (upside down V) and horizontal lines
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - 10, cy + 6);
            ctx.lineTo(cx, cy - 6);
            ctx.lineTo(cx + 10, cy + 6);
            ctx.stroke();

            // central vertical tick
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 6);
            ctx.lineTo(cx, cy + 30);
            ctx.stroke();

            // Horizontal hash marks
            ctx.beginPath();
            ctx.moveTo(cx - 5, cy + 16); ctx.lineTo(cx + 5, cy + 16);
            ctx.moveTo(cx - 8, cy + 26); ctx.lineTo(cx + 8, cy + 26);
            ctx.stroke();

          } else if (activeScopeId === ScopeId.SCOPE_4X) {
            // 4x: Classic Crosshair with red illuminated cross-chevron in center
            ctx.strokeStyle = "rgba(15, 23, 42, 0.8)"; // Outer lines are thin black
            ctx.lineWidth = 1.5;
            
            ctx.beginPath();
            // Outer thick crosshair lines
            ctx.moveTo(cx - scopeRadius, cy); ctx.lineTo(cx - 45, cy);
            ctx.moveTo(cx + 45, cy); ctx.lineTo(cx + scopeRadius, cy);
            ctx.moveTo(cx, cy - scopeRadius); ctx.lineTo(cx, cy - 45);
            ctx.moveTo(cx, cy + 45); ctx.lineTo(cx, cy + scopeRadius);
            ctx.stroke();

            // Red illuminated center chevron & cross
            ctx.strokeStyle = retColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - 8, cy + 5);
            ctx.lineTo(cx, cy - 4);
            ctx.lineTo(cx + 8, cy + 5);
            ctx.stroke();

            // vertical grid drop ticks
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 5);
            ctx.lineTo(cx, cy + 65);
            ctx.stroke();

            // Rangefinder hashes
            ctx.beginPath();
            ctx.moveTo(cx - 15, cy + 18); ctx.lineTo(cx + 15, cy + 18); // 100m
            ctx.moveTo(cx - 10, cy + 32); ctx.lineTo(cx + 10, cy + 32); // 200m
            ctx.moveTo(cx - 6, cy + 46); ctx.lineTo(cx + 6, cy + 46);   // 300m
            ctx.moveTo(cx - 4, cy + 58); ctx.lineTo(cx + 4, cy + 58);   // 400m
            ctx.stroke();

          } else if (activeScopeId === ScopeId.SCOPE_6X) {
            // 6x: Intricate sniper crosshair, dots, circle grid
            ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
            ctx.lineWidth = 1.5;
            
            ctx.beginPath();
            ctx.moveTo(cx - scopeRadius, cy); ctx.lineTo(cx - 20, cy);
            ctx.moveTo(cx + 20, cy); ctx.lineTo(cx + scopeRadius, cy);
            ctx.moveTo(cx, cy - scopeRadius); ctx.lineTo(cx, cy - 20);
            ctx.moveTo(cx, cy + 20); ctx.lineTo(cx, cy + scopeRadius);
            ctx.stroke();

            // Red illuminated mil-dots and circle in the center
            ctx.strokeStyle = retColor;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, 14, 0, Math.PI * 2);
            ctx.stroke();

            ctx.fillStyle = retColor;
            ctx.beginPath();
            ctx.arc(cx, cy, 2, 0, Math.PI * 2);
            ctx.fill();

            // Drop ticks on vertical line
            ctx.beginPath();
            for (let d = 25; d <= 120; d += 20) {
              ctx.moveTo(cx - 6, cy + d);
              ctx.lineTo(cx + 6, cy + d);
            }
            ctx.stroke();
          }

          ctx.shadowBlur = 0; // reset
        }
      }

      // -----------------------------------------------------------
      // DRAW HUD INFO OVERLAYS (STANCE, MOVEMENT HINTS)
      // -----------------------------------------------------------
      // Hold breath HUD overlay
      if (isHoldingBreath && isADS) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.9)"; // Nice cyan breath
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("숨참기 활성화됨 (BREATH HELD)", 24, h - 30);
      }

      animationFrameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [
    gun,
    scopes,
    activeScopeId,
    attachments,
    settings,
    stance,
    isADS,
    isFiring,
    isReloading,
    isHoldingBreath,
    currentAmmo,
    targetType,
    getRecoilMultipliers
  ]);

  return (
    <div className="relative w-full h-full flex flex-col bg-black rounded-xl overflow-hidden border border-white/10" ref={containerRef}>
      {/* Simulation Header with Quick Toggles */}
      <div className="absolute top-6 left-6 z-10 flex gap-2">
        <button
          id="btn-target-sil"
          onClick={() => { audio.playClick(); setTargetType("silhouette"); }}
          className={`px-3 py-1.5 text-xs font-mono font-bold rounded border flex items-center gap-1.5 transition-all ${
            targetType === "silhouette"
              ? "bg-yellow-500/20 text-yellow-500 border-yellow-500/40"
              : "bg-white/5 text-white/60 border-slate-700/60 hover:bg-white/10"
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          실루엣 표적 (Silhouette)
        </button>
        <button
          id="btn-target-circ"
          onClick={() => { audio.playClick(); setTargetType("circular"); }}
          className={`px-3 py-1.5 text-xs font-mono font-bold rounded border flex items-center gap-1.5 transition-all ${
            targetType === "circular"
              ? "bg-yellow-500/20 text-yellow-500 border-yellow-500/40"
              : "bg-white/5 text-white/60 border-slate-700/60 hover:bg-white/10"
          }`}
        >
          <Target className="w-3.5 h-3.5" />
          원형 표적 (Circular)
        </button>
      </div>

      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <button
          id="btn-clear-range"
          onClick={() => { audio.playClick(); clearSpray(); }}
          className="px-3 py-1.5 text-xs font-mono font-bold rounded bg-white/10/80 hover:bg-white/10 border border-slate-700/60 text-white/80 flex items-center gap-1.5 transition-all"
          title="표적의 총흔을 깨끗하게 지웁니다"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          총흔 지우기
        </button>
      </div>

      {/* Primary Canvas Drawing Board */}
      <canvas
        id="recoil-simulator-canvas"
        ref={canvasRef}
        onMouseDown={handleCanvasMouseDown}
        onMouseUp={handleCanvasMouseUp}
        onContextMenu={(e) => e.preventDefault()} // Disable right click context menu on game
        className={`w-full flex-grow cursor-crosshair ${
          isPointerLocked ? "pointer-events-auto" : ""
        }`}
      />

      {/* Pointer Lock Notification Cover Overlay */}
      {!isPointerLocked && settings.usePointerLock && (
        <div 
          id="pointer-lock-prompt"
          className="absolute inset-0 bg-black/80 backdrop-blur-[2px] flex flex-col items-center justify-center text-center p-6 z-20 cursor-pointer"
          onClick={() => canvasRef.current?.requestPointerLock()}
        >
          <div className="bg-white/10 border border-white/10 p-8 rounded-2xl max-w-md shadow-2xl flex flex-col items-center gap-4 hover:border-yellow-500/30 transition-colors">
            <div className="w-16 h-16 rounded-full bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center text-yellow-500 animate-pulse">
              <Crosshair className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white font-mono">시뮬레이션 시작</h3>
              <p className="text-xs text-white/60 mt-2 font-sans leading-relaxed">
                이 영역을 클릭하여 <span className="text-yellow-500 font-bold">마우스 잠금(Pointer Lock)</span>을 활성화하세요. 실제 배틀그라운드와 동일하게 360도 마우스 끌어내리기 에임 컨트롤이 가능합니다.
              </p>
            </div>
            <div className="text-[11px] font-mono bg-black px-4 py-2 rounded border border-white/10 text-white/40">
              ESC 키로 자유롭게 마우스를 해제할 수 있습니다
            </div>
          </div>
        </div>
      )}

      {/* HUD Bar at Bottom */}
      <div className="bg-black/60 backdrop-blur-md border-t border-white/10 px-6 py-4 flex flex-wrap gap-4 items-center justify-between font-mono z-10 text-xs">
        {/* Weapon Ammo status */}
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="text-[10px] text-white/40">WEAPON AMMO</span>
            <div className="flex items-end gap-1.5">
              <span className={`text-2xl font-bold tracking-tight leading-none ${currentAmmo === 0 ? "text-red-500 animate-pulse" : "text-white"}`}>
                {currentAmmo}
              </span>
              <span className="text-white/40 text-sm leading-none">
                / {attachments.mag_ext || attachments.mag_ext_quick ? gun.extendedCapacity : gun.magazineCapacity}
              </span>
            </div>
          </div>
          <div className="h-6 w-px bg-white/10" />
          <div className="flex flex-col">
            <span className="text-[10px] text-white/40">MODE</span>
            <span className="text-white/80 font-bold">연사 (AUTO)</span>
          </div>
        </div>

        {/* Stance Indicators */}
        <div className="flex items-center gap-1.5 bg-black p-1.5 rounded-lg border border-white/10">
          <button
            id="btn-stance-stand"
            onClick={() => { audio.playClick(); setStance(Stance.STANDING); }}
            className={`px-3 py-1.5 rounded text-[11px] font-bold transition-all ${
              stance === Stance.STANDING
                ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/30"
                : "text-white/40 hover:text-white/80"
            }`}
          >
            서기 [Stand]
          </button>
          <button
            id="btn-stance-crouch"
            onClick={() => { audio.playClick(); setStance(Stance.CROUCHING); }}
            className={`px-3 py-1.5 rounded text-[11px] font-bold transition-all ${
              stance === Stance.CROUCHING
                ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/30"
                : "text-white/40 hover:text-white/80"
            }`}
            title="반동 감소 -20% (C 키)"
          >
            앉기 [Crouch]
          </button>
          <button
            id="btn-stance-prone"
            onClick={() => { audio.playClick(); setStance(Stance.PRONE); }}
            className={`px-3 py-1.5 rounded text-[11px] font-bold transition-all ${
              stance === Stance.PRONE
                ? "bg-yellow-500/10 text-yellow-500 border border-yellow-500/30"
                : "text-white/40 hover:text-white/80"
            }`}
            title="반동 감소 -40% (Z 키)"
          >
            엎드리기 [Prone]
          </button>
        </div>

        {/* Action instruction shortcut cards */}
        <div className="hidden lg:flex items-center gap-4 text-[11px] text-white/40">
          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-black border border-white/10 text-white/60 rounded">R</kbd>
            <span>재장전</span>
          </div>
          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-black border border-white/10 text-white/60 rounded">Shift</kbd>
            <span>숨참기 (ADS중)</span>
          </div>
          <div className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-black border border-white/10 text-white/60 rounded">C / Z</kbd>
            <span>자세 변경</span>
          </div>
        </div>
      </div>
    </div>
  );
};
