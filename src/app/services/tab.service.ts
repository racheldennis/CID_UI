import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SaveChangesService } from './save-changes.service';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class TabService {
  private tabsEnabledSubject = new BehaviorSubject<boolean>(false);

  // Expose the observable
  tabsEnabled$: Observable<boolean> = this.tabsEnabledSubject.asObservable();

  constructor(
    private saveChangesService: SaveChangesService,
    private router: Router
  ) {}

  // Getter for tabsEnabled$ observable
  getTabsEnabled(): Observable<boolean> {
    return this.tabsEnabled$;
  }

  // Setter for tabsEnabled
  setTabsEnabled(enabled: boolean) {
    this.tabsEnabledSubject.next(enabled);
  }

  // New method to handle unsaved changes and tab switching
  switchTab(newTab: string): void {
    this.saveChangesService.getUnsavedChanges().subscribe(hasUnsavedChanges => {
      if (hasUnsavedChanges) {
        const confirmed = confirm('You have unsaved changes. Do you want to save them before switching tabs?');
        if (confirmed) {
          // Save changes before switching
          this.saveChangesService.saveChanges().subscribe(() => {
            this.router.navigate([newTab]);
          });
        }
      } else {
        // No unsaved changes, just switch tabs
        this.router.navigate([newTab]);
      }
    });
  }
}
