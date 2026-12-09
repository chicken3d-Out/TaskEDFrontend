// Microsoft Teams meeting links (work / school, personal, government clouds).
export function isTeamsUrl(raw: string | null | undefined): boolean {
  try {
    const u = new URL(String(raw ?? '').trim());
    const h = u.hostname.toLowerCase();
    return u.protocol === 'https:' && (h === 'teams.microsoft.com' || h === 'teams.live.com' || h === 'gov.teams.microsoft.us' || h === 'dod.teams.microsoft.us' || h.endsWith('.teams.microsoft.us') || h === 'teams.microsoft.us');
  } catch {
    return false;
  }
}

// Opens the meeting in a new window. In the phone app, Capacitor hands an outside link to Android, which opens the
// Microsoft Teams app when it is installed (otherwise the browser). On the web, the browser asks "Open Microsoft
// Teams?" or lets the person continue in the browser.
export function openMeeting(ev: Event, url: string) {
  ev.preventDefault();
  window.open(url, '_blank', 'noopener');
}
