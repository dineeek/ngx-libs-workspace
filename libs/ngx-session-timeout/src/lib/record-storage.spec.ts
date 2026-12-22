import { RecordStorage } from './record-storage'
import { resolveSettings } from './session-timeout.config'

const error = new Error('offline')
const request = jest.fn()
let storage: RecordStorage

const setup = () => {
  storage = new RecordStorage(window, resolveSettings({ idle: 100 }))
}

beforeEach(() => jest.useFakeTimers())

afterEach(() => {
  storage.release()
  Reflect.deleteProperty(navigator, 'locks')
  jest.useRealTimers()
})

describe('runInOneTab', () => {
  it.each(['with', 'without'])(
    'passes an error on and runs the next task, %s browser locks',
    async kind => {
      if (kind === 'with') {
        request.mockImplementation((_, __, callback) => callback({}))
        Object.defineProperty(navigator, 'locks', {
          configurable: true,
          value: { request }
        })
      }

      setup()
      const failing = jest.fn(() => Promise.reject(error))
      const next = jest.fn(async () => undefined)

      await expect(storage.runInOneTab(failing)).rejects.toBe(error)

      storage.runInOneTab(next)
      await jest.advanceTimersByTimeAsync(1000)

      expect(failing).toHaveBeenCalledTimes(1)
      expect(next).toHaveBeenCalledTimes(1)
      expect(jest.getTimerCount()).toBe(0)
    }
  )
})
