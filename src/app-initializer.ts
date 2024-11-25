import { Router } from "@angular/router";

export function redirectOnRefresh(router: Router): () => Promise<void> {
  return () => {
      return new Promise((resolve) => {
          const basePath = '/cml2/CID';
          const allowedPaths = ['/', '/shifts', '/coal-kpis', '/blend-change'].map(path => basePath + path);
          const currentPath = window.location.pathname;

          if (!allowedPaths.includes(currentPath)) {
              router.navigate([basePath + '/']).then(() => resolve());
          } else {
              resolve();
          }
      });
  };
}