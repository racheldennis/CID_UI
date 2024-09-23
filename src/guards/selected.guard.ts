import { inject} from '@angular/core';
import { CanActivateFn, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { ShiftsComponent } from '../app/shifts/shifts.component';

export const selectedGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot, 
  state: RouterStateSnapshot
): boolean => {
  const router = inject(Router);
  const shiftsComponent = inject(ShiftsComponent);

  if (shiftsComponent.highlightedAction != null) {
    console.log("highlightedAction is not null so guard returns true", shiftsComponent.highlightedAction);
    return true;
  } else {
    console.log("highlightedAction is null so guard returns false",shiftsComponent.highlightedAction);
    router.navigate(['/']);
    return false;
  }
};
