export let globalNavigationRef: any = null;

export function setGlobalNavigationRef(ref: any) {
  globalNavigationRef = ref;
}

export function navigateToCitizenLogin() {
  if (
    globalNavigationRef &&
    globalNavigationRef.isReady()
  ) {
    globalNavigationRef.reset({
      index: 0,
      routes: [{ name: 'CitizenLogin' }]
    });
  }
}

export function navigateToLogin() {
  if (globalNavigationRef) {
    globalNavigationRef.reset({
      index: 0,
      routes: [{ name: 'Login' }]
    });
  }
}