import { Router } from "@angular/router";

export function redirectOnRefresh(router: Router): () => Promise<void> {
  return () => {
      return new Promise((resolve) => {
          const basePath = '/cml2/CID';
          const allowedPaths = ['/', '/shifts', '/coal-kpis', '/blend-change'].map(path => basePath + path);
          const currentPath = window.location.pathname;

          console.log('Current Path:', currentPath,allowedPaths, allowedPaths.includes(currentPath) );

          if (!allowedPaths.includes(currentPath)) {
              console.log('Redirecting to base path');
              router.navigate([basePath + '/']).then(() => resolve());
          } else {
              resolve();
          }
      });
  };
}