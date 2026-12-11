import { Component, Input } from '@angular/core';

// Grey placeholder shapes that shimmer while a page loads, so the page does not jump when the data arrives.
//   <app-skeleton shape="list" [rows]="4" />   rows with a round picture and two lines (default)
//   <app-skeleton shape="cards" [rows]="3" />  a row of boxes (dashboard numbers)
//   <app-skeleton shape="lines" [rows]="5" />  paragraph text
@Component({
  selector: 'app-skeleton',
  standalone: true,
  template: `
    <div class="sk" [class]="'sk ' + shape" role="status" aria-busy="true" aria-live="polite">
      <span class="sr">Loading…</span>
      @for (r of rowArr; track $index) {
        @switch (shape) {
          @case ('cards') { <div class="card"><i class="b w40"></i><i class="b w70 big"></i></div> }
          @case ('lines') { <i class="b" [style.width.%]="$last ? 55 : 100 - ($index % 3) * 8"></i> }
          @default {
            <div class="row"><i class="b round"></i><div class="col"><i class="b w60"></i><i class="b w90 small"></i></div><i class="b pill"></i></div>
          }
        }
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
    .sk { display: flex; flex-direction: column; gap: .75rem; padding: .25rem 0; }
    .sk.cards { flex-direction: row; flex-wrap: wrap; }
    .card { flex: 1 1 150px; border: 1px solid var(--border); border-radius: 14px; padding: .9rem; display: flex; flex-direction: column; gap: .6rem; background: var(--surface); }
    .row { display: flex; align-items: center; gap: .75rem; padding: .7rem .8rem; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); }
    .col { flex: 1; display: flex; flex-direction: column; gap: .5rem; min-width: 0; }
    .b { display: block; height: .8rem; border-radius: 8px; background: linear-gradient(90deg, var(--border) 25%, var(--surface-2) 50%, var(--border) 75%); background-size: 200% 100%; animation: shimmer 1.3s ease-in-out infinite; }
    .b.big { height: 1.6rem; } .b.small { height: .65rem; }
    .b.round { width: 40px; height: 40px; border-radius: 50%; flex: none; }
    .b.pill { width: 64px; height: 1.4rem; border-radius: 999px; flex: none; }
    .w40 { width: 40%; } .w60 { width: 60%; } .w70 { width: 70%; } .w90 { width: 90%; }
    @keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
    @media (prefers-reduced-motion: reduce) { .b { animation: none; } }
  `],
})
export class SkeletonComponent {
  @Input() shape: 'list' | 'cards' | 'lines' = 'list';
  @Input() set rows(n: number) { this.rowArr = Array.from({ length: Math.max(1, n) }); }
  rowArr: unknown[] = Array.from({ length: 3 });
}
