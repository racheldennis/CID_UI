import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SaveChangesService {

  // private hasUnsavedChanges = new BehaviorSubject<boolean>(false);
  private unsavedChanges = false;

  setUnsavedChanges(hasUnsavedChanges: boolean) {
    this.unsavedChanges = hasUnsavedChanges;
  }

  getUnsavedChanges(): Observable<boolean> {
    return of(this.unsavedChanges);
  }

  saveChanges(): Observable<void> {
    return new Observable<void>(observer => {
      // Simulate saving changes
      setTimeout(() => {
        this.unsavedChanges = false;
        observer.next();
        observer.complete();
      }, 1000);
    });
  }

  // Get the current unsaved changes status as an observable
  // getUnsavedChanges(): Observable<boolean> {
  //   return this.hasUnsavedChanges.asObservable();
  // }

  // // Mark changes as unsaved
  // setUnsavedChanges(hasChanges: boolean): void {
  //   this.hasUnsavedChanges.next(hasChanges);
  // }

  // // Simulate saving changes and reset unsaved status
  // saveChanges(): Observable<void> {
  //   return new Observable<void>((observer) => {
  //     // Simulate save
  //     setTimeout(() => {
  //       this.hasUnsavedChanges.next(false); // Reset unsaved changes status
  //       observer.next();
  //       observer.complete();
  //     }, 1000); // Simulated save delay
  //   });
  // }

}
