import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Play,
  Pause,
  Volume2,
  VolumeX,
  CheckCircle2,
  Circle,
  Gift,
  Sparkles,
  Sofa,
  Shirt,
  AlertTriangle,
  Sliders,
  MailOpen,
  RotateCcw,
} from 'lucide-react';
import {
  CraftableItem,
  SessionConfig,
  SubjectItem,
} from '../types';
import {
  ASR_MOTIVATIONAL_MESSAGES,
  COMPANIONS,
  CRAFTABLE_ITEMS,
  RARITY_LABELS_AR,
  VAULT_ENVELOPE_IMAGE,
} from '../data/catalog';
import { SOUND_LAYERS, SoundLayerId, soundEngine } from '../services/soundEngine';
import { ItemArtwork } from './ItemArtwork';

interface PomodoroSessionProps {
  config: SessionConfig;
  subject: SubjectItem;
  unlockedItemIds: number[];
  customItemArt: Record<number, string>;
  onCompleteSession: (payload: {
    unlockedItems: CraftableItem[];
    totalFocusMinutes: number;
    cyclesCompleted: number;
  }) => void;
  onPlaceOrEquipItem: (item: CraftableItem) => void;
  onExitToSetup: () => void;
  onGoToRoom: () => void;
}

type TimerPhase = 'focus' | 'short_break' | 'long_break' | 'completed';

const MESSAGE_TYPE_LABELS: Record<string, string> = {
  motivational: 'رسالة تشجيعية',
  regular: 'رسالة عادية',
  observation: 'رسالة ملاحظية',
};

export const PomodoroSession: React.FC<PomodoroSessionProps> = ({
  config,
  subject,
  unlockedItemIds,
  customItemArt,
  onCompleteSession,
  onPlaceOrEquipItem,
  onExitToSetup,
  onGoToRoom,
}) => {
  const [phase, setPhase] = useState<TimerPhase>('focus');
  const [currentCycle, setCurrentCycle] = useState<number>(1);
  const [secondsLeft, setSecondsLeft] = useState<number>(config.focusMinutes * 60);
  const [totalPhaseSeconds, setTotalPhaseSeconds] = useState<number>(config.focusMinutes * 60);
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [activeTaskIndex, setActiveTaskIndex] = useState<number>(0);
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>([]);

  // Celebratory reward state
  const [cycleRewardNotice, setCycleRewardNotice] = useState<string | null>(null);
  const [newlyCraftedItems, setNewlyCraftedItems] = useState<CraftableItem[]>([]);
  const [vaultOpened, setVaultOpened] = useState<boolean>(false);
  const [showAbandonConfirm, setShowAbandonConfirm] = useState<boolean>(false);

  // Personalized periodic motivational toast for Asr
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const msgIndexRef = useRef<number>(0);

  // Sound mixer state
  const [showSoundMixer, setShowSoundMixer] = useState<boolean>(true);
  const [soundState, setSoundState] = useState(() => soundEngine.getState());

  const companion = COMPANIONS.find((c) => c.id === config.companionId) ?? COMPANIONS[0];
  const sessionCompletedRef = useRef<boolean>(false);

  // Pick next locked craftable item for the chosen crafting mode (fallback to any locked item)
  const pickNextCraftedItem = (alreadyEarnedIds: number[]): CraftableItem => {
    const owned = new Set([...unlockedItemIds, ...alreadyEarnedIds]);
    const preferredPool = CRAFTABLE_ITEMS.filter(
      (item) => item.category === config.craftingMode && !owned.has(item.id)
    );
    if (preferredPool.length > 0) return preferredPool[0];
    const anyLocked = CRAFTABLE_ITEMS.filter((item) => !owned.has(item.id));
    if (anyLocked.length > 0) return anyLocked[0];
    const sameCategory = CRAFTABLE_ITEMS.filter((i) => i.category === config.craftingMode);
    return sameCategory[Math.floor(Math.random() * sameCategory.length)] ?? CRAFTABLE_ITEMS[0];
  };

  // Personalized motivational pop-ups for Asr during active focus
  useEffect(() => {
    if (phase !== 'focus' || !isRunning) return;

    const showNextToast = () => {
      const msg = ASR_MOTIVATIONAL_MESSAGES[msgIndexRef.current % ASR_MOTIVATIONAL_MESSAGES.length];
      msgIndexRef.current += 1;
      setToastMessage(msg);
      window.setTimeout(() => {
        setToastMessage((prev) => (prev === msg ? null : prev));
      }, 6500);
    };

    // First gentle boost after 18s, then every 90s
    const initialTimer = window.setTimeout(showNextToast, 18000);
    const interval = window.setInterval(showNextToast, 90000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, [phase, isRunning]);

  // Strict countdown timer & automatic smooth transitions at 00:00
  useEffect(() => {
    if (!isRunning || phase === 'completed') return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        // Reached 00:00 — smooth automatic transition!
        if (phase === 'focus') {
          const currentTask = config.tasks[activeTaskIndex];
          if (currentTask) {
            setCompletedTaskIds((ids) => (ids.includes(currentTask.id) ? ids : [...ids, currentTask.id]));
          }

          if (currentCycle >= config.totalCycles) {
            // Full session 100% completed!
            soundEngine.playCompletionChime(true);
            const crafted = pickNextCraftedItem([]);
            setNewlyCraftedItems([crafted]);
            setPhase('completed');
            setIsRunning(false);
            if (!sessionCompletedRef.current) {
              sessionCompletedRef.current = true;
              onCompleteSession({
                unlockedItems: [crafted],
                totalFocusMinutes: config.focusMinutes * config.totalCycles,
                cyclesCompleted: config.totalCycles,
              });
            }
            return 0;
          } else {
            // Transition smoothly to break
            soundEngine.playCompletionChime(false);
            if (config.rewardTiming === 'every_cycle') {
              setCycleRewardNotice(`أحسنت يا آسر! انفتحت جائزتك لهذه الدورة: ${config.rewardText}`);
            }
            const isLong = currentCycle % 4 === 0;
            const nextBreakSec = (isLong ? config.longBreakMinutes : config.shortBreakMinutes) * 60;
            setPhase(isLong ? 'long_break' : 'short_break');
            setTotalPhaseSeconds(nextBreakSec);
            return nextBreakSec;
          }
        } else {
          // Break finished -> smoothly move to next focus cycle & next sequential task
          soundEngine.playCompletionChime(false);
          setCycleRewardNotice(null);
          setCurrentCycle((c) => c + 1);
          setActiveTaskIndex((idx) => Math.min(config.tasks.length - 1, idx + 1));
          const nextFocusSec = config.focusMinutes * 60;
          setPhase('focus');
          setTotalPhaseSeconds(nextFocusSec);
          return nextFocusSec;
        }
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    isRunning,
    phase,
    currentCycle,
    activeTaskIndex,
    config,
    onCompleteSession,
  ]);

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const progressRatio =
    totalPhaseSeconds > 0 ? Math.max(0, Math.min(1, 1 - secondsLeft / totalPhaseSeconds)) : 1;
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  const handleToggleLayer = (id: SoundLayerId) => {
    soundEngine.toggleLayer(id);
    setSoundState(soundEngine.getState());
  };

  const handleVolumeChange = (id: SoundLayerId, val: number) => {
    soundEngine.setVolume(id, val);
    setSoundState(soundEngine.getState());
  };

  const handleToggleMute = () => {
    soundEngine.setMuted(!soundState.muted);
    setSoundState(soundEngine.getState());
  };

  // CELEBRATION COMPLETION SCREEN
  if (phase === 'completed') {
    const crafted = newlyCraftedItems[0];
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="text-center space-y-2">
          <div className="text-sm font-bold text-[#1B6B63] dark:text-[#38B2A6]">
            إنجاز مكتمل بنسبة 100% — عاش يا آسر!
          </div>
          <h1 className="text-3xl font-bold text-[#1E242B] dark:text-[#F1EDE6]">
            أتممت جلسة {subject.nameAr} بنجاح
          </h1>
          <p className="text-sm text-stone-600 dark:text-slate-400">
            {config.totalCycles} دورات تركيز · {config.focusMinutes * config.totalCycles} دقيقة صافية · جميع المهام مكتملة
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. Hidden Message Vault Reveal */}
          <div className="bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                1. رسالتك المخفية
              </h2>
              <span className="text-xs font-semibold text-[#C27D2C] dark:text-[#E3A857]">
                {MESSAGE_TYPE_LABELS[config.messageType]}
              </span>
            </div>

            {!vaultOpened ? (
              <div className="space-y-4 text-center py-3">
                <div className="w-full h-44 rounded-xl overflow-hidden border border-stone-200 dark:border-slate-800">
                  <img
                    src={VAULT_ENVELOPE_IMAGE}
                    alt="كسر الختم وفتح الرسالة المخفية"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setVaultOpened(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C27D2C] hover:bg-[#AA6C23] text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  <MailOpen className="w-4 h-4" />
                  <span>اكسر الختم الشمعي واقرأ رسالتك</span>
                </button>
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-[#FAF4EB] dark:bg-[#231D15] border border-[#C27D2C]/35 space-y-3">
                <div className="text-xs font-semibold text-[#9E6018] dark:text-[#E3A857]">
                  من آسر قبل بداية الجلسة · {MESSAGE_TYPE_LABELS[config.messageType]}
                </div>
                <p className="text-base leading-relaxed text-[#1E242B] dark:text-[#F1EDE6] whitespace-pre-wrap">
                  {config.hiddenMessage}
                </p>
              </div>
            )}

            {/* 2. Custom Real-Life Reward */}
            <div className="pt-4 border-t border-stone-200 dark:border-slate-800">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1B6B63] dark:text-[#38B2A6] mb-1">
                <Gift className="w-4 h-4" />
                <span>2. جائزتك المستحقة الآن</span>
              </div>
              <p className="text-base font-semibold text-[#1E242B] dark:text-[#F1EDE6]">
                {config.rewardText}
              </p>
            </div>
          </div>

          {/* 3. Newly Crafted Item Reward */}
          {crafted && (
            <div className="bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                  3. صنعت لك {companion.nameAr} قطعة جديدة
                </h2>
                <span className="text-xs font-semibold text-[#1B6B63] dark:text-[#38B2A6]">
                  {RARITY_LABELS_AR[crafted.rarity]} · #{crafted.id}
                </span>
              </div>

              <div className="flex flex-col items-center text-center py-4 bg-[#FAF8F4] dark:bg-[#131920] rounded-xl border border-stone-200/80 dark:border-slate-800 px-4">
                <ItemArtwork
                  itemId={crafted.id}
                  customImageUrl={customItemArt[crafted.id]}
                  alt={crafted.nameAr}
                  className="w-32 h-32 mb-3"
                />
                <div className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                  {crafted.nameAr}
                </div>
                <div className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                  {crafted.descriptionAr}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onPlaceOrEquipItem(crafted);
                    onGoToRoom();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1B6B63] hover:bg-[#155750] text-white text-sm font-bold transition-colors cursor-pointer"
                >
                  {crafted.category === 'furniture' ? (
                    <>
                      <Sofa className="w-4 h-4" />
                      <span>ضعها في غرفتي الآن</span>
                    </>
                  ) : (
                    <>
                      <Shirt className="w-4 h-4" />
                      <span>ألبسها لرفيقي الآن</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onExitToSetup}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 text-sm font-semibold hover:bg-stone-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>جلسة جديدة</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ACTIVE POMODORO FOCUS / BREAK INTERFACE
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 relative">
      {/* Subtle Non-Distracting Personalized Toast for Asr */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-6 z-40 max-w-sm rounded-2xl bg-white/95 dark:bg-[#1C242E]/95 backdrop-blur-md border border-[#1B6B63]/30 shadow-lg px-4 py-3.5 flex items-center gap-3 transition-all duration-200"
        >
          <img
            src={companion.imageUrl}
            alt={companion.nameAr}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-stone-200 dark:border-slate-700 shrink-0"
          />
          <div className="text-sm font-semibold text-[#1E242B] dark:text-[#F1EDE6] leading-snug">
            {toastMessage}
          </div>
        </div>
      )}

      {/* Cycle Reward Notice during break */}
      {cycleRewardNotice && phase !== 'focus' && (
        <div className="mb-5 p-4 rounded-xl bg-[#FAF4EB] dark:bg-[#231D15] border border-[#C27D2C]/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#9E6018] dark:text-[#E3A857]">
            <Gift className="w-5 h-5 shrink-0" />
            <span>{cycleRewardNotice}</span>
          </div>
          <span className="text-xs text-stone-500 dark:text-slate-400">استراحة مستحقة</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Focal Anchor: Circular Pomodoro Timer & Companion Stage */}
        <div className="lg:col-span-7 bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center">
          {/* Context Metadata Line (Zero-pill discipline) */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-stone-500 dark:text-slate-400 mb-6">
            <span className="font-bold text-[#1B6B63] dark:text-[#38B2A6]">{subject.nameAr}</span>
            <span aria-hidden="true">·</span>
            <span>
              الدورة {currentCycle} من {config.totalCycles}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {phase === 'focus'
                ? 'وقت التركيز الصارم'
                : phase === 'long_break'
                  ? 'استراحة طويلة'
                  : 'استراحة قصيرة'}
            </span>
          </div>

          {/* Circular Timer Ring */}
          <div className="relative w-64 h-64 flex items-center justify-center mb-6">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 256 256">
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-stone-200 dark:text-slate-800"
              />
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                stroke={phase === 'focus' ? '#1B6B63' : '#C27D2C'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-5xl font-bold font-mono-tabular tracking-tight text-[#1E242B] dark:text-[#F1EDE6]">
                {formatTime(secondsLeft)}
              </div>
              <div className="text-xs text-stone-500 dark:text-slate-400 mt-2">
                {phase === 'focus' ? 'لا تخطّي قبل 00:00' : 'الانتقال التلقائي قادم'}
              </div>
            </div>
          </div>

          {/* Primary Controls + STRICT ANTI-SKIP LOCK */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1B6B63] hover:bg-[#155750] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isRunning ? 'إيقاف مؤقت' : 'استئناف التركيز'}</span>
            </button>

            {/* Anti-Skip Locked Action during Focus */}
            {phase === 'focus' ? (
              <button
                type="button"
                disabled
                title="لا يمكن تخطي وقت التركيز قبل وصول المؤقت إلى 00:00"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 bg-stone-100 dark:bg-slate-800/60 text-stone-400 dark:text-slate-500 text-xs font-semibold cursor-not-allowed"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>المرحلة التالية مقفلة حتى 00:00</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setCycleRewardNotice(null);
                  setCurrentCycle((c) => c + 1);
                  setActiveTaskIndex((idx) => Math.min(config.tasks.length - 1, idx + 1));
                  const nextSec = config.focusMinutes * 60;
                  setPhase('focus');
                  setSecondsLeft(nextSec);
                  setTotalPhaseSeconds(nextSec);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C27D2C] hover:bg-[#AA6C23] text-white text-sm font-bold cursor-pointer"
              >
                <span>ابدأ الدورة التالية الآن</span>
              </button>
            )}
          </div>

          {/* Active Companion Crafting Card */}
          <div className="mt-8 w-full pt-6 border-t border-stone-200 dark:border-slate-800 flex items-center gap-4 text-right">
            <img
              src={companion.imageUrl}
              alt={companion.nameAr}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-stone-200 dark:border-slate-700 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                {companion.nameAr} يذاكر بجانبك الآن
              </div>
              <div className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                يصنع لك حالياً قطعة جديدة من فئة:{' '}
                <strong className="text-[#1B6B63] dark:text-[#38B2A6]">
                  {config.craftingMode === 'furniture' ? 'أثاث وديكور الغرفة' : 'ملابس وإكسسوارات'}
                </strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAbandonConfirm(true)}
              className="text-xs text-stone-400 hover:text-red-500 underline shrink-0 cursor-pointer"
            >
              إنهاء مبكر
            </button>
          </div>
        </div>

        {/* Side Column: Sequential Tasks + Vault Status + Soundscape Mixer */}
        <div className="lg:col-span-5 space-y-5">
          {/* Sequential Task List */}
          <div className="bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                مهام الجلسة بالترتيب
              </h3>
              <span className="text-xs font-mono-tabular text-stone-500 dark:text-slate-400">
                {completedTaskIds.length} / {config.tasks.length}
              </span>
            </div>
            <div className="text-xs text-stone-500 dark:text-slate-400">
              الهدف: {config.goalTitle}
            </div>
            <ul className="space-y-2">
              {config.tasks.map((task, idx) => {
                const isDone = completedTaskIds.includes(task.id);
                const isCurrent = idx === activeTaskIndex && !isDone;
                return (
                  <li
                    key={task.id}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-sm transition-colors ${
                      isDone
                        ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-stone-500 line-through'
                        : isCurrent
                          ? 'border-[#1B6B63] dark:border-[#38B2A6] bg-[#E6F2F0]/45 dark:bg-[#1B6B63]/15 font-semibold'
                          : 'border-stone-200 dark:border-slate-800 text-stone-600 dark:text-slate-400'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-[#1B6B63] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-stone-400 shrink-0" />
                    )}
                    <span className="flex-1">{task.title}</span>
                    {isCurrent && (
                      <span className="text-[11px] text-[#1B6B63] dark:text-[#38B2A6]">الحالية</span>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Locked Hidden Message Reminder */}
            <div className="pt-3 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between text-xs text-stone-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-[#C27D2C]" />
                <span>رسالتك المخفية مقفلة حتى إتمام الجلسة 100%</span>
              </div>
              <Sparkles className="w-3.5 h-3.5 text-[#C27D2C]" />
            </div>
          </div>

          {/* Ambient Soundscape Mixer Panel */}
          <div className="bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowSoundMixer((s) => !s)}
                className="flex items-center gap-2 text-base font-bold text-[#1E242B] dark:text-[#F1EDE6] cursor-pointer"
              >
                <Sliders className="w-4 h-4 text-[#1B6B63] dark:text-[#38B2A6]" />
                <span>خلاط الأصوات الهادئة</span>
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-slate-300 hover:text-[#1B6B63] cursor-pointer"
              >
                {soundState.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{soundState.muted ? 'مكتوم' : 'الصوت مفعل'}</span>
              </button>
            </div>

            {showSoundMixer && (
              <div className="space-y-3">
                {SOUND_LAYERS.map((layer) => {
                  const active = soundState.enabled[layer.id];
                  const vol = Math.round(soundState.volumes[layer.id] * 100);
                  return (
                    <div
                      key={layer.id}
                      className={`p-3 rounded-xl border transition-colors ${
                        active
                          ? 'border-[#1B6B63]/40 bg-[#E6F2F0]/40 dark:bg-[#1B6B63]/15'
                          : 'border-stone-200 dark:border-slate-800 bg-[#FAF8F4]/50 dark:bg-[#131920]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => handleToggleLayer(layer.id)}
                          className="text-right flex-1 cursor-pointer"
                        >
                          <div className="text-xs font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                            {layer.nameAr}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-slate-400">
                            {layer.descriptionAr}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleLayer(layer.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1B6B63] text-white'
                              : 'bg-stone-200 dark:bg-slate-700 text-stone-700 dark:text-slate-300'
                          }`}
                        >
                          {active ? 'يعمل' : 'تشغيل'}
                        </button>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={vol}
                          aria-label={`مستوى صوت ${layer.nameAr}`}
                          onChange={(e) => handleVolumeChange(layer.id, Number(e.target.value) / 100)}
                          className="flex-1 accent-[#1B6B63]"
                        />
                        <span className="text-[11px] font-mono-tabular w-8 text-left text-stone-500">
                          {vol}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Abandon Confirmation Modal (Strictly forfeits hidden message & crafted reward) */}
      {showAbandonConfirm && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-700 p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400 font-bold">
              <AlertTriangle className="w-5 h-5" />
              <span>هل أنت متأكد من إنهاء الجلسة مبكراً يا آسر؟</span>
            </div>
            <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
              إذا غادرت الآن قبل وصول المؤقت إلى 00:00، لن تُفتح رسالتك المخفية ولن تحصل على القطعة الحرفية لهذه الجلسة.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAbandonConfirm(false)}
                className="px-4 py-2 rounded-xl bg-[#1B6B63] text-white text-sm font-bold cursor-pointer"
              >
                أكمل التركيز
              </button>
              <button
                type="button"
                onClick={onExitToSetup}
                className="px-4 py-2 rounded-xl border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-sm font-semibold cursor-pointer"
              >
                إنهاء وإلغاء الجلسة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
