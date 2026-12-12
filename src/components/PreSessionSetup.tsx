import React, { useState } from 'react';
import {
  BookOpen,
  Languages,
  Calculator,
  FlaskConical,
  Cpu,
  MoonStar,
  Landmark,
  Compass,
  Lock,
  Plus,
  Trash2,
  Gift,
  Sofa,
  Shirt,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Edit3,
  Scale,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  CompanionId,
  CraftingCategory,
  MessageType,
  RewardTiming,
  SessionConfig,
  StudyTask,
  SubjectItem,
} from '../types';
import { COMPANIONS, VAULT_ENVELOPE_IMAGE } from '../data/catalog';

interface PreSessionSetupProps {
  subjects: SubjectItem[];
  onAddSubject: (subject: SubjectItem) => void;
  onUpdateSubject: (subject: SubjectItem) => void;
  subjectStats: Record<string, { sessions: number; minutes: number }>;
  defaultCompanionId: CompanionId;
  onStartSession: (config: SessionConfig) => void;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  BookOpen,
  Languages,
  Calculator,
  FlaskConical,
  Cpu,
  MoonStar,
  Landmark,
  Compass,
};

const MESSAGE_TYPE_OPTIONS: Array<{
  id: MessageType;
  label: string;
  desc: string;
}> = [
  {
    id: 'motivational',
    label: 'رسالة تشجيعية',
    desc: 'كلمات ترفع همتك وتذكرك بإنجازك عند الوصول للنهاية.',
  },
  {
    id: 'regular',
    label: 'رسالة عادية',
    desc: 'خاطرة لطيفة أو تذكير شخصي لنفسك بعد الانتهاء.',
  },
  {
    id: 'observation',
    label: 'رسالة ملاحظية',
    desc: 'ملاحظة دراسية أو نقطة مهمة تريد مراجعتها في الختام.',
  },
];

interface DecisionResult {
  isActionable: { probability: number; confidence: number } | null;
  recommendedSubject: { choice: string; confidence: number } | null;
  clarityScore: {
    score: number;
    maxScore: number;
    normalized: number;
    confidence: number;
    legend: Record<string, string>;
  } | null;
}

export const PreSessionSetup: React.FC<PreSessionSetupProps> = ({
  subjects,
  onAddSubject,
  onUpdateSubject,
  subjectStats,
  defaultCompanionId,
  onStartSession,
}) => {
  const [step, setStep] = useState<number>(1);

  // Step 1: Hidden Message
  const [hiddenMessage, setHiddenMessage] = useState('');
  const [messageType, setMessageType] = useState<MessageType>('motivational');
  const [isMessageSealed, setIsMessageSealed] = useState(false);

  // Step 2: Subject
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id ?? 'arabic');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [customSubjectName, setCustomSubjectName] = useState('');
  const [customSubjectColor, setCustomSubjectColor] = useState('#1B6B63');

  // Step 3: Goal, Tasks & Plan
  const [goalTitle, setGoalTitle] = useState('');
  const [taskInput, setTaskInput] = useState('');
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [planMode, setPlanMode] = useState<'single' | 'multi'>('multi');
  const [focusMinutes, setFocusMinutes] = useState<number>(25);
  const [shortBreakMinutes, setShortBreakMinutes] = useState<number>(5);
  const [longBreakMinutes, setLongBreakMinutes] = useState<number>(15);
  const [totalCycles, setTotalCycles] = useState<number>(3);

  // AI helpers in Step 3
  const [aiBreakingDown, setAiBreakingDown] = useState(false);
  const [aiEvaluating, setAiEvaluating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [decisionResult, setDecisionResult] = useState<DecisionResult | null>(null);

  // Step 4: Reward
  const [rewardText, setRewardText] = useState('');
  const [rewardTiming, setRewardTiming] = useState<RewardTiming>('grand_end');

  // Step 5: Companion & Crafting Mode
  const [companionId, setCompanionId] = useState<CompanionId>(defaultCompanionId);
  const [craftingMode, setCraftingMode] = useState<CraftingCategory>('furniture');

  const selectedSubject = subjects.find((s) => s.id === subjectId) ?? subjects[0];

  const handleSealMessage = () => {
    if (!hiddenMessage.trim()) return;
    setIsMessageSealed(true);
  };

  const handleSaveCustomSubject = () => {
    const trimmed = customSubjectName.trim();
    if (!trimmed) return;
    if (editingSubjectId) {
      const existing = subjects.find((s) => s.id === editingSubjectId);
      if (existing) {
        onUpdateSubject({
          ...existing,
          nameAr: trimmed,
          color: customSubjectColor,
        });
      }
    } else {
      const newSub: SubjectItem = {
        id: `custom_${Date.now()}`,
        nameAr: trimmed,
        nameEn: trimmed,
        color: customSubjectColor,
        accentBg: '#EEF2F1',
        iconName: 'BookOpen',
        isCustom: true,
      };
      onAddSubject(newSub);
      setSubjectId(newSub.id);
    }
    setCustomSubjectName('');
    setEditingSubjectId(null);
    setShowCustomForm(false);
  };

  const handleAddTask = () => {
    const trimmed = taskInput.trim();
    if (!trimmed) return;
    setTasks((prev) => [
      ...prev,
      { id: `task_${Date.now()}_${prev.length}`, title: trimmed, completed: false },
    ]);
    setTaskInput('');
  };

  const handleRemoveTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAiBreakdown = async () => {
    if (!goalTitle.trim()) {
      setAiError('اكتب هدف الجلسة أولاً ليقوم المساعد بتقسيمه إلى مهام متسلسلة.');
      return;
    }
    setAiBreakingDown(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/study-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'fast-tasks',
          goal: goalTitle,
          subject: selectedSubject?.nameAr,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تقسيم الهدف.');
      const generated: StudyTask[] = (data.tasks || []).map((title: string, idx: number) => ({
        id: `ai_task_${Date.now()}_${idx}`,
        title,
        completed: false,
      }));
      if (generated.length > 0) {
        setTasks(generated);
        if (planMode === 'multi') {
          setTotalCycles(Math.min(6, Math.max(2, generated.length)));
        }
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالذكاء الاصطناعي.');
    } finally {
      setAiBreakingDown(false);
    }
  };

  const handleEvaluatePlan = async () => {
    if (!goalTitle.trim() && tasks.length === 0) {
      setAiError('أدخل هدف الجلسة أو بعض المهام أولاً لتقييم وضوح الخطة.');
      return;
    }
    setAiEvaluating(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/decide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goalText: goalTitle,
          tasks: tasks.map((t) => t.title),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تقييم الخطة.');
      setDecisionResult(data as DecisionResult);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'حدث خطأ في خدمة التقييم.');
    } finally {
      setAiEvaluating(false);
    }
  };

  const canProceedFromStep = (currentStep: number): boolean => {
    if (currentStep === 1) return isMessageSealed && hiddenMessage.trim().length > 0;
    if (currentStep === 2) return Boolean(subjectId);
    if (currentStep === 3) return goalTitle.trim().length > 0;
    if (currentStep === 4) return rewardText.trim().length > 0;
    return true;
  };

  const handleLaunch = () => {
    const finalTasks: StudyTask[] =
      tasks.length > 0
        ? tasks
        : [{ id: `task_default_${Date.now()}`, title: goalTitle.trim(), completed: false }];

    onStartSession({
      hiddenMessage: hiddenMessage.trim(),
      messageType,
      subjectId,
      goalTitle: goalTitle.trim(),
      tasks: finalTasks,
      planMode,
      focusMinutes: Math.max(1, focusMinutes),
      shortBreakMinutes: Math.max(1, shortBreakMinutes),
      longBreakMinutes: Math.max(5, longBreakMinutes),
      totalCycles: planMode === 'single' ? 1 : Math.max(1, totalCycles),
      rewardText: rewardText.trim(),
      rewardTiming,
      companionId,
      craftingMode,
    });
  };

  const stepLabels = [
    { num: 1, title: 'رسالتك المخفية' },
    { num: 2, title: 'المادة الدراسية' },
    { num: 3, title: 'الهدف والخطة' },
    { num: 4, title: 'الجائزة' },
    { num: 5, title: 'الرفيق والصناعة' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Editorial Intro Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-sm text-[#1B6B63] dark:text-[#38B2A6] font-semibold mb-1">
            استعداد هادئ لجلسة مثمرة يا آسر
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E242B] dark:text-[#F1EDE6] leading-tight">
            إعداد جلسة نية جديدة
          </h1>
        </div>
        <div className="text-sm text-stone-500 dark:text-slate-400 font-mono-tabular">
          الخطوة {step} من 5
        </div>
      </div>

      {/* Horizontal Stepper */}
      <div className="grid grid-cols-5 gap-2 mb-8">
        {stepLabels.map((s) => {
          const isActive = step === s.num;
          const isCompleted = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num < step || canProceedFromStep(step)) {
                  setStep(s.num);
                }
              }}
              className={`text-right px-3 py-2.5 rounded-xl border transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#1B6B63] text-white border-[#1B6B63] dark:bg-[#237A71] dark:border-[#38B2A6]'
                  : isCompleted
                    ? 'bg-white dark:bg-[#192029] text-[#1B6B63] dark:text-[#38B2A6] border-[#1B6B63]/30'
                    : 'bg-white/60 dark:bg-[#161C24] text-stone-500 dark:text-slate-400 border-stone-200 dark:border-slate-800'
              }`}
            >
              <div className="text-xs font-mono-tabular opacity-80">0{s.num}</div>
              <div className="text-xs sm:text-sm font-semibold truncate">{s.title}</div>
            </button>
          );
        })}
      </div>

      {/* Main Step Card (Single-elevation surface) */}
      <div className="bg-white dark:bg-[#192029] border border-stone-200/90 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
        {/* STEP 1: HIDDEN MESSAGE VAULT */}
        {step === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div>
                <h2 className="text-xl font-bold text-[#1E242B] dark:text-[#F1EDE6] mb-2">
                  01. رسالتك المخفية لنفسك في المستقبل
                </h2>
                <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed">
                  اكتب رسالة خاصة ستُختم وتُخفى تماماً الآن، ولن تُفتح إلا بعد إتمام جلسة المذاكرة بنسبة 100%.
                </p>
              </div>

              {!isMessageSealed ? (
                <div className="space-y-5">
                  {/* 3 Message Types */}
                  <div>
                    <label className="block text-sm font-semibold text-[#1E242B] dark:text-[#F1EDE6] mb-2.5">
                      نوع الرسالة
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {MESSAGE_TYPE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMessageType(opt.id)}
                          className={`text-right p-3.5 rounded-xl border transition-all cursor-pointer ${
                            messageType === opt.id
                              ? 'border-[#1B6B63] bg-[#E6F2F0]/70 dark:bg-[#1B6B63]/20 dark:border-[#38B2A6]'
                              : 'border-stone-200 dark:border-slate-700 hover:border-stone-300 dark:hover:border-slate-600'
                          }`}
                        >
                          <div className="text-sm font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                            {opt.label}
                          </div>
                          <div className="text-xs text-stone-500 dark:text-slate-400 mt-1 leading-relaxed">
                            {opt.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Message Input */}
                  <div>
                    <label
                      htmlFor="hidden-message-input"
                      className="block text-sm font-semibold text-[#1E242B] dark:text-[#F1EDE6] mb-2"
                    >
                      نص الرسالة المخفية
                    </label>
                    <textarea
                      id="hidden-message-input"
                      rows={4}
                      value={hiddenMessage}
                      onChange={(e) => setHiddenMessage(e.target.value)}
                      placeholder="مثال: يا آسر، أنا فخور إنك خلصت الدرس بالكامل من غير ما تستسلم! استمتع بجائزتك الآن..."
                      className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-4 py-3 text-sm text-[#1E242B] dark:text-[#F1EDE6] focus:outline-none focus:ring-2 focus:ring-[#1B6B63]"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={!hiddenMessage.trim()}
                    onClick={handleSealMessage}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C27D2C] hover:bg-[#AA6C23] disabled:opacity-45 text-white font-semibold text-sm transition-colors cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>ختم الرسالة وإخفاؤها في الخزنة</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-[#C27D2C]/40 bg-[#FAF4EB] dark:bg-[#231D15] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#9E6018] dark:text-[#E3A857] font-bold text-sm">
                      <Lock className="w-4 h-4" />
                      <span>تم ختم رسالتك وإقفال الخزنة بنجاح</span>
                    </div>
                    <span className="text-xs text-stone-600 dark:text-slate-300">
                      {MESSAGE_TYPE_OPTIONS.find((m) => m.id === messageType)?.label}
                    </span>
                  </div>
                  <p className="text-sm text-stone-600 dark:text-slate-300">
                    محتوى الرسالة مخفي تماماً الآن ولن يظهر إلا بعد انتهاء جميع دورات الجلسة ووصول المؤقت إلى 00:00.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMessageSealed(false);
                      setHiddenMessage('');
                    }}
                    className="text-xs font-semibold text-stone-500 hover:text-[#1E242B] dark:text-slate-400 dark:hover:text-white underline cursor-pointer"
                  >
                    كتابة رسالة جديدة بدلاً منها
                  </button>
                </div>
              )}
            </div>

            {/* Vault Envelope Illustration */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="relative rounded-2xl overflow-hidden border border-stone-200 dark:border-slate-800 h-full min-h-[240px] bg-[#F5EFE6] dark:bg-[#131920]">
                <img
                  src={VAULT_ENVELOPE_IMAGE}
                  alt="مظروف الرسالة المخفية المختوم بالشمع الذهبي"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-5 text-white">
                  <div className="text-xs opacity-85 mb-1">
                    {isMessageSealed ? 'الحالة: مختومة ومحمية' : 'بانتظار الختم الشمعي'}
                  </div>
                  <div className="text-base font-bold">
                    {isMessageSealed
                      ? 'تُفتح تلقائياً عند إتمام الجلسة 100%'
                      : 'اكتب كلمتك لآسر بعد الإنجاز'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: SUBJECT SELECTION */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#1E242B] dark:text-[#F1EDE6] mb-1">
                  02. اختر المادة الدراسية
                </h2>
                <p className="text-sm text-stone-600 dark:text-slate-400">
                  يُحفظ سجل ساعات المذاكرة وعدد الجلسات لكل مادة بشكل مستقل لتتابع تقدمك.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingSubjectId(null);
                  setCustomSubjectName('');
                  setShowCustomForm((prev) => !prev);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-sm font-semibold hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة مادة مخصصة</span>
              </button>
            </div>

            {showCustomForm && (
              <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#11161C] border border-stone-200 dark:border-slate-700 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-stone-600 dark:text-slate-400 mb-1">
                    {editingSubjectId ? 'تعديل اسم المادة' : 'اسم المادة الجديدة (مثل: المهارات المهنية)'}
                  </label>
                  <input
                    type="text"
                    value={customSubjectName}
                    onChange={(e) => setCustomSubjectName(e.target.value)}
                    placeholder="المهارات المهنية"
                    className="w-full rounded-lg border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#192029] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 dark:text-slate-400 mb-1">
                    اللون المميز
                  </label>
                  <input
                    type="color"
                    value={customSubjectColor}
                    onChange={(e) => setCustomSubjectColor(e.target.value)}
                    className="h-10 w-16 rounded-lg border border-stone-300 dark:border-slate-700 cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveCustomSubject}
                  className="px-4 py-2.5 rounded-lg bg-[#1B6B63] text-white text-sm font-semibold hover:bg-[#155750] cursor-pointer"
                >
                  حفظ
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {subjects.map((sub) => {
                const IconComp = ICON_MAP[sub.iconName] || BookOpen;
                const isSelected = subjectId === sub.id;
                const stat = subjectStats[sub.id] || { sessions: 0, minutes: 0 };
                return (
                  <div
                    key={sub.id}
                    onClick={() => setSubjectId(sub.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSubjectId(sub.id);
                    }}
                    className={`group relative rounded-xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'border-[#1B6B63] dark:border-[#38B2A6] bg-[#E6F2F0]/55 dark:bg-[#1B6B63]/20'
                        : 'border-stone-200 dark:border-slate-800 hover:border-stone-300 dark:hover:border-slate-700 bg-[#FAF8F4]/60 dark:bg-[#131920]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: sub.color }}
                      >
                        <IconComp className="w-5 h-5" />
                      </div>
                      <button
                        type="button"
                        title="تعديل المادة"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingSubjectId(sub.id);
                          setCustomSubjectName(sub.nameAr);
                          setCustomSubjectColor(sub.color);
                          setShowCustomForm(true);
                        }}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 opacity-70 hover:opacity-100"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      <div className="text-sm font-bold text-[#1E242B] dark:text-[#F1EDE6] leading-snug">
                        {sub.nameAr}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 mt-1.5 font-mono-tabular">
                        {stat.sessions} جلسة · {stat.minutes} دقيقة
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3: GOAL, TASK LIST & PLAN */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#1E242B] dark:text-[#F1EDE6] mb-1">
                03. هدف الجلسة وخطة المهام
              </h2>
              <p className="text-sm text-stone-600 dark:text-slate-400">
                حدّد ما ستنجزه بالضبط في مادة <strong className="text-[#1B6B63] dark:text-[#38B2A6]">{selectedSubject?.nameAr}</strong>، وقسّمه إلى خطوات واضحة تتدرج فيها بالترتيب.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Goal & Tasks */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    الهدف الرئيسي للجلسة
                  </label>
                  <input
                    type="text"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="مثال: مذاكرة الوحدة الثانية في العلوم وحل 15 سؤالاً عليها"
                    className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B6B63]"
                  />
                </div>

                {/* AI Smart Actions */}
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleAiBreakdown}
                    disabled={aiBreakingDown}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#1B6B63]/40 text-[#1B6B63] dark:text-[#38B2A6] text-xs font-semibold hover:bg-[#1B6B63]/10 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {aiBreakingDown ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>تقسيم الهدف إلى مهام ذكياً</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleEvaluatePlan}
                    disabled={aiEvaluating}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#C27D2C]/40 text-[#9E6018] dark:text-[#E3A857] text-xs font-semibold hover:bg-[#C27D2C]/10 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {aiEvaluating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Scale className="w-3.5 h-3.5" />
                    )}
                    <span>تقييم وضوح الخطة (Decisions AI)</span>
                  </button>
                </div>

                {aiError && (
                  <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{aiError}</span>
                  </div>
                )}

                {decisionResult && (
                  <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-700 space-y-2.5 text-xs">
                    <div className="font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                      تقييم دقة خطة المذاكرة (Gemini Decision 1)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {decisionResult.isActionable && (
                        <div>
                          <div className="text-stone-500 dark:text-slate-400">قابلية التنفيذ</div>
                          <div className="font-bold font-mono-tabular text-sm text-[#1B6B63] dark:text-[#38B2A6]">
                            {Math.round(decisionResult.isActionable.probability * 100)}%
                            {' · '}
                            {decisionResult.isActionable.probability >= 0.65 ? 'محددة وواضحة' : 'تحتاج تحديداً أدق'}
                          </div>
                        </div>
                      )}
                      {decisionResult.clarityScore && (
                        <div>
                          <div className="text-stone-500 dark:text-slate-400">درجة التنظيم</div>
                          <div className="font-bold font-mono-tabular text-sm text-[#9E6018] dark:text-[#E3A857]">
                            {(decisionResult.clarityScore.score + 1).toFixed(1)} / {decisionResult.clarityScore.maxScore + 1}
                          </div>
                        </div>
                      )}
                      {decisionResult.recommendedSubject && (
                        <div>
                          <div className="text-stone-500 dark:text-slate-400">المادة المقترحة</div>
                          <div className="font-bold text-sm text-[#1E242B] dark:text-[#F1EDE6]">
                            {subjects.find((s) => s.id === decisionResult.recommendedSubject?.choice)?.nameAr ??
                              decisionResult.recommendedSubject.choice}{' '}
                            <span className="font-mono-tabular opacity-70">
                              ({Math.round(decisionResult.recommendedSubject.confidence * 100)}%)
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Task List Builder */}
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    قائمة المهام المتسلسلة (تُنجز بالترتيب)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={taskInput}
                      onChange={(e) => setTaskInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTask();
                        }
                      }}
                      placeholder="أضف مهمة (مثل: قراءة الدرس + تلخيص القوانين)"
                      className="flex-1 rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B6B63]"
                    />
                    <button
                      type="button"
                      onClick={handleAddTask}
                      className="px-4 py-2.5 rounded-xl bg-[#1B6B63] text-white text-sm font-semibold hover:bg-[#155750] cursor-pointer"
                    >
                      إضافة
                    </button>
                  </div>

                  {tasks.length > 0 && (
                    <ul className="mt-3 space-y-2">
                      {tasks.map((task, idx) => (
                        <li
                          key={task.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 text-sm"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono-tabular text-xs font-bold text-[#1B6B63] dark:text-[#38B2A6]">
                              {idx + 1}.
                            </span>
                            <span className="truncate">{task.title}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveTask(task.id)}
                            className="text-stone-400 hover:text-red-500 p-1 cursor-pointer"
                            aria-label="حذف المهمة"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              {/* Right: Pomodoro Schedule Settings */}
              <div className="lg:col-span-5 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 p-5 space-y-5">
                <div>
                  <div className="text-sm font-bold mb-2.5">نظام الجلسة</div>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-stone-200/70 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setPlanMode('single')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        planMode === 'single'
                          ? 'bg-white dark:bg-[#192029] text-[#1E242B] dark:text-white shadow-sm'
                          : 'text-stone-600 dark:text-slate-400'
                      }`}
                    >
                      جلسة تركيز واحدة
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlanMode('multi')}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        planMode === 'multi'
                          ? 'bg-white dark:bg-[#192029] text-[#1E242B] dark:text-white shadow-sm'
                          : 'text-stone-600 dark:text-slate-400'
                      }`}
                    >
                      خطة متعددة الدورات
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1.5">
                      <span>مدة التركيز</span>
                      <span className="font-mono-tabular text-[#1B6B63] dark:text-[#38B2A6]">
                        {focusMinutes} دقيقة
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={60}
                      value={focusMinutes}
                      onChange={(e) => setFocusMinutes(Number(e.target.value))}
                      className="w-full accent-[#1B6B63]"
                    />
                  </div>

                  {planMode === 'multi' && (
                    <>
                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1.5">
                          <span>عدد دورات التركيز</span>
                          <span className="font-mono-tabular text-[#1B6B63] dark:text-[#38B2A6]">
                            {totalCycles} دورات
                          </span>
                        </div>
                        <input
                          type="range"
                          min={2}
                          max={8}
                          value={totalCycles}
                          onChange={(e) => setTotalCycles(Number(e.target.value))}
                          className="w-full accent-[#1B6B63]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1.5">
                          <span>الاستراحة القصيرة</span>
                          <span className="font-mono-tabular text-[#C27D2C] dark:text-[#E3A857]">
                            {shortBreakMinutes} دقائق
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={15}
                          value={shortBreakMinutes}
                          onChange={(e) => setShortBreakMinutes(Number(e.target.value))}
                          className="w-full accent-[#C27D2C]"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1.5">
                          <span>الاستراحة الطويلة (كل 4 دورات)</span>
                          <span className="font-mono-tabular text-[#C27D2C] dark:text-[#E3A857]">
                            {longBreakMinutes} دقيقة
                          </span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={30}
                          value={longBreakMinutes}
                          onChange={(e) => setLongBreakMinutes(Number(e.target.value))}
                          className="w-full accent-[#C27D2C]"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="pt-3 border-t border-stone-200 dark:border-slate-700 text-xs text-stone-600 dark:text-slate-400 flex justify-between">
                  <span>إجمالي وقت التركيز الصافي</span>
                  <span className="font-bold font-mono-tabular text-[#1E242B] dark:text-[#F1EDE6]">
                    {focusMinutes * (planMode === 'single' ? 1 : totalCycles)} دقيقة
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: CUSTOM REWARD */}
        {step === 4 && (
          <div className="max-w-2xl space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#1E242B] dark:text-[#F1EDE6] mb-1">
                04. حدّد جائزتك الواقعية ("الجائزة")
              </h2>
              <p className="text-sm text-stone-600 dark:text-slate-400">
                كافئ نفسك بشيء تحبه عند الالتزام بالخطة دون تخطي!
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                ما هي جائزتك التي تنتظرك؟
              </label>
              <div className="relative">
                <Gift className="w-5 h-5 text-[#C27D2C] absolute right-3.5 top-3.5" />
                <input
                  type="text"
                  value={rewardText}
                  onChange={(e) => setRewardText(e.target.value)}
                  placeholder="مثال: اللعب 30 دقيقة أو مشاهدة حلقة مفضلة أو كوب عصير بارد"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] pr-11 pl-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B6B63]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => setRewardTiming('every_cycle')}
                className={`text-right p-4 rounded-xl border transition-all cursor-pointer ${
                  rewardTiming === 'every_cycle'
                    ? 'border-[#1B6B63] dark:border-[#38B2A6] bg-[#E6F2F0]/60 dark:bg-[#1B6B63]/20'
                    : 'border-stone-200 dark:border-slate-800'
                }`}
              >
                <div className="text-sm font-bold mb-1">تُفتح بعد كل دورة مكتملة</div>
                <div className="text-xs text-stone-500 dark:text-slate-400">
                  مكافأة سريعة ومتجددة بعد كل مؤقت تركيز تنهيه بنجاح.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRewardTiming('grand_end')}
                className={`text-right p-4 rounded-xl border transition-all cursor-pointer ${
                  rewardTiming === 'grand_end'
                    ? 'border-[#1B6B63] dark:border-[#38B2A6] bg-[#E6F2F0]/60 dark:bg-[#1B6B63]/20'
                    : 'border-stone-200 dark:border-slate-800'
                }`}
              >
                <div className="text-sm font-bold mb-1">جائزة كبرى في نهاية الجلسة الكاملة</div>
                <div className="text-xs text-stone-500 dark:text-slate-400">
                  تُفتح مع رسالتك المخفية بعد إنجاز 100% من دورات الخطة.
                </div>
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: COMPANION & CRAFTING MODE */}
        {step === 5 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-xl font-bold text-[#1E242B] dark:text-[#F1EDE6] mb-1">
                05. اختر رفيق الدراسة وما سيصنعه لك
              </h2>
              <p className="text-sm text-stone-600 dark:text-slate-400">
                سيجلس رفيقك معك طوال وقت التركيز، وعند انتهاء الدورة سيصنع لك قطعة جديدة من أصل 70 قطعة مميزة!
              </p>
            </div>

            {/* 4 Companions Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {COMPANIONS.map((char) => {
                const selected = companionId === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => setCompanionId(char.id)}
                    className={`text-right rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col ${
                      selected
                        ? 'border-[#1B6B63] dark:border-[#38B2A6] ring-2 ring-[#1B6B63]/30 bg-[#E6F2F0]/40 dark:bg-[#1B6B63]/15'
                        : 'border-stone-200 dark:border-slate-800 bg-[#FAF8F4] dark:bg-[#131920] hover:border-stone-300'
                    }`}
                  >
                    <div className="aspect-square w-full overflow-hidden bg-[#F7F3EC]">
                      <img
                        src={char.imageUrl}
                        alt={char.nameAr}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                          {char.nameAr}
                        </span>
                        {selected && (
                          <CheckCircle2 className="w-4 h-4 text-[#1B6B63] dark:text-[#38B2A6] shrink-0" />
                        )}
                      </div>
                      <div className="text-xs font-medium text-[#1B6B63] dark:text-[#38B2A6]">
                        {char.roleAr}
                      </div>
                      <p className="text-xs text-stone-500 dark:text-slate-400 leading-relaxed pt-1">
                        {char.descriptionAr}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Crafting Mode Selection */}
            <div>
              <div className="text-sm font-bold mb-3">ماذا يصنع رفيقك كمكافأة لإتمام التركيز؟</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setCraftingMode('furniture')}
                  className={`flex items-start gap-4 p-4 rounded-xl border text-right transition-all cursor-pointer ${
                    craftingMode === 'furniture'
                      ? 'border-[#1B6B63] dark:border-[#38B2A6] bg-[#E6F2F0]/60 dark:bg-[#1B6B63]/20'
                      : 'border-stone-200 dark:border-slate-800'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-[#1B6B63] text-white flex items-center justify-center shrink-0">
                    <Sofa className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">أثاث وديكور للغرفة (35 قطعة)</div>
                    <div className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                      مكاتب، مصابيح، نباتات، لوحات فنية وديكورات تزيّن بها غرفتك التفاعلية.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setCraftingMode('clothes')}
                  className={`flex items-start gap-4 p-4 rounded-xl border text-right transition-all cursor-pointer ${
                    craftingMode === 'clothes'
                      ? 'border-[#1B6B63] dark:border-[#38B2A6] bg-[#E6F2F0]/60 dark:bg-[#1B6B63]/20'
                      : 'border-stone-200 dark:border-slate-800'
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-[#C27D2C] text-white flex items-center justify-center shrink-0">
                    <Shirt className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">ملابس وإكسسوارات للشخصية (35 قطعة)</div>
                    <div className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                      أزياء مريحة، سماعات، نظارات، ثوب عربي، وعباءة البطل الذهبية لتخصيص رفيقك.
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer Navigation Bar inside Setup Card */}
        <div className="mt-8 pt-6 border-t border-stone-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-300 dark:border-slate-700 text-sm font-semibold disabled:opacity-40 hover:bg-stone-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>السابق</span>
          </button>

          {step < 5 ? (
            <button
              type="button"
              disabled={!canProceedFromStep(step)}
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[#1B6B63] hover:bg-[#155750] disabled:opacity-45 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <span>التالي</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLaunch}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#1B6B63] hover:bg-[#155750] text-white text-sm font-bold transition-colors cursor-pointer shadow-sm"
            >
              <span>ابدأ جلسة التركيز الآن</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
