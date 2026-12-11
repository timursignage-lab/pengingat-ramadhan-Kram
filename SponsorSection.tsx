import React, { useState } from 'react';
import { SPONSORS, SponsorItem } from '../data/sponsors';
import { FontSizeMode } from '../types';

interface SponsorSectionProps {
  fontSizeMode: FontSizeMode;
  showMain?: boolean;
}

export const SponsorLogoImage: React.FC<{
  sponsor: SponsorItem;
  sizeClass: string;
}> = ({ sponsor, sizeClass }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span className="text-base font-bold text-slate-800 text-center">
        {sponsor.name}
      </span>
    );
  }

  return (
    <img
      src={sponsor.imageSrc}
      alt={sponsor.alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} max-w-full w-auto object-contain select-none`}
    />
  );
};

export const SponsorSection: React.FC<SponsorSectionProps> = ({
  fontSizeMode,
  showMain = true,
}) => {
  const mainSponsors = showMain ? SPONSORS.filter((s) => s.tier === 'utama') : [];
  const supportingSponsors = SPONSORS.filter((s) => s.tier === 'pendukung');

  if (mainSponsors.length === 0 && supportingSponsors.length === 0) {
    return null;
  }

  const headingClass =
    fontSizeMode === 'xlarge'
      ? 'text-2xl font-extrabold'
      : fontSizeMode === 'large'
        ? 'text-xl font-bold'
        : 'text-lg font-bold';

  const labelClass =
    fontSizeMode === 'xlarge'
      ? 'text-lg'
      : fontSizeMode === 'large'
        ? 'text-base'
        : 'text-sm';

  return (
    <section
      aria-label="Sponsor Kampung Ramadhan Jayapura 2027"
      className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6"
    >
      {mainSponsors.length > 0 && (
        <div>
          <div className="pb-4 border-b border-slate-200">
            <h2 className={`${headingClass} text-slate-900`}>Sponsor Utama</h2>
            <p className={`mt-1 ${labelClass} text-slate-600`}>
              Kampung Ramadhan Jayapura 2027
            </p>
          </div>

          <div
            className={`pt-6 grid gap-8 items-center justify-items-center ${
              mainSponsors.length === 1
                ? 'grid-cols-1'
                : mainSponsors.length === 2
                  ? 'grid-cols-1 sm:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {mainSponsors.map((sponsor) => (
              <div
                key={sponsor.id}
                className="w-full flex items-center justify-center py-2 px-3"
              >
                <SponsorLogoImage
                  sponsor={sponsor}
                  sizeClass="h-16 sm:h-20 md:h-24"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {supportingSponsors.length > 0 && (
        <div className={mainSponsors.length > 0 ? 'pt-6 border-t border-slate-200' : ''}>
          <p className={`${labelClass} font-bold text-slate-700`}>Sponsor Pendukung</p>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 items-center justify-items-center">
            {supportingSponsors.map((sponsor) => (
              <div
                key={sponsor.id}
                className="w-full flex items-center justify-center py-2 px-2"
              >
                <SponsorLogoImage sponsor={sponsor} sizeClass="h-11 sm:h-14" />
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
