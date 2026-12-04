import React, { useState } from 'react';
import { motion } from 'motion/react';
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
import { Badge, Button, Card, Panel } from './ui';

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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#120A05]/72 backdrop-blur-xs overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md my-auto"
      >
        <Panel
          radius="xl"
          className="w-full"
          header={
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <HoneyJarIcon className="w-9 h-9 shrink-0" />
              <div>
                <h2
                  id="pause-title"
                  className="font-display font-extrabold text-xl text-[#FFF4D6] leading-none"
                >
                  Пауза
                </h2>
                <div className="text-[13px] font-bold text-[#FFC83D] mt-1">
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
        }
      >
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
              <Badge tone="neutral" size="md">
                +{save.bees.length - 8}
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Card tone="gold" radius="lg" className="p-3">
              <div className="text-[12px] font-bold text-[#CDB68A]">Мёд</div>
              <div className="font-display font-extrabold text-lg font-num text-[#FFC83D]">
                {formatNum(save.honey)}
              </div>
            </Card>
            <Card tone="default" radius="lg" className="p-3">
              <div className="text-[12px] font-bold text-[#CDB68A]">Рюкзак</div>
              <div className="font-display font-extrabold text-sm font-num text-[#FFF4D6] mt-0.5">
                {formatNum(save.pollen)}/{formatNum(capacity)}
              </div>
            </Card>
            <Card tone="default" radius="lg" className="p-3">
              <div className="text-[12px] font-bold text-[#CDB68A]">Пчёлы</div>
              <div className="font-display font-extrabold text-lg font-num text-[#FFF4D6]">
                {save.bees.length}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[13px] font-num">
            <Card tone="subtle" radius="md" className="px-2.5 py-2 flex items-center justify-between">
              <span className="text-[#CDB68A] font-semibold">Защита</span>
              <span className="font-extrabold text-[#3DDC6B]">
                {Math.round(stats.defenseRatio * 100)}%
              </span>
            </Card>
            <Card tone="subtle" radius="md" className="px-2.5 py-2 flex items-center justify-between">
              <span className="text-[#CDB68A] font-semibold">Поля</span>
              <span className="font-extrabold text-[#FFF4D6]">
                {(save.discoveredFields ?? []).length}/17
              </span>
            </Card>
            <Card tone="subtle" radius="md" className="px-2.5 py-2 flex items-center justify-between">
              <span className="text-[#CDB68A] font-semibold">Мобы</span>
              <span className="font-extrabold text-[#FF5A5F]">
                {save.stats.mobsDefeated ?? 0}
              </span>
            </Card>
          </div>

          {/* Settings: Sound, Camera Shake & Click-to-Move */}
          {(onToggleMute || onToggleScreenShake || onToggleClickToMove) && (
            <Card tone="default" radius="lg" className="p-3.5 space-y-2.5">
              <div className="text-[12px] font-display font-extrabold text-[#CDB68A] uppercase tracking-wider">
                Настройки
              </div>
              <div className="grid grid-cols-2 gap-2">
                {onToggleMute && (
                  <Button
                    variant={!save.muted ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={onToggleMute}
                    className="justify-between w-full"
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
                  </Button>
                )}

                {onToggleScreenShake && (
                  <Button
                    variant={shakeEnabled ? 'buy' : 'ghost'}
                    size="sm"
                    onClick={onToggleScreenShake}
                    className="justify-between w-full"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Тряска</span>
                    </span>
                    <span>{shakeEnabled ? 'Вкл' : 'Выкл'}</span>
                  </Button>
                )}

                {onToggleClickToMove && (
                  <Button
                    data-testid="toggle-click-to-move"
                    variant={clickToMoveEnabled ? 'info' : 'ghost'}
                    size="sm"
                    onClick={onToggleClickToMove}
                    title="Включить или отключить перемещение героя кликом мыши по карте"
                    className="col-span-2 justify-between w-full"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <MousePointerClick className="w-4 h-4" />
                      <span>Управление кликом мыши</span>
                    </span>
                    <span>{clickToMoveEnabled ? 'Вкл' : 'Выкл'}</span>
                  </Button>
                )}
              </div>
            </Card>
          )}

          {/* Save Management & Backup */}
          <Card tone="default" radius="lg" className="p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-display font-extrabold text-[#CDB68A] uppercase tracking-wider">
                Сохранение и бэкап
              </span>
              <button
                type="button"
                onClick={() => setShowBackupPanel((v) => !v)}
                className="text-[13px] font-display font-bold text-[#FFC83D] hover:underline cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-[#FFC83D]"
              >
                {showBackupPanel ? 'Свернуть' : 'Экспорт / Импорт'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="primary" size="sm" onClick={handleSaveNow} className="w-full">
                <Save className="w-4 h-4" />
                <span>Сохранить</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowBackupPanel(true);
                  handleExport();
                }}
                className="w-full"
              >
                <Download className="w-4 h-4" />
                <span>Экспорт JSON</span>
              </Button>
            </div>

            {backupNotice && (
              <Card
                tone={backupNotice.kind === 'ok' ? 'success' : 'danger'}
                radius="md"
                className="px-2.5 py-1.5 text-[13px] font-semibold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{backupNotice.text}</span>
              </Card>
            )}

            {showBackupPanel && (
              <div className="space-y-2 pt-2 border-t border-[#6E4B2E]">
                {exportJson !== null && (
                  <div className="space-y-1">
                    <div className="text-[13px] font-semibold text-[#CDB68A]">
                      Резервная копия (JSON):
                    </div>
                    <textarea
                      readOnly
                      aria-label="Резервная копия сохранения в JSON"
                      value={exportJson}
                      onFocus={(e) => e.currentTarget.select()}
                      rows={3}
                      className="w-full p-2 rounded-xl bg-[#1C1009] border border-[#6E4B2E] text-xs font-num text-[#FFF4D6] resize-none focus:outline-none focus:border-[#FFC83D]"
                    />
                  </div>
                )}

                {onImportSave && (
                  <div className="space-y-1.5">
                    <div className="text-[13px] font-semibold text-[#CDB68A]">
                      Восстановить из JSON:
                    </div>
                    <textarea
                      aria-label="Вставить JSON сохранения для импорта"
                      value={importText}
                      onChange={(e) => setImportText(e.target.value)}
                      placeholder="Вставьте JSON сохранения..."
                      rows={2}
                      className="w-full p-2 rounded-xl bg-[#1C1009] border border-[#6E4B2E] text-xs font-num text-[#FFF4D6] placeholder:text-[#CDB68A]/60 resize-none focus:outline-none focus:border-[#FFC83D]"
                    />
                    <Button
                      variant="buy"
                      size="sm"
                      onClick={handleImport}
                      disabled={!importText.trim()}
                      className="w-full"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Загрузить сохранение</span>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Controls Hint */}
          <Card tone="subtle" radius="lg" className="px-3.5 py-2.5 space-y-1">
            <div className="flex items-center gap-1.5 text-[13px] font-display font-bold text-[#FFC83D]">
              <Keyboard className="w-4 h-4" />
              <span>Управление</span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] font-num text-[#CDB68A]">
              <div>
                <b className="text-[#FFF4D6]">WASD / Стрелки</b> — шаг
              </div>
              <div>
                <b className="text-[#FFF4D6]">Пробел / Клик</b> — сбор
              </div>
              <div>
                <b className="text-[#FFF4D6]">E / F</b> — мёд у улья / объект
              </div>
              <div>
                <b className="text-[#FFF4D6]">1–0</b> — хотбар · <b className="text-[#FFF4D6]">M</b> — звук
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-2 pt-0.5">
            <Button variant="primary" size="md" onClick={onResume} className="w-full">
              Продолжить
            </Button>

            <Button variant="ghost" size="md" onClick={onTitle} className="w-full">
              На главный экран
            </Button>

            {!confirmReset ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmReset(true)}
                className="w-full"
              >
                Сбросить прогресс
              </Button>
            ) : (
              <Card tone="danger" radius="lg" className="p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[13px] font-display font-bold text-[#FFF4D6]">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF5A5F]" />
                  <span>Точно сбросить весь прогресс безвозвратно?</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                    Отмена
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      setConfirmReset(false);
                      onReset();
                    }}
                  >
                    Да, сбросить
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </div>
        </Panel>
      </motion.div>
    </motion.div>
  );
};
