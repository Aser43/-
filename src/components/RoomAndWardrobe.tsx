import React, { useMemo, useState } from 'react';
import {
  Sofa,
  Shirt,
  Lock,
  Check,
  Sparkles,
  Search,
  Loader2,
  Move,
  Trash2,
  History,
  BookOpen,
  Image as ImageIcon,
} from 'lucide-react';
import {
  ClothingSlot,
  CompanionId,
  CompletedSessionLog,
  CraftableItem,
  PlacedFurniture,
  SubjectItem,
} from '../types';
import {
  COMPANIONS,
  CRAFTABLE_ITEMS,
  RARITY_LABELS_AR,
  ROOM_BACKDROP_IMAGE,
  SLOT_LABELS_AR,
  ZONE_LABELS_AR,
} from '../data/catalog';
import { ItemArtwork } from './ItemArtwork';

interface RoomAndWardrobeProps {
  unlockedItemIds: number[];
  placedFurniture: PlacedFurniture[];
  equippedClothes: Partial<Record<ClothingSlot, number>>;
  selectedCompanionId: CompanionId;
  customItemArt: Record<number, string>;
  completedSessions: CompletedSessionLog[];
  subjects: SubjectItem[];
  onSelectCompanion: (id: CompanionId) => void;
  onTogglePlaceFurniture: (item: CraftableItem) => void;
  onMoveFurniture: (itemId: number, x: number, y: number) => void;
  onToggleEquipCloth: (item: CraftableItem) => void;
  onSaveCustomItemArt: (itemId: number, imageUrl: string) => void;
}

export const RoomAndWardrobe: React.FC<RoomAndWardrobeProps> = ({
  unlockedItemIds,
  placedFurniture,
  equippedClothes,
  selectedCompanionId,
  customItemArt,
  completedSessions,
  subjects,
  onSelectCompanion,
  onTogglePlaceFurniture,
  onMoveFurniture,
  onToggleEquipCloth,
  onSaveCustomItemArt,
}) => {
  const [filter, setFilter] = useState<'all' | 'furniture' | 'clothes' | 'unlocked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [semanticMatches, setSemanticMatches] = useState<Array<{ id: string; similarity: number }> | null>(null);
  const [semanticLoading, setSemanticLoading] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);

  const [movingItemId, setMovingItemId] = useState<number | null>(null);
  const [artSize, setArtSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [generatingItemId, setGeneratingItemId] = useState<number | null>(null);
  const [artError, setArtError] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'history'>('catalog');

  const unlockedSet = useMemo(() => new Set(unlockedItemIds), [unlockedItemIds]);
  const placedMap = useMemo(() => {
    const map = new Map<number, PlacedFurniture>();
    placedFurniture.forEach((p) => map.set(p.itemId, p));
    return map;
  }, [placedFurniture]);

  const companion = COMPANIONS.find((c) => c.id === selectedCompanionId) ?? COMPANIONS[0];
  const equippedIds = Object.values(equippedClothes).filter(Boolean) as number[];
  const equippedItems = CRAFTABLE_ITEMS.filter((i) => equippedIds.includes(i.id));

  const displayedItems = useMemo(() => {
    let list = CRAFTABLE_ITEMS;
    if (filter === 'furniture') list = list.filter((i) => i.category === 'furniture');
    if (filter === 'clothes') list = list.filter((i) => i.category === 'clothes');
    if (filter === 'unlocked') list = list.filter((i) => unlockedSet.has(i.id));

    if (semanticMatches) {
      const rankMap = new Map(semanticMatches.map((m, idx) => [Number(m.id), { idx, sim: m.similarity }]));
      return list
        .filter((i) => rankMap.has(i.id))
        .sort((a, b) => (rankMap.get(a.id)?.idx ?? 999) - (rankMap.get(b.id)?.idx ?? 999));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (i) =>
          i.nameAr.toLowerCase().includes(q) ||
          i.nameEn.toLowerCase().includes(q) ||
          i.descriptionAr.toLowerCase().includes(q)
      );
    }
    return list;
  }, [filter, searchQuery, unlockedSet, semanticMatches]);

  const handleRoomClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (movingItemId === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const yPct = Math.max(14, Math.min(88, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    onMoveFurniture(movingItemId, xPct, yPct);
    setMovingItemId(null);
  };

  const handleSemanticSearch = async () => {
    if (!searchQuery.trim()) {
      setSemanticMatches(null);
      return;
    }
    setSemanticLoading(true);
    setSemanticError(null);
    try {
      const candidates = CRAFTABLE_ITEMS.map((item) => ({
        id: String(item.id),
        text: `${item.nameAr} | ${item.nameEn} | ${item.category} | ${item.descriptionAr}`,
      }));
      const res = await fetch('/api/ai/semantic-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: searchQuery.trim(),
          candidates,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تشغيل البحث الدلالي.');
      setSemanticMatches(data.matches || []);
    } catch (err) {
      setSemanticError(err instanceof Error ? err.message : 'حدث خطأ في البحث الذكي.');
    } finally {
      setSemanticLoading(false);
    }
  };

  const handleGenerateHighResArt = async (item: CraftableItem) => {
    setGeneratingItemId(item.id);
    setArtError(null);
    try {
      const res = await fetch('/api/ai/generate-art', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Isolated cozy game item illustration of ${item.nameEn} (${item.nameAr}), soft warm cream background, Studio Ghibli cozy study room aesthetic, crisp ink outlines, no text`,
          imageSize: artSize,
          aspectRatio: '1:1',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر توليد الصورة.');
      if (data.imageUrl) {
        onSaveCustomItemArt(item.id, data.imageUrl);
      }
    } catch (err) {
      setArtError(err instanceof Error ? err.message : 'حدث خطأ أثناء توليد اللوحة الفنية.');
    } finally {
      setGeneratingItemId(null);
    }
  };

  const unlockedFurnitureCount = CRAFTABLE_ITEMS.filter(
    (i) => i.category === 'furniture' && unlockedSet.has(i.id)
  ).length;
  const unlockedClothesCount = CRAFTABLE_ITEMS.filter(
    (i) => i.category === 'clothes' && unlockedSet.has(i.id)
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header & Progress Overview */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-6">
        <div>
          <p className="text-sm font-semibold text-[#1B6B63] dark:text-[#38B2A6] mb-1">
            مساحة الإنجاز والتزيين الخاصة بآسر
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E242B] dark:text-[#F1EDE6]">
            غرفتي وشخصيتي
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-stone-600 dark:text-slate-300 font-mono-tabular">
          <span>المجموعة: {unlockedItemIds.length} / 70</span>
          <span aria-hidden="true">·</span>
          <span>الأثاث: {unlockedFurnitureCount} / 35</span>
          <span aria-hidden="true">·</span>
          <span>الملابس: {unlockedClothesCount} / 35</span>
        </div>
      </div>

      {/* Interactive Room Showcase + Companion Dressing Zone */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive Study Room Canvas */}
        <div className="lg:col-span-8 bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                غرفة المذاكرة التفاعلية
              </h2>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                {movingItemId !== null
                  ? 'انقر في أي مكان داخل الغرفة لنقل القطعة المحددة إلى موقعها الجديد.'
                  : 'انقر على أي قطعة موضوعة في الغرفة لتحريكها، أو أضف قطعاً جديدة من الكتالوج أدناه.'}
              </p>
            </div>
            {movingItemId !== null && (
              <button
                type="button"
                onClick={() => setMovingItemId(null)}
                className="text-xs font-bold text-[#C27D2C] underline cursor-pointer"
              >
                إلغاء التحريك
              </button>
            )}
          </div>

          <div
            onClick={handleRoomClick}
            className={`relative w-full aspect-16/9 rounded-xl overflow-hidden border border-stone-200 dark:border-slate-700 select-none ${
              movingItemId !== null ? 'cursor-crosshair ring-2 ring-[#1B6B63]' : ''
            }`}
          >
            <img
              src={ROOM_BACKDROP_IMAGE}
              alt="غرفة المذاكرة الدافئة القابلة للتزيين"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />

            {/* Placed Furniture Items */}
            {placedFurniture.map((placed) => {
              const item = CRAFTABLE_ITEMS.find((i) => i.id === placed.itemId);
              if (!item) return null;
              const isSelectedToMove = movingItemId === placed.itemId;
              return (
                <button
                  key={placed.itemId}
                  type="button"
                  title={`${item.nameAr} — انقر لتحريكها`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMovingItemId(isSelectedToMove ? null : placed.itemId);
                  }}
                  style={{ left: `${placed.x}%`, top: `${placed.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 group transition-transform hover:scale-110 cursor-pointer ${
                    isSelectedToMove ? 'scale-115 ring-2 ring-[#1B6B63] rounded-xl bg-white/40 p-1' : ''
                  }`}
                >
                  <ItemArtwork
                    itemId={item.id}
                    customImageUrl={customItemArt[item.id]}
                    alt={item.nameAr}
                    className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md"
                  />
                </button>
              );
            })}

            {/* Companion Portrait Sitting in the Room Corner */}
            <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-[#192029]/90 backdrop-blur-xs border border-stone-200 dark:border-slate-700 rounded-xl p-2 flex items-center gap-2.5 shadow-md">
              <img
                src={companion.imageUrl}
                alt={companion.nameAr}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-lg object-cover"
              />
              <div className="text-right pl-1">
                <div className="text-xs font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                  {companion.nameAr}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-slate-400">
                  يرتدي {equippedItems.length} قطعة
                </div>
              </div>
            </div>
          </div>

          {/* Placed Furniture Quick Strip */}
          {placedFurniture.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-stone-500 dark:text-slate-400 font-semibold">القطع داخل الغرفة:</span>
              {placedFurniture.map((p) => {
                const item = CRAFTABLE_ITEMS.find((i) => i.id === p.itemId);
                if (!item) return null;
                return (
                  <div
                    key={p.itemId}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-700"
                  >
                    <span>{item.nameAr}</span>
                    <button
                      type="button"
                      title="تحريك"
                      onClick={() => setMovingItemId(p.itemId)}
                      className="text-[#1B6B63] hover:opacity-80 cursor-pointer"
                    >
                      <Move className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="إزالة من الغرفة"
                      onClick={() => onTogglePlaceFurniture(item)}
                      className="text-stone-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Companion Showcase & Equipped Outfit */}
        <div className="lg:col-span-4 bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#1E242B] dark:text-[#F1EDE6] mb-3">
              رفيق الدراسة وإطلالته
            </h2>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {COMPANIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCompanion(c.id)}
                  className={`rounded-xl overflow-hidden border transition-all cursor-pointer ${
                    c.id === selectedCompanionId
                      ? 'border-[#1B6B63] ring-2 ring-[#1B6B63]/30'
                      : 'border-stone-200 dark:border-slate-700 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={c.imageUrl}
                    alt={c.nameAr}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-square object-cover"
                  />
                </button>
              ))}
            </div>

            <div className="rounded-xl overflow-hidden border border-stone-200 dark:border-slate-800 bg-[#FAF8F4] dark:bg-[#131920] p-4 flex items-center gap-4">
              <img
                src={companion.imageUrl}
                alt={companion.nameAr}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-xl object-cover shrink-0"
              />
              <div>
                <div className="text-base font-bold text-[#1E242B] dark:text-[#F1EDE6]">
                  {companion.nameAr}
                </div>
                <div className="text-xs text-[#1B6B63] dark:text-[#38B2A6] font-medium">
                  {companion.roleAr}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-bold text-stone-600 dark:text-slate-300">
              الملابس والإكسسوارات المجهزة حالياً
            </div>
            {equippedItems.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-slate-400">
                اختر أي قطعة ملابس مفتوحة من الأسفل لإلباسها لرفيقك.
              </p>
            ) : (
              <div className="space-y-2">
                {equippedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[#FAF8F4] dark:bg-[#131920] border border-stone-200 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ItemArtwork
                        itemId={item.id}
                        customImageUrl={customItemArt[item.id]}
                        alt={item.nameAr}
                        className="w-9 h-9 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.nameAr}</div>
                        <div className="text-[11px] text-stone-500">
                          {item.slot ? SLOT_LABELS_AR[item.slot] : ''}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleEquipCloth(item)}
                      className="text-xs text-stone-500 hover:text-red-500 px-2 py-1 cursor-pointer"
                    >
                      خلع
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Collection Progress Bar */}
          <div className="pt-3 border-t border-stone-200 dark:border-slate-800 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span>تقدّم تجميع الـ 70 قطعة</span>
              <span className="font-mono-tabular text-[#1B6B63] dark:text-[#38B2A6]">
                {Math.round((unlockedItemIds.length / 70) * 100)}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-stone-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-[#1B6B63] dark:bg-[#38B2A6] transition-all duration-500"
                style={{ width: `${(unlockedItemIds.length / 70) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation: 70-Item Catalog vs Completed Session Archive */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('catalog')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
              activeSubTab === 'catalog'
                ? 'bg-[#1B6B63] text-white'
                : 'text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800'
            }`}
          >
            <Sofa className="w-4 h-4" />
            <span>كتالوج الـ 70 قطعة الحرفية</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
              activeSubTab === 'history'
                ? 'bg-[#1B6B63] text-white'
                : 'text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800'
            }`}
          >
            <History className="w-4 h-4" />
            <span>سجل الجلسات والرسائل المفتوحة ({completedSessions.length})</span>
          </button>
        </div>

        {/* Resolution Selector for Gemini Nano Banana 3 Artwork Upgrade */}
        {activeSubTab === 'catalog' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-stone-500 dark:text-slate-400">دقة التوليد الفني (Nano Banana 3):</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-200/70 dark:bg-slate-800">
              {(['1K', '2K', '4K'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setArtSize(sz)}
                  className={`px-2.5 py-1 rounded-md font-mono-tabular font-bold transition-colors cursor-pointer ${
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
        )}
      </div>

      {activeSubTab === 'catalog' ? (
        <div className="space-y-5">
          {/* Filter Tabs + Smart Semantic Search */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-200/60 dark:bg-slate-800/80 rounded-xl w-fit">
              {(
                [
                  { id: 'all', label: 'الكل (70)' },
                  { id: 'furniture', label: 'الأثاث (35)' },
                  { id: 'clothes', label: 'الملابس (35)' },
                  { id: 'unlocked', label: `المفتوحة (${unlockedItemIds.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-white dark:bg-[#192029] text-[#1E242B] dark:text-white shadow-xs'
                      : 'text-stone-600 dark:text-slate-400 hover:text-[#1E242B] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search + Gemini Embedding 2 Semantic Match */}
            <div className="flex flex-1 max-w-lg gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute right-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!e.target.value.trim()) setSemanticMatches(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSemanticSearch();
                  }}
                  placeholder="ابحث بالاسم أو المعنى (مثال: إضاءة هادئة للمساء، ملابس شتوية)"
                  className="w-full rounded-xl border border-stone-300 dark:border-slate-700 bg-white dark:bg-[#192029] pr-9 pl-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1B6B63]"
                />
              </div>
              <button
                type="button"
                onClick={handleSemanticSearch}
                disabled={semanticLoading || !searchQuery.trim()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1B6B63] hover:bg-[#155750] disabled:opacity-45 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                {semanticLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>بحث دلالي ذكي</span>
              </button>
              {semanticMatches && (
                <button
                  type="button"
                  onClick={() => {
                    setSemanticMatches(null);
                    setSearchQuery('');
                  }}
                  className="px-3 py-2 rounded-xl border border-stone-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                >
                  إعادة
                </button>
              )}
            </div>
          </div>

          {(semanticError || artError) && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {semanticError || artError}
            </div>
          )}

          {/* 70 Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {displayedItems.map((item) => {
              const isUnlocked = unlockedSet.has(item.id);
              const isPlaced = placedMap.has(item.id);
              const isEquipped = item.slot ? equippedClothes[item.slot] === item.id : false;
              const simMatch = semanticMatches?.find((m) => Number(m.id) === item.id);
              const isGeneratingArt = generatingItemId === item.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                    isUnlocked
                      ? 'bg-white dark:bg-[#192029] border-stone-200 dark:border-slate-800'
                      : 'bg-stone-100/70 dark:bg-[#141920] border-stone-200/70 dark:border-slate-800/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-slate-400 mb-2">
                      <span className="font-mono-tabular">#{item.id}</span>
                      <span>
                        {RARITY_LABELS_AR[item.rarity]} ·{' '}
                        {item.category === 'furniture'
                          ? ZONE_LABELS_AR[item.zone ?? 'floor']
                          : SLOT_LABELS_AR[item.slot ?? 'accessory']}
                      </span>
                    </div>

                    <div
                      className={`relative flex items-center justify-center rounded-xl py-3 bg-[#FAF8F4] dark:bg-[#12171E] border border-stone-200/60 dark:border-slate-800 ${
                        !isUnlocked ? 'opacity-65 grayscale-[30%]' : ''
                      }`}
                    >
                      <ItemArtwork
                        itemId={item.id}
                        customImageUrl={customItemArt[item.id]}
                        alt={item.nameAr}
                        className="w-24 h-24"
                      />
                      {!isUnlocked && (
                        <div className="absolute top-2 left-2 w-6 h-6 rounded-full bg-stone-800/75 text-white flex items-center justify-center">
                          <Lock className="w-3 h-3" />
                        </div>
                      )}
                    </div>

                    <div className="mt-3">
                      <h3 className="text-sm font-bold text-[#1E242B] dark:text-[#F1EDE6] leading-snug">
                        {item.nameAr}
                      </h3>
                      <p className="text-[11px] text-stone-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {item.descriptionAr}
                      </p>
                      {simMatch && (
                        <div className="text-[11px] font-mono-tabular font-bold text-[#1B6B63] dark:text-[#38B2A6] mt-1">
                          تطابق دلالي: {simMatch.similarity}%
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-stone-200/70 dark:border-slate-800">
                    {isUnlocked ? (
                      item.category === 'furniture' ? (
                        <button
                          type="button"
                          onClick={() => onTogglePlaceFurniture(item)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            isPlaced
                              ? 'bg-stone-200 dark:bg-slate-700 text-[#1E242B] dark:text-white'
                              : 'bg-[#1B6B63] hover:bg-[#155750] text-white'
                          }`}
                        >
                          {isPlaced ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>موضوعة في الغرفة</span>
                            </>
                          ) : (
                            <>
                              <Sofa className="w-3.5 h-3.5" />
                              <span>ضعها في غرفتي</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleEquipCloth(item)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            isEquipped
                              ? 'bg-stone-200 dark:bg-slate-700 text-[#1E242B] dark:text-white'
                              : 'bg-[#C27D2C] hover:bg-[#AA6C23] text-white'
                          }`}
                        >
                          {isEquipped ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>يرتديها الرفيق</span>
                            </>
                          ) : (
                            <>
                              <Shirt className="w-3.5 h-3.5" />
                              <span>ألبسها للرفيق</span>
                            </>
                          )}
                        </button>
                      )
                    ) : (
                      <div className="text-center py-1.5 text-[11px] font-semibold text-stone-500 dark:text-slate-400">
                        تُفتح بإتمام جلسات التركيز
                      </div>
                    )}

                    {/* High-Resolution Gemini Nano Banana 3 Upgrade Button */}
                    <button
                      type="button"
                      disabled={isGeneratingArt}
                      onClick={() => handleGenerateHighResArt(item)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-stone-200 dark:border-slate-700 text-[11px] font-semibold text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isGeneratingArt ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <ImageIcon className="w-3 h-3" />
                      )}
                      <span>
                        {isGeneratingArt
                          ? 'جاري التوليد...'
                          : customItemArt[item.id]
                            ? `إعادة رسم (${artSize})`
                            : `توليد لوحة ${artSize}`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Completed Session History & Subject Progress */
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {subjects.map((sub) => {
              const subSessions = completedSessions.filter((s) => s.subjectId === sub.id);
              const totalMin = subSessions.reduce((acc, s) => acc + s.totalFocusMinutes, 0);
              return (
                <div
                  key={sub.id}
                  className="p-4 rounded-xl bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpen className="w-4 h-4" style={{ color: sub.color }} />
                    <span className="text-xs font-bold truncate">{sub.nameAr}</span>
                  </div>
                  <div className="text-lg font-bold font-mono-tabular text-[#1E242B] dark:text-[#F1EDE6]">
                    {totalMin} دقيقة
                  </div>
                  <div className="text-xs text-stone-500 dark:text-slate-400 font-mono-tabular">
                    {subSessions.length} جلسة مكتملة
                  </div>
                </div>
              );
            })}
          </div>

          {completedSessions.length === 0 ? (
            <div className="text-center py-14 rounded-2xl bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 text-sm text-stone-500 dark:text-slate-400">
              لم تكتمل أي جلسة بعد. ابدأ أول جلسة نية لتظهر هنا مع رسائلك المخفية المفتوحة!
            </div>
          ) : (
            <div className="space-y-3">
              {completedSessions.map((log) => (
                <div
                  key={log.id}
                  className="p-5 rounded-2xl bg-white dark:bg-[#192029] border border-stone-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-base text-[#1E242B] dark:text-[#F1EDE6]">
                      {log.subjectName} — {log.goalTitle}
                    </div>
                    <div className="text-xs font-mono-tabular text-stone-500 dark:text-slate-400">
                      {new Date(log.completedAt).toLocaleDateString('ar-EG')} · {log.totalFocusMinutes} دقيقة · {log.cyclesCompleted} دورات
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF4EB] dark:bg-[#231D15] text-sm text-[#1E242B] dark:text-[#F1EDE6]">
                    <span className="text-xs font-bold text-[#9E6018] dark:text-[#E3A857] block mb-1">
                      رسالتك المخفية المفتوحة:
                    </span>
                    {log.hiddenMessage}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-slate-400">
                    الجائزة: <strong className="text-[#1B6B63] dark:text-[#38B2A6]">{log.rewardText}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
