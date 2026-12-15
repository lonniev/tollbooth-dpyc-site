import { normalizePath } from '../site.ts';

/**
 * Settings the admin area knows how to edit. Add a row here, a panel in
 * AdminPage, and an API module. The shell, the session, and the nav follow
 * this list.
 */

export type AdminSetting = {
  id: string;
  label: string;
  path: string;
  summary: string;
};

export const ADMIN_SETTINGS: readonly AdminSetting[] = [
  {
    id: 'mail',
    label: 'Email aliases',
    path: '/admin/mail',
    summary: 'Local parts at tollbooth-dpyc.com and the address each one delivers to.',
  },
];

export function settingByPath(path: string): AdminSetting | undefined {
  const normalized = normalizePath(path);
  return ADMIN_SETTINGS.find((item) => item.path === normalized);
}

/** The setting this path edits. /admin itself opens the only setting. */
export function adminSettingFor(path: string): AdminSetting | undefined {
  const found = settingByPath(path);
  if (found) return found;
  if (normalizePath(path) === '/admin' && ADMIN_SETTINGS.length === 1) return ADMIN_SETTINGS[0];
  return undefined;
}
