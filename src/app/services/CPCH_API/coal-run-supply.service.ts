import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ShiftCommentsService } from '../CID_API/shift-comments.service';
import { ScrapperLogModel } from '../../Models/CID_API.model';
import { CoalScraprLogModel, CoalRunSupplyModel, CoalRunSummaryModel } from '../../Models/CPCH_API.model';
import { CoalScraprLogService } from './coal-scrapr-log.service';
import { selectedGuard } from '../../../guards/selected.guard';

// export interface CoalRunSupply {
//   coal: string,
//   blend2cp: number,
//   blend3cp: number,
//   scraperLoads: number,
//   bin: number,
//   coalFlowability: string,
//   comment: string
// }

@Injectable({
  providedIn: 'root'
})
export class CoalRunSupplyService {
  _baseApiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalRunSupply/CoalRunSupplyData/'

  // private coalRunSupply: { [key: string]: CoalRunSupply } = {};
  // private coalRunSupplySubject: BehaviorSubject<CoalRunSupply[]> = new BehaviorSubject<CoalRunSupply[]>([]);

  constructor(private http: HttpClient, private shiftCommentsService: ShiftCommentsService, private coalScraprLogService: CoalScraprLogService) { }



  removeRun(shiftRptNo: number, seqNo: number): Observable<boolean> {
    const params = new HttpParams()
      .set('shift_rpt_no', shiftRptNo)
      .set('seqNo', seqNo);
      ;

    console.log('Making DELETE request to:', this._baseApiUrl + 'removerun');
    console.log('With parameters:', params.toString());

    return this.http.delete<boolean>(this._baseApiUrl + 'removerun', { params }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error during delete request:', error);
        return of(false); // return a false observable in case of error
      })
    );
  }

  getRuns(shiftRptNo: number, plantNo: number): Observable<CoalRunSupplyModel[]> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('coke_plant_no', plantNo);
    ;

    console.log('Making GET request to:', this._baseApiUrl + 'getruns', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<CoalRunSupplyModel[]>(this._baseApiUrl + 'getruns', { params });
  }

  getRunSummary(shiftRptNo: number, plantNo: number): Observable<CoalRunSummaryModel> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('coke_plant_no', plantNo);
    ;

    console.log('Making GET request to:', this._baseApiUrl + 'getrunsummary', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<CoalRunSummaryModel>(this._baseApiUrl + 'getrunsummary', { params });
  }


  addRun(
    shiftRptNo: number,
    plantNo: number,
    startTime: string,
    endTime: string,
    emplNo: number, 
    eventMinutes: number,
    tons: number,
    comnt: string
  ): Observable<boolean> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('coke_plant_no', plantNo)
    .set('StartTime', startTime)
    .set('EndTime', endTime)
    .set('EmplNo', emplNo)
    .set('EventMinutes', eventMinutes)
    .set('Tons', tons)
    .set('Comnt', comnt);

    console.log('Calling addrun API with params:', params.toString());
    return this.http.post<boolean>(this._baseApiUrl + 'addrun', null, { params });
}

  updateRun(
    seqId: number,
    shiftRptNo: number,
    plantNo: number,
    startTime: string,
    endTime: string,
    emplNo: number, 
    eventMinutes: number,
    tons: number,
    comnt: string
  ): Observable<boolean> {
    const params = new HttpParams()
    .set('seq_id', seqId)
    .set('shift_rpt_no', shiftRptNo)
    .set('coke_plant_no', plantNo)
    .set('StartTime', startTime)
    .set('EndTime', endTime)
    .set('EmplNo', emplNo)
    .set('EventMinutes', eventMinutes)
    .set('Tons', tons)
    .set('Comnt', comnt);

    console.log('Calling updaterun API with params:', params.toString());
    return this.http.put<boolean>(this._baseApiUrl + 'updaterun', null, { params });
}




  // getCoalRunSupply(shiftRptNo: number): Observable<CoalRunSupply[]> {
  //   this.setCoalRunSupply(shiftRptNo);
  //   return this.coalRunSupplySubject.asObservable();
  // }

  // private setCoalRunSupply(shiftRptNo: number): void {
  //   this.shiftCommentsService.getScrapperLog(shiftRptNo).pipe(
  //     map((scrapperLogs: ScrapperLogModel[]) => {
  //       this.coalRunSupply = {};
  //       scrapperLogs.forEach(log => {
  //         if (this.coalRunSupply[log.SHORT_DESC]) {
  //           this.coalRunSupply[log.SHORT_DESC].scraperLoads++;
  //         } else {
  //           this.coalRunSupply[log.SHORT_DESC] = {
  //             coal: log.SHORT_DESC,
  //             blend2cp: 0,
  //             blend3cp: 0,
  //             scraperLoads: 0,
  //             bin: 0,
  //             coalFlowability: '',
  //             comment: ''
  //           };
  //         }
  //       });
  //       return Object.values(this.coalRunSupply);
  //     })
  //   ).subscribe({
  //     next: (coalRunSupplyArray) => {
  //       this.coalRunSupplySubject.next(coalRunSupplyArray);
  //     },
  //     error: (err) => {
  //       console.error('Error fetching scrapper loads:', err);
  //       this.coalRunSupplySubject.error(err);
  //     }
  //   });
  // }
}
