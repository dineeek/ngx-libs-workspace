import { TestBed } from '@angular/core/testing'
import { LiveClock } from './live-clock'

const NOW = Date.UTC(2027, 2, 12, 13, 30)

beforeEach(() => {
  jest.useFakeTimers({ now: NOW })
})

afterEach(() => {
  TestBed.resetTestingModule()
  jest.useRealTimers()
})

describe('LiveClock', () => {
  it('wakes at the first full second after the change', () => {
    const renew = jest.fn()
    TestBed.inject(LiveClock).schedule(renew, NOW + 1_200)

    jest.advanceTimersByTime(1_999)
    expect(renew).not.toHaveBeenCalled()

    jest.advanceTimersByTime(1)
    expect(renew).toHaveBeenCalledTimes(1)
  })

  it('wakes at most once a second for a moment in the past', () => {
    const clock = TestBed.inject(LiveClock)
    const renew: jest.Mock = jest.fn(() => clock.schedule(renew, NOW - 1_000))
    clock.schedule(renew, NOW - 1_000)
    jest.advanceTimersByTime(5_000)

    expect(renew).toHaveBeenCalledTimes(5)
  })
})
