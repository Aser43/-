import React, { useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  ActiveView,
  CompanionId,
  CompletedSessionLog,
  CraftableItem,
  NiyyahPersistedState,
  SessionConfig,
  SubjectItem,
} from './types';
import { DEFAULT_SUBJECTS } from './data/catalog';
import { PreSessionSetup } from './components/PreSessionSetup';
import { PomodoroSession } from './components/PomodoroSession';
import { RoomAndWardrobe } from './components/RoomAndWardrobe';
import { AIStudyStudio } from './components/AIStudyStudio';
import { CalendarHub } from './components/CalendarHub';

const STORAGE_KEY = 'niyyah_study_studio_v1';

const INITIAL_STATE: NiyyahPersistedState = {
  subjects: DEFAULT_SUBJECTS,
  // Start with 2 cozy starter pieces (Oak Study Desk #1 & Cozy Navy Blue Hoodie #36)
  unlockedItemIds: [1, 36],
  placedFurniture: [{ itemId: 1, x: 50, y: 74 }],
  equippedClothes: { top: 36 },
  selectedCompanionId: 'scholar',
  completedSessions: [],
  customItemArt: {},
  theme: 'light',
};

function loadInitialState(): NiyyahPersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<NiyyahPersistedState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      subjects:
        Array.isArray(parsed.subjects) && parsed.subjects.length > 0
          ? parsed.subjects
          : DEFAULT_SUBJECTS,
      unlockedItemIds: Array.isArray(parsed.unlockedItemIds)
        ? parsed.unlockedItemIds
        : INITIAL_STATE.unlockedItemIds,
      placedFurniture: Array.isArray(parsed.placedFurniture)
        ? parsed.placedFurniture
        : INITIAL_STATE.placedFurniture,
      equippedClothes: parsed.equippedClothes ?? INITIAL_STATE.equippedClothes,
      completedSessions: Array.isArray(parsed.completedSessions)
        ? parsed.completedSessions
        : [],
      customItemArt: parsed.customItemArt ?? {},
    };
  } catch {
    return INITIAL_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<NiyyahPersistedState>(loadInitialState);
  const [activeView, setActiveView] = useState<ActiveView>('setup');
  const [activeSession, setActiveSession] = useState<SessionConfig | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Persist to localStorage safely
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // If custom 4K images exceed localStorage quota, persist everything except large custom art
      try {
        const lightweight = { ...state, customItemArt: {} };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lightweight));
      } catch {
        // Ignore storage errors silently
      }
    }
  }, [state]);

  const subjectStats = useMemo(() => {
    const map: Record<string, { sessions: number; minutes: number }> = {};
    for (const log of state.completedSessions) {
      if (!map[log.subjectId]) map[log.subjectId] = { sessions: 0, minutes: 0 };
      map[log.subjectId].sessions += 1;
      map[log.subjectId].minutes += log.totalFocusMinutes;
    }
    return map;
  }, [state.completedSessions]);

  const totalFocusMinutesAllTime = useMemo(
    () => state.completedSessions.reduce((acc, s) => acc + s.totalFocusMinutes, 0),
    [state.completedSessions]
  );

  const handleAddSubject = (sub: SubjectItem) => {
    setState((prev) => ({
      ...prev,
      subjects: [...prev.subjects, sub],
    }));
  };

  const handleUpdateSubject = (updated: SubjectItem) => {
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === updated.id ? updated : s)),
    }));
  };

  const handleStartSession = (config: SessionConfig) => {
    setActiveSession(config);
    setState((prev) => ({ ...prev, selectedCompanionId: config.companionId }));
    setActiveView('timer');
  };

  const handleCompleteSession = (payload: {
    unlockedItems: CraftableItem[];
    totalFocusMinutes: number;
    cyclesCompleted: number;
  }) => {
    if (!activeSession) return;
    const subject =
      state.subjects.find((s) => s.id === activeSession.subjectId) ?? state.subjects[0];
    const newItemIds = payload.unlockedItems.map((i) => i.id);

    const newLog: CompletedSessionLog = {
      id: `session_${Date.now()}`,
      completedAt: new Date().toISOString(),
      subjectId: activeSession.subjectId,
      subjectName: subject?.nameAr ?? 'عام',
      goalTitle: activeSession.goalTitle,
      tasksCount: activeSession.tasks.length,
      totalFocusMinutes: payload.totalFocusMinutes,
      cyclesCompleted: payload.cyclesCompleted,
      hiddenMessage: activeSession.hiddenMessage,
      messageType: activeSession.messageType,
      rewardText: activeSession.rewardText,
      companionId: activeSession.companionId,
      unlockedItemIds: newItemIds,
    };

    setState((prev) => {
      const mergedUnlocked = Array.from(new Set([...prev.unlockedItemIds, ...newItemIds]));
      return {
        ...prev,
        unlockedItemIds: mergedUnlocked,
        completedSessions: [newLog, ...prev.completedSessions],
      };
    });
  };

  const handleTogglePlaceFurniture = (item: CraftableItem) => {
    setState((prev) => {
      const exists = prev.placedFurniture.some((p) => p.itemId === item.id);
      if (exists) {
        return {
          ...prev,
          placedFurniture: prev.placedFurniture.filter((p) => p.itemId !== item.id),
        };
      }
      const pos = item.defaultPos ?? { x: 50, y: 70 };
      return {
        ...prev,
        placedFurniture: [...prev.placedFurniture, { itemId: item.id, x: pos.x, y: pos.y }],
      };
    });
  };

  const handleMoveFurniture = (itemId: number, x: number, y: number) => {
    setState((prev) => ({
      ...prev,
      placedFurniture: prev.placedFurniture.map((p) =>
        p.itemId === itemId ? { ...p, x, y } : p
      ),
    }));
  };

  const handleToggleEquipCloth = (item: CraftableItem) => {
    if (!item.slot) return;
    const slot = item.slot;
    setState((prev) => {
      const next = { ...prev.equippedClothes };
      if (next[slot] === item.id) {
        delete next[slot];
      } else {
        next[slot] = item.id;
      }
      return { ...prev, equippedClothes: next };
    });
  };

  const handlePlaceOrEquipItem = (item: CraftableItem) => {
    if (item.category === 'furniture') {
      setState((prev) => {
        if (prev.placedFurniture.some((p) => p.itemId === item.id)) return prev;
        const pos = item.defaultPos ?? { x: 50, y: 70 };
        return {
          ...prev,
          placedFurniture: [...prev.placedFurniture, { itemId: item.id, x: pos.x, y: pos.y }],
        };
      });
    } else if (item.slot) {
      const slot = item.slot;
      setState((prev) => ({
        ...prev,
        equippedClothes: { ...prev.equippedClothes, [slot]: item.id },
      }));
    }
  };

  const handleSelectCompanion = (id: CompanionId) => {
    setState((prev) => ({ ...prev, selectedCompanionId: id }));
  };

  const handleSaveCustomItemArt = (itemId: number, imageUrl: string) => {
    setState((prev) => ({
      ...prev,
      customItemArt: { ...prev.customItemArt, [itemId]: imageUrl },
    }));
  };

  const toggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const navItems: Array<{ id: ActiveView; label: string }> = [
    { id: 'setup', label: 'جلسة جديدة' },
    { id: 'timer', label: 'المؤقت' },
    { id: 'room', label: 'غرفتي' },
    { id: 'ai-studio', label: 'المساعد الذكي' },
    { id: 'calendar', label: 'التقويم' },
  ];

  const activeSubject =
    (activeSession && state.subjects.find((s) => s.id === activeSession.subjectId)) ||
    state.subjects[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] dark:bg-[#11161C] text-[#1E242B] dark:text-[#F1EDE6] transition-colors duration-200">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 dark:bg-[#11161C]/95 backdrop-blur-md border-b border-stone-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('setup')}
            className="font-display text-2xl font-extrabold tracking-tight text-[#1B6B63] dark:text-[#38B2A6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            نية
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            {navItems.map((item) => {
              const isCurrent = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                    isCurrent
                      ? 'text-[#1B6B63] dark:text-[#38B2A6] border-[#1B6B63] dark:border-[#38B2A6]'
                      : 'text-stone-600 dark:text-slate-400 border-transparent hover:text-[#1E242B] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveView(activeSession ? 'timer' : 'setup')}
              className="px-4 py-2 rounded-xl bg-[#1B6B63] hover:bg-[#155750] text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {activeSession ? 'العودة للمؤقت' : 'ابدأ جلسة'}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Sub-toolbar (Theme switch, mobile nav, & quiet unboxed progress metadata) */}
      <div className="border-b border-stone-200/70 dark:border-slate-800/70 bg-white/60 dark:bg-[#151B23]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Mobile Navigation */}
          <div className="flex md:hidden items-center gap-3 overflow-x-auto text-xs font-bold">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 cursor-pointer ${
                  activeView === item.id
                    ? 'text-[#1B6B63] dark:text-[#38B2A6] underline underline-offset-4'
                    : 'text-stone-600 dark:text-slate-400'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Unboxed Metadata Summary */}
          <div className="hidden sm:flex items-center gap-2.5 text-xs text-stone-600 dark:text-slate-400 font-mono-tabular">
            <span>مرحباً يا آسر</span>
            <span aria-hidden="true">·</span>
            <span>{state.completedSessions.length} جلسة مكتملة</span>
            <span aria-hidden="true">·</span>
            <span>{totalFocusMinutesAllTime} دقيقة تركيز</span>
            <span aria-hidden="true">·</span>
            <span>{state.unlockedItemIds.length} / 70 قطعة</span>
          </div>

          {/* Daylight / Cozy Dark Theme Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-slate-300 hover:text-[#1B6B63] dark:hover:text-[#38B2A6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {state.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-[#E3A857]" />
                <span>الوضع النهاري</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#1B6B63]" />
                <span>الوضع الليلي الدافئ</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {activeView === 'setup' && (
          <PreSessionSetup
            subjects={state.subjects}
            onAddSubject={handleAddSubject}
            onUpdateSubject={handleUpdateSubject}
            subjectStats={subjectStats}
            defaultCompanionId={state.selectedCompanionId}
            onStartSession={handleStartSession}
          />
        )}

        {activeView === 'timer' &&
          (activeSession ? (
            <PomodoroSession
              config={activeSession}
              subject={activeSubject}
              unlockedItemIds={state.unlockedItemIds}
              customItemArt={state.customItemArt}
              onCompleteSession={handleCompleteSession}
              onPlaceOrEquipItem={handlePlaceOrEquipItem}
              onExitToSetup={() => {
                setActiveSession(null);
                setActiveView('setup');
              }}
              onGoToRoom={() => {
                setActiveSession(null);
                setActiveView('room');
              }}
            />
          ) : (
            <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
              <h2 className="text-xl font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                لا توجد جلسة نشطة حالياً
              </h2>
              <p className="text-sm text-stone-600 dark:text-slate-400">
                قبل بدء مؤقت البومودورو، أكمل خطوات إعداد النية السريعة لختم رسالتك المخفية واختيار المادة والرفيق.
              </p>
              <button
                type="button"
                onClick={() => setActiveView('setup')}
                className="px-6 py-2.5 rounded-xl bg-[#1B6B63] hover:bg-[#155750] text-white text-sm font-bold cursor-pointer"
              >
                الانتقال إلى إعداد الجلسة
              </button>
            </div>
          ))}

        {activeView === 'room' && (
          <RoomAndWardrobe
            unlockedItemIds={state.unlockedItemIds}
            placedFurniture={state.placedFurniture}
            equippedClothes={state.equippedClothes}
            selectedCompanionId={state.selectedCompanionId}
            customItemArt={state.customItemArt}
            completedSessions={state.completedSessions}
            subjects={state.subjects}
            onSelectCompanion={handleSelectCompanion}
            onTogglePlaceFurniture={handleTogglePlaceFurniture}
            onMoveFurniture={handleMoveFurniture}
            onToggleEquipCloth={handleToggleEquipCloth}
            onSaveCustomItemArt={handleSaveCustomItemArt}
          />
        )}

        {activeView === 'ai-studio' && (
          <AIStudyStudio
            subjects={state.subjects}
            completedSessions={state.completedSessions}
          />
        )}

        {activeView === 'calendar' && <CalendarHub subjects={state.subjects} />}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-200 dark:border-slate-800 py-5 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500 dark:text-slate-400">
          <span>نية (Niyyah) — مساحة مذاكرة هادئة ومخصصة لآسر</span>
          <span>تُحفظ جميع إنجازاتك وغرفتك ورسائلك محلياً في المتصفح</span>
        </div>
      </footer>
    </div>
  );
}
