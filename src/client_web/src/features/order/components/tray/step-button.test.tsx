// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { translate } from '@/lib/i18n'
import { StepButton } from './step-button'

// The open order's one button: it names what a press does, and only the last page's sends

afterEach(cleanup)

describe('StepButton', () => {
  it('names the page still to come, and a press goes to it without sending', async () => {
    const press = vi.fn()
    render(<StepButton action='address' total='310' onPress={press} />)
    const button = screen.getByRole('button')
    expect(button.textContent).toContain(translate('orderStepAddress'))
    expect(button.textContent).not.toContain('310')
    // Nothing says a press sends it: it does not
    expect(screen.queryByText(translate('orderSendNote'))).toBeNull()
    await userEvent.click(button)
    expect(press).toHaveBeenCalledOnce()
  })

  it('asks to sign in where the order needs an account', () => {
    render(<StepButton action='signIn' total='310' onPress={() => {}} />)
    expect(screen.getByRole('button').textContent).toContain(translate('orderStepSignIn'))
  })

  it('on the last page sends the order for what it comes to, and says a press sends it', () => {
    render(<StepButton action='send' total='310' onPress={() => {}} />)
    const button = screen.getByRole('button')
    expect(button.textContent).toContain(translate('orderStepSend'))
    expect(button.textContent).toContain('310')
    expect(screen.getByText(translate('orderSendNote'))).toBeTruthy()
  })

  it('paid ahead, goes on to paying rather than saying it is sent', () => {
    render(<StepButton action='pay' total='310' onPress={() => {}} />)
    expect(screen.getByRole('button').textContent).toContain(translate('payAheadPlace'))
    expect(screen.queryByText(translate('orderSendNote'))).toBeNull()
  })

  it('held for a reason written on the page, it still takes the press that shows the reason', async () => {
    const press = vi.fn()
    render(<StepButton action='send' total='310' held onPress={press} />)
    const button = screen.getByRole('button')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    await userEvent.click(button)
    expect(press).toHaveBeenCalledOnce()
  })

  it('takes no press while the order is being sent, or the table is still to be confirmed', async () => {
    const press = vi.fn()
    const { rerender } = render(<StepButton action='busy' total='310' onPress={press} />)
    await userEvent.click(screen.getByRole('button'))
    rerender(<StepButton action='send' total='310' disabled onPress={press} />)
    await userEvent.click(screen.getByRole('button'))
    expect(press).not.toHaveBeenCalled()
  })
})
