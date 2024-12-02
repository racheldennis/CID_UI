// state.service.ts
// keeps track if shift is currently on isView mode or isEdit mode
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class StateService {
  private isViewSubject = new BehaviorSubject<boolean>(true);
  isView$ = this.isViewSubject.asObservable();

  setIsView(value: boolean) {
    this.isViewSubject.next(value);
  }

  getViewState() {
    return this.isViewSubject.value;
  }
}
