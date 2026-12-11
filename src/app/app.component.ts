import { PdsEditorComponent } from './shared/pds/pds-editor.component';
import { PdsPreviewComponent } from './shared/pds/pds-preview.component';
import { SrEditorComponent } from './shared/service-record/sr-editor.component';
import { TaAttPreviewComponent } from './shared/travel-authority/ta-att-preview.component';
import { TaSignComponent } from './shared/travel-authority/ta-sign.component';
import { TaEditorComponent } from './shared/travel-authority/ta-editor.component';
import { SalnEditorComponent } from './shared/saln/saln-editor.component';
import { DriveUploadService } from './core/services/drive-upload.service';
import { Component, NgZone, OnDestroy, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmHostComponent } from './shared/confirm/confirm-host.component';
import { ToastHostComponent } from './shared/toast/toast-host.component';
import { LegalModalComponent } from './shared/legal/legal-modal.component';
import { BugReportDialogComponent } from './shared/bug-report/bug-report-dialog.component';
import { FilePreviewComponent } from './shared/file-preview/file-preview.component';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ConfirmHostComponent, ToastHostComponent, BugReportDialogComponent, LegalModalComponent, FilePreviewComponent, PdsEditorComponent, PdsPreviewComponent, SalnEditorComponent, SrEditorComponent, TaEditorComponent, TaSignComponent, TaAttPreviewComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit, OnDestroy {
  constructor(public auth: AuthService, private drive: DriveUploadService, private zone: NgZone) {}
  slow = signal(false);
  private slowTimer?: ReturnType<typeof setTimeout>;
  ngOnDestroy() { clearTimeout(this.slowTimer); }

  ngOnInit() {
    // Fires once at bootstrap; route guards await auth.loading() so nothing
    // navigates until this resolves.
    // If the server is asleep (free hosting) tell the person instead of showing a blank page.
    this.slowTimer = setTimeout(() => this.slow.set(true), 3000);
    this.auth.loadCurrentUser();
    if (Capacitor.isNativePlatform()) {
      App.addListener('appUrlOpen', (event) => {
        // Phone callbacks arrive outside Angular. Run them inside it, otherwise the screen opened by the
        // first sign-in is built outside Angular and its buttons (bell, profile menu) do nothing until the app restarts.
        this.zone.run(() => {
          // A Google Drive / Gmail permission coming back from the browser is not a login.
          if (this.drive.receiveFromBrowser(event.url)) return;
          this.auth.handleDeepLink(event.url);
        });
      });
    }
  }
}
