import { HadithQuoteItem } from '../types';

export interface ParseResult {
  items: HadithQuoteItem[];
  errors: string[];
}

/**
 * Mem-parsing daftar hadis dan quote yang dimasukkan/ditempel pengguna.
 * Tidak pernah mengarang atau mengisi hadis secara otomatis.
 *
 * Format yang didukung:
 * 1) JSON array: [{"dayNumber": 1, "hadithText": "...", "narrator": "...", "hadithNumber": "...", "quoteText": "..."}]
 * 2) Teks baris per hari dipisah `|`, `;`, atau Tab:
 *    Perawi | Nomor | Teks Hadis | Quote
 *    atau:
 *    Hari | Perawi | Nomor | Teks Hadis | Quote
 */
export function parseUserHadithList(rawInput: string): ParseResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { items: [], errors: ['Teks daftar masih kosong.'] };
  }

  // Coba format JSON terlebih dahulu jika diawali '[' atau '{'
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const items: HadithQuoteItem[] = [];
      const errors: string[] = [];

      arr.forEach((entry, idx) => {
        if (!entry || typeof entry !== 'object') {
          errors.push(`Baris data #${idx + 1} bukan objek yang valid.`);
          return;
        }
        const hadithText = String(entry.hadithText ?? entry.hadis ?? entry.teks ?? '').trim();
        const narrator = String(entry.narrator ?? entry.perawi ?? '').trim();
        const hadithNumber = String(entry.hadithNumber ?? entry.nomor ?? entry.no ?? '').trim();
        const quoteText = String(entry.quoteText ?? entry.quote ?? entry.kutipan ?? '').trim();
        const quoteAuthor = String(entry.quoteAuthor ?? entry.penulis ?? '').trim();
        const dayRaw = Number(entry.dayNumber ?? entry.hari ?? idx + 1);
        const dayNumber = Number.isFinite(dayRaw) && dayRaw >= 1 ? Math.round(dayRaw) : idx + 1;

        if (!hadithText && !quoteText) {
          errors.push(`Data #${idx + 1} kosong.`);
          return;
        }
        items.push({
          id: `item-${dayNumber}-${idx}-${Date.now()}`,
          dayNumber,
          hadithText,
          narrator,
          hadithNumber,
          quoteText,
          quoteAuthor: quoteAuthor || undefined,
        });
      });

      return { items, errors };
    } catch {
      return {
        items: [],
        errors: ['Format JSON tidak valid. Pastikan tanda kurung dan tanda kutip sudah benar.'],
      };
    }
  }

  // Format baris teks dipisah '|', ';', atau Tab
  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  const items: HadithQuoteItem[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    // Hapus awalan nomor daftar seperti "1. " atau "1) "
    const cleanLine = line.replace(/^\d+[.)]\s*/, '');
    let separator = '|';
    if (cleanLine.includes('|')) separator = '|';
    else if (cleanLine.includes('\t')) separator = '\t';
    else if (cleanLine.includes(';')) separator = ';';

    const parts = cleanLine.split(separator).map((p) => p.trim());

    if (parts.length < 3) {
      errors.push(
        `Baris ${idx + 1}: kolom kurang (gunakan pemisah "|" misalnya: Perawi | Nomor | Teks Hadis | Quote).`
      );
      return;
    }

    // Jika kolom pertama hanya angka hari (1-30)
    const firstIsDay = /^\d{1,2}$/.test(parts[0]) && parts.length >= 4;
    if (firstIsDay) {
      const dayNumber = Math.max(1, parseInt(parts[0], 10));
      const narrator = parts[1] || '';
      const hadithNumber = parts[2] || '';
      const hadithText = parts[3] || '';
      const quoteText = parts[4] || '';
      const quoteAuthor = parts[5] || undefined;

      items.push({
        id: `item-${dayNumber}-${idx}-${Date.now()}`,
        dayNumber,
        narrator,
        hadithNumber,
        hadithText,
        quoteText,
        quoteAuthor,
      });
    } else {
      const narrator = parts[0] || '';
      const hadithNumber = parts[1] || '';
      const hadithText = parts[2] || '';
      const quoteText = parts[3] || '';
      const quoteAuthor = parts[4] || undefined;
      const dayNumber = idx + 1;

      items.push({
        id: `item-${dayNumber}-${idx}-${Date.now()}`,
        dayNumber,
        narrator,
        hadithNumber,
        hadithText,
        quoteText,
        quoteAuthor,
      });
    }
  });

  return { items, errors };
}
