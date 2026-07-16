/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { GunConfig, GunId, Attachment, AttachmentType, ScopeConfig, ScopeId } from "../types";
import { GUNS, ATTACHMENTS, SCOPES } from "../data";
import { audio } from "./AudioEngine";
import { Sliders, Eye, ToggleLeft, ShieldAlert, Check } from "lucide-react";

interface GunSelectionProps {
  selectedGunId: GunId;
  setSelectedGunId: (id: GunId) => void;
  selectedAttachments: Record<string, Attachment | null>;
  setSelectedAttachments: React.Dispatch<React.SetStateAction<Record<string, Attachment | null>>>;
  activeScopeId: ScopeId;
  setActiveScopeId: (id: ScopeId) => void;
}

export const GunSelection: React.FC<GunSelectionProps> = ({
  selectedGunId,
  setSelectedGunId,
  selectedAttachments,
  setSelectedAttachments,
  activeScopeId,
  setActiveScopeId
}) => {
  const currentGun = GUNS[selectedGunId];

  const handleGunChange = (id: GunId) => {
    audio.playClick();
    setSelectedGunId(id);
    // Clear attachments that are incompatible with the new gun
    const newGun = GUNS[id];
    setSelectedAttachments((prev) => {
      const updated = { ...prev };
      
      // Check muzzle
      if (updated[AttachmentType.MUZZLE] && !newGun.compatibleMuzzles.includes(updated[AttachmentType.MUZZLE]!.id)) {
        updated[AttachmentType.MUZZLE] = null;
      }
      // Check grip
      if (updated[AttachmentType.GRIP] && !newGun.compatibleGrips.includes(updated[AttachmentType.GRIP]!.id)) {
        updated[AttachmentType.GRIP] = null;
      }
      // Check stock
      if (updated[AttachmentType.STOCK] && !newGun.hasStockSlot) {
        updated[AttachmentType.STOCK] = null;
      }
      
      return updated;
    });
  };

  const handleAttachmentSelect = (slot: AttachmentType, attId: string | null) => {
    audio.playClick();
    setSelectedAttachments((prev) => ({
      ...prev,
      [slot]: attId ? ATTACHMENTS[attId] : null
    }));
  };

  // Calculate dynamic stats reflecting attachments
  const getModifiedStats = () => {
    let vertReduction = 0;
    let horizReduction = 0;

    (Object.values(selectedAttachments) as (Attachment | null)[]).forEach((att) => {
      if (att) {
        // Multipliers: e.g. 0.75 means 25% reduction
        vertReduction += (1 - att.verticalRecoilMult);
        horizReduction += (1 - att.horizontalRecoilMult);
      }
    });

    const vScore = Math.max(10, Math.round((1 - currentGun.baseVerticalRecoil / 12) * 50 + vertReduction * 50));
    const hScore = Math.max(10, Math.round((1 - currentGun.baseHorizontalRecoil / 8) * 50 + horizReduction * 50));

    return {
      verticalRecoilScore: Math.min(100, vScore),
      horizontalRecoilScore: Math.min(100, hScore),
      vertPercent: Math.round(vertReduction * 100),
      horizPercent: Math.round(horizReduction * 100)
    };
  };

  const stats = getModifiedStats();

  return (
    <div className="w-full h-full flex flex-col gap-5 overflow-y-auto p-5 bg-black/20 border-r border-white/10 rounded-none font-sans">
      {/* SECTION 1: Gun list */}
      <div>
        <h2 className="text-[10px] uppercase tracking-tighter text-white/30 font-bold mb-3 block flex items-center gap-2">
          <Sliders className="w-3.5 h-3.5" />
          총기 선택 (SELECT WEAPON)
        </h2>
        <div className="grid grid-cols-2 gap-2" id="gun-selection-grid">
          {(Object.values(GUNS) as GunConfig[]).map((g) => (
            <button
              id={`btn-select-gun-${g.id}`}
              key={g.id}
              onClick={() => handleGunChange(g.id)}
              className={`p-3.5 text-left rounded-lg border transition-all relative overflow-hidden flex flex-col justify-between h-20 ${
                selectedGunId === g.id
                  ? "bg-white/10 border-yellow-500/50 text-white"
                  : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80"
              }`}
            >
              <div className="flex flex-col">
                <span className="text-[11px] font-mono opacity-60">{g.ammoType} AR</span>
                <span className="text-[13px] font-bold font-mono tracking-tight mt-0.5">{g.name}</span>
              </div>
              <div className="flex justify-between items-center w-full">
                <span className="text-[10px] font-mono text-white/40">{g.rpm} RPM</span>
                {selectedGunId === g.id && (
                  <span className="w-2 h-2 rounded-full bg-yellow-500" />
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 2: Weapon specifications display */}
      <div className="bg-white/5 p-4 rounded-lg border border-white/10">
        <h3 className="text-[11px] font-mono font-bold text-white/60 mb-2.5 uppercase tracking-wide">
          무기 스펙 (Specifications)
        </h3>
        <div className="flex flex-col gap-3 text-xs font-mono text-white/80">
          <div>
            <div className="flex justify-between text-[11px] text-white/60 mb-1">
              <span>기본 공격력 (Damage)</span>
              <span className="text-white font-bold">{currentGun.baseDamage} HP</span>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded overflow-hidden">
              <div
                className="h-full bg-white/60 transition-all duration-300"
                style={{ width: `${(currentGun.baseDamage / 50) * 100}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[11px] text-white/60 mb-1">
              <span>발사 속도 (Fire Rate)</span>
              <span className="text-white font-bold">{currentGun.rpm} RPM</span>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded overflow-hidden">
              <div
                className="h-full bg-white/40 transition-all duration-300"
                style={{ width: `${(currentGun.rpm / 800) * 100}%` }}
              />
            </div>
          </div>

          {/* Vertical Recoil Control Bar */}
          <div>
            <div className="flex justify-between text-[11px] text-white/60 mb-1">
              <span>수직 반동 제어성 (Vert. Stability)</span>
              <div className="flex items-center gap-1.5">
                {stats.vertPercent > 0 && (
                  <span className="text-green-400 font-bold text-[10px]">+{stats.vertPercent}%</span>
                )}
                <span className="text-white font-bold">{stats.verticalRecoilScore}/100</span>
              </div>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded overflow-hidden relative">
              <div
                className="h-full bg-yellow-500 transition-all duration-300"
                style={{ width: `${stats.verticalRecoilScore}%` }}
              />
            </div>
          </div>

          {/* Horizontal Recoil Control Bar */}
          <div>
            <div className="flex justify-between text-[11px] text-white/60 mb-1">
              <span>수평 반동 제어성 (Horiz. Stability)</span>
              <div className="flex items-center gap-1.5">
                {stats.horizPercent > 0 && (
                  <span className="text-green-400 font-bold text-[10px]">+{stats.horizPercent}%</span>
                )}
                <span className="text-white font-bold">{stats.horizontalRecoilScore}/100</span>
              </div>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded overflow-hidden relative">
              <div
                className="h-full bg-yellow-500 transition-all duration-300"
                style={{ width: `${stats.horizontalRecoilScore}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: Optic Sights Selector */}
      <div>
        <h2 className="text-[10px] uppercase tracking-tighter text-white/30 font-bold mb-3 block flex items-center gap-2">
          <Eye className="w-3.5 h-3.5" />
          조준경 장착 (SIGHTS / OPTICS)
        </h2>
        <div className="grid grid-cols-3 gap-1.5 text-xs font-mono" id="optic-selector-grid">
          {Object.values(SCOPES).map((sc) => (
            <button
              id={`btn-scope-${sc.id}`}
              key={sc.id}
              onClick={() => { audio.playClick(); setActiveScopeId(sc.id); }}
              className={`py-2 px-1.5 rounded-md border text-center flex flex-col justify-center items-center transition-all ${
                activeScopeId === sc.id
                  ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                  : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80"
              }`}
            >
              <span className="text-[11px] truncate w-full">{sc.name.split(" ")[0]}</span>
              <span className="text-[9px] opacity-60 mt-0.5">{sc.magnification === 1.0 ? "1x (무배)" : `${sc.magnification}x`}</span>
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 4: Attachments Selector Slots */}
      <div>
        <h2 className="text-[10px] uppercase tracking-tighter text-white/30 font-bold mb-3 block flex items-center gap-2">
          <ToggleLeft className="w-3.5 h-3.5" />
          파츠 부착 (ATTACHMENT PARTS)
        </h2>

        <div className="flex flex-col gap-3.5 text-xs font-mono">
          {/* Muzzle Slot */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] text-white/40 uppercase tracking-wider">총구 파츠 (MUZZLE)</span>
            <div className="grid grid-cols-4 gap-1">
              <button
                id="btn-muzzle-none"
                onClick={() => handleAttachmentSelect(AttachmentType.MUZZLE, null)}
                className={`py-1.5 px-1.5 rounded border text-center transition-all ${
                  !selectedAttachments[AttachmentType.MUZZLE]
                    ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                    : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80"
                }`}
              >
                없음
              </button>
              {currentGun.compatibleMuzzles.map((muzzId) => {
                const att = ATTACHMENTS[muzzId];
                const isSelected = selectedAttachments[AttachmentType.MUZZLE]?.id === muzzId;
                return (
                  <button
                    id={`btn-muzzle-${muzzId}`}
                    key={muzzId}
                    onClick={() => handleAttachmentSelect(AttachmentType.MUZZLE, muzzId)}
                    className={`py-1.5 px-1 rounded border text-[10px] text-center transition-all truncate ${
                      isSelected
                        ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                        : "bg-white/5 border-white/10 text-white/60 hover:text-white"
                    }`}
                    title={att.description}
                  >
                    {att.name.split(" ")[0]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grip Slot */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] text-white/40 uppercase tracking-wider">손잡이 파츠 (FOREGRIP)</span>
            {currentGun.compatibleGrips.length === 0 ? (
              <div className="bg-black/40 p-2.5 rounded border border-dashed border-white/10 text-white/30 text-[10px] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-white/40 flex-shrink-0" />
                이 총기({currentGun.name})에는 손잡이를 부착할 수 없습니다.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1">
                <button
                  id="btn-grip-none"
                  onClick={() => handleAttachmentSelect(AttachmentType.GRIP, null)}
                  className={`py-1.5 px-1 text-[10px] rounded border text-center transition-all ${
                    !selectedAttachments[AttachmentType.GRIP]
                      ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                      : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80"
                  }`}
                >
                  없음
                </button>
                {currentGun.compatibleGrips.map((gripId) => {
                  const att = ATTACHMENTS[gripId];
                  const isSelected = selectedAttachments[AttachmentType.GRIP]?.id === gripId;
                  return (
                    <button
                      id={`btn-grip-${gripId}`}
                      key={gripId}
                      onClick={() => handleAttachmentSelect(AttachmentType.GRIP, gripId)}
                      className={`py-1.5 px-1 text-[10px] rounded border text-center transition-all truncate ${
                        isSelected
                          ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                          : "bg-white/5 border-white/10 text-white/60 hover:text-white"
                      }`}
                      title={att.description}
                    >
                      {att.name.split(" ")[0]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Stock Slot */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] text-white/40 uppercase tracking-wider">개리판 파츠 (STOCK)</span>
            {!currentGun.hasStockSlot ? (
              <div className="bg-black/40 p-2.5 rounded border border-dashed border-white/10 text-white/30 text-[10px] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-white/40 flex-shrink-0" />
                이 총기({currentGun.name})에는 개리판을 장착할 수 없습니다.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  id="btn-stock-none"
                  onClick={() => handleAttachmentSelect(AttachmentType.STOCK, null)}
                  className={`py-1.5 px-1.5 rounded border text-center transition-all ${
                    !selectedAttachments[AttachmentType.STOCK]
                      ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                      : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80"
                  }`}
                >
                  없음
                </button>
                <button
                  id="btn-stock-tactical"
                  onClick={() => handleAttachmentSelect(AttachmentType.STOCK, "tactical_stock")}
                  className={`py-1.5 px-1.5 rounded border text-center transition-all truncate ${
                    selectedAttachments[AttachmentType.STOCK]?.id === "tactical_stock"
                      ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                      : "bg-white/5 border-white/10 text-white/60 hover:text-white"
                  }`}
                  title={ATTACHMENTS.tactical_stock.description}
                >
                  전술 개리판
                </button>
              </div>
            )}
          </div>

          {/* Magazine Slot */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] text-white/40 uppercase tracking-wider">탄창 파츠 (MAGAZINE)</span>
            <div className="grid grid-cols-4 gap-1 text-[10px]">
              <button
                id="btn-mag-none"
                onClick={() => handleAttachmentSelect(AttachmentType.MAGAZINE, null)}
                className={`py-1.5 px-0.5 rounded border text-center transition-all ${
                  !selectedAttachments[AttachmentType.MAGAZINE]
                    ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                    : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white/80"
                }`}
              >
                기본
              </button>
              {["mag_quick", "mag_ext", "mag_ext_quick"].map((magId) => {
                const att = ATTACHMENTS[magId];
                const isSelected = selectedAttachments[AttachmentType.MAGAZINE]?.id === magId;
                return (
                  <button
                    id={`btn-mag-${magId}`}
                    key={magId}
                    onClick={() => handleAttachmentSelect(AttachmentType.MAGAZINE, magId)}
                    className={`py-1.5 px-0.5 rounded border text-center transition-all truncate ${
                      isSelected
                        ? "bg-yellow-500/10 border-yellow-500/50 text-yellow-500 font-bold"
                        : "bg-white/5 border-white/10 text-white/60 hover:text-white"
                    }`}
                    title={att.description}
                  >
                    {magId === "mag_quick" ? "퀵드로우" : magId === "mag_ext" ? "대용량" : "대퀵"}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
