import React, { useState } from 'react';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Save,
  Download,
  Upload,
  Keyboard,
  Check,
  AlertTriangle,
} from 'lucide-react';
import {
  formatNum,
  getBackpackCapacity,
  getCurrentTool,
  getMasteryRankSummary,
  getPlayerStatSummary,
  serializeSaveState,
} from '../game/logic';
import type { GameSaveState } from '../game/types';
import {
  BackpackSvgIcon,
  BeeAvatarIcon,
  BeltSvgIcon,
  BootsSvgIcon,
  HoneyJarIcon,
  MaskSvgIcon,
  ToolSvgIcon,
} from './Icons';

interface PauseModalProps {
  save: GameSaveState;
  onResume: () => void;
  onTitle: () => void;
  onReset: () => void;
  onToggleMute?: () => void;
  onToggleScreenShake?: () => void;
  onManualSave?: () => string;
  onImportSave?: (raw: string) => { ok: boolean; error?: string };
}

export const PauseModal: React.FC<PauseModalProps> = ({
  save,
  onResume,
  onTitle,
  onReset,
  onToggleMute,
  onToggleScreenShake,
  onManualSave,
  onImportSave,
}) => {
  const tool = getCurrentTool(save);
  const capacity = getBackpackCapacity(save);
  const stats = getPlayerStatSummary(save);
  const mastery = getMasteryRankSummary(save);
  const shakeEnabled = save.screenShake !== false;

  const [confirmReset, setConfirmReset] = useState(false);
  const [showBackupPanel, setShowBackupPanel] = useState(false);
  const [exportJson, setExportJson] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  const [backupNotice, setBackupNotice] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleSaveNow = () => {
    const json = onManualSave ? onManualSave() : serializeSaveState(save);
    if (exportJson !== null) {
      setExportJson(json);
    }
    setBackupNotice({ kind: 'ok', text: 'Прогресс сохранён в браузере!' });
  };

  const handleExport = () => {
    const json = onManualSave ? onManualSave() : serializeSaveState(save);
    setExportJson(json);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(json)
        .then(() => {
          setBackupNotice({
            kind: 'ok',
            text: 'JSON сохранения скопирован в буфер обмена!',
          });
        })
        .catch(() => {
          setBackupNotice({
            kind: 'ok',
            text: 'JSON сохранения готов ниже — скопируйте вручную.',
          });
        });
    } else {
      setBackupNotice({
        kind: 'ok',
        text: 'JSON сохранения готов ниже — скопируйте вручную.',
      });
    }
  };

  const handleImport = () => {
    if (!onImportSave) return;
    const res = onImportSave(importText);
    if (!res.ok) {
      setBackupNotice({
        kind: 'err',
        text: res.error ?? 'Не удалось загрузить сохранение.',
      });
      return;
    }
    setImportText('');
    setExportJson(null);
    setBackupNotice({
      kind: 'ok',
      text: 'Сохранение успешно восстановлено!',
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#1E3A1E]/45 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-3xl bg-gradient-to-b from-[#FFFDF7] to-[#FEF3C7] bg-honeycomb border-[3px] border-[#92400E] overflow-hidden shadow-[0_8px_0_rgba(146,64,14,0.45),0_22px_50px_rgba(45,27,14,0.4)] text-[#3B2313] my-auto">
        <div className="px-6 py-4 border-b-[3px] border-[#D97706] bg-gradient-to-b from-[#FDE68A] to-[#FCD34D] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <HoneyJarIcon className="w-8 h-8" />
            <div>
              <h2
                id="pause-title"
                className="font-display font-extrabold text-2xl text-white text-stroke-dark leading-none"
              >
                Пауза
              </h2>
              <div className="text-[11px] font-display font-extrabold text-[#78350F] mt-0.5">
                Ранг {mastery.rank.rank}/10 · {mastery.rank.title}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <ToolSvgIcon toolId={tool.id} className="w-7 h-7" />
            <BackpackSvgIcon backpackId={save.backpackId} className="w-7 h-7" />
            {save.maskId && <MaskSvgIcon maskId={save.maskId} className="w-7 h-7" />}
            {save.bootsId && <BootsSvgIcon bootsId={save.bootsId} className="w-7 h-7" />}
            {save.beltId && <BeltSvgIcon beltId={save.beltId} className="w-7 h-7" />}
          </div>
        </div>

        <div className="p-5 space-y-3.5 max-h-[82vh] overflow-y-auto">
          {/* Active Swarm Portraits Strip */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {save.bees.slice(0, 8).map((bee) => (
              <BeeAvatarIcon
                key={bee.uid}
                speciesId={bee.speciesId}
                gifted={bee.gifted}
                className="w-9 h-9"
              />
            ))}
            {save.bees.length > 8 && (
              <span className="px-2.5 py-1 rounded-xl bg-white border-2 border-[#D97706] text-xs font-num font-extrabold text-[#92400E]">
                +{save.bees.length - 8}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] shadow-2xs">
              <div className="text-xs font-extrabold text-[#92400E]">Мёд</div>
              <div className="font-display font-extrabold text-lg font-num text-[#3B2313]">
                {formatNum(save.honey)}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] shadow-2xs">
              <div className="text-xs font-extrabold text-[#92400E]">Рюкзак</div>
              <div className="font-display font-extrabold text-sm font-num text-[#3B2313] mt-0.5">
                {formatNum(save.pollen)}/{formatNum(capacity)}
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] shadow-2xs">
              <div className="text-xs font-extrabold text-[#92400E]">Пчёлы</div>
              <div className="font-display font-extrabold text-lg font-num text-[#3B2313]">
                {save.bees.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs font-num">
            <div className="px-2.5 py-2 rounded-xl bg-white/85 border-2 border-[#D97706]/55 flex items-center justify-between">
              <span className="text-[#78350F] font-bold">Защита</span>
              <span className="font-extrabold text-[#047857]">
                {Math.round(stats.defenseRatio * 100)}%
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/85 border-2 border-[#D97706]/55 flex items-center justify-between">
              <span className="text-[#78350F] font-bold">Квесты</span>
              <span className="font-extrabold text-[#3B2313]">
                {save.stats.questsCompleted ?? 0}
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-white/85 border-2 border-[#D97706]/55 flex items-center justify-between">
              <span className="text-[#78350F] font-bold">Мобы</span>
              <span className="font-extrabold text-[#BE123C]">
                {save.stats.mobsDefeated ?? 0}
              </span>
            </div>
          </div>

          {/* Settings: Sound & Camera Shake */}
          {(onToggleMute || onToggleScreenShake) && (
            <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-2">
              <div className="text-xs font-display font-extrabold text-[#92400E] uppercase tracking-wide">
                Настройки
              </div>
              <div className="grid grid-cols-2 gap-2">
                {onToggleMute && (
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer transition-colors ${
                      !save.muted
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                        : 'bg-stone-100 border-stone-400 text-stone-700'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {save.muted ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                      <span>Звук</span>
                    </span>
                    <span>{save.muted ? 'Выкл' : 'Вкл'}</span>
                  </button>
                )}

                {onToggleScreenShake && (
                  <button
                    type="button"
                    onClick={onToggleScreenShake}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-xs font-display font-extrabold cursor-pointer transition-colors ${
                      shakeEnabled
                        ? 'bg-amber-50 border-amber-500 text-amber-950'
                        : 'bg-stone-100 border-stone-400 text-stone-700'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Тряска</span>
                    </span>
                    <span>{shakeEnabled ? 'Вкл' : 'Выкл'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Save Management & Backup */}
          <div className="p-3 rounded-2xl bg-white border-[2.5px] border-[#D97706] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-display font-extrabold text-[#92400E] uppercase tracking-wide">
                Сохранение и бэкап
              </span>
              <button
                type="button"
                onClick={() => setShowBackupPanel((v) => !v)}
                className="text-[11px] font-display font-extrabold text-[#B45309] hover:underline cursor-pointer"
              >
                {showBackupPanel ? 'Свернуть' : 'Экспорт / Импорт'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSaveNow}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-500 text-emerald-900 text-xs font-display font-extrabold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Сохранить</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBackupPanel(true);
                  handleExport();
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border-2 border-amber-500 text-amber-950 text-xs font-display font-extrabold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Экспорт JSON</span>
              </button>
            </div>

            {backupNotice && (
              <div
                className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                  backupNotice.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                    : 'bg-rose-50 border-rose-400 text-rose-900'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{backupNotice.text}</span>
              </div>
            )}

            {showBackupPanel && (
              <div className="space-y-2 pt-1 border-t border-amber-200">
                {exportJson !== null && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-[#78350F]">
                      Резервная копия (JSON):
                    </div>
                    <textarea
                      readOnly
                      value={exportJson}
                      onFocus={(e) => e.currentTarget.select()}
                      rows={3}
                      className="w-full p-2 rounded-xl bg-[#FFFBEB] border border-[#D97706]/50 text-[10px] font-num text-[#3B2313] resize-none"
                    />
                  </div>
                )}

                {onImportSave && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-[#78350F]">
                      Восстановить из JSON:
                    </div>
                    <textarea
                      value={importText}
                      onChange={(e) => setImportText(e.target.value)}
                      placeholder="Вставьте JSON сохранения..."
                      rows={2}
                      className="w-full p-2 rounded-xl bg-white border border-[#D97706]/60 text-[11px] font-num text-[#3B2313] resize-none"
                    />
                    <button
                      type="button"
                      onClick={handleImport}
                      disabled={!importText.trim()}
                      className="w-full py-1.5 px-3 rounded-xl bg-amber-400 hover:brightness-105 disabled:opacity-50 border-2 border-[#92400E] text-[#3B2313] text-xs font-display font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Загрузить сохранение</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Controls Hint */}
          <div className="px-3 py-2.5 rounded-2xl bg-white/85 border-2 border-[#D97706]/55 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-display font-extrabold text-[#92400E]">
              <Keyboard className="w-3.5 h-3.5" />
              <span>Управление</span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-num text-[#5C3A21]">
              <div>
                <b>WASD / Стрелки</b> — шаг
              </div>
              <div>
                <b>Пробел / Клик</b> — сбор
              </div>
              <div>
                <b>E / F</b> — мёд у улья / объект
              </div>
              <div>
                <b>1–0</b> — хотбар · <b>M</b> — звук
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-2xl bg-gradient-to-b from-[#4ADE80] to-[#16A34A] hover:brightness-105 text-white text-stroke-sm border-[3px] border-[#14532D] shadow-[0_4px_0_#166534] active:translate-y-0.5 font-display font-extrabold text-base cursor-pointer"
            >
              Продолжить
            </button>

            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2.5 rounded-2xl bg-gradient-to-b from-[#FFFFFF] to-[#FEF3C7] hover:brightness-105 text-[#3B2313] border-[2.5px] border-[#92400E] shadow-[0_3px_0_rgba(146,64,14,0.3)] active:translate-y-0.5 font-display font-extrabold text-sm cursor-pointer"
            >
              На главный экран
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full py-2.5 rounded-2xl bg-gradient-to-b from-[#FFE4E6] to-[#FECDD3] hover:brightness-105 border-[2.5px] border-[#BE123C] text-[#881337] font-display font-extrabold text-sm cursor-pointer"
              >
                Сбросить прогресс
              </button>
            ) : (
              <div className="p-3 rounded-2xl bg-rose-50 border-[2.5px] border-[#BE123C] space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-display font-extrabold text-[#881337]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Точно сбросить весь прогресс безвозвратно?</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="py-2 rounded-xl bg-white border-2 border-stone-400 text-stone-800 text-xs font-display font-extrabold cursor-pointer"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onReset();
                    }}
                    className="py-2 rounded-xl bg-[#E11D48] hover:brightness-105 border-2 border-[#881337] text-white text-xs font-display font-extrabold cursor-pointer"
                  >
                    Да, сбросить
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
