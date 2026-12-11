import { ConfirmService } from '../../shared/confirm/confirm.service';
import { ServiceCreditsComponent } from '../../features/my-files/service-credits.component';
import { TaLogComponent } from '../../features/my-files/ta-log.component';
import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { HrProfileService, TeacherFilesView } from '../../core/services/hr-profile.service';
import { DriveUploadService, MAX_UPLOAD_BYTES } from '../../core/services/drive-upload.service';
import { AuthService } from '../../core/services/auth.service';
import { PdsEditorService } from '../pds/pds-editor.service';
import { SrEditorService } from '../service-record/sr-editor.service';
import { SalnEditorService } from '../saln/saln-editor.service';
import { PdsPreviewService } from '../pds/pds-preview.service';
import { FilePreviewService } from '../file-preview/file-preview.service';
import { downloadDriveFile } from '../pds/pds-download';
import { HrProfileFormComponent } from '../hr-profile-form/hr-profile-form.component';

// The Administrative Officer's workspace for one teacher: employment details,
// and the AO's own copy of the teacher's documents (saved in the AO's Drive).
import { LoadingComponent } from '../loading/loading.component';

@Component({
  selector: 'app-teacher-manager',
  standalone: true,
  imports: [LoadingComponent, CommonModule, FormsModule, DatePipe, HrProfileFormComponent, TaLogComponent, ServiceCreditsComponent],
  template: `
    <div class="backdrop" (click)="close.emit()"></div>
    <div class="panel" role="dialog" aria-modal="true">
      <header>
        <div><h2>{{ teacherName || displayName }}</h2><small>{{ schoolName }}</small></div>
        <button class="btn secondary" type="button" (click)="close.emit()">Close</button>
      </header>
      <div class="tabs">
        @if (!creditsOnly) {
          <button type="button" [class.on]="tab === 'profile'" (click)="tab = 'profile'">Employment details</button>
          <button type="button" [class.on]="tab === 'files'" (click)="tab = 'files'">Documents</button>
          <button type="button" [class.on]="tab === 'travel'" (click)="tab = 'travel'">Travel Authority</button>
        }
        <button type="button" [class.on]="tab === 'credits'" (click)="tab = 'credits'">Service Credits</button>
      </div>

      @if (tab === 'profile') {
        <app-hr-profile-form [userId]="teacherId" />
      } @else if (tab === 'travel') {
        <p class="muted">Apply a Travel Authority for {{ teacherName }}. It is saved in <strong>your Google Drive</strong>; {{ teacherName }} is asked to sign first, then it goes to the recommending and approving authorities.</p>
        <app-ta-log [teacher]="teacherInfo" />
      } @else if (tab === 'credits') {
        <app-service-credits [personId]="teacherId" [person]="teacherInfo" [noLeave]="false" />
      } @else {
        <p class="muted">
          Your own copy, saved in <strong>your Google Drive</strong> under <em>TaskEd Files › {{ folderTeachers }} › {{ teacherName }}</em>.
          This is separate from the teacher's own My files.
        </p>
        @if (busy) { <div class="bar"><div class="fill" [style.width.%]="progress"></div></div> }
        @if (msg) { <p class="muted">@if (busy) { <span class="spin"></span> } {{ msg }}</p> }
        @if (!view) { <app-loading [compact]="true" label="Loading the files…" /> }
        @if (error) { <p class="error">{{ error }}</p> }
        @if (view) {
          @for (s of sections; track s) {
            <div class="sechead">
              <h3>{{ s }}</h3>
              @if (s === 'PDS') {
                <label class="btn pick" [class.disabled]="busy">Upload PDS<input type="file" accept=".xlsx" hidden (change)="openLocalPds($event)" /></label>
              } @else if (s === 'Service Record') {
                <label class="btn pick" [class.disabled]="busy">Upload Service Record<input type="file" accept=".xlsx" hidden (change)="openLocalSr($event)" /></label>
              } @else if (s === 'SALN') {
                <label class="btn pick" [class.disabled]="busy">Upload SALN<input type="file" accept=".docx" hidden (change)="openLocalSaln($event)" /></label>
              } @else {
                <label class="btn pick" [class.disabled]="busy">Upload {{ s }}<input type="file" hidden (change)="uploadDirect($event, s)" /></label>
              }
            </div>
            @for (f of filesOf(s); track f.id) {
              <div class="frow">
                <div><strong>{{ f.label }}</strong><small>Added {{ f.createdAt | date: 'MMM d, y' }}</small></div>
                <div class="acts">
                  @if (s === 'PDS') {
                    <button class="btn secondary" type="button" (click)="editPds(f, true)">Preview</button>
                    <button class="btn" type="button" (click)="editPds(f)">Edit</button>
                  }
                  @else if (s === 'Service Record') {
                    <button class="btn secondary" type="button" (click)="editSr(f, true)">Preview</button>
                    <button class="btn" type="button" (click)="editSr(f)">Edit</button>
                  }
                  @else if (s === 'SALN') {
                    <button class="btn secondary" type="button" (click)="editSaln(f, true)">Preview</button>
                    <button class="btn" type="button" (click)="editSaln(f)">Edit</button>
                  }
                  @else { <button class="btn secondary" type="button" (click)="preview.open(f.link, f.label)">Preview</button> }
                  <button class="btn secondary" type="button" (click)="download(f, s)" [disabled]="busy">Download</button>
                  <button class="btn danger" type="button" (click)="remove(f.id, f.label, f.link)">Remove</button>
                </div>
              </div>
            } @empty { <p class="muted">No files yet.</p> }
          }
        }
      }
    </div>
  `,
  styles: [`
    :host { position: fixed; inset: 0; z-index: 1000; display: block; }
    .backdrop { position: absolute; inset: 0; background: rgba(0,0,0,.45); }
    .panel { position: absolute; top: 0; right: 0; bottom: 0; width: min(760px, 100%); background: var(--surface); overflow-y: auto; padding: 1.2rem; box-shadow: -8px 0 30px rgba(0,0,0,.2); }
    header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; }
    header h2 { margin: 0; } header small { color: var(--muted); }
    .tabs { display: flex; gap: .4rem; margin: 1rem 0; }
    .tabs button { border: 1px solid var(--border); background: var(--surface); border-radius: 999px; padding: .4rem .9rem; font: inherit; cursor: pointer; }
    .tabs button.on { background: #15803d; color: #fff; border-color: #15803d; }
    .sechead { display: flex; justify-content: space-between; align-items: center; gap: .6rem; margin-top: 1rem; }
    .sechead h3 { margin: 0; }
    .pick { cursor: pointer; } .pick.disabled { opacity: .5; pointer-events: none; }
    .up { display: flex; flex-wrap: wrap; gap: .5rem; margin: .6rem 0; }
    .up input[type=text], .up input:not([type]) { flex: 1; min-width: 160px; }
    .up select, .up input { padding: .5rem .6rem; border: 1px solid var(--border-strong); border-radius: 8px; font: inherit; }
    .bar { height: 6px; background: var(--border); border-radius: 6px; overflow: hidden; } .fill { height: 100%; background: #15803d; }
    h3 { margin: 1rem 0 .3rem; font-size: .95rem; }
    .frow { display: flex; justify-content: space-between; align-items: center; gap: .6rem; flex-wrap: wrap; padding: .5rem 0; border-bottom: 1px solid #f1f5f9; }
    .frow small { display: block; color: var(--muted); } .acts { display: flex; gap: .4rem; }
    .muted { color: var(--muted); font-size: .85rem; } .error { color: var(--err-fg); }
  `],
})
export class TeacherManagerComponent implements OnInit {
  private cfm = inject(ConfirmService);
  private api = inject(HrProfileService);
  private drive = inject(DriveUploadService);
  private auth = inject(AuthService);
  preview = inject(FilePreviewService);
  pds = inject(PdsEditorService);
  private previewSvc = inject(PdsPreviewService);
  saln = inject(SalnEditorService);
  sr = inject(SrEditorService);

  @Input({ required: true }) teacherId!: string;
  // the School Head is kept under Non-Teaching: only the service credits are managed
  @Input() creditsOnly = false;
  @Input() displayName = '';
  @Output() close = new EventEmitter<void>();

  tab: 'profile' | 'files' | 'travel' | 'credits' = 'profile';
  private ti: { id: string; name: string; position: string; station: string } | null = null;
  get teacherInfo() {
    const name = (this.teacherName ?? '').toUpperCase();
    const station = this.schoolName ? `DepEd Leyte Division / ${this.schoolName} STA. FE District` : 'DepEd Leyte Division';
    if (!this.ti || this.ti.id !== this.teacherId || this.ti.name !== name || this.ti.station !== station) this.ti = { id: this.teacherId, name, position: '', station };
    return this.ti;
  }
  view: TeacherFilesView | null = null;
  sections = ['PDS', 'Service Record', 'Service Credit', 'SALN', 'Other'];
  section = 'PDS';
  label = '';
  file: File | null = null;
  busy = false;
  progress = 0;
  msg = '';
  error = '';

  get teacherName() { return this.view?.teacherName ?? ''; }
  get schoolName() { return this.view?.schoolName ?? ''; }
  get folderTeachers() { return `Teachers ${this.schoolName}`.trim(); }

  ngOnInit() { if (this.creditsOnly) { this.tab = 'credits'; return; } this.load(); }

  load() {
    this.api.teacherFiles(this.teacherId).subscribe({
      next: (v) => { this.view = v; this.sections = v.sections; },
      error: (e) => (this.error = e?.error?.message ?? 'Could not load documents.'),
    });
  }

  filesOf(s: string) { return (this.view?.files ?? []).filter((f) => f.section === s); }

  private async saveFile(file: File | Blob, name: string, section: string) {
    const token = await this.drive.accessToken(this.auth.currentUser()?.depedEmail);
    this.msg = 'Preparing folders…';
    const parent = await this.drive.ensurePath(token, [this.folderTeachers, this.teacherName || 'Teacher', section]);
    this.msg = 'Uploading…';
    const f = file instanceof File ? file : new File([file], name, { type: file.type });
    const up = await this.drive.upload(token, parent, f, (p) => (this.progress = p));
    await firstValueFrom(this.api.addTeacherFile(this.teacherId, section, name.replace(/\.[^.]+$/, ''), up.link));
    this.load();
  }

  async uploadDirect(ev: Event, section: string) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.busy) return;
    this.error = '';
    if (file.size > MAX_UPLOAD_BYTES) { this.error = 'That file is bigger than 25 MB.'; return; }
    this.busy = true; this.progress = 0; this.msg = 'Asking Google for permission…';
    try {
      await this.saveFile(file, file.name, section);
      this.msg = 'Saved to your Drive.';
    } catch (e: any) {
      this.msg = '';
      this.error = e?.error?.message ?? e?.message ?? 'Could not upload.';
    }
    this.busy = false;
  }

  // The PDS is read straight away so it can be corrected before it is saved.
  openLocalPds(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.pds.open({
      title: `${this.teacherName} – ${file.name}`,
      fileName: file.name,
      load: () => file.arrayBuffer(),
      save: { label: 'Save to my Drive', run: async (blob, name) => { await this.saveFile(blob, name, 'PDS'); return 'Saved to your Drive.'; } },
    });
  }

  async download(f: { link: string; label: string }, section: string) {
    this.error = '';
    try {
      const token = await this.drive.accessToken(this.auth.currentUser()?.depedEmail);
      await downloadDriveFile(this.drive, token, f.link, f.label, section === 'PDS' ? 'pds' : section === 'SALN' ? 'saln' : section === 'Service Record' ? 'sr' : false);
    } catch (e: any) {
      this.error = e?.message ?? 'Could not download.';
    }
  }

  openLocalSr(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.sr.open({
      title: `${this.teacherName} – ${file.name}`,
      fileName: file.name,
      load: () => file.arrayBuffer(),
      save: { label: 'Save to my Drive', run: async (blob, name) => { await this.saveFile(blob, name, 'Service Record'); return 'Saved to your Drive.'; } },
    });
  }

  editSr(f: { link: string; label: string }, readOnly = false) {
    const id = DriveUploadService.fileId(f.link);
    if (!id) { this.error = 'This entry has no Google Drive file to open.'; return; }
    const email = this.auth.currentUser()?.depedEmail;
    const load = async () => this.drive.download(await this.drive.accessToken(email), id);
    if (readOnly) {
      this.previewSvc.open({ title: `${this.teacherName} – ${f.label}`, load, download: () => this.download(f, 'Service Record') });
      return;
    }
    this.sr.open({
      title: `${this.teacherName} – ${f.label}`,
      fileName: `${f.label}.xlsx`,
      load,
      save: { label: 'Save to my Drive', run: async (blob) => { await this.drive.replaceContent(await this.drive.accessToken(email), id, blob); return 'Saved to your Google Drive.'; } },
    });
  }

  openLocalSaln(ev: Event) {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.saln.open({
      title: `${this.teacherName} – ${file.name}`,
      fileName: file.name,
      load: () => file.arrayBuffer(),
      save: { label: 'Save to my Drive', run: async (blob, name) => { await this.saveFile(blob, name, 'SALN'); return 'Saved to your Drive.'; } },
    });
  }

  editSaln(f: { link: string; label: string }, readOnly = false) {
    const id = DriveUploadService.fileId(f.link);
    if (!id) { this.error = 'This entry has no Google Drive file to open.'; return; }
    const email = this.auth.currentUser()?.depedEmail;
    const load = async () => this.drive.download(await this.drive.accessToken(email), id);
    if (readOnly) {
      this.previewSvc.open({ title: `${this.teacherName} – ${f.label}`, kind: 'saln', load, download: () => this.download(f, 'SALN') });
      return;
    }
    this.saln.open({
      title: `${this.teacherName} – ${f.label}`,
      fileName: `${f.label}.docx`,
      load,
      save: { label: 'Save to my Drive', run: async (blob) => { await this.drive.replaceContent(await this.drive.accessToken(email), id, blob); return 'Saved to your Google Drive.'; } },
    });
  }

  editPds(f: { link: string; label: string }, readOnly = false) {
    const id = DriveUploadService.fileId(f.link);
    if (!id) { this.error = 'This entry has no Google Drive file to open.'; return; }
    const email = this.auth.currentUser()?.depedEmail;
    if (readOnly) {
      this.previewSvc.open({
        title: `${this.teacherName} – ${f.label}`,
        load: async () => this.drive.download(await this.drive.accessToken(email), id),
        download: () => this.download(f as any, 'PDS'),
      });
      return;
    }
    this.pds.open({
      title: `${this.teacherName} – ${f.label}`,
      readOnly,
      fileName: `${f.label}.xlsx`,
      load: async () => this.drive.download(await this.drive.accessToken(email), id),
      save: { label: 'Save to my Drive', run: async (blob) => { await this.drive.replaceContent(await this.drive.accessToken(email), id, blob); return 'Saved to your Google Drive.'; } },
    });
  }

  async remove(id: string, label: string, link: string) {
    if (!(await this.cfm.ask(`Remove "${label}"? It is also moved to the Trash in your Google Drive (you can restore it there for 30 days).`))) return;
    this.error = '';
    try {
      const fid = DriveUploadService.fileId(link);
      if (fid) await this.drive.trash(await this.drive.accessToken(this.auth.currentUser()?.depedEmail), fid);
    } catch (e: any) {
      if (!(await this.cfm.ask(`Could not delete it from your Drive (${e?.message ?? 'error'}). Remove it from this list anyway?`))) return;
    }
    this.api.removeTeacherFile(id).subscribe({ next: () => this.load(), error: (e) => (this.error = e?.error?.message ?? 'Could not remove.') });
  }
}
