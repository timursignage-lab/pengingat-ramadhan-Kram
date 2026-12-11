import React, { useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import { FontSizeMode, HadithQuoteItem } from '../types';
import { parseUserHadithList } from '../utils/hadithParser';

interface HadithManagerViewProps {
  hadithList: HadithQuoteItem[];
  onSaveList: (items: HadithQuoteItem[]) => void;
  fontSizeMode: FontSizeMode;
}

export const HadithManagerView: React.FC<HadithManagerViewProps> = ({
  hadithList,
  onSaveList,
  fontSizeMode,
}) => {
  const [bulkText, setBulkText] = useState('');
  const [parseFeedback, setParseFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Form tambah satu per satu
  const [dayNumber, setDayNumber] = useState<number>(hadithList.length + 1);
  const [narrator, setNarrator] = useState('');
  const [hadithNumber, setHadithNumber] = useState('');
  const [hadithText, setHadithText] = useState('');
  const [quoteText, setQuoteText] = useState('');
  const [quoteAuthor, setQuoteAuthor] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const headingClass =
    fontSizeMode === 'xlarge'
      ? 'text-3xl font-extrabold'
      : fontSizeMode === 'large'
        ? 'text-2xl font-bold'
        : 'text-xl font-bold';

  const bodyClass =
    fontSizeMode === 'xlarge'
      ? 'text-lg leading-relaxed'
      : fontSizeMode === 'large'
        ? 'text-base sm:text-lg leading-relaxed'
        : 'text-base leading-relaxed';

  const handleImportBulk = (replaceAll: boolean) => {
    const result = parseUserHadithList(bulkText);
    if (result.items.length === 0) {
      setParseFeedback({
        type: 'error',
        message:
          result.errors[0] ||
          'Belum ada baris yang terbaca. Gunakan pemisah "|" sesuai panduan format.',
      });
      return;
    }

    if (replaceAll) {
      const sorted = [...result.items].sort((a, b) => a.dayNumber - b.dayNumber);
      onSaveList(sorted);
    } else {
      const merged = [...hadithList];
      result.items.forEach((incoming) => {
        const existingIdx = merged.findIndex((m) => m.dayNumber === incoming.dayNumber);
        if (existingIdx >= 0) {
          merged[existingIdx] = incoming;
        } else {
          merged.push(incoming);
        }
      });
      merged.sort((a, b) => a.dayNumber - b.dayNumber);
      onSaveList(merged);
    }

    setBulkText('');
    setParseFeedback({
      type: 'success',
      message: `${result.items.length} hadis dan kutipan berhasil disimpan.${
        result.errors.length > 0 ? ` (${result.errors.length} baris dilewati karena format kurang)` : ''
      }`,
    });
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hadithText.trim() && !quoteText.trim()) {
      setParseFeedback({
        type: 'error',
        message: 'Isi minimal teks hadis atau kutipan harian terlebih dahulu.',
      });
      return;
    }

    const newItem: HadithQuoteItem = {
      id: `item-${dayNumber}-${Date.now()}`,
      dayNumber: Math.max(1, Math.min(30, dayNumber)),
      narrator: narrator.trim(),
      hadithNumber: hadithNumber.trim(),
      hadithText: hadithText.trim(),
      quoteText: quoteText.trim(),
      quoteAuthor: quoteAuthor.trim() || undefined,
    };

    const next = hadithList.filter((item) => item.dayNumber !== newItem.dayNumber);
    next.push(newItem);
    next.sort((a, b) => a.dayNumber - b.dayNumber);
    onSaveList(next);

    setDayNumber((prev) => (prev < 30 ? prev + 1 : 30));
    setNarrator('');
    setHadithNumber('');
    setHadithText('');
    setQuoteText('');
    setQuoteAuthor('');
    setParseFeedback({
      type: 'success',
      message: `Data untuk Hari ke-${newItem.dayNumber} berhasil disimpan.`,
    });
  };

  const handleDeleteItem = (id: string) => {
    onSaveList(hadithList.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-8">
      {/* Bagian 1: Tempel Daftar Sekaligus */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <BookOpen className="w-6 h-6 text-emerald-800 shrink-0" aria-hidden="true" />
          <h2 className={`${headingClass} text-slate-900`}>
            Daftar Hadis Sahih &amp; Kutipan Harian
          </h2>
        </div>

        <p className={`mt-2 ${bodyClass} text-slate-700`}>
          Aplikasi ini <strong>tidak mengarang hadis</strong>. Tempelkan daftar hadis sahih (beserta perawi dan nomornya) serta kutipan harian milik Anda di bawah ini.
        </p>

        <div className="mt-4 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm sm:text-base text-slate-700 space-y-1.5">
          <p className="font-bold text-slate-900">Format penulisan per baris (pisahkan dengan tanda | ):</p>
          <p className="font-mono text-sm text-emerald-900 break-words">
            Nama Perawi | Nomor Hadis | Teks Hadis dari daftar Anda | Kutipan harian
          </p>
          <p className="text-slate-600">
            Bisa juga diawali nomor hari (1–30): <span className="font-mono">Hari | Perawi | Nomor | Teks Hadis | Kutipan</span>, atau format JSON.
          </p>
        </div>

        <div className="mt-5">
          <label htmlFor="bulk-hadith-input" className="block text-base font-bold text-slate-900 mb-2">
            Tempel Daftar Sekaligus (1 baris = 1 hari)
          </label>
          <textarea
            id="bulk-hadith-input"
            rows={6}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="Tempel daftar hadis sahih dan kutipan harian Anda di sini..."
            className="w-full rounded-2xl border border-slate-300 bg-slate-50 p-4 text-base sm:text-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
          />
        </div>

        {parseFeedback && (
          <div
            className={`mt-4 rounded-2xl p-4 text-base font-semibold border ${
              parseFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {parseFeedback.message}
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handleImportBulk(false)}
            className="min-h-[52px] px-6 py-3 rounded-2xl bg-emerald-800 text-white text-base sm:text-lg font-bold hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            Simpan &amp; Gabungkan Daftar
          </button>
          <button
            type="button"
            onClick={() => handleImportBulk(true)}
            className="min-h-[52px] px-5 py-3 rounded-2xl border border-slate-300 bg-white text-slate-800 text-base font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Ganti Semua dengan Daftar Ini
          </button>
        </div>
      </section>

      {/* Bagian 2: Tambah / Ubah Satu Hari */}
      <section className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8">
        <h3 className={`${headingClass} text-slate-900`}>Tambah atau Ubah Satu Hari</h3>

        <form onSubmit={handleAddSingle} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="hadith-day" className="block text-base font-bold text-slate-800 mb-1.5">
                Hari ke- (1–30)
              </label>
              <input
                id="hadith-day"
                type="number"
                min={1}
                max={30}
                value={dayNumber}
                onChange={(e) => setDayNumber(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                className="w-full min-h-[52px] px-4 rounded-2xl border border-slate-300 bg-slate-50 text-lg font-bold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="hadith-narrator" className="block text-base font-bold text-slate-800 mb-1.5">
                Perawi
              </label>
              <input
                id="hadith-narrator"
                type="text"
                value={narrator}
                onChange={(e) => setNarrator(e.target.value)}
                placeholder="Contoh: HR. Bukhari"
                className="w-full min-h-[52px] px-4 rounded-2xl border border-slate-300 bg-slate-50 text-base sm:text-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="hadith-number" className="block text-base font-bold text-slate-800 mb-1.5">
                Nomor Hadis
              </label>
              <input
                id="hadith-number"
                type="text"
                value={hadithNumber}
                onChange={(e) => setHadithNumber(e.target.value)}
                placeholder="Nomor dari daftar Anda"
                className="w-full min-h-[52px] px-4 rounded-2xl border border-slate-300 bg-slate-50 text-base sm:text-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="hadith-text" className="block text-base font-bold text-slate-800 mb-1.5">
              Teks Hadis Sahih
            </label>
            <textarea
              id="hadith-text"
              rows={3}
              value={hadithText}
              onChange={(e) => setHadithText(e.target.value)}
              placeholder="Salin teks hadis dari daftar Anda..."
              className="w-full rounded-2xl border border-slate-300 bg-slate-50 p-4 text-base sm:text-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="quote-text" className="block text-base font-bold text-slate-800 mb-1.5">
                Kutipan / Quote Hari Ini
              </label>
              <input
                id="quote-text"
                type="text"
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Salin kutipan harian dari daftar Anda..."
                className="w-full min-h-[52px] px-4 rounded-2xl border border-slate-300 bg-slate-50 text-base sm:text-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="quote-author" className="block text-base font-bold text-slate-800 mb-1.5">
                Sumber Quote (Opsional)
              </label>
              <input
                id="quote-author"
                type="text"
                value={quoteAuthor}
                onChange={(e) => setQuoteAuthor(e.target.value)}
                placeholder="Nama tokoh / sumber"
                className="w-full min-h-[52px] px-4 rounded-2xl border border-slate-300 bg-slate-50 text-base sm:text-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-2xl bg-emerald-800 text-white text-base sm:text-lg font-bold hover:bg-emerald-900 transition-colors cursor-pointer"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Simpan Hari ke-{dayNumber}</span>
          </button>
        </form>
      </section>

      {/* Bagian 3: Daftar Tersimpan */}
      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className={`${headingClass} text-slate-900`}>
              Daftar Tersimpan ({hadithList.length} Hari)
            </h3>
            <p className="text-base text-slate-600 mt-1">
              Otomatis tampil bergantian setiap hari sesuai tanggal 1 Ramadan.
            </p>
          </div>

          {hadithList.length > 0 && (
            <div className="flex items-center gap-2">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="min-h-[44px] px-4 rounded-xl border border-red-200 text-red-700 font-semibold text-base hover:bg-red-50 transition-colors cursor-pointer"
                >
                  Hapus Semua
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSaveList([]);
                      setConfirmClear(false);
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-red-700 text-white font-semibold text-base hover:bg-red-800 cursor-pointer"
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold text-base hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {hadithList.length === 0 ? (
          <div className="p-6 sm:p-8 text-base sm:text-lg text-slate-600">
            Belum ada hadis atau kutipan yang tersimpan. Silakan tempel atau tambahkan daftar Anda di atas.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {hadithList.map((item) => (
              <div key={item.id} className="p-6 flex items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <p className="text-base font-bold text-emerald-800">
                    Hari ke-{item.dayNumber}
                    {item.narrator ? ` · ${item.narrator}` : ''}
                    {item.hadithNumber ? ` · No. ${item.hadithNumber}` : ''}
                  </p>
                  {item.hadithText && (
                    <p className={`${bodyClass} text-slate-900`}>&ldquo;{item.hadithText}&rdquo;</p>
                  )}
                  {item.quoteText && (
                    <p className="text-base italic text-slate-600">
                      Kutipan: &ldquo;{item.quoteText}&rdquo;
                      {item.quoteAuthor ? ` — ${item.quoteAuthor}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label={`Pilih untuk ubah Hari ke-${item.dayNumber}`}
                    onClick={() => {
                      setDayNumber(item.dayNumber);
                      setNarrator(item.narrator);
                      setHadithNumber(item.hadithNumber);
                      setHadithText(item.hadithText);
                      setQuoteText(item.quoteText);
                      setQuoteAuthor(item.quoteAuthor ?? '');
                      window.scrollTo({ top: 320, behavior: 'smooth' });
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus Hari ke-${item.dayNumber}`}
                    onClick={() => handleDeleteItem(item.id)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 text-red-700 flex items-center justify-center hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
