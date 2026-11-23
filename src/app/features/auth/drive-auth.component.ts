import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

declare const google: any;

const APP_LINK = 'ph.gov.deped.leyte.tasked://auth';
const SCOPES: Record<string, string> = {
  drive: 'https://www.googleapis.com/auth/drive.file',
  gmail: 'https://www.googleapis.com/auth/gmail.send',
};

// Opened in the phone's real browser by the Android app. Google refuses to show its permission
// window inside an app's built-in browser, so the app sends the person here instead. The token is
// obtained in this browser tab and handed straight back to the app through its deep link. It is
// never sent to or stored on the TaskEd server.
@Component({
  selector: 'app-drive-auth',
  standalone: true,
  template: `
    <div class="wrap">
      <div class="card">
        <h1>{{ kind === 'gmail' ? 'Send email from your DepEd mailbox' : 'Use your Google Drive' }}</h1>
        <p>
          {{
            kind === 'gmail'
              ? 'TaskEd needs your permission to send this one email from your own DepEd mailbox.'
              : 'TaskEd needs your permission to open and save your files in your own Google Drive. It can only see files that TaskEd created.'
          }}
        </p>
        @if (state === 'ready') {
          <button class="go" type="button" (click)="go()">Continue with Google</button>
        }
        @if (state === 'working') {
          <p class="muted">Waiting for Google…</p>
        }
        @if (state === 'done') {
          <p class="ok">Permission given. Returning to TaskEd…</p>
          <a class="go" [href]="link">Return to TaskEd</a>
        }
        @if (state === 'error') {
          <p class="err">{{ error }}</p>
          <a class="go" [href]="link">Back to TaskEd</a>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1.25rem; background: #f3f5f7; font-family: system-ui, sans-serif; }
      .card { width: 100%; max-width: 420px; background: #fff; color: #14202b; border-radius: 16px; padding: 1.6rem 1.4rem; box-shadow: 0 6px 24px rgba(20, 32, 43, 0.1); text-align: center; }
      h1 { font-size: 1.15rem; margin: 0 0 0.6rem; }
      p { line-height: 1.5; margin: 0 0 1rem; font-size: 0.95rem; }
      .muted { color: #5b6b79; }
      .ok { color: #17663a; }
      .err { color: #a3261d; }
      .go { display: inline-block; border: 0; cursor: pointer; padding: 0.8rem 1.4rem; border-radius: 10px; background: #1b4f9c; color: #fff; font-size: 1rem; text-decoration: none; }
    `,
  ],
})
export class DriveAuthComponent implements OnInit {
  kind: 'drive' | 'gmail' = 'drive';
  state: 'loading' | 'ready' | 'working' | 'done' | 'error' = 'loading';
  error = '';
  link = APP_LINK;
  private client = '';
  private hint = '';

  constructor(private route: ActivatedRoute) {}

  ngOnInit() {
    const q = this.route.snapshot.queryParamMap;
    this.kind = q.get('kind') === 'gmail' ? 'gmail' : 'drive';
    this.client = q.get('client') ?? '';
    this.hint = q.get('hint') ?? '';
    if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(this.client)) {
      this.fail('This link is not valid. Please go back to the app and try again.');
      return;
    }
    if (typeof google !== 'undefined' && google?.accounts?.oauth2) {
      this.state = 'ready';
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (this.state = 'ready');
    s.onerror = () => this.fail('Could not reach Google. Check your internet connection and try again.');
    document.head.appendChild(s);
  }

  private fail(msg: string, code = 'failed') {
    this.error = msg;
    this.link = `${APP_LINK}?driveError=${encodeURIComponent(code)}&kind=${this.kind}`;
    this.state = 'error';
  }

  go() {
    this.state = 'working';
    const client = google.accounts.oauth2.initTokenClient({
      client_id: this.client,
      scope: SCOPES[this.kind],
      hint: this.hint || undefined,
      callback: (r: any) => {
        if (r?.error || !r?.access_token) {
          this.fail(
            r?.error === 'access_denied' ? 'Permission was not given.' : 'Could not get permission from Google.',
            r?.error === 'access_denied' ? 'access_denied' : 'failed',
          );
          return;
        }
        this.link = `${APP_LINK}?driveToken=${encodeURIComponent(r.access_token)}&kind=${this.kind}&expires=${Number(r.expires_in ?? 3000)}`;
        this.state = 'done';
        window.location.href = this.link;
      },
      error_callback: () => this.fail('The Google window was closed before permission was given.', 'closed'),
    });
    client.requestAccessToken({ prompt: '' });
  }
}
