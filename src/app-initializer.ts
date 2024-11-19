import { Router } from '@angular/router';

export function redirectOnRefresh(router: Router) {
    return () => {
        const allowedPaths = ['/', '/shifts', '/coal-kpis', '/blend-change'];
        const currentPath = window.location.pathname;
    
        // Redirect to '/' if the current path is not in the allowedPaths
        if (!allowedPaths.includes(currentPath)) {
          router.navigate(['/']);
        }
      };
}
