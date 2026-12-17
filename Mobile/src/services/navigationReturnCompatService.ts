// NAVIGATION_RETURN_COMPAT_V1
// A same-stack return adapter for the dynamic native-stack app.
// This is not an authorization boundary and does not reset sessions or records.
type ReturnNavigation = {
  navigate: (name: string, params?: object) => unknown;
  getState?: () => unknown;
  popTo?: (name: string, params?: object) => unknown;
};

export function returnToExistingOrNavigate(
  navigation: ReturnNavigation,
  name: string,
  params?: object
): void {
  if (!navigation || typeof navigation.navigate !== 'function' ||
      typeof name !== 'string' || name.length === 0 || name !== name.trim()) {
    throw new Error('INVALID_RETURN_NAVIGATION');
  }
  let existing = false;
  if (typeof navigation.popTo === 'function' && typeof navigation.getState === 'function') {
    let state: unknown;
    try { state = navigation.getState(); } catch { state = undefined; }
    if (state && typeof state === 'object') {
      const stack = state as { type?: unknown; routes?: unknown };
      existing = stack.type === 'stack' && Array.isArray(stack.routes) &&
        stack.routes.some((route: unknown) => Boolean(route) && typeof route === 'object' &&
          (route as { name?: unknown }).name === name);
    }
  }
  if (existing && typeof navigation.popTo === 'function') {
    navigation.popTo(name, params);
    return;
  }
  navigation.navigate(name, params);
}
