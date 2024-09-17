import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ShiftCommentsService } from './shift-comments.service';
import { CoalToCokePlantModel } from '../Models/shift-comments.model';

export interface CoalRun {
  type: '2CP' | '3CP';
  minutes: number;
  tons: number;
  oilused: number;
}

@Injectable({
  providedIn: 'root'
})
export class CoalRunService {
  coalRun2CP: CoalRun = { type: '2CP', minutes: 0, tons: 0, oilused: 0 };
  coalRun3CP: CoalRun = { type: '3CP', minutes: 0, tons: 0, oilused: 0 };
  coalRun : [CoalRun , CoalRun] = [this.coalRun2CP, this.coalRun3CP];
  private coalRunSubject: BehaviorSubject<[CoalRun , CoalRun]> = new BehaviorSubject<[CoalRun , CoalRun]>(this.coalRun);

  constructor(private shiftCommentsService: ShiftCommentsService) { }

  getCoalRun(turnNo: number, ): Observable<[CoalRun , CoalRun]> {
    this.setCoalRun(turnNo);
    console.log("getCoalRun coalRun: {this.coalRun}", this.coalRun);
    return this.coalRunSubject.asObservable();
  }

  setCoalRun(turnNo: number): void {
    this.shiftCommentsService.getCoalToCokePlant(turnNo, 2).subscribe({
      next: (data2CP: CoalToCokePlantModel[]) => {
        this.coalRun2CP.minutes = data2CP.reduce((sum, cp) => sum + +cp.MINUTES, 0);
        this.coalRun2CP.tons = data2CP.reduce((sum, cp) => sum + +cp.TONS, 0);
        this.coalRun[0] = this.coalRun2CP;

        this.shiftCommentsService.getCoalToCokePlant(turnNo, 3).subscribe({
          next: (data3CP: CoalToCokePlantModel[]) => {
            this.coalRun3CP.minutes = data3CP.reduce((sum, cp) => sum + +cp.MINUTES, 0);
            this.coalRun3CP.tons = data3CP.reduce((sum, cp) => sum + +cp.TONS, 0);
            this.coalRun[1] = this.coalRun3CP;

            this.coalRunSubject.next(this.coalRun);
          },
          error: err => console.error('Error fetching 3CP data:', err)
        });
      },
      error: err => console.error('Error fetching 2CP data:', err)
    });
  }


//   set2CPCoalRun(minutes: number, tons: number) {
//       console.log("2CP");
//       this.coalRun2CP.minutes = minutes;
//       console.log("setCoalRun minutes: ", this.coalRun2CP.minutes);
//       this.coalRun2CP.tons = tons;
//       console.log("setCoalRun tons: ", this.coalRun2CP.tons);
//       this.coalRun[0] = this.coalRun2CP;
//       this.coalRunSubject.next(this.coalRun)

//   }

//   set3CPCoalRun(minutes: number, tons: number) {
//     console.log("3CP");
//       this.coalRun3CP.minutes = minutes;
//       console.log("setCoalRun minutes: ", this.coalRun3CP.minutes);
//       this.coalRun3CP.tons = tons;
//       console.log("setCoalRun tons: ", this.coalRun3CP.tons);
//       this.coalRun[1] = this.coalRun3CP;
//       this.coalRunSubject.next(this.coalRun)
// }


}
