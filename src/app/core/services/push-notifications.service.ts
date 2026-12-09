import { Injectable, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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

  constructor(private http: HttpClient, private notifs: NotificationsService, private zone: NgZone) {}

  async register(force = false): Promise<void> {
    if (!Capacitor.isNativePlatform() || (this.registered && !force)) return;
    this.lastError = '';

    // Banners that pop up and make a sound need their own high-importance channel (Android 8+).
    // The server names this channel ('tasked') in every push it sends.
    try {
      await PushNotifications.createChannel({
        id: 'tasked_dudun', // a channel's sound cannot be changed once made, so the "du-dun" one is a new channel
        name: 'TaskEd notifications',
        description: 'Tasks, approvals, events and other updates',
        importance: 5,
        visibility: 1,
        vibration: true,
        sound: 'dudun.wav',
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
        this.zone.run(() => this.notifs.openFromPush(d.type ?? '', a.notification?.body ?? '', d.relatedEntityId || null));
      });
    }

    this.tokenPosted = new Promise<void>((res) => (this.tokenDone = res));
    await PushNotifications.register();
    this.registered = true;
  }
}
