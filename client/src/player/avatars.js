export const AVATAR_KEY = 'eduverse-avatar';
export const AVATARS = [
  { id: 'minh', name: 'Minh', gender: 'male' },
  { id: 'male', name: 'Du khách nam', gender: 'male' },
  { id: 'female', name: 'Du khách nữ', gender: 'female' },
];

export function readAvatar(browser = globalThis.window) {
  const param = new URLSearchParams(browser?.location.search).get('avatar');
  const id = param === 'nu' ? 'female' : param === 'nam' ? 'male' : param;
  const explicit = AVATARS.find(a => a.id === id);
  if (explicit) return explicit;
  try {
    const saved = JSON.parse(browser.localStorage.getItem(AVATAR_KEY));
    return AVATARS.find(a => a.id === saved?.id) ??
      AVATARS.find(a => a.id === saved?.gender) ?? AVATARS[0];
  } catch {
    return AVATARS[0];
  }
}
