// The availability feature's strings, as the web alone has them (lib/i18n/index.ts)
export const availabilityMessages = {
  availabilityOffNow: { en: 'Not available now', ar: 'غير متاح الآن' },
  availabilityOffCount: {
    plural: 'count',
    en: { '=1': '1 unavailable', other: '{count} unavailable' },
    ar: { one: 'واحد غير متاح', two: 'اثنان غير متاحين', few: '{count} غير متاحة', other: '{count} غير متاح' },
  },
  availabilityAllOn: { en: 'Everything is available', ar: 'كل الأصناف متاحة' },
  searchResults: { en: 'Search results', ar: 'نتائج البحث' },
  failedToUpdateAvailability: { en: 'Failed to update availability', ar: 'تعذّر تحديث التوفر' },
}
