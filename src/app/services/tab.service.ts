// keeps track of tab status if required values are needed or if access is permitted
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { SaveChangesService } from './save-changes.service';
import { Router } from '@angular/router';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';

@Injectable({
  providedIn: 'root'
})
export class TabService {
  private tabsEnabledSubject = new BehaviorSubject<boolean>(false);
  private tabStatus: { [key: string]: boolean } = {};

  // Expose the observable
  tabsEnabled$: Observable<boolean> = this.tabsEnabledSubject.asObservable();

  constructor(
    private saveChangesService: SaveChangesService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  // Set the status for a specific tab
  setTabStatus(status: boolean, tabName?: string): void {
    if (tabName){
      this.tabStatus[tabName] = status;
    }
    else if (!status){
      this.tabStatus = {};
    }
  }

  // Get the status for a specific tab
  getTabStatus(tabName: string): boolean {
    return this.tabStatus[tabName] || false;
  }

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
    this.saveChangesService.getUnsavedChanges().subscribe(async hasUnsavedChanges => {
      if (hasUnsavedChanges) {
        // const confirmed = confirm('You have unsaved changes. Do you want to save them before switching tabs?');
        // const confirmed = confirm(`You have unsaved changes.\nWould you like to leave this page? Your changes will be discarded if you proceed.\n\nClick "OK" to leave this page and discard changes.\nClick "Cancel" to stay on this page and save your changes.`);
        const confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, '');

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
