// Every page is loaded the first time it is opened, so the first screen downloads only what it needs.
import { Routes } from '@angular/router';
import {
  approvedGuard,
  adminOnlyGuard,
  needsRegistrationGuard,
  teacherOnlyGuard,
  forumGuard,
  schoolStaffGuard,
  myFilesGuard,
} from './core/guards/auth.guards';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent) },
  { path: 'privacy', loadComponent: () => import('./features/legal/legal.component').then((m) => m.LegalComponent), data: { kind: 'privacy' } },
  { path: 'terms', loadComponent: () => import('./features/legal/legal.component').then((m) => m.LegalComponent), data: { kind: 'terms' } },
  { path: 'auth/callback', loadComponent: () => import('./features/auth/auth-callback.component').then((m) => m.AuthCallbackComponent) },
  { path: 'drive-auth', loadComponent: () => import('./features/auth/drive-auth.component').then((m) => m.DriveAuthComponent) },
  { path: 'register', loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent), canActivate: [needsRegistrationGuard] },
  { path: 'pending', loadComponent: () => import('./features/auth/pending-approval.component').then((m) => m.PendingApprovalComponent) },
  {
    path: '',
    loadComponent: () => import('./shared/layout/shell.component').then((m) => m.ShellComponent),
    canActivate: [approvedGuard],
    children: [
      { path: 'dashboard', loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'tasks', loadComponent: () => import('./features/tickets/ticket-list.component').then((m) => m.TicketListComponent) },
      { path: 'tasks/new', loadComponent: () => import('./features/tickets/ticket-create.component').then((m) => m.TicketCreateComponent), canActivate: [teacherOnlyGuard] },
      { path: 'tasks/:id', loadComponent: () => import('./features/tickets/ticket-detail.component').then((m) => m.TicketDetailComponent) },
      // old links
      { path: 'tickets', redirectTo: 'tasks', pathMatch: 'full' },
      { path: 'tickets/new', redirectTo: 'tasks/new', pathMatch: 'full' },
      { path: 'tickets/:id', redirectTo: 'tasks/:id' },
      { path: 'users', loadComponent: () => import('./features/users/users.component').then((m) => m.UsersComponent), canActivate: [adminOnlyGuard] },
      { path: 'bug-reports', loadComponent: () => import('./features/bug-reports/bug-reports.component').then((m) => m.BugReportsComponent), canActivate: [adminOnlyGuard] },
      { path: 'approvals', redirectTo: 'users', pathMatch: 'full' },
      { path: 'calendar', loadComponent: () => import('./features/calendar/calendar.component').then((m) => m.CalendarComponent) },
      { path: 'announcements', redirectTo: 'calendar', pathMatch: 'full' },
      { path: 'forum', loadComponent: () => import('./features/forum/forum-list.component').then((m) => m.ForumListComponent), canActivate: [forumGuard] },
      { path: 'forum/:id', loadComponent: () => import('./features/forum/forum-question.component').then((m) => m.ForumQuestionComponent), canActivate: [forumGuard] },
      { path: 'school', loadComponent: () => import('./features/school/school.component').then((m) => m.SchoolComponent), canActivate: [schoolStaffGuard] },
      { path: 'my-files', loadComponent: () => import('./features/my-files/my-files.component').then((m) => m.MyFilesComponent), canActivate: [myFilesGuard] },
      { path: 'schools', loadComponent: () => import('./features/schools-admin/schools-admin.component').then((m) => m.SchoolsAdminComponent), canActivate: [adminOnlyGuard] },
      { path: 'schools/:id', loadComponent: () => import('./features/school/school.component').then((m) => m.SchoolComponent), canActivate: [adminOnlyGuard] },
      { path: 'document-types', loadComponent: () => import('./features/document-types/document-types.component').then((m) => m.DocumentTypesComponent), canActivate: [adminOnlyGuard] },
      { path: 'weather', loadComponent: () => import('./features/weather/weather.component').then((m) => m.WeatherComponent) },
      { path: 'profile', loadComponent: () => import('./features/profile/profile.component').then((m) => m.ProfileComponent) },
      { path: 'chat', loadComponent: () => import('./features/chatbot/chatbot.component').then((m) => m.ChatbotComponent) },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
