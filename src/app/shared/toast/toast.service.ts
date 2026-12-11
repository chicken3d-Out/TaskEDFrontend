import { Injectable, signal } from '@angular/core';

export interface Toast { id: number; type: 'success' | 'error' | 'info'; text: string }

// Short messages that fade away on their own ("Saved", "Copied", "Notifications cleared").
@Injectable({ providedIn: 'root' })
export class ToastService {
  toasts = signal<Toast[]>([]);
  private n = 0;

  success(text: string, ms = 3200) { this.push('success', text, ms); }
  error(text: string, ms = 5000) { this.push('error', text, ms); }
  info(text: string, ms = 3500) { this.push('info', text, ms); }

  dismiss(id: number) { this.toasts.update((l) => l.filter((t) => t.id !== id)); }

  private push(type: Toast['type'], text: string, ms: number) {
    const id = ++this.n;
    this.toasts.update((l) => [...l.slice(-3), { id, type, text }]); // at most 4 on screen
    setTimeout(() => this.dismiss(id), ms);
  }
}
