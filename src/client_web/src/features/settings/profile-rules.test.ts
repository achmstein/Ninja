import { describe, expect, it } from 'vitest'
import { passwordProblem, profileProblem } from './profile-rules'

describe('the profile and password rules', () => {
  it("a profile needs both names and a mobile of the business's country", () => {
    expect(profileProblem('Mona', 'Adel', '01012345678', 'EG')).toBeNull()
    expect(profileProblem(' ', 'Adel', '01012345678', 'EG')).toBe('fillAllFields')
    expect(profileProblem('Mona', '', '01012345678', 'EG')).toBe('fillAllFields')
    expect(profileProblem('Mona', 'Adel', '0512345678', 'EG')).toBe('invalidPhone')
  })

  it('a new password is eight characters at least, typed the same twice', () => {
    expect(passwordProblem('secret12', 'secret12')).toBeNull()
    expect(passwordProblem('short', 'short')).toBe('passwordMustBe8Chars')
    expect(passwordProblem('secret12', 'secret13')).toBe('passwordsDontMatch')
  })
})
