import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SaveChangesService {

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
}
