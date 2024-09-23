import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { ShiftLog } from './shifts.component';
import { CoalHandlingModel } from '../Models/CID_API.model';
import { ShiftCommentsService } from '../services/CID_API/shift-comments.service';

@Injectable({
  providedIn: 'root'
})
export class ShiftsDataService {
  private shiftLogsSubject: BehaviorSubject<ShiftLog[]> = new BehaviorSubject<ShiftLog[]>([]);
  public shiftLogs$: Observable<ShiftLog[]> = this.shiftLogsSubject.asObservable();

  constructor(private shiftCommentsService: ShiftCommentsService) {}

  public fetchShiftLogs(startEst: string, endEst: string): void {
    this.shiftCommentsService.getCoalHandling(startEst, endEst).subscribe({
      next: (data: CoalHandlingModel[]) => {
                console.log('Shift data:', data);

        const shiftLogs = data.map(item => ({
          action: +item.TURN_NO,
          shiftDate: item.TURN_EST,
          shift: item.SHIFT_CD,
          comment: item.TURN_COMNT,
          deliveredOn: item.GEN_EST.toLocaleString(),
          operator: item.GEN_USER_NAME
        }));
        this.shiftLogsSubject.next(shiftLogs);
      },
      error: error => {
        console.error('Error fetching shift comments:', error);
      },
      complete: () => {
        console.log('Fetch shift comments completed');
      }
    });
  }

  public getShiftLogs(): ShiftLog[] {
    return this.shiftLogsSubject.getValue();
  }
}
