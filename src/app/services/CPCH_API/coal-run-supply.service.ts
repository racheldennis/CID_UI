// used for Coke Plant 2/3 page and Main page (Coal Run)
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { CoalScraprLogModel, CoalRunSupplyModel, CoalRunSummaryModel } from '../../models/CPCH_API.model';
import { CoalScraprLogService } from './coal-scrapr-log.service';
import { BaseApiUrl } from '../../base-api-url';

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
  // apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalRunSupply/CoalRunSupplyData/'
  apiUrl = this._baseApiUrl.BaseApi + 'CoalRunSupply/CoalRunSupplyData/';

  // private coalRunSupply: { [key: string]: CoalRunSupply } = {};
  // private coalRunSupplySubject: BehaviorSubject<CoalRunSupply[]> = new BehaviorSubject<CoalRunSupply[]>([]);

  constructor(private http: HttpClient,  private coalScraprLogService: CoalScraprLogService, private _baseApiUrl: BaseApiUrl) {}



  removeRun(shiftRptNo: number, seqNo: number): Observable<boolean> {
    const params = new HttpParams()
      .set('shift_rpt_no', shiftRptNo)
      .set('seqNo', seqNo);
      ;

    console.log('Making DELETE request to:', this.apiUrl + 'removerun');
    console.log('With parameters:', params.toString());

    return this.http.delete<boolean>(this.apiUrl + 'removerun', { params }).pipe(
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

    console.log('Making GET request to:', this.apiUrl + 'getruns', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<CoalRunSupplyModel[]>(this.apiUrl + 'getruns', { params });
  }

  getRunSummary(shiftRptNo: number, plantNo: number): Observable<CoalRunSummaryModel> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('coke_plant_no', plantNo);
    ;

    console.log('Making GET request to:', this.apiUrl + 'getrunsummary', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<CoalRunSummaryModel>(this.apiUrl + 'getrunsummary', { params });
  }

  isPeriodAccountedFor(shiftRptNo: number, startDate: string, endDate: string): Observable<boolean> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('StartDate', startDate)
    .set('EndDate', endDate);

    console.log('Making GET request to:', this.apiUrl + 'isPeriodAccountedFor', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<boolean>(this.apiUrl + 'isPeriodAccountedFor', { params });
  }

  addRun(
    shiftRptNo: number,
    plantNo: number,
    startTime: string,
    endTime: string,
    emplNo: number, 
    comnt: string
  ): Observable<boolean> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('coke_plant_no', plantNo)
    .set('StartTime', startTime)
    .set('EndTime', endTime)
    .set('EmplNo', emplNo)
    .set('Comnt', comnt);

    console.log('Calling addrun API with params:', params.toString());
    return this.http.post<boolean>(this.apiUrl + 'addrun', null, { params });
}

  updateRun(
    shiftRptNo: number,
    seqId: number,
    startTime: string,
    endTime: string,
    emplNo: number, 
    comnt: string
  ): Observable<boolean> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('seq_id', seqId)
    .set('StartTime', startTime)
    .set('EndTime', endTime)
    .set('EmplNo', emplNo)
    .set('Comnt', comnt);

    console.log('Calling updaterun API with params:', params.toString());
    return this.http.put<boolean>(this.apiUrl + 'updaterun', null, { params });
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
