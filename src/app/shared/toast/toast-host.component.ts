import { Component, inject } from '@angular/core';
import { ToastService } from './toast.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-toast-host',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="stack" aria-live="polite" aria-atomic="false">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class]="t.type" [attr.role]="t.type === 'error' ? 'alert' : 'status'">
          <app-icon [name]="t.type === 'success' ? 'check' : t.type === 'error' ? 'alert' : 'bell'" [size]="18"></app-icon>
          <span class="txt">{{ t.text }}</span>
          <button type="button" class="x" aria-label="Dismiss" (click)="toasts.dismiss(t.id)"><app-icon name="x" [size]="14"></app-icon></button>
        </div>
      }
    </div>
  `,
  styles: [`
    .stack { position: fixed; z-index: 2100; left: 50%; transform: translateX(-50%); bottom: calc(1rem + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: .5rem; width: min(420px, calc(100vw - 1.5rem)); pointer-events: none; }
    .toast { pointer-events: auto; display: flex; align-items: center; gap: .6rem; padding: .7rem .8rem; border-radius: 12px; background: var(--surface); color: var(--text); border: 1px solid var(--border); border-left-width: 4px; box-shadow: var(--shadow); font-size: .9rem; animation: up .2s ease-out; }
    .toast.success { border-left-color: var(--primary); } .toast.success app-icon { color: var(--primary); }
    .toast.error { border-left-color: var(--danger); } .toast.error app-icon { color: var(--danger); }
    .toast.info { border-left-color: var(--accent); } .toast.info app-icon { color: var(--accent); }
    .txt { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .x { border: 0; background: transparent; color: var(--muted); padding: .35rem; border-radius: 8px; min-width: 30px; min-height: 30px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
    @keyframes up { from { opacity: 0; transform: translateY(8px); } }
    @media (prefers-reduced-motion: reduce) { .toast { animation: none; } }
  `],
})
export class ToastHostComponent { toasts = inject(ToastService); }
