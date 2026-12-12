import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Calendar,
  Clock,
  Plus,
  RefreshCw,
  Trash2,
  LogOut,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { SubjectItem } from '../types';
import {
  GoogleCalendarEvent,
  createCalendarStudyEvent,
  deleteCalendarStudyEvent,
  getCalendarAccessToken,
  initCalendarAuth,
  listUpcomingCalendarEvents,
  signInWithGoogleCalendar,
  signOutGoogleCalendar,
} from '../services/calendarAuth';

interface CalendarHubProps {
  subjects: SubjectItem[];
}

export const CalendarHub: React.FC<CalendarHubProps> = ({ subjects }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() => getCalendarAccessToken());
  const [needsAuth, setNeedsAuth] = useState<boolean>(!getCalendarAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [events, setEvents] = useState<GoogleCalendarEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Schedule form state
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? 'arabic');
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionDate, setSessionDate] = useState(() => {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  });
  const [startTime, setStartTime] = useState('17:00');
  const [durationMinutes, setDurationMinutes] = useState(50);

  // Mandatory explicit user confirmation dialog before mutating Google Calendar data
  const [pendingAction, setPendingAction] = useState<
    | {
        type: 'create';
        summary: string;
        description: string;
        startIso: string;
        endIso: string;
      }
    | {
        type: 'delete';
        eventId: string;
        summary: string;
      }
    | null
  >(null);
  const [mutating, setMutating] = useState(false);

  useEffect(() => {
    const unsub = initCalendarAuth(
      (u, token) => {
        setUser(u);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
      }
    );
    return () => unsub();
  }, []);

  const loadEvents = async (token: string) => {
    setLoadingEvents(true);
    setErrorMsg(null);
    try {
      const items = await listUpcomingCalendarEvents(token);
      setEvents(items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحميل جدول تقويم جوجل.');
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      void loadEvents(accessToken);
    }
  }, [accessToken]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMsg(null);
    try {
      const res = await signInWithGoogleCalendar();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        setNeedsAuth(false);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'فشل تسجيل الدخول بحساب جوجل.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await signOutGoogleCalendar();
    setUser(null);
    setAccessToken(null);
    setEvents([]);
    setNeedsAuth(true);
  };

  const requestCreateConfirmation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) {
      setNeedsAuth(true);
      return;
    }
    const sub = subjects.find((s) => s.id === subjectId);
    const start = new Date(`${sessionDate}T${startTime}:00`);
    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
    const summary = `نية — ${sub?.nameAr ?? 'مذاكرة'}: ${sessionTitle.trim() || 'جلسة تركيز بومودورو'}`;
    const description = `جلسة مذاكرة مجدولة من تطبيق نية (Niyyah) لمدة ${durationMinutes} دقيقة.`;

    setPendingAction({
      type: 'create',
      summary,
      description,
      startIso: start.toISOString(),
      endIso: end.toISOString(),
    });
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction || !accessToken) return;
    setMutating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (pendingAction.type === 'create') {
        await createCalendarStudyEvent(accessToken, {
          summary: pendingAction.summary,
          description: pendingAction.description,
          startIso: pendingAction.startIso,
          endIso: pendingAction.endIso,
        });
        setSuccessMsg('تمت إضافة جلسة المذاكرة إلى تقويم جوجل بنجاح.');
        setSessionTitle('');
      } else if (pendingAction.type === 'delete') {
        await deleteCalendarStudyEvent(accessToken, pendingAction.eventId);
        setSuccessMsg('تم حذف الحدث من تقويم جوجل.');
      }
      setPendingAction(null);
      await loadEvents(accessToken);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تنفيذ التعديل على تقويم جوجل.');
    } finally {
      setMutating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-sm font-semibold text-[#1B6B63] dark:text-[#38B2A6] mb-1">
            تنظيم مواعيد المذاكرة والاختبارات
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E242B] dark:text-[#F1EDE6]">
            تقويم جوجل وجدول جلسات نية
          </h1>
        </div>
        {user && !needsAuth && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-stone-600 dark:text-slate-300 font-semibold">
              {user.displayName || user.email}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-slate-700 hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {needsAuth ? (
        <div className="bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-5 max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#E6F2F0] dark:bg-[#1B6B63]/20 text-[#1B6B63] dark:text-[#38B2A6] flex items-center justify-center mx-auto">
            <Calendar className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-[#1E242B] dark:text-[#F1EDE6]">
              اربط حسابك في تقويم جوجل
            </h2>
            <p className="text-sm text-stone-600 dark:text-slate-400 leading-relaxed">
              سجّل الدخول بحساب Google لعرض مواعيدك القادمة وجدولة جلسات البومودورو مباشرة في تقويمك بعد تأكيدك.
            </p>
          </div>

          <button
            type="button"
            disabled={isLoggingIn}
            onClick={handleLogin}
            className="gsi-material-button mx-auto"
          >
            <div className="gsi-material-button-content-wrapper">
              <div className="gsi-material-button-icon">
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="gsi-material-button-contents">
                {isLoggingIn ? 'جاري تسجيل الدخول...' : 'Sign in with Google'}
              </span>
            </div>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Schedule New Study Event Form */}
          <form
            onSubmit={requestCreateConfirmation}
            className="lg:col-span-5 bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
              جدولة جلسة مذاكرة جديدة
            </h2>

            <div>
              <label className="block text-xs font-semibold mb-1.5">المادة الدراسية</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-3.5 py-2.5 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">عنوان أو هدف الجلسة</label>
              <input
                type="text"
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="مثال: مراجعة الفصل الثالث وحل تمارين"
                className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">التاريخ</label>
                <input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">وقت البداية</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-[#FAF8F4] dark:bg-[#11161C] px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span>مدة الجلسة المجدولة</span>
                <span className="font-mono-tabular text-[#1B6B63] dark:text-[#38B2A6]">
                  {durationMinutes} دقيقة
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={180}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full accent-[#1B6B63]"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1B6B63] hover:bg-[#155750] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة الجلسة إلى تقويم جوجل</span>
            </button>
          </form>

          {/* Upcoming Events List */}
          <div className="lg:col-span-7 bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                مواعيدك القادمة في تقويم جوجل
              </h2>
              <button
                type="button"
                disabled={loadingEvents}
                onClick={() => accessToken && void loadEvents(accessToken)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B63] dark:text-[#38B2A6] hover:underline cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingEvents ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>

            {loadingEvents ? (
              <div className="py-12 text-center text-sm text-stone-500">جاري تحميل المواعيد...</div>
            ) : events.length === 0 ? (
              <div className="py-12 text-center text-sm text-stone-500 dark:text-slate-400">
                لا توجد أحداث قادمة حالياً في تقويمك الأساسي.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {events.map((ev) => {
                  const startRaw = ev.start?.dateTime || ev.start?.date || '';
                  const formatted = startRaw
                    ? new Date(startRaw).toLocaleString('ar-EG', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: ev.start?.dateTime ? '2-digit' : undefined,
                        minute: ev.start?.dateTime ? '2-digit' : undefined,
                      })
                    : '';
                  return (
                    <li
                      key={ev.id}
                      className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#1E242B] dark:text-[#F1EDE6] truncate">
                          {ev.summary || 'حدث بدون عنوان'}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-slate-400 mt-1 font-mono-tabular">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{formatted}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {ev.htmlLink && (
                          <a
                            href={ev.htmlLink}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg text-stone-400 hover:text-[#1B6B63]"
                            title="فتح في تقويم جوجل"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          title="حذف الحدث"
                          onClick={() =>
                            setPendingAction({
                              type: 'delete',
                              eventId: ev.id,
                              summary: ev.summary || 'حدث بدون عنوان',
                            })
                          }
                          className="p-2 rounded-lg text-stone-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Explicit Confirmation Modal for Calendar Mutations (Mandatory Workspace Guideline) */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-700 p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#1E242B] dark:text-[#F1EDE6]">
              {pendingAction.type === 'create'
                ? 'تأكيد إضافة موعد إلى تقويم جوجل'
                : 'تأكيد حذف حدث من تقويم جوجل'}
            </h3>
            <p className="text-sm text-stone-600 dark:text-slate-300 leading-relaxed">
              {pendingAction.type === 'create'
                ? `هل تريد تأكيد إضافة الحدث "${pendingAction.summary}" إلى تقويمك الأساسي في Google Calendar؟`
                : `هل أنت متأكد من حذف الحدث "${pendingAction.summary}" نهائياً من تقويم جوجل؟ لا يمكن التراجع عن هذا الإجراء.`}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={mutating}
                onClick={() => setPendingAction(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-sm font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={mutating}
                onClick={executeConfirmedAction}
                className={`px-5 py-2 rounded-xl text-white text-sm font-bold cursor-pointer disabled:opacity-50 ${
                  pendingAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#1B6B63] hover:bg-[#155750]'
                }`}
              >
                {mutating
                  ? 'جاري التنفيذ...'
                  : pendingAction.type === 'delete'
                    ? 'تأكيد الحذف'
                    : 'تأكيد الإضافة'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
