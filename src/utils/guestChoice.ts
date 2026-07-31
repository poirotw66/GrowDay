/**
 * Whether the user chose to skip sign-in on the entry screen. Kept here rather
 * than inside the entry component so non-UI code (AuthContext) can consult it
 * without importing a component — it uses this to avoid downloading the auth
 * SDK for someone who has told us they are staying local.
 */
const GUEST_CHOICE_KEY = 'growday_guest_choice';

export function getGuestChoiceStored(): boolean {
  try {
    return localStorage.getItem(GUEST_CHOICE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setGuestChoiceStored(): void {
  try {
    localStorage.setItem(GUEST_CHOICE_KEY, 'true');
  } catch {
    // Storage can be unavailable (private mode); the choice just won't persist.
  }
}
