import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  Image as ImageIcon,
  Search,
  Sparkles,
  Upload,
  Loader2,
  AlertCircle,
  BookOpen,
  Compass,
  CheckCircle2,
  Layers,
  Scale,
} from 'lucide-react';
import { CompletedSessionLog, SubjectItem } from '../types';
import { CRAFTABLE_ITEMS } from '../data/catalog';

interface AIStudyStudioProps {
  subjects: SubjectItem[];
  completedSessions: CompletedSessionLog[];
}

type StudioTab = 'think' | 'vision' | 'research' | 'art' | 'match';

export const AIStudyStudio: React.FC<AIStudyStudioProps> = ({
  subjects,
  completedSessions,
}) => {
  const [tab, setTab] = useState<StudioTab>('think');
  const [subjectId, setSubjectId] = useState<string>(subjects[0]?.id ?? 'math');
  const selectedSubject = subjects.find((s) => s.id === subjectId) ?? subjects[0];

  // Tab 1: High Thinking (gemini-4-carbon, ThinkingLevel.HIGH)
  const [thinkQuestion, setThinkQuestion] = useState('');
  const [thinkLoading, setThinkLoading] = useState(false);
  const [thinkAnswer, setThinkAnswer] = useState('');
  const [thinkError, setThinkError] = useState<string | null>(null);

  // Tab 2: Image Analysis (gemini-4-neon)
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [imagePrompt, setImagePrompt] = useState('');
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionResult, setVisionResult] = useState('');
  const [visionError, setVisionError] = useState<string | null>(null);

  // Tab 3: Deep Research (deep-research-preview-04-2026)
  const [researchTopic, setResearchTopic] = useState('');
  const [researchId, setResearchId] = useState<string | null>(null);
  const [researchStatus, setResearchStatus] = useState<string | null>(null);
  const [researchSteps, setResearchSteps] = useState<Array<{ kind: string; text: string }>>([]);
  const [researchReport, setResearchReport] = useState('');
  const [researchError, setResearchError] = useState<string | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  // Tab 4: High-Quality Image Generation (gemini-nano-banana-3 — 1K / 2K / 4K)
  const [artPrompt, setArtPrompt] = useState('');
  const [artSize, setArtSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [artRatio, setArtRatio] = useState<'1:1' | '16:9' | '4:3' | '3:4'>('1:1');
  const [artLoading, setArtLoading] = useState(false);
  const [artImageUrl, setArtImageUrl] = useState<string | null>(null);
  const [artError, setArtError] = useState<string | null>(null);

  // Tab 5: Smart Semantic Match (gemini-embedding-2) + Study Coach (gemini-4-hydrogen) + Decision Rubric (gemini-decision-1)
  const [matchQuery, setMatchQuery] = useState('');
  const [matchImage, setMatchImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchResults, setMatchResults] = useState<
    Array<{ id: string; title: string; subtitle: string; similarity: number }>
  >([]);
  const [matchError, setMatchError] = useState<string | null>(null);

  const [coachPrompt, setCoachPrompt] = useState('');
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachAnswer, setCoachAnswer] = useState('');

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) window.clearTimeout(pollTimerRef.current);
    };
  }, []);

  const handleDeepThink = async () => {
    if (!thinkQuestion.trim()) return;
    setThinkLoading(true);
    setThinkError(null);
    setThinkAnswer('');
    try {
      const res = await fetch('/api/ai/deep-think', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: thinkQuestion, subject: selectedSubject?.nameAr }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تشغيل التفكير العميق.');
      setThinkAnswer(data.answer || '');
    } catch (err) {
      setThinkError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع.');
    } finally {
      setThinkLoading(false);
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'vision' | 'match'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (target === 'vision') {
        setImagePreview(dataUrl);
        setImageMime(file.type || 'image/jpeg');
      } else {
        setMatchImage({ data: dataUrl, mimeType: file.type || 'image/jpeg' });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeImage = async () => {
    if (!imagePreview) return;
    setVisionLoading(true);
    setVisionError(null);
    setVisionResult('');
    try {
      const res = await fetch('/api/ai/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePreview,
          mimeType: imageMime,
          prompt: imagePrompt,
          subject: selectedSubject?.nameAr,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تحليل الصورة.');
      setVisionResult(data.analysis || '');
    } catch (err) {
      setVisionError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحليل الصورة.');
    } finally {
      setVisionLoading(false);
    }
  };

  const pollResearch = async (id: string) => {
    try {
      const res = await fetch(`/api/ai/deep-research/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر متابعة حالة البحث.');

      setResearchStatus(data.status || 'in_progress');
      setResearchSteps(data.progressSteps || []);
      if (data.fullReport) setResearchReport(data.fullReport);

      if (data.status === 'completed') {
        return;
      } else if (data.status === 'failed') {
        setResearchError(
          typeof data.error === 'string' ? data.error : 'توقف البحث المعمق بسبب خطأ غير متوقع.'
        );
        return;
      }
      pollTimerRef.current = window.setTimeout(() => void pollResearch(id), 5000);
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'خطأ أثناء متابعة البحث.');
      setResearchStatus('failed');
    }
  };

  const handleStartDeepResearch = async () => {
    if (!researchTopic.trim()) return;
    if (pollTimerRef.current) window.clearTimeout(pollTimerRef.current);
    setResearchError(null);
    setResearchReport('');
    setResearchSteps([]);
    setResearchStatus('starting');
    try {
      const res = await fetch('/api/ai/deep-research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: researchTopic, subject: selectedSubject?.nameAr }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر بدء البحث المعمّق.');
      setResearchId(data.interactionId);
      setResearchStatus(data.status || 'in_progress');
      pollTimerRef.current = window.setTimeout(() => void pollResearch(data.interactionId), 4000);
    } catch (err) {
      setResearchError(err instanceof Error ? err.message : 'فشل تشغيل البحث المعمّق.');
      setResearchStatus(null);
    }
  };

  const handleGenerateArt = async () => {
    if (!artPrompt.trim()) return;
    setArtLoading(true);
    setArtError(null);
    setArtImageUrl(null);
    try {
      const res = await fetch('/api/ai/generate-art', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: artPrompt,
          imageSize: artSize,
          aspectRatio: artRatio,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر توليد الصورة.');
      setArtImageUrl(data.imageUrl);
    } catch (err) {
      setArtError(err instanceof Error ? err.message : 'حدث خطأ أثناء توليد الصورة.');
    } finally {
      setArtLoading(false);
    }
  };

  const handleSemanticMatch = async () => {
    if (!matchQuery.trim() && !matchImage) return;
    setMatchLoading(true);
    setMatchError(null);
    try {
      const candidates = [
        ...CRAFTABLE_ITEMS.map((item) => ({
          id: `item_${item.id}`,
          title: item.nameAr,
          subtitle: `${item.category === 'furniture' ? 'أثاث' : 'ملابس'} · ${item.descriptionAr}`,
          text: `${item.nameAr} ${item.nameEn} ${item.descriptionAr}`,
        })),
        ...completedSessions.map((log) => ({
          id: `session_${log.id}`,
          title: `${log.subjectName}: ${log.goalTitle}`,
          subtitle: `جلسة مكتملة · ${log.hiddenMessage}`,
          text: `${log.subjectName} ${log.goalTitle} ${log.hiddenMessage}`,
        })),
      ];

      const res = await fetch('/api/ai/semantic-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: matchQuery,
          imageBase64: matchImage?.data,
          mimeType: matchImage?.mimeType,
          candidates: candidates.map((c) => ({ id: c.id, text: c.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر إجراء المطابقة الدلالية.');

      const lookup = new Map(candidates.map((c) => [c.id, c]));
      const ranked = (data.matches || [])
        .map((m: { id: string; similarity: number }) => {
          const item = lookup.get(m.id);
          return item
            ? {
                id: m.id,
                title: item.title,
                subtitle: item.subtitle,
                similarity: m.similarity,
              }
            : null;
        })
        .filter(Boolean);
      setMatchResults(ranked);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'فشل البحث الدلالي.');
    } finally {
      setMatchLoading(false);
    }
  };

  const handleStudyCoach = async () => {
    if (!coachPrompt.trim()) return;
    setCoachLoading(true);
    setCoachAnswer('');
    try {
      const res = await fetch('/api/ai/study-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'general',
          subject: selectedSubject?.nameAr,
          prompt: coachPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر الاتصال بالمساعد.');
      setCoachAnswer(data.result || '');
    } catch (err) {
      setCoachAnswer(err instanceof Error ? err.message : 'حدث خطأ.');
    } finally {
      setCoachLoading(false);
    }
  };

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'think', label: 'التفكير العميق', icon: Brain },
    { id: 'vision', label: 'تحليل صور الدروس', icon: Upload },
    { id: 'research', label: 'البحث المعمّق', icon: Compass },
    { id: 'art', label: 'توليد صور 1K–4K', icon: ImageIcon },
    { id: 'match', label: 'البحث الدلالي والتلخيص', icon: Layers },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-sm font-semibold text-[#1B6B63] dark:text-[#38B2A6] mb-1">
            أدوات ذكية لمساعدة آسر قبل وبعد جلسات التركيز
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E242B] dark:text-[#F1EDE6]">
            المساعد الدراسي الذكي
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#1B6B63] dark:text-[#38B2A6]" />
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            aria-label="المادة الدراسية الحالية"
            className="rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#192029] px-3.5 py-2 text-xs font-bold"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nameAr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mode Selector Bar */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-stone-200/60 dark:bg-slate-800/70">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-[#192029] text-[#1B6B63] dark:text-[#38B2A6] shadow-xs'
                  : 'text-stone-600 dark:text-slate-400 hover:text-[#1E242B] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tool Container */}
      <div className="bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8">
        {/* TAB 1: HIGH THINKING (gemini-4-carbon) */}
        {tab === 'think' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                حل المسائل المعقدة بالتفكير العميق (High Thinking)
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                يستخدم نموذج التحليل العميق لتفكيك المسائل الرياضية والعلمية والبرمجية خطوة بخطوة.
              </p>
            </div>
            <textarea
              rows={4}
              value={thinkQuestion}
              onChange={(e) => setThinkQuestion(e.target.value)}
              placeholder="اكتب المسألة الصعبة أو السؤال العلمي أو النحوي هنا..."
              className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] p-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B6B63]"
            />
            <button
              type="button"
              disabled={thinkLoading || !thinkQuestion.trim()}
              onClick={handleDeepThink}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B6B63] hover:bg-[#155750] disabled:opacity-45 text-white text-sm font-bold cursor-pointer"
            >
              {thinkLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
              <span>{thinkLoading ? 'جاري التحليل العميق...' : 'حلل واشرح بعمق'}</span>
            </button>

            {thinkError && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{thinkError}</span>
              </div>
            )}

            {thinkAnswer && (
              <div className="p-5 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
                {thinkAnswer}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ANALYZE IMAGES (gemini-4-neon) */}
        {tab === 'vision' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                تحليل صور الكتب والتمارين والرسوم التعليمية
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                ارفع صورة لصفحة درس، مسألة مكتوبة بخط اليد، أو رسم بياني ليقوم المساعد بشرحها بالعربية.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-3">
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 dark:border-slate-700 rounded-2xl p-6 cursor-pointer hover:border-[#1B6B63] transition-colors bg-[#FAF8F4] dark:bg-[#131920]">
                  <Upload className="w-7 h-7 text-[#1B6B63] dark:text-[#38B2A6] mb-2" />
                  <span className="text-sm font-bold">اختر صورة من جهازك</span>
                  <span className="text-xs text-stone-500 mt-1">PNG, JPG, WebP</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'vision')}
                  />
                </label>

                <input
                  type="text"
                  value={imagePrompt}
                  onChange={(e) => setImagePrompt(e.target.value)}
                  placeholder="سؤال اختياري حول الصورة (مثال: اشرح الخطوة الثانية في هذه المسألة)"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-4 py-2.5 text-sm"
                />

                <button
                  type="button"
                  disabled={visionLoading || !imagePreview}
                  onClick={handleAnalyzeImage}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B6B63] hover:bg-[#155750] disabled:opacity-45 text-white text-sm font-bold cursor-pointer"
                >
                  {visionLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{visionLoading ? 'جاري تحليل الصورة...' : 'تحليل الصورة الآن'}</span>
                </button>
              </div>

              <div className="rounded-2xl border border-stone-200 dark:border-slate-800 bg-[#FAF8F4] dark:bg-[#131920] min-h-[200px] flex items-center justify-center overflow-hidden p-3">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="معاينة الصورة المرفوعة"
                    className="max-h-64 rounded-xl object-contain"
                  />
                ) : (
                  <span className="text-xs text-stone-400">ستظهر معاينة الصورة هنا</span>
                )}
              </div>
            </div>

            {visionError && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {visionError}
              </div>
            )}

            {visionResult && (
              <div className="p-5 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
                {visionResult}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AUTONOMOUS DEEP RESEARCH (deep-research-preview-04-2026) */}
        {tab === 'research' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                البحث العلمي المعمّق والموثّق بالمصادر
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                يبحث تلقائياً في المصادر الموثوقة ويعد تقريراً دراسياً متكاملاً مع عرض خطوات البحث المباشرة.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={researchTopic}
                onChange={(e) => setResearchTopic(e.target.value)}
                placeholder="مثال: إنجازات الحضارة المصرية القديمة في الفلك والهندسة أو رؤية السعودية 2030"
                className="flex-1 rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-4 py-3 text-sm"
              />
              <button
                type="button"
                disabled={
                  !researchTopic.trim() ||
                  researchStatus === 'starting' ||
                  researchStatus === 'in_progress'
                }
                onClick={handleStartDeepResearch}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1B6B63] hover:bg-[#155750] disabled:opacity-45 text-white text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                {researchStatus === 'starting' || researchStatus === 'in_progress' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Compass className="w-4 h-4" />
                )}
                <span>ابدأ البحث المعمّق</span>
              </button>
            </div>

            {researchError && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {researchError}
              </div>
            )}

            {/* Live Progress Steps Proof-of-Work */}
            {researchStatus && (
              <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#1B6B63] dark:text-[#38B2A6]">
                    {researchStatus === 'completed'
                      ? 'اكتمل التقرير البحثي بنجاح'
                      : researchStatus === 'failed'
                        ? 'تعثر البحث'
                        : 'جاري البحث والتحليل في المصادر...'}
                  </span>
                  {researchId && (
                    <span className="font-mono-tabular text-stone-400">
                      {researchStatus === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1B6B63] inline" />
                      ) : (
                        <Loader2 className="w-4 h-4 animate-spin inline" />
                      )}
                    </span>
                  )}
                </div>

                {researchSteps.length > 0 && (
                  <ul className="space-y-1.5 text-xs text-stone-600 dark:text-slate-400">
                    {researchSteps.map((st, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-bold text-[#C27D2C] dark:text-[#E3A857] shrink-0">
                          {st.kind === 'search' ? 'بحث:' : st.kind === 'read' ? 'مصدر:' : 'تحليل:'}
                        </span>
                        <span className="line-clamp-2">{st.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {researchReport && (
              <div className="p-6 rounded-2xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 text-sm leading-loose whitespace-pre-wrap">
                {researchReport}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: HIGH-QUALITY IMAGE GENERATION (gemini-nano-banana-3 — 1K / 2K / 4K) */}
        {tab === 'art' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                استوديو توليد الصور والملصقات التعليمية عالية الدقة
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                صمّم لوحات لدروس العلوم والتاريخ أو ديكورات خاصة لغرفة المذاكرة بدقة قابلة للاختيار (1K أو 2K أو 4K).
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 space-y-4">
                <textarea
                  rows={3}
                  value={artPrompt}
                  onChange={(e) => setArtPrompt(e.target.value)}
                  placeholder="مثال: لوحة تعليمية لطيفة لدورة الماء في الطبيعة بألوان مائية دافئة وخطوط واضحة"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] p-4 text-sm"
                />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-bold mb-2">دقة الصورة</div>
                    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-stone-200/70 dark:bg-slate-800">
                      {(['1K', '2K', '4K'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setArtSize(sz)}
                          className={`py-2 rounded-lg text-xs font-mono-tabular font-bold cursor-pointer ${
                            artSize === sz
                              ? 'bg-white dark:bg-[#192029] text-[#1B6B63] dark:text-[#38B2A6] shadow-xs'
                              : 'text-stone-600 dark:text-slate-400'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold mb-2">نسبة الأبعاد</div>
                    <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-stone-200/70 dark:bg-slate-800">
                      {(['1:1', '4:3', '16:9', '3:4'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setArtRatio(r)}
                          className={`py-2 rounded-lg text-[11px] font-mono-tabular font-bold cursor-pointer ${
                            artRatio === r
                              ? 'bg-white dark:bg-[#192029] text-[#1B6B63] dark:text-[#38B2A6] shadow-xs'
                              : 'text-stone-600 dark:text-slate-400'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={artLoading || !artPrompt.trim()}
                  onClick={handleGenerateArt}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1B6B63] hover:bg-[#155750] disabled:opacity-45 text-white text-sm font-bold cursor-pointer"
                >
                  {artLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImageIcon className="w-4 h-4" />
                  )}
                  <span>{artLoading ? `جاري التوليد بدقة ${artSize}...` : `توليد الصورة (${artSize})`}</span>
                </button>

                {artError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                    {artError}
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-slate-800 bg-[#FAF8F4] dark:bg-[#131920] min-h-[260px] flex items-center justify-center p-4 overflow-hidden">
                {artImageUrl ? (
                  <div className="space-y-3 text-center">
                    <img
                      src={artImageUrl}
                      alt="الصورة المولدة عالية الدقة"
                      className="max-h-80 rounded-xl object-contain mx-auto shadow-sm"
                    />
                    <a
                      href={artImageUrl}
                      download={`niyyah-art-${artSize}.png`}
                      className="inline-block text-xs font-bold text-[#1B6B63] dark:text-[#38B2A6] underline"
                    >
                      تحميل الصورة بدقة {artSize}
                    </a>
                  </div>
                ) : (
                  <span className="text-xs text-stone-400">ستظهر اللوحة الفنية المولدة هنا</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SEMANTIC MATCH (gemini-embedding-2) + GENERAL COACH (gemini-4-hydrogen) */}
        {tab === 'match' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Multimodal Semantic Search & Match */}
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#1E242B] dark:text-[#F1EDE6] flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#1B6B63]" />
                  <span>المطابقة والبحث الدلالي الذكي (Embeddings 2)</span>
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                  ابحث بالمعنى أو بصورة مرجعية داخل الـ 70 عنصراً وسجل جلساتك السابقة حسب تشابه جيب التمام.
                </p>
              </div>

              <input
                type="text"
                value={matchQuery}
                onChange={(e) => setMatchQuery(e.target.value)}
                placeholder="مثال: ديكور للفضاء والنجوم، أو ملابس شتوية دافئة..."
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-4 py-2.5 text-sm"
              />

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-stone-50 dark:hover:bg-slate-800">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{matchImage ? 'تم إرفاق صورة للمطابقة' : 'إرفاق صورة (اختياري)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'match')}
                  />
                </label>

                <button
                  type="button"
                  disabled={matchLoading || (!matchQuery.trim() && !matchImage)}
                  onClick={handleSemanticMatch}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1B6B63] hover:bg-[#155750] disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
                >
                  {matchLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Scale className="w-3.5 h-3.5" />}
                  <span>طابِق الآن</span>
                </button>
              </div>

              {matchError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                  {matchError}
                </div>
              )}

              {matchResults.length > 0 && (
                <ul className="space-y-2 max-h-72 overflow-y-auto pl-1">
                  {matchResults.slice(0, 6).map((m) => (
                    <li
                      key={m.id}
                      className="p-3 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{m.title}</div>
                        <div className="text-[11px] text-stone-500 dark:text-slate-400 truncate">
                          {m.subtitle}
                        </div>
                      </div>
                      <span className="text-xs font-mono-tabular font-bold text-[#1B6B63] dark:text-[#38B2A6] shrink-0">
                        {m.similarity}%
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* General Study Summaries & Flashcards (gemini-4-hydrogen) */}
            <div className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#1E242B] dark:text-[#F1EDE6] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C27D2C]" />
                  <span>ملخصات وبطاقات مراجعة سريعة</span>
                </h2>
                <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                  اطلب تلخيص درس أو 5 أسئلة اختيار من متعدد لتختبر نفسك بعد الجلسة.
                </p>
              </div>

              <textarea
                rows={3}
                value={coachPrompt}
                onChange={(e) => setCoachPrompt(e.target.value)}
                placeholder="مثال: اعمل لي 5 أسئلة مراجعة سريعة على درس الجملة الاسمية والفعلية مع الإجابات"
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] p-3.5 text-sm"
              />

              <button
                type="button"
                disabled={coachLoading || !coachPrompt.trim()}
                onClick={handleStudyCoach}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C27D2C] hover:bg-[#AA6C23] disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
              >
                {coachLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>أنشئ الملخص أو الأسئلة</span>
              </button>

              {coachAnswer && (
                <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 text-xs leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto">
                  {coachAnswer}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
