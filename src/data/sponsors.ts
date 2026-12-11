export type SponsorTier = 'utama' | 'pendukung';

export interface SponsorItem {
  id: string;
  name: string;
  tier: SponsorTier;
  imageSrc: string;
  alt: string;
}

export const SPONSORS: SponsorItem[] = [
  {
    id: 'kreativora',
    name: 'Kreativora Event Organizer',
    tier: 'utama',
    imageSrc: '/assets/aistudio/kreativora_logo_f1f43176.png',
    alt: 'Logo Kreativora Event Organizer',
  },
  {
    id: 'wild-zibril',
    name: 'Wild Zibril',
    tier: 'utama',
    imageSrc: '/assets/aistudio/wj_f99b2be1.png',
    alt: 'Logo Wild Zibril',
  },
];
