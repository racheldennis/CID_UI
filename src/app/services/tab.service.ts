import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TabService {
  private tabsEnabledSubject = new BehaviorSubject<boolean>(false);

  // Expose the observable
  tabsEnabled$: Observable<boolean> = this.tabsEnabledSubject.asObservable();

  constructor() {}

  // Getter for tabsEnabled$ observable
  getTabsEnabled(): Observable<boolean> {
    return this.tabsEnabled$;
  }

  // Setter for tabsEnabled
  setTabsEnabled(enabled: boolean) {
    this.tabsEnabledSubject.next(enabled);
  }
}