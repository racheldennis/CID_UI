// service stores data for each tab if there is unsaved changes and what is the data that is unsaved
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SaveChangesService {

  // private hasUnsavedChanges = new BehaviorSubject<boolean>(false);
  private unsavedChanges = false;
  private unsavedData = '';
  public requiredNeeded = false;

  setUnsavedChanges(hasUnsavedChanges: boolean, hasUnsavedData?: string) {
    this.unsavedChanges = hasUnsavedChanges;
    console.log('hasUnsavedData', hasUnsavedData);
    if (!hasUnsavedChanges){
      this.unsavedData = '';
    }

    if(hasUnsavedData && !this.unsavedData.includes(hasUnsavedData)){
      if (this.unsavedData != '') {
        this.unsavedData += ', ';
      }
      
      this.unsavedData += hasUnsavedData || '';

    }

    console.log(this.unsavedChanges, this.unsavedData);
  }

  getUnsavedChanges(): Observable<{ unsavedChanges: boolean, unsavedData: string }> {
    return of({
      unsavedChanges: this.unsavedChanges || false,
      unsavedData: this.unsavedData || ''
    });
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

  initializeState(state: boolean): void{
    this.requiredNeeded = state;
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
