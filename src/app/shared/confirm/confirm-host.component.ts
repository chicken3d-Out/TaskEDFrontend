import { Component, ElementRef, HostListener, effect, inject, viewChild } from '@angular/core';
import { ConfirmService } from './confirm.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-confirm-host',
  standalone: true,
  imports: [IconComponent],
  template: `
    @if (cfm.state(); as s) {
      <div class="bd" (click)="cfm.answer(false)"></div>
      <div class="box" role="alertdialog" aria-modal="true" aria-labelledby="cfm-t" [attr.aria-describedby]="s.message ? 'cfm-m' : null">
        <span class="ic" [class.primary]="s.tone === 'primary'"><app-icon [name]="s.icon" [size]="24"></app-icon></span>
        <h3 id="cfm-t">{{ s.title }}</h3>
        @if (s.message) { <p id="cfm-m">{{ s.message }}</p> }
        <div class="acts">
          <button #cancelBtn type="button" class="btn ghost" (click)="cfm.answer(false)"><app-icon name="x" [size]="16"></app-icon> {{ s.cancelText }}</button>
          <button type="button" class="btn go" [class.danger]="s.tone === 'danger'" (click)="cfm.answer(true)"><app-icon [name]="s.tone === 'danger' && s.icon === 'trash' ? 'trash' : 'check'" [size]="16"></app-icon> {{ s.confirmText }}</button>
        </div>
      </div>
    }
  `,
  styles: [`
    .bd { position: fixed; inset: 0; background: var(--overlay); z-index: 2000; animation: fade .15s ease-out; }
    .box { position: fixed; z-index: 2001; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(400px, calc(100vw - 1.5rem)); background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 18px; padding: 1.4rem 1.2rem 1.1rem; box-shadow: var(--shadow); text-align: center; display: flex; flex-direction: column; align-items: center; gap: .5rem; animation: pop .16s ease-out; }
    .ic { width: 52px; height: 52px; border-radius: 50%; background: var(--err-bg); color: var(--err-fg); display: inline-flex; align-items: center; justify-content: center; }
    .ic.primary { background: var(--ok-bg); color: var(--ok-fg); }
    h3 { margin: .2rem 0 0; font-size: 1.08rem; line-height: 1.3; overflow-wrap: anywhere; }
    p { margin: 0; color: var(--muted); font-size: .9rem; overflow-wrap: anywhere; }
    .acts { display: flex; gap: .5rem; margin-top: .7rem; width: 100%; }
    .acts .btn { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: .35rem; min-height: 44px; }
    .acts .go.danger { background: #dc2626; border-color: #dc2626; color: #fff; }
    .acts .go.danger:hover { background: #b91c1c; }
    @keyframes fade { from { opacity: 0; } }
    @keyframes pop { from { opacity: 0; transform: translate(-50%, -46%) scale(.97); } }
    @media (prefers-reduced-motion: reduce) { .bd, .box { animation: none; } }
  `],
})
export class ConfirmHostComponent {
  cfm = inject(ConfirmService);
  private cancelBtn = viewChild<ElementRef<HTMLButtonElement>>('cancelBtn');
  constructor() {
    // the safe button (Cancel) has the keyboard focus when the dialog opens
    effect(() => { if (this.cfm.state()) setTimeout(() => this.cancelBtn()?.nativeElement.focus(), 0); });
  }
  @HostListener('document:keydown.escape') esc() { if (this.cfm.state()) this.cfm.answer(false); }
}
