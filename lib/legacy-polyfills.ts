// Polyfills and browser fallbacks for legacy mobile browsers (e.g., Android 6 / Chrome 44-55)
/* eslint-disable @typescript-eslint/no-explicit-any */
if (typeof window !== "undefined") {
  const win = window as any
  const strProto = String.prototype as any
  const arrProto = Array.prototype as any

  // 1. globalThis polyfill
  if (typeof win.globalThis === "undefined") {
    win.globalThis = window
  }

  // 2. Object.hasOwn polyfill
  if (typeof Object.hasOwn !== "function") {
    Object.hasOwn = function (object: unknown, property: PropertyKey): boolean {
      if (object === null || object === undefined) return false
      return Object.prototype.hasOwnProperty.call(object, property)
    }
  }

  // 3. String.prototype.replaceAll polyfill
  if (typeof strProto.replaceAll !== "function") {
    strProto.replaceAll = function (search: string | RegExp, replace: string) {
      if (search instanceof RegExp) {
        if (!search.global) {
          throw new TypeError("replaceAll must be called with a global RegExp")
        }
        return this.replace(search, replace)
      }
      return this.split(String(search)).join(String(replace))
    }
  }

  // 4. Array.prototype.flat polyfill
  if (typeof arrProto.flat !== "function") {
    arrProto.flat = function (depth = 1) {
      const flatten = (arr: any[], d: number): any[] => {
        return d > 0
          ? arr.reduce((acc: any[], val: any) => {
              return acc.concat(Array.isArray(val) ? flatten(val, d - 1) : val)
            }, [])
          : arr.slice()
      }
      return flatten(this, Math.floor(depth))
    }
  }

  // 5. Array.prototype.flatMap polyfill
  if (typeof arrProto.flatMap !== "function") {
    arrProto.flatMap = function (
      callback: (val: any, index: number, arr: any[]) => any,
      thisArg?: any
    ) {
      return this.map(callback, thisArg).flat(1)
    }
  }

  // 6. AbortController / AbortSignal minimal polyfill if absent
  if (typeof win.AbortController === "undefined") {
    class MockAbortSignal {
      aborted = false
      onabort: (() => void) | null = null
      addEventListener() {}
      removeEventListener() {}
      dispatchEvent() {
        return true
      }
    }
    class MockAbortController {
      signal = new MockAbortSignal()
      abort() {
        this.signal.aborted = true
        if (typeof this.signal.onabort === "function") {
          this.signal.onabort()
        }
      }
    }
    win.AbortController = MockAbortController
    win.AbortSignal = MockAbortSignal
  }

  // 7. Passive event listener feature-detect guard
  try {
    const opts = Object.defineProperty({}, "passive", {
      get() {
        return true
      },
    })
    window.addEventListener("testPassive", () => {}, opts)
    window.removeEventListener("testPassive", () => {}, opts)
  } catch {
    // Ignore on old browsers
  }
}

export {}
