import { describe, expect, it } from 'vitest'
import { addressRow, formatAddressLine, listSeparator } from './address-line'

const words = { building: 'Bldg', floor: 'Floor', apartment: 'Apt' }

describe('formatAddressLine', () => {
  it('puts the street first and the parts after, in the language’s own list', () => {
    expect(formatAddressLine({ address: 'Tahrir St', building: '12', floor: '3' }, words, 'en')).toBe(
      'Tahrir St · Bldg 12, Floor 3'
    )
    expect(
      formatAddressLine(
        { address: 'Tahrir St', building: '12', apartment: '7' },
        { building: 'عمارة', floor: 'دور', apartment: 'شقة' },
        'ar'
      )
    ).toBe('Tahrir St · عمارة 12، شقة 7')
  })

  it('is the street alone when nothing else was said', () => {
    expect(formatAddressLine({ address: 'Maadi' }, words, 'en')).toBe('Maadi')
  })

  it('never says the Arabic comma in English', () => {
    expect(listSeparator('en')).toBe(', ')
    expect(listSeparator('ar')).toBe('، ')
  })
})

describe('addressRow', () => {
  const words = { building: 'Bldg', floor: 'Floor', apartment: 'Apt' }

  it('a named address is its name over the whole address', () => {
    expect(addressRow({ address: 'Road 9', building: '12' }, 'Home', words, 'en')).toEqual({
      title: 'Home',
      line: 'Road 9 · Bldg 12',
    })
  })

  it('an address with no name never says its street twice', () => {
    expect(addressRow({ address: 'Road 9', building: '12', floor: '3' }, '', words, 'en')).toEqual({
      title: 'Road 9',
      line: 'Bldg 12, Floor 3',
    })
    expect(addressRow({ address: 'Road 9' }, '', words, 'en')).toEqual({ title: 'Road 9', line: '' })
  })
})
