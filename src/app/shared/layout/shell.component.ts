import { ConfirmService } from '../confirm/confirm.service';
import { ToastService } from '../toast/toast.service';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { Component, HostListener, OnInit, effect, inject, signal, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { LeaveService } from '../../core/services/leave.service';
import { TravelAuthorityService } from '../../core/services/travel-authority.service';
import { AuthService } from '../../core/services/auth.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { LegalService } from '../legal/legal.service';
import { PresenceService } from '../../core/services/presence.service';
import { ThemeService } from '../../core/services/theme.service';
import { BugReportsService } from '../../core/services/bug-reports.service';
import { PushNotificationsService } from '../../core/services/push-notifications.service';
import { Role, roleLabel } from '../../core/models/user.model';
import { IconComponent } from '../icon/icon.component';
import { AvatarComponent } from '../avatar/avatar.component';

const SIDEBAR_KEY = 'tasked_sidebar_open';
const DESKTOP_MIN = 900;

interface NavItem {
  label: string;
  icon: string;
  link: string;
  show: boolean;
}

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [EmptyStateComponent, CommonModule, RouterLink, RouterLinkActive, RouterOutlet, IconComponent, AvatarComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnInit {
  Role = Role;
  roleLabel = roleLabel;
  showNotifications = false;
  showUserMenu = false;
  showActive = false;
  private cfm = inject(ConfirmService);
  private toast = inject(ToastService);
  async clearNotifications() {
    const n = this.notifications.notifications().length;
    this.showNotifications = false;
    const ok = await this.cfm.ask({
      title: 'Clear all notifications?',
      message: `This removes all ${n} notification${n === 1 ? '' : 's'} from your list. This cannot be undone.`,
      confirmText: 'Yes, clear all',
      icon: 'trash',
    });
    if (!ok) return;
    this.notifications.clearAll();
    this.toast.success('Notifications cleared');
  }
  sidebarOpen = signal(true);
  filesOpen = signal(true);
  private ta = inject(TravelAuthorityService);
  private leaveApi = inject(LeaveService);
  theme = inject(ThemeService);
  bugs = inject(BugReportsService);
  openBugs = signal(0); // bug reports nobody has resolved yet (Administrator)
  pendingCount = signal(0); // Travel Authorities waiting for this person's signature
  // which My files section is showing (?tab=working|travel|storage)
  get filesTab(): string { const u = this.router.parseUrl(this.router.url); return u.root.children['primary']?.segments[0]?.path === 'my-files' ? (u.queryParams['tab'] ?? 'working') : ''; }
  // a School account only has File Storage under My files
  get filesHome() { return this.role === Role.SCHOOL ? 'storage' : 'working'; }
  get filesChildren() {
    const r = this.role;
    return [
      { label: 'Working Directory', tab: 'working', show: r !== Role.SCHOOL },
      { label: 'Travel Authority', tab: 'travel', show: r !== Role.SCHOOL },
      { label: 'Service Credits', tab: 'credits', show: r === Role.DISTRICT_SUPERVISOR || r === Role.TEACHER || r === Role.DS_SECRETARY || r === Role.NON_TEACHING || r === Role.SCHOOL_HEAD || r === Role.ADMIN_OFFICER || r === Role.PUBLISHER },
      { label: 'Pending for Signature', tab: 'pending', show: r === Role.SCHOOL_HEAD || r === Role.DISTRICT_SUPERVISOR || r === Role.DS_SECRETARY || r === Role.TEACHER },
      { label: 'TA Number', tab: 'number', show: r === Role.DS_SECRETARY },
      { label: 'File Storage', tab: 'storage' },
    ].filter((c) => c.show !== false);
  }

  constructor(
    public auth: AuthService,
    public notifications: NotificationsService,
    public presence: PresenceService,
    public legal: LegalService,
    private pushNotifications: PushNotificationsService,
    private router: Router,
  ) {
    // On phones the panel is an overlay: close it after navigating.
    effect(() => { this.ta.version(); untracked(() => this.loadPending()); });
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        this.showNotifications = false;
        this.showUserMenu = false;
        this.showActive = false;
        if (!this.isDesktop()) this.sidebarOpen.set(false);
      });
  }

  private loadPending() {
    const r = this.role;
    if (r !== Role.SCHOOL_HEAD && r !== Role.DISTRICT_SUPERVISOR && r !== Role.DS_SECRETARY && r !== Role.TEACHER) { this.pendingCount.set(0); return; }
    // Travel Authorities and leave (Form 6) waiting for this person's signature
    const ta = firstValueFrom(this.ta.inbox()).then((rows) => rows.filter((x) => !!x.myTurn).length).catch(() => 0);
    const lv = firstValueFrom(this.leaveApi.list()).then((rows) => rows.filter((x) => !!x.myTurn).length).catch(() => 0);
    Promise.all([ta, lv]).then(([a, b]) => this.pendingCount.set(a + b));
  }

  ngOnInit() {
    const user = this.auth.currentUser();
    if (user) {
      this.notifications.loadAndConnect(user.id).then(() => this.presence.start());
      // No-ops on web; on the native build this registers the device for push.
      this.pushNotifications.register();
    }
    this.sidebarOpen.set(this.initialSidebarState());
    if (this.role === Role.ADMINISTRATOR) firstValueFrom(this.bugs.openCount()).then((c) => this.openBugs.set(c.count)).catch(() => {});
  }

  private isDesktop(): boolean {
    return typeof window !== 'undefined' && window.innerWidth >= DESKTOP_MIN;
  }

  private initialSidebarState(): boolean {
    if (!this.isDesktop()) return false;
    try {
      const saved = localStorage.getItem(SIDEBAR_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  }

  toggleSidebar() {
    const next = !this.sidebarOpen();
    this.sidebarOpen.set(next);
    if (this.isDesktop()) {
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0');
      } catch {
        /* storage unavailable: fine */
      }
    }
  }

  closeSidebarOnMobile() {
    if (!this.isDesktop()) this.sidebarOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    this.showNotifications = false;
    this.showUserMenu = false;
    this.showActive = false;
  }

  get role() {
    return this.auth.currentUser()?.role;
  }

  get navItems(): NavItem[] {
    const r = this.role;
    const hasTickets = r === Role.TEACHER || r === Role.ADMIN_OFFICER || r === Role.ADMINISTRATOR;
    return [
      { label: 'Dashboard', icon: 'dashboard', link: '/dashboard', show: true },
      { label: 'Tasks', icon: 'ticket', link: '/tasks', show: hasTickets },
      { label: 'New Task', icon: 'plus', link: '/tasks/new', show: r === Role.TEACHER },
      { label: r === Role.ADMIN_OFFICER ? 'My Schools' : 'My School', icon: 'school', link: '/school', show: r === Role.SCHOOL || r === Role.SCHOOL_HEAD || r === Role.ADMIN_OFFICER },
      { label: 'My files', icon: 'folder', link: '/my-files', show: r === Role.TEACHER || r === Role.SCHOOL_HEAD || r === Role.ADMIN_OFFICER || r === Role.PUBLISHER || r === Role.DISTRICT_SUPERVISOR || r === Role.DS_SECRETARY || r === Role.NON_TEACHING || r === Role.SCHOOL },
      { label: 'Users', icon: 'users', link: '/users', show: r === Role.ADMINISTRATOR },
      { label: 'Schools', icon: 'school', link: '/schools', show: r === Role.ADMINISTRATOR },
      { label: 'School documents', icon: 'folder', link: '/document-types', show: r === Role.ADMINISTRATOR },
      { label: 'Bug reports', icon: 'bug', link: '/bug-reports', show: r === Role.ADMINISTRATOR },
      { label: 'Calendar & Announcements', icon: 'calendar', link: '/calendar', show: true },
      { label: 'Forum', icon: 'forum', link: '/forum', show: r === Role.ADMIN_OFFICER || r === Role.ADMINISTRATOR },
      { label: 'Weather', icon: 'weather', link: '/weather', show: true },
      { label: 'TaskEd AI Assistant', icon: 'bot', link: '/chat', show: true },
    ].filter((i) => i.show);
  }
}
