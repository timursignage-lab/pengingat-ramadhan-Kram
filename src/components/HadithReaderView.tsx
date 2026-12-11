import React from 'react';
import { BookOpen } from 'lucide-react';
import { FontSizeMode, HadithQuoteItem } from '../types';

interface HadithReaderViewProps {
  hadithList: HadithQuoteItem[];
  currentRamadanDay: number | null;
  fontSizeMode: FontSizeMode;
}

export const HadithReaderView: React.FC<HadithReaderViewProps> = ({
  hadithList,
  currentRamadanDay,
  fontSizeMode,
}) => {
  const headingClass =
    fontSizeMode === 'xlarge'
      ? 'text-3xl font-extrabold'
      : fontSizeMode === 'large'
        ? 'text-2xl font-bold'
        : 'text-xl font-bold';

  const bodyClass =
    fontSizeMode === 'xlarge'
      ? 'text-xl leading-relaxed'
      : fontSizeMode === 'large'
        ? 'text-lg leading-relaxed'
        : 'text-base leading-relaxed';

  const metaClass =
    fontSizeMode === 'xlarge'
      ? 'text-lg'
      : fontSizeMode === 'large'
        ? 'text-base'
        : 'text-sm';

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <BookOpen className="w-6 h-6 text-emerald-800 shrink-0" aria-hidden="true" />
            <h2 className={`${headingClass} text-slate-900`}>
              Daftar Hadis Sahih &amp; Kutipan 30 Hari
            </h2>
          </div>
          <p className={`mt-2 ${metaClass} text-slate-600`}>
            Bacaan harian otomatis berganti setiap hari mengikuti tanggal 1 Ramadan.
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {hadithList.map((item) => {
            const isToday = currentRamadanDay === item.dayNumber;
            return (
              <article
                key={item.id}
                className={`p-6 sm:p-8 space-y-4 ${isToday ? 'bg-emerald-50/70' : ''}`}
              >
                <p className={`${metaClass} font-bold text-emerald-800`}>
                  Hari ke-{item.dayNumber} Ramadan{isToday ? ' · Hari Ini' : ''}
                </p>

                <div className="space-y-1.5">
                  <p className={`${bodyClass} font-medium text-slate-900`}>
                    &ldquo;{item.hadithText}&rdquo;
                  </p>
                  <p className={`${metaClass} font-semibold text-slate-600`}>
                    Perawi: {item.narrator} · {item.hadithNumber}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/80 space-y-1">
                  <p className={`${bodyClass} italic text-slate-800`}>
                    &ldquo;{item.quoteText}&rdquo;
                  </p>
                  {item.quoteAuthor && (
                    <p className={`${metaClass} text-slate-600`}>
                      Sumber: {item.quoteAuthor}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
