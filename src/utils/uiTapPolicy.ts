type ElementTarget = Pick<Element, 'closest'>;
const controls = 'button,[role="button"],[role="tab"],[role="switch"],[role="checkbox"],[role="radio"],[role="menuitem"]';

export function isAudibleUiControl(event: Pick<MouseEvent, 'isTrusted' | 'button' | 'target'>) {
  if (!event.isTrusted || event.button !== 0) return false;
  const target = event.target as ElementTarget | null;
  const control = target?.closest?.(controls);
  return Boolean(control && !control.closest('[disabled],[aria-disabled="true"],[aria-hidden="true"],[inert]'));
}

export function soundPriority(isAlert: boolean, isTap: boolean, preview: boolean) {
  return preview ? 0 : isAlert ? 1 : isTap ? -1 : 0;
}
