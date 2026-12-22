import { Injectable, signal } from '@angular/core'

@Injectable({ providedIn: 'root' })
export class KeepaliveCounter {
  private readonly calls = signal(0)

  readonly count = this.calls.asReadonly()

  increase(): void {
    this.calls.update(calls => calls + 1)
  }
}
