import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'danger' | 'primary';
  icon?: string;
}

export interface ConfirmState extends Required<Pick<ConfirmOptions, 'title' | 'confirmText' | 'cancelText' | 'tone' | 'icon'>> {
  message: string;
}

// One shared "Are you sure?" dialog for the whole app (replaces the plain browser popup).
//   if (!(await this.cfm.ask('Delete "Report"?'))) return;
// A plain sentence is split into a title (first sentence) and a note (the rest), and the
// wording, colour and icon follow what it says. Pass an options object for full control.
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  state = signal<ConfirmState | null>(null);
  private resolver: ((ok: boolean) => void) | null = null;

  ask(input: string | ConfirmOptions): Promise<boolean> {
    if (this.resolver) this.resolver(false); // a newer question replaces an unanswered one
    const s = typeof input === 'string' ? ConfirmService.fromText(input) : ConfirmService.fill(input);
    this.state.set(s);
    return new Promise<boolean>((resolve) => (this.resolver = resolve));
  }

  answer(ok: boolean) {
    const r = this.resolver;
    this.resolver = null;
    this.state.set(null);
    r?.(ok);
  }

  private static fill(o: ConfirmOptions): ConfirmState {
    const danger = (o.tone ?? 'danger') === 'danger';
    return {
      title: o.title,
      message: o.message ?? '',
      confirmText: o.confirmText ?? (danger ? 'Yes, continue' : 'Confirm'),
      cancelText: o.cancelText ?? 'Cancel',
      tone: o.tone ?? 'danger',
      icon: o.icon ?? (danger ? 'alert' : 'check'),
    };
  }

  private static fromText(text: string): ConfirmState {
    const t = text.trim();
    if (/^you have unsaved changes/i.test(t)) {
      return ConfirmService.fill({ title: 'Discard your changes?', message: 'Your unsaved changes will be lost.', confirmText: 'Discard', cancelText: 'Keep editing', icon: 'alert' });
    }
    if (/^could not delete it from your drive/i.test(t)) {
      return ConfirmService.fill({ title: 'Could not delete from Google Drive', message: t, confirmText: 'Remove anyway', icon: 'alert' });
    }
    // title = first sentence, note = everything after it
    const m = t.match(/^([\s\S]*?[?.!])(\s+[\s\S]*)?$/);
    const title = (m ? m[1] : t).replace(/\s+/g, ' ');
    const message = (m?.[2] ?? '').trim();
    const word = (title.match(/^[A-Za-z]+/)?.[0] ?? '').toLowerCase();
    const verbs: Record<string, [string, string]> = {
      delete: ['Yes, delete', 'trash'], remove: ['Yes, remove', 'trash'], clear: ['Yes, clear all', 'trash'],
      reject: ['Yes, reject', 'alert'], suspend: ['Yes, suspend', 'alert'], stop: ['Yes, stop', 'alert'],
    };
    const [confirmText, icon] = verbs[word] ?? ['Yes, continue', 'alert'];
    return ConfirmService.fill({ title, message, confirmText, icon });
  }
}
