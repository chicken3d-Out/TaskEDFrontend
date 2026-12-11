import { Component, Input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

// "Nothing here yet": an icon, a short title, one line of help, and an optional button (put it inside the tag).
//   <app-empty-state icon="ticket" title="No tasks yet" text="Create your first task to get started."> <a class="btn" ...>Create task</a> </app-empty-state>
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="es" [class.compact]="compact">
      <span class="ic"><app-icon [name]="icon" [size]="compact ? 22 : 28"></app-icon></span>
      <strong>{{ title }}</strong>
      @if (text) { <p>{{ text }}</p> }
      <div class="act"><ng-content></ng-content></div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .es { display: flex; flex-direction: column; align-items: center; text-align: center; gap: .4rem; padding: 2rem 1rem; color: var(--text); }
    .es.compact { padding: 1rem .75rem; }
    .ic { width: 56px; height: 56px; border-radius: 50%; background: var(--primary-soft); color: var(--primary-strong); display: inline-flex; align-items: center; justify-content: center; margin-bottom: .2rem; }
    .compact .ic { width: 44px; height: 44px; }
    strong { font-size: 1rem; }
    p { margin: 0; color: var(--muted); font-size: .9rem; max-width: 34ch; }
    .act:empty { display: none; } .act { margin-top: .6rem; display: flex; gap: .5rem; flex-wrap: wrap; justify-content: center; }
  `],
})
export class EmptyStateComponent {
  @Input() icon = 'inbox';
  @Input() title = 'Nothing here yet';
  @Input() text = '';
  @Input() compact = false;
}
