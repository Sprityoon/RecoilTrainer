/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { SimulatorSettings } from "../types";
import { audio } from "./AudioEngine";
import { Settings, Volume2, VolumeX, Eye, Info, MousePointer, Orbit } from "lucide-react";

interface SimulatorControlsProps {
  settings: SimulatorSettings;
  setSettings: React.Dispatch<React.SetStateAction<SimulatorSettings>>;
}

export const SimulatorControls: React.FC<SimulatorControlsProps> = ({ settings, setSettings }) => {
  const handleSensitivityChange = (val: number) => {
    setSettings((prev) => ({ ...prev, mouseSensitivity: val }));
  };

  const handleVerticalRatioChange = (val: number) => {
    setSettings((prev) => ({ ...prev, verticalSensitivityRatio: val }));
  };

  const handleDistanceChange = (distance: number) => {
    audio.playClick();
    setSettings((prev) => ({ ...prev, targetDistance: distance }));
  };

  const handleMovingTargetToggle = () => {
    audio.playClick();
    setSettings((prev) => ({ ...prev, isTargetMoving: !prev.isTargetMoving }));
  };

  const handleMovingSpeedChange = (val: number) => {
    setSettings((prev) => ({ ...prev, targetMovementSpeed: val }));
  };

  const handleTogglePattern = () => {
    audio.playClick();
    setSettings((prev) => ({ ...prev, showRecoilPattern: !prev.showRecoilPattern }));
  };

  const handleToggleControlMode = () => {
    audio.playClick();
    setSettings((prev) => ({ ...prev, usePointerLock: !prev.usePointerLock }));
  };

  const handleVolumeChange = (vol: number) => {
    setSettings((prev) => {
      audio.setVolume(vol);
      return { ...prev, volume: vol, isMuted: vol === 0 };
    });
  };

  const handleToggleMute = () => {
    setSettings((prev) => {
      const newMute = !prev.isMuted;
      audio.setMuted(newMute);
      return { ...prev, isMuted: newMute };
    });
  };

  const distances = [5, 10, 15, 20, 30, 50];

  return (
    <div className="w-full bg-white/10 border border-white/10 p-5 rounded-xl font-sans text-xs">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        
        {/* COLUMN 1: Sensitivity Controls */}
        <div className="flex flex-col gap-3.5">
          <h3 className="text-xs font-mono font-bold text-yellow-500 flex items-center gap-1.5 uppercase tracking-wide">
            <Settings className="w-3.5 h-3.5" />
            감도 설정 (SENSITIVITY)
          </h3>
          
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between font-mono text-[11px] text-white/60">
              <span>기본 마우스 감도</span>
              <span className="text-yellow-500 font-bold">{settings.mouseSensitivity.toFixed(1)}</span>
            </div>
            <input
              id="slider-mouse-sens"
              type="range"
              min="0.5"
              max="20.0"
              step="0.5"
              value={settings.mouseSensitivity}
              onChange={(e) => handleSensitivityChange(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-yellow-500"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between font-mono text-[11px] text-white/60">
              <span>수직 감도 배율 (Vert. Multiplier)</span>
              <span className="text-yellow-500 font-bold">{settings.verticalSensitivityRatio.toFixed(2)}</span>
            </div>
            <input
              id="slider-vertical-ratio"
              type="range"
              min="0.5"
              max="2.0"
              step="0.05"
              value={settings.verticalSensitivityRatio}
              onChange={(e) => handleVerticalRatioChange(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-yellow-500"
              title="배틀그라운드 수직 감도 배율과 동일하게 마우스 하향 드래그 속도에 곱해집니다"
            />
          </div>
        </div>

        {/* COLUMN 2: Range & Target Controls */}
        <div className="flex flex-col gap-3.5">
          <h3 className="text-xs font-mono font-bold text-yellow-500 flex items-center gap-1.5 uppercase tracking-wide">
            <Orbit className="w-3.5 h-3.5" />
            훈련장 거리 (TARGET DISTANCE)
          </h3>
          
          <div className="flex flex-wrap gap-1 font-mono" id="distance-selector-container">
            {distances.map((dist) => (
              <button
                id={`btn-distance-${dist}m`}
                key={dist}
                onClick={() => handleDistanceChange(dist)}
                className={`flex-1 py-2 px-1.5 rounded text-center border text-[11px] transition-all ${
                  settings.targetDistance === dist
                    ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                    : "bg-white/5 border-white/10 text-white/60 hover:bg-black/90"
                }`}
              >
                {dist}m
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between font-mono text-[11px] text-white/60">
              <span>움직이는 표적 속도</span>
              <span className="text-yellow-500 font-bold">
                {settings.isTargetMoving ? `${settings.targetMovementSpeed.toFixed(1)}x` : "비활성"}
              </span>
            </div>
            <div className="flex gap-2 items-center">
              <button
                id="btn-toggle-moving-target"
                onClick={handleMovingTargetToggle}
                className={`py-1 px-2.5 rounded border font-mono text-[11px] transition-all whitespace-nowrap ${
                  settings.isTargetMoving
                    ? "bg-green-500/15 border-green-500/40 text-green-400 font-bold"
                    : "bg-white/5 border-white/10 text-white/40"
                }`}
              >
                좌우 무빙
              </button>
              <input
                id="slider-moving-speed"
                type="range"
                min="0.5"
                max="8.0"
                step="0.5"
                disabled={!settings.isTargetMoving}
                value={settings.targetMovementSpeed}
                onChange={(e) => handleMovingSpeedChange(parseFloat(e.target.value))}
                className="flex-grow h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-yellow-500 disabled:opacity-30 disabled:cursor-not-allowed"
              />
            </div>
          </div>
        </div>

        {/* COLUMN 3: Assistance & Controls Mode */}
        <div className="flex flex-col gap-3.5">
          <h3 className="text-xs font-mono font-bold text-yellow-500 flex items-center gap-1.5 uppercase tracking-wide">
            <MousePointer className="w-3.5 h-3.5" />
            조작 방식 & 보조 (CONTROLS MODE)
          </h3>
          
          <div className="flex flex-col gap-2 font-mono">
            {/* Control mode selection (Pointer Lock vs Click Drag) */}
            <button
              id="btn-toggle-control-mode"
              onClick={handleToggleControlMode}
              className={`py-2 px-3.5 rounded border text-left flex justify-between items-center transition-all ${
                settings.usePointerLock
                  ? "bg-black border-yellow-500/40 text-white"
                  : "bg-black border-white/10 text-white/60"
              }`}
              title="마우스 잠금 모드를 끄면 모바일이나 일반 드래그 조작으로 격발이 가능합니다"
            >
              <span className="text-[11px]">마우스 잠금 (Pointer Lock)</span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded ${settings.usePointerLock ? "bg-yellow-500/20 text-yellow-500 font-bold" : "bg-white/10 text-white/30"}`}>
                {settings.usePointerLock ? "PUBG 스타일" : "단순 드래그"}
              </span>
            </button>

            {/* Faint recoil guide lines */}
            <button
              id="btn-toggle-pattern-guideline"
              onClick={handleTogglePattern}
              className={`py-2 px-3.5 rounded border text-left flex justify-between items-center transition-all ${
                settings.showRecoilPattern
                  ? "bg-black border-yellow-500/40 text-white"
                  : "bg-black border-white/10 text-white/60"
              }`}
            >
              <span className="text-[11px] flex items-center gap-1">
                <Eye className="w-3 h-3 text-white/40" />
                반동 가이드선 표시
              </span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded ${settings.showRecoilPattern ? "bg-yellow-500/20 text-yellow-500 font-bold" : "bg-white/10 text-white/30"}`}>
                {settings.showRecoilPattern ? "ON" : "OFF"}
              </span>
            </button>
          </div>
        </div>

        {/* COLUMN 4: Sound Adjustments */}
        <div className="flex flex-col gap-3.5">
          <h3 className="text-xs font-mono font-bold text-yellow-500 flex items-center gap-1.5 uppercase tracking-wide">
            {settings.isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-green-400" />}
            효과음 설정 (SOUND EFFECTS)
          </h3>
          
          <div className="flex flex-col gap-2">
            <div className="flex justify-between font-mono text-[11px] text-white/60">
              <span>장전 및 격발 사운드 볼륨</span>
              <span className="text-white/80 font-bold">
                {settings.isMuted ? "음소거" : `${Math.round(settings.volume * 100)}%`}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                id="btn-toggle-mute"
                onClick={handleToggleMute}
                className={`p-2 rounded border transition-all ${
                  settings.isMuted
                    ? "bg-red-500/10 border-red-500/30 text-red-400"
                    : "bg-white/5 border-white/10 text-white/60 hover:text-white/80"
                }`}
              >
                {settings.isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                id="slider-sound-volume"
                type="range"
                min="0"
                max="1.0"
                step="0.05"
                value={settings.volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="flex-grow h-1 bg-slate-850 rounded-lg appearance-none cursor-pointer accent-yellow-500"
              />
            </div>
          </div>

          <div className="bg-white/5 p-2.5 rounded border border-white/10 text-[10px] text-white/40 font-mono leading-normal flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-white/60 flex-shrink-0 mt-0.5" />
            Web Audio API 신디사이저가 총성과 탄창 조작음을 실시간으로 직접 합성하여 재생합니다.
          </div>
        </div>

      </div>
    </div>
  );
};
