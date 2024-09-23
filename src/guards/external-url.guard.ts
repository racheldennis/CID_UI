import { CanActivateFn } from '@angular/router';

export const externalUrlGuard: CanActivateFn = (route, state) => {
  window.open(route.data['externalUrl'], '_blank');
  return false;
};
