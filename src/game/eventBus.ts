type Callback = (...args: unknown[]) => void

class EventBus {
  private listeners: Record<string, Callback[]> = {}

  on(event: string, cb: Callback) {
    ;(this.listeners[event] ??= []).push(cb)
    return () => this.off(event, cb)
  }

  off(event: string, cb: Callback) {
    const list = this.listeners[event]
    if (list) this.listeners[event] = list.filter(c => c !== cb)
  }

  emit(event: string, ...args: unknown[]) {
    this.listeners[event]?.forEach(cb => cb(...args))
  }
}

export const eventBus = new EventBus()
