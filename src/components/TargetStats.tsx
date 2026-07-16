/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { SimulationStats, Shot } from "../types";
import { Award, Target, Flame, TrendingUp, Compass, Activity, Circle, HelpCircle } from "lucide-react";

interface TargetStatsProps {
  stats: SimulationStats;
}

export const TargetStats: React.FC<TargetStatsProps> = ({ stats }) => {
  const { shotsFired, shotsHit, hitPercentage, averageScore, spraySequence, recoilControlScore } = stats;

  // Grade classification based on the recoil grouping score
  const getRecoilGrade = (score: number) => {
    if (shotsFired === 0) return { label: "-", color: "text-white/40", desc: "사격 대기 중" };
    if (score >= 90) return { label: "S", color: "text-green-400 font-extrabold shadow-green-500/20", desc: "전설적인 킹마스터" };
    if (score >= 80) return { label: "A", color: "text-blue-400 font-bold", desc: "상위 10% 일류 명사수" };
    if (score >= 70) return { label: "B", color: "text-yellow-400 font-bold", desc: "안정적인 반동 제어" };
    if (score >= 50) return { label: "C", color: "text-yellow-500", desc: "수직 반동 극복 필요" };
    return { label: "F", color: "text-red-500 animate-pulse", desc: "하늘을 찌르는 에임" };
  };

  const grade = getRecoilGrade(recoilControlScore);

  // Take last 12 shots to display in quick-look timeline
  const lastShots = spraySequence.slice(-12).reverse();

  // Compute average horizontal and vertical deviation
  const horizontalDevSum = spraySequence.reduce((sum, s) => sum + Math.abs(s.targetX), 0);
  const verticalDevSum = spraySequence.reduce((sum, s) => sum + Math.abs(s.targetY), 0);
  const avgHorizDev = shotsFired > 0 ? (horizontalDevSum / shotsFired).toFixed(1) : "0.0";
  const avgVertDev = shotsFired > 0 ? (verticalDevSum / shotsFired).toFixed(1) : "0.0";

  return (
    <div className="w-full h-full flex flex-col gap-6 overflow-y-auto p-4 bg-black/20 border-l border-white/10 font-sans">
      
      {/* SECTION 1: Recoil Control Grade Big Panel */}
      <div className="bg-white/5 border border-white/10 rounded p-4 flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <label className="text-[10px] uppercase tracking-tighter text-white/30 font-bold mb-3 block flex items-center gap-2">
            <Award className="w-3.5 h-3.5 text-yellow-500" />
            반동 제어 등급 (RECOIL GRADE)
          </label>
          <span className="text-[14px] font-bold text-white mt-1">{grade.desc}</span>
          <span className="text-[11px] text-white/60 font-mono">집탄율 점수: {shotsFired > 0 ? `${recoilControlScore}%` : "0%"}</span>
        </div>
        <div className="flex items-center justify-center bg-black border-2 border-white/10 w-16 h-16 rounded-xl shadow-inner">
          <span className={`text-4xl font-mono leading-none tracking-tight ${grade.color}`}>
            {grade.label}
          </span>
        </div>
      </div>

      {/* SECTION 2: Key Stats Bento Grid */}
      <div className="grid grid-cols-2 gap-3" id="stats-summary-grid">
        {/* Total Fired */}
        <div className="bg-white/5 p-3 rounded border border-white/10 flex flex-col gap-1 font-mono">
          <span className="text-[10px] text-white/40 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-red-400" />
            총 발사 수 (FIRED)
          </span>
          <span className="text-xl font-bold text-white mt-1">
            {shotsFired} <span className="text-xs text-white/40 font-normal">발</span>
          </span>
        </div>

        {/* Accuracy % */}
        <div className="bg-white/5 p-3 rounded border border-white/10 flex flex-col gap-1 font-mono">
          <span className="text-[10px] text-white/40 flex items-center gap-1">
            <Target className="w-3.5 h-3.5 text-green-400" />
            명중률 (ACCURACY)
          </span>
          <span className={`text-xl font-bold mt-1 ${hitPercentage >= 70 ? "text-green-400" : hitPercentage >= 40 ? "text-white" : "text-red-400"}`}>
            {hitPercentage}%
          </span>
        </div>

        {/* Average ring score */}
        <div className="bg-white/5 p-3 rounded border border-white/10 flex flex-col gap-1 font-mono">
          <span className="text-[10px] text-white/40 flex items-center gap-1">
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            평균 득점 (SCORE)
          </span>
          <span className="text-xl font-bold text-white mt-1">
            {averageScore} <span className="text-[10px] text-white/40 font-normal">/ 10</span>
          </span>
        </div>

        {/* Grouping Dispersion */}
        <div className="bg-white/5 p-3 rounded border border-white/10 flex flex-col gap-1 font-mono">
          <span className="text-[10px] text-white/40 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            평균 탄착 오차 (DISPERSION)
          </span>
          <span className="text-[15px] font-bold text-white mt-1.5 flex flex-col gap-0.5">
            <div>
              <span className="text-white/40 text-[10px] mr-1">수평</span> {avgHorizDev}cm
            </div>
            <div>
              <span className="text-white/40 text-[10px] mr-1">수직</span> {avgVertDev}cm
            </div>
          </span>
        </div>
      </div>

      {/* SECTION 3: Micro Recoil Stability Charts (Dynamic SVG visualization) */}
      <div className="bg-white/5 p-4 rounded-lg border border-white/10">
        <h3 className="text-xs font-mono font-bold text-yellow-500 mb-3 uppercase tracking-wider flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          스프레이 반동 흐름 (SPRAYS GRAPH)
        </h3>
        {spraySequence.length < 2 ? (
          <div className="h-32 rounded border border-dashed border-white/10 flex items-center justify-center text-center p-4">
            <span className="text-xs text-white/40 font-mono">사격을 시작하면 실시간 반동 제어 흐름 그래프가 이곳에 표시됩니다.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-4 font-mono">
            {/* SVG graph showing Vertical Climb */}
            <div>
              <span className="text-[10px] text-white/40">수직 반동 제어 안정도 (낮을 수록 안정적)</span>
              <div className="h-16 w-full mt-1 bg-black rounded border border-white/10/50 overflow-hidden relative">
                <svg className="w-full h-full" viewBox={`0 0 ${spraySequence.length} 40`} preserveAspectRatio="none">
                  <path
                    d={spraySequence.reduce((acc, shot, idx) => {
                      // Normalize y deviation to fits 40px height
                      // Larger targetY means wider climb
                      const normalizedY = Math.min(38, Math.max(2, 20 + shot.targetY * 0.4));
                      return acc + `${idx === 0 ? "M" : "L"} ${idx} ${normalizedY}`;
                    }, "")}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
            </div>

            {/* SVG graph showing Horizontal Sway */}
            <div>
              <span className="text-[10px] text-white/40">수평 에임 흔들림 (중앙선 0에 가까울수록 안정적)</span>
              <div className="h-16 w-full mt-1 bg-black rounded border border-white/10/50 overflow-hidden relative">
                {/* Center line */}
                <div className="absolute inset-x-0 top-1/2 h-px bg-white/10 border-dashed" />
                <svg className="w-full h-full" viewBox={`0 0 ${spraySequence.length} 40`} preserveAspectRatio="none">
                  <path
                    d={spraySequence.reduce((acc, shot, idx) => {
                      const normalizedX = Math.min(38, Math.max(2, 20 + shot.targetX * 0.4));
                      return acc + `${idx === 0 ? "M" : "L"} ${idx} ${normalizedX}`;
                    }, "")}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 4: Chronological Shot Sequence / History Feed */}
      <div className="flex-grow flex flex-col">
        <h3 className="text-xs font-mono font-bold text-yellow-500 mb-2 uppercase tracking-wide flex items-center gap-1.5">
          <Circle className="w-3 h-3 text-sky-400 fill-sky-400/20" />
          최근 격발 피드 (RECENT BULLETS)
        </h3>
        
        {shotsFired === 0 ? (
          <div className="flex-grow rounded-lg border border-dashed border-white/10 flex items-center justify-center p-4">
            <span className="text-xs text-white/30 font-mono">비어 있음 (No history)</span>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2 text-xs font-mono">
            {lastShots.map((shot, idx) => {
              const bulletNumber = shotsFired - idx;
              return (
                <div
                  id={`shot-history-item-${shot.id}`}
                  key={shot.id}
                  className={`p-2 rounded border flex flex-col justify-between items-center ${
                    shot.isHit
                      ? "bg-white/10/80 border-green-500/30 text-green-400"
                      : "bg-black border-red-500/20 text-red-400"
                  }`}
                >
                  <span className="text-[9px] text-white/40 font-bold">#{bulletNumber}</span>
                  <span className="text-[13px] font-bold mt-0.5">{shot.isHit ? `${shot.ringScore}점` : "MISS"}</span>
                  <span className="text-[8px] text-white/40 mt-1 truncate max-w-full">
                    {shot.targetX.toFixed(0)}, {shot.targetY.toFixed(0)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
