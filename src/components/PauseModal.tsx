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
  MousePointerClick,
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
  onToggleClickToMove?: () => void;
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
  onToggleClickToMove,
  onManualSave,
  onImportSave,
}) => {
  const tool = getCurrentTool(save);
  const capacity = getBackpackCapacity(save);
  const stats = getPlayerStatSummary(save);
  const mastery = getMasteryRankSummary(save);
  const shakeEnabled = save.screenShake !== false;
  const clickToMoveEnabled = Boolean(save.clickToMove);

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
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0B120C]/60 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-md rounded-2xl sheet-shell overflow-hidden text-[#1A130C] my-auto">
        <div className="px-5 py-3.5 border-b border-black/50 bg-[#26201B] text-white bss-gloss flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <HoneyJarIcon className="w-9 h-9 shrink-0" />
            <div>
              <h2
                id="pause-title"
                className="font-display font-extrabold text-xl text-white hud-text-shadow leading-none"
              >
                Пауза
              </h2>
              <div className="text-[13px] font-bold text-amber-200 mt-1">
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

        <div className="p-5 space-y-3.5 max-h-[82vh] overflow-y-auto ui-scroll">
          {/* Active Swarm Portraits Strip */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {save.bees.slice(0, 8).map((bee) => (
              <BeeAvatarIcon
                key={bee.uid}
                speciesId={bee.speciesId}
                gifted={bee.gifted}
                className="w-10 h-10"
              />
            ))}
            {save.bees.length > 8 && (
              <span className="px-2.5 py-1 rounded-xl bg-[#F7EFE0] border border-[#BFA882] text-xs font-num font-bold text-[#4A3E31]">
                +{save.bees.length - 8}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-2xl sheet-card">
              <div className="text-[13px] font-bold text-[#4A3E31]">Мёд</div>
              <div className="font-display font-extrabold text-lg font-num text-[#1A130C]">
                {formatNum(save.honey)}
              </div>
            </div>
            <div className="p-3 rounded-2xl sheet-card">
              <div className="text-[13px] font-bold text-[#4A3E31]">Рюкзак</div>
              <div className="font-display font-extrabold text-sm font-num text-[#1A130C] mt-0.5">
                {formatNum(save.pollen)}/{formatNum(capacity)}
              </div>
            </div>
            <div className="p-3 rounded-2xl sheet-card">
              <div className="text-[13px] font-bold text-[#4A3E31]">Пчёлы</div>
              <div className="font-display font-extrabold text-lg font-num text-[#1A130C]">
                {save.bees.length}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[13px] font-num">
            <div className="px-2.5 py-2 rounded-xl sheet-card flex items-center justify-between">
              <span className="text-[#4A3E31] font-semibold">Защита</span>
              <span className="font-bold text-[#046C4E]">
                {Math.round(stats.defenseRatio * 100)}%
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl sheet-card flex items-center justify-between">
              <span className="text-[#4A3E31] font-semibold">Поля</span>
              <span className="font-bold text-[#1A130C]">
                {(save.discoveredFields ?? []).length}/17
              </span>
            </div>
            <div className="px-2.5 py-2 rounded-xl sheet-card flex items-center justify-between">
              <span className="text-[#4A3E31] font-semibold">Мобы</span>
              <span className="font-bold text-[#B91C1C]">
                {save.stats.mobsDefeated ?? 0}
              </span>
            </div>
          </div>

          {/* Settings: Sound, Camera Shake & Click-to-Move */}
          {(onToggleMute || onToggleScreenShake || onToggleClickToMove) && (
            <div className="p-3.5 rounded-2xl sheet-card space-y-2">
              <div className="text-[13px] font-display font-bold text-[#4A3E31] uppercase tracking-wider">
                Настройки
              </div>
              <div className="grid grid-cols-2 gap-2">
                {onToggleMute && (
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-[13px] font-display font-bold cursor-pointer transition-colors ${
                      !save.muted
                        ? 'bg-emerald-50 border-emerald-400 text-[#064E3B] hover:bg-emerald-100'
                        : 'bg-[#EDE3CF] border-[#BFA882] text-[#4A3E31] hover:bg-[#E4D3B3]'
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
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-[13px] font-display font-bold cursor-pointer transition-colors ${
                      shakeEnabled
                        ? 'bg-amber-100 border-amber-400 text-[#1A130C] hover:bg-amber-200'
                        : 'bg-[#EDE3CF] border-[#BFA882] text-[#4A3E31] hover:bg-[#E4D3B3]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Тряска</span>
                    </span>
                    <span>{shakeEnabled ? 'Вкл' : 'Выкл'}</span>
                  </button>
                )}

                {onToggleClickToMove && (
                  <button
                    type="button"
                    data-testid="toggle-click-to-move"
                    onClick={onToggleClickToMove}
                    title="Включить или отключить перемещение героя кликом мыши по карте"
                    className={`col-span-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-[13px] font-display font-bold cursor-pointer transition-colors ${
                      clickToMoveEnabled
                        ? 'bg-sky-100 border-sky-400 text-[#0C4A6E] hover:bg-sky-200'
                        : 'bg-[#EDE3CF] border-[#BFA882] text-[#4A3E31] hover:bg-[#E4D3B3]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <MousePointerClick className="w-4 h-4" />
                      <span>Управление кликом мыши</span>
                    </span>
                    <span>{clickToMoveEnabled ? 'Вкл' : 'Выкл'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Save Management & Backup */}
          <div className="p-3.5 rounded-2xl sheet-card space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-display font-bold text-[#4A3E31] uppercase tracking-wider">
                Сохранение и бэкап
              </span>
              <button
                type="button"
                onClick={() => setShowBackupPanel((v) => !v)}
                className="text-[13px] font-display font-bold text-[#8A4200] hover:underline cursor-pointer"
              >
                {showBackupPanel ? 'Свернуть' : 'Экспорт / Импорт'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSaveNow}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-400 text-[#064E3B] text-[13px] font-display font-bold cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Сохранить</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBackupPanel(true);
                  handleExport();
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#EDE3CF] hover:bg-[#E4D3B3] border border-[#BFA882] text-[#1A130C] text-[13px] font-display font-bold cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Экспорт JSON</span>
              </button>
            </div>

            {backupNotice && (
              <div
                className={`px-2.5 py-1.5 rounded-xl border text-[13px] font-semibold flex items-center gap-1.5 ${
                  backupNotice.kind === 'ok'
                    ? 'bg-emerald-50 border-emerald-300 text-[#064E3B]'
                    : 'bg-rose-50 border-rose-300 text-[#991B1B]'
                }`}
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{backupNotice.text}</span>
              </div>
            )}

            {showBackupPanel && (
              <div className="space-y-2 pt-2 border-t border-[#D8C7A8]">
                {exportJson !== null && (
                  <div className="space-y-1">
                    <div className="text-[13px] font-semibold text-[#4A3E31]">
                      Резервная копия (JSON):
                    </div>
                    <textarea
                      readOnly
                      value={exportJson}
                      onFocus={(e) => e.currentTarget.select()}
                      rows={3}
                      className="w-full p-2 rounded-xl bg-[#FAF4E8] border border-[#BFA882] text-xs font-num text-[#1A130C] resize-none focus:outline-none focus:border-[#8A4200]"
                    />
                  </div>
                )}

                {onImportSave && (
                  <div className="space-y-1.5">
                    <div className="text-[13px] font-semibold text-[#4A3E31]">
                      Восстановить из JSON:
                    </div>
                    <textarea
                      value={importText}
                      onChange={(e) => setImportText(e.target.value)}
                      placeholder="Вставьте JSON сохранения..."
                      rows={2}
                      className="w-full p-2 rounded-xl bg-[#FAF4E8] border border-[#BFA882] text-xs font-num text-[#1A130C] resize-none focus:outline-none focus:border-[#8A4200]"
                    />
                    <button
                      type="button"
                      onClick={handleImport}
                      disabled={!importText.trim()}
                      className="w-full py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-[#DDD0B8] disabled:text-[#524434] disabled:border-[#B8A382] border border-[#92400E]/40 text-[#1A130C] text-[13px] font-display font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Загрузить сохранение</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Controls Hint */}
          <div className="px-3.5 py-2.5 rounded-2xl sheet-card space-y-1">
            <div className="flex items-center gap-1.5 text-[13px] font-display font-bold text-[#4A3E31]">
              <Keyboard className="w-4 h-4" />
              <span>Управление</span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] font-num text-[#4A3E31]">
              <div>
                <b className="text-[#1A130C]">WASD / Стрелки</b> — шаг
              </div>
              <div>
                <b className="text-[#1A130C]">Пробел / Клик</b> — сбор
              </div>
              <div>
                <b className="text-[#1A130C]">E / F</b> — мёд у улья / объект
              </div>
              <div>
                <b className="text-[#1A130C]">1–0</b> — хотбар · <b className="text-[#1A130C]">M</b> — звук
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-0.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded-xl bss-gloss bg-gradient-to-b from-[#16A34A] to-[#15803D] hover:brightness-110 active:translate-y-0.5 border border-[#064E3B] text-white shadow-[0_2px_8px_rgba(21,128,61,0.3)] font-display font-bold text-sm cursor-pointer transition-[transform,filter] duration-150"
            >
              Продолжить
            </button>

            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2.5 rounded-xl bg-[#EFE3CC] hover:bg-[#E4D3B3] text-[#1A130C] border border-[#BFA882] font-display font-bold text-sm cursor-pointer transition-colors"
            >
              На главный экран
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-[#B91C1C] font-display font-bold text-[13px] cursor-pointer transition-colors"
              >
                Сбросить прогресс
              </button>
            ) : (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-300 space-y-2">
                <div className="flex items-center gap-1.5 text-[13px] font-display font-bold text-[#991B1B]">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-[#B91C1C]" />
                  <span>Точно сбросить весь прогресс безвозвратно?</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="py-2 rounded-xl bg-[#F7EFE0] hover:bg-[#E4D3B3] border border-[#BFA882] text-[#1A130C] text-[13px] font-display font-bold cursor-pointer transition-colors"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onReset();
                    }}
                    className="py-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-[13px] font-display font-bold cursor-pointer transition-colors"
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
