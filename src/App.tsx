/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from "react";
import { GunSelection } from "./components/GunSelection";
import { CanvasSimulator } from "./components/CanvasSimulator";
import { TargetStats } from "./components/TargetStats";
import { SimulatorControls } from "./components/SimulatorControls";
import { GunId, ScopeId, Stance, Attachment, SimulatorSettings, SimulationStats } from "./types";
import { GUNS, SCOPES } from "./data";
import { Crosshair, HelpCircle, Shield, Info, Keyboard, RefreshCw } from "lucide-react";

export default function App() {
  // 1. Core State Managers
  const [selectedGunId, setSelectedGunId] = useState<GunId>(GunId.M416);
  const [activeScopeId, setActiveScopeId] = useState<ScopeId>(ScopeId.RED_DOT);
  const [stance, setStance] = useState<Stance>(Stance.STANDING);
  
  const [selectedAttachments, setSelectedAttachments] = useState<Record<string, Attachment | null>>({
    MUZZLE: null,
    GRIP: null,
    STOCK: null,
    SIGHT: null,
    MAGAZINE: null,
  });

  const [settings, setSettings] = useState<SimulatorSettings>({
    mouseSensitivity: 6.0,
    verticalSensitivityRatio: 1.0,
    targetDistance: 10, // Default 10 meters
    isTargetMoving: false,
    targetMovementSpeed: 2.0,
    showBulletTrace: true,
    showRecoilPattern: true,
    volume: 0.35,
    isMuted: false,
    usePointerLock: true, // Default to true for PUBG style lock
  });

  const [stats, setStats] = useState<SimulationStats>({
    shotsFired: 0,
    shotsHit: 0,
    hitPercentage: 0,
    averageScore: 0,
    spraySequence: [],
    recoilControlScore: 100,
  });

  const [currentAmmo, setCurrentAmmo] = useState<number>(GUNS[selectedGunId].magazineCapacity);
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [clearStatsTrigger, setClearStatsTrigger] = useState<number>(0);

  // Sync callbacks
  const handleStatsUpdate = useCallback((newStats: SimulationStats) => {
    setStats(newStats);
  }, []);

  const handleFire = (ammoCount: number) => {
    // Bullet fired callback (can log or run animations)
  };

  const handleReloadStart = () => {
    setIsReloading(true);
  };

  const handleReloadComplete = (ammoCount: number) => {
    setIsReloading(false);
  };

  const triggerClearAll = () => {
    setClearStatsTrigger((prev) => prev + 1);
  };

  const currentGun = GUNS[selectedGunId];

  return (
    <div className="min-h-screen bg-[#0c0d10] text-gray-200 flex flex-col font-sans selection:bg-yellow-500/30 selection:text-yellow-200">
      
      {/* GLOBAL TACTICAL TOP HEADER */}
      <header className="h-14 border-b border-white/10 bg-black/40 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-yellow-500 text-black px-2 py-0.5 font-black text-xs uppercase">
            Sim-Ops
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-medium tracking-widest text-white/80">
                배틀그라운드 총기 반동제어 시뮬레이터
              </h1>
            </div>
          </div>
        </div>

        {/* Global Reset Controls */}
        <div className="flex gap-2 w-full sm:w-auto text-[10px] font-mono text-white/40 items-center">
          <span className="mr-4 hidden sm:inline">SESSION: <span className="text-yellow-500">ACTIVE</span></span>
          <button
            id="btn-global-reset"
            onClick={triggerClearAll}
            className="flex-1 sm:flex-initial px-4 py-2 text-xs font-bold uppercase tracking-widest bg-white/5 border border-white/10 rounded text-white/80 hover:bg-white/10 transition-colors flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            초기화
          </button>
        </div>
      </header>

      {/* CORE THREE-COLUMN SIMULATOR LAYOUT */}
      <main className="flex-grow p-4 grid grid-cols-1 xl:grid-cols-12 gap-4 max-w-full w-full mx-auto overflow-hidden h-[calc(100vh-100px)]">
        
        {/* COLUMN 1: LEFT PANEL - Gun Configuration & Sights (3 Cols) */}
        <section className="xl:col-span-3 flex flex-col h-full overflow-hidden">
          <GunSelection
            selectedGunId={selectedGunId}
            setSelectedGunId={setSelectedGunId}
            selectedAttachments={selectedAttachments}
            setSelectedAttachments={setSelectedAttachments}
            activeScopeId={activeScopeId}
            setActiveScopeId={setActiveScopeId}
          />
        </section>

        {/* COLUMN 2: CENTER PANEL - Core Canvas Arena Range (6 Cols) */}
        <section className="xl:col-span-6 flex flex-col gap-4 h-full overflow-hidden">
          <div className="flex-grow overflow-hidden border border-white/10 rounded-xl relative">
            <CanvasSimulator
              gun={currentGun}
              scopes={SCOPES}
              activeScopeId={activeScopeId}
              attachments={selectedAttachments}
              settings={settings}
              stance={stance}
              setStance={setStance}
              onStatsUpdate={handleStatsUpdate}
              onFire={handleFire}
              onReloadStart={handleReloadStart}
              onReloadComplete={handleReloadComplete}
              currentAmmo={currentAmmo}
              setCurrentAmmo={setCurrentAmmo}
              isReloading={isReloading}
              setIsReloading={setIsReloading}
              clearStatsTrigger={clearStatsTrigger}
            />
          </div>

          {/* Settings Slider controllers docked beneath the Canvas */}
          <div className="flex-shrink-0">
            <SimulatorControls
              settings={settings}
              setSettings={setSettings}
            />
          </div>
        </section>

        {/* COLUMN 3: RIGHT PANEL - Real-time Analytics & Timelines (3 Cols) */}
        <section className="xl:col-span-3 flex flex-col h-full overflow-hidden">
          <TargetStats
            stats={stats}
          />
        </section>

      </main>

      {/* FOOTER USER GUIDES & GLOSSARY CHEATSHEETS */}
      <footer className="h-10 bg-black border-t border-white/5 flex items-center px-6 overflow-hidden flex-shrink-0">
        <div className="flex items-center gap-8 w-full overflow-hidden whitespace-nowrap">
          <span className="text-[9px] font-bold text-white/20 uppercase">Control Map:</span>
          <div className="flex gap-6">
            <span className="text-[10px] font-mono text-white/40">[LMB] 반동 제어 사격</span>
            <span className="text-[10px] font-mono text-white/40">[RMB 유지] 정조준(ADS)</span>
            <span className="text-[10px] font-mono text-white/40">[R] 재장전</span>
            <span className="text-[10px] font-mono text-white/40">[C] 앉기 <span className="text-green-500">-20%</span></span>
            <span className="text-[10px] font-mono text-white/40">[Z] 엎드리기 <span className="text-green-500">-40%</span></span>
            <span className="text-[10px] font-mono text-white/40">[Shift] 숨 참기</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
