import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { environment } from '../../../environments/environment';
import { NotificationsService } from './notifications.service';

// Device push only exists in the native (Ionic/Capacitor) build - there's
// no equivalent for a plain browser tab, so every method here is a no-op
// on web. Call register() once after login; it's safe to call repeatedly
// (it just no-ops if already registered or not on a native platform).
@Injectable({ providedIn: 'root' })
export class PushNotificationsService {
  private registered = false;
  private listening = false;
  private lastError = '';
  private tokenPosted: Promise<void> = Promise.resolve();
  private tokenDone: () => void = () => undefined;

  constructor(private http: HttpClient, private notifs: NotificationsService) {}

  async register(force = false): Promise<void> {
    if (!Capacitor.isNativePlatform() || (this.registered && !force)) return;
    this.lastError = '';

    // Banners that pop up and make a sound need their own high-importance channel (Android 8+).
    // The server names this channel ('tasked') in every push it sends.
    try {
      await PushNotifications.createChannel({
        id: 'tasked',
        name: 'TaskEd notifications',
        description: 'Tasks, approvals, events and other updates',
        importance: 5,
        visibility: 1,
        vibration: true,
      });
    } catch { /* not supported on this Android version */ }

    const permission = await PushNotifications.checkPermissions();
    if (permission.receive !== 'granted') {
      const requested = await PushNotifications.requestPermissions();
      if (requested.receive !== 'granted') {
        this.lastError = 'blocked';
        return; // user declined - nothing more to do
      }
    }

    if (!this.listening) {
      this.listening = true;
      // 'registration' fires once the OS hands back an FCM device token;
      // 'registrationError' fires if that fails (e.g. Firebase isn't
      // configured for this app yet - see the Capacitor push setup docs).
      PushNotifications.addListener('registration', (token) => {
        this.http.post(`${environment.apiUrl}/users/me/push-token`, { token: token.value }).subscribe({
          next: () => this.tokenDone(),
          error: () => {
            this.lastError = 'token_not_saved';
            this.tokenDone();
          },
        });
      });
      PushNotifications.addListener('registrationError', (err) => {
        console.error('Push registration failed', err);
        this.lastError = 'registration_failed: ' + String((err as any)?.error ?? '').slice(0, 120);
        this.tokenDone();
      });

      // Tapping a banner opens the page it is about and marks it read.
      PushNotifications.addListener('pushNotificationActionPerformed', (a) => {
        const d: any = a.notification?.data ?? {};
        this.notifs.openFromPush(d.type ?? '', a.notification?.body ?? '', d.relatedEntityId || null);
      });
    }

    this.tokenPosted = new Promise<void>((res) => (this.tokenDone = res));
    await PushNotifications.register();
    this.registered = true;
  }

  // "Test notifications" in the user menu: re-registers this phone, sends one real notification
  // to the person, and explains in plain words what went wrong if no banner can arrive.
  async test(): Promise<string> {
    const native = Capacitor.isNativePlatform();
    if (native) {
      await this.register(true);
      if (this.lastError === 'blocked') {
        return 'Notifications are blocked for TaskEd on this phone. Open Settings > Apps > TaskEd > Notifications and turn them on, then test again.';
      }
      // give the phone a moment to hand back its token and save it on the server
      await Promise.race([this.tokenPosted, new Promise<void>((r) => setTimeout(r, 8000))]);
    }
    let r: { firebase: boolean; hasToken: boolean; sent: boolean; reason: string | null };
    try {
      r = await firstValueFrom(this.http.post<any>(`${environment.apiUrl}/users/me/test-push`, {}));
    } catch {
      return 'Could not reach the server. Check your internet connection.';
    }
    if (!r.firebase) return 'The server is not set up for push yet: FIREBASE_SERVICE_ACCOUNT_JSON in Render is missing or wrong. In-app notifications still work.';
    if (!native) return 'You are on the website. Phone banners only work in the Android app - open the app and test there. (The bell icon notification was created.)';
    if (!r.hasToken) {
      return this.lastError.startsWith('registration_failed')
        ? 'This phone could not register with Firebase (' + this.lastError + '). The google-services.json in the app is probably from the wrong Firebase app. Rebuild with the file for ph.gov.deped.leyte.tasked.'
        : 'The server has no push token for this phone yet. Sign out and sign in again, then test once more.';
    }
    if (!r.sent) {
      const why = r.reason ?? '';
      if (/not-registered|invalid-argument|invalid-registration/.test(why)) return 'This phone\'s push token is out of date. Sign out and sign in again, then test once more.';
      if (/mismatched|sender|third-party|auth-error|credential/.test(why)) return 'Firebase rejected the message: the google-services.json in the app and the key in Render are from different Firebase projects.';
      return 'Firebase did not accept the message (' + why + ').';
    }
    return 'Test sent. A banner should appear within a few seconds. If it only shows while the app is closed, that is normal. If nothing appears, check Settings > Apps > TaskEd > Notifications, and that battery saver is not blocking TaskEd.';
  }
}
