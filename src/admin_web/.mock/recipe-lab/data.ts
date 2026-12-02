// The lab's items: Chillax's Turkish coffee with only its card written (the sheets are for trying),
// Cove's Milkshake written in full, and a latte with nothing yet.
import { type Item } from './model'

const turkish: Item = {
  id: 'turkish',
  name: 'قهوة تركي',
  groups: [
    {
      id: 'roast',
      name: 'التحميص',
      options: [
        { id: '291', name: 'فاتح' },
        { id: '292', name: 'وسط', standard: true },
        { id: '293', name: 'غامق' },
      ],
    },
    {
      id: 'spice',
      name: 'التحويجة',
      options: [
        { id: '294', name: 'سادة', standard: true },
        { id: '295', name: 'محوج' },
      ],
    },
    {
      id: 'sugar',
      name: 'السكر',
      options: [
        { id: '296', name: 'بدون سكر' },
        { id: '297', name: 'على الريحة' },
        { id: '298', name: 'مضبوط', standard: true },
        { id: '299', name: 'زيادة' },
        { id: '300', name: 'مانو' },
      ],
    },
    {
      id: 'size',
      name: 'الحجم',
      options: [
        { id: '303', name: 'سنجل', standard: true },
        { id: '304', name: 'دبل' },
      ],
    },
  ],
  stock: [
    { id: '151', name: 'بن تركي فاتح ساده', unit: 'جم' },
    { id: '152', name: 'بن تركي فاتح محوج', unit: 'جم' },
    { id: '153', name: 'بن تركي وسط ساده', unit: 'جم' },
    { id: '154', name: 'بن تركي وسط محوج', unit: 'جم' },
    { id: '155', name: 'بن تركي غامق ساده', unit: 'جم' },
    { id: '156', name: 'بن تركي غامق محوج', unit: 'جم' },
    { id: '160', name: 'سكر', unit: 'جم' },
    { id: '161', name: 'كوب ورق صغير', unit: 'قطعة' },
  ],
  recipe: {
    base: [
      { id: 'bag', item: '153', amount: 7 },
      { id: 'sugar', item: '160', amount: 7 },
    ],
    sheets: {},
  },
}

const add = (id: string, item: string, amount: number) => ({ changes: {}, adds: [{ id, item, amount }] })

const milkshake: Item = {
  id: 'milkshake',
  name: 'ميلك شيك',
  groups: [
    {
      id: 'flavor',
      name: 'النكهة',
      options: [
        { id: '20', name: 'فانيليا', standard: true },
        { id: '21', name: 'شيكولاتة' },
        { id: '22', name: 'كراميل' },
        { id: '23', name: 'مانجا' },
        { id: '24', name: 'بلوبيري' },
        { id: '25', name: 'أوريو' },
        { id: '26', name: 'فراولة' },
        { id: '50', name: 'لوتس' },
        { id: '51', name: 'نوتيلا' },
      ],
    },
    {
      id: 'extras',
      name: 'إضافات',
      multi: true,
      options: [
        { id: '371', name: 'صوص شوكليت' },
        { id: '373', name: 'صوص كراميل' },
        { id: '374', name: 'كريمة مخفوقة' },
        { id: '376', name: 'نوتيلا' },
      ],
    },
  ],
  stock: [
    { id: '33', name: 'حليب كامل الدسم', unit: 'مل' },
    { id: '51', name: 'آيس كريم فانيليا', unit: 'مل' },
    { id: '52', name: 'آيس كريم شيكولاتة', unit: 'مل' },
    { id: '53', name: 'آيس كريم مانجا', unit: 'مل' },
    { id: '54', name: 'صوص كراميل', unit: 'مل' },
    { id: '55', name: 'صوص بلوبيري', unit: 'مل' },
    { id: '56', name: 'صوص فراولة', unit: 'مل' },
    { id: '59', name: 'أوريو (كيس)', unit: 'قطعة' },
    { id: '38', name: 'زبدة اللوتس', unit: 'جم' },
    { id: '43', name: 'نوتيلا', unit: 'جم' },
    { id: '34', name: 'صوص شوكولاتة', unit: 'مل' },
    { id: '81', name: 'كريمة مخفوقة', unit: 'مل' },
  ],
  recipe: {
    base: [
      { id: 'milk', item: '33', amount: 110 },
      { id: 'ice', item: '51', amount: 450 },
    ],
    sheets: {
      '21': { changes: { ice: { item: '52' } }, adds: [] },
      '23': { changes: { ice: { item: '53' } }, adds: [] },
      '22': add('f22', '54', 50),
      '24': add('f24', '55', 60),
      '25': add('f25', '59', 1),
      '26': add('f26', '56', 60),
      '50': add('f50', '38', 45),
      '51': add('f51', '43', 45),
      '371': add('x371', '34', 30),
      '373': add('x373', '54', 30),
      '374': add('x374', '81', 30),
      '376': add('x376', '43', 40),
    },
  },
}

const latte: Item = {
  id: 'latte',
  name: 'لاتيه (جديد)',
  groups: [
    {
      id: 'size',
      name: 'الحجم',
      options: [
        { id: '1', name: 'صغير', standard: true },
        { id: '2', name: 'وسط' },
        { id: '3', name: 'كبير' },
      ],
    },
    {
      id: 'milk',
      name: 'الحليب',
      options: [
        { id: '4', name: 'كامل الدسم', standard: true },
        { id: '5', name: 'شوفان' },
      ],
    },
    {
      id: 'extras',
      name: 'إضافات',
      multi: true,
      options: [
        { id: '6', name: 'شوت إضافي' },
        { id: '7', name: 'سيرب فانيليا' },
      ],
    },
  ],
  stock: [
    { id: '1', name: 'بن إسبريسو', unit: 'جم' },
    { id: '2', name: 'حليب كامل الدسم', unit: 'مل' },
    { id: '3', name: 'حليب شوفان', unit: 'مل' },
    { id: '4', name: 'كوب 8 أونص', unit: 'قطعة' },
    { id: '5', name: 'كوب 12 أونص', unit: 'قطعة' },
    { id: '6', name: 'كوب 16 أونص', unit: 'قطعة' },
    { id: '7', name: 'سيرب فانيليا', unit: 'مل' },
  ],
  recipe: { base: [], sheets: {} },
}

export const ITEMS: Item[] = [turkish, milkshake, latte]
