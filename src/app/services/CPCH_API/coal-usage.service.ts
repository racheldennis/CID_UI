// used for Main page (Coal Usage table)
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, of, forkJoin } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { CoalScraprLogModel, CoalUsageModel } from '../../models/CPCH_API.model';
import { CoalScraprLogService } from './coal-scrapr-log.service';
import { BaseApiUrl } from '../../base-api-url';

export interface CoalUsage {
  coal: string,
  blend2cp: number,
  blend3cp: number,
  scraperLoads: number,
  bin: number,
  coalFlowability: string,
  comment: string
}

@Injectable({
  providedIn: 'root'
})
export class CoalUsageService {
  // apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalUsage/CoalUsageData/'
  apiUrl = this._baseApiUrl.BaseApi + 'CoalUsage/CoalUsageData/';

  private coalUsage: { [key: string]: CoalUsage } = {};
  private coalUsageSubject: BehaviorSubject<CoalUsage[]> = new BehaviorSubject<CoalUsage[]>([]);

  constructor(private http: HttpClient, private coalScraprLogService: CoalScraprLogService, private _baseApiUrl: BaseApiUrl) { }



  deleteData(coalUsageId: number): Observable<boolean> {
    const params = new HttpParams()
      .set('COAL_USAGE_ID', coalUsageId);

    console.log('Making DELETE request to:', this.apiUrl + 'delete');
    console.log('With parameters:', params.toString());

    return this.http.delete<boolean>(this.apiUrl + 'delete', { params }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error during delete request:', error);
        return of(false); // return a false observable in case of error
      })
    );
  }

  getData(shiftRptNo: number): Observable<CoalUsageModel[]> {
    const params = new HttpParams()
    .set('SHIFT_RPT_NO', shiftRptNo);

    console.log('Making GET request to:', this.apiUrl + 'getdata', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<CoalUsageModel[]>(this.apiUrl + 'getdata', { params });
  }

  getCoalName(sampTypeCd: string): Observable<string> {
    const params = new HttpParams()
    .set('SAMP_TYPE_CD', sampTypeCd);

    console.log('Making GET request to:', this.apiUrl + 'getcoalname', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<string>(this.apiUrl + 'getcoalname', { params, responseType: 'text' as 'json' });
  }

  updateData(
    coalUsageId: number,
    shiftRptNo: number,
    coalName: string,
    cp2BlendId: number,
    cp3BlendId: number,
    binId: number | undefined,
    coalFlwDesc: string | undefined,
    comnt: string,
    cp2BlendPct: number,
    cp3BlendPct: number
  ): Observable<boolean> {

    const params = new HttpParams()
    .set('coal_usage_id', coalUsageId)
    .set('shift_rpt_no', shiftRptNo)
    .set('coal_name', coalName)
    .set('cp2_blend_id', cp2BlendId)
    .set('cp3_blend_id', cp3BlendId)
    .set('bin_id', binId || '')
    .set('coal_flw_desc', coalFlwDesc || '')
    .set('comnt', comnt)
    .set('cp2_blend_pct', cp2BlendPct)
    .set('cp3_blend_pct', cp3BlendPct);

    console.log('Calling updatedata API with params:', params.toString());
    return this.http.put<boolean>(this.apiUrl + 'updatedata', null, { params });
}

// updatesData(coalUsage: CoalUsageModel[]): Observable<boolean> {

//   // console.log('Calling updatesdata API with request body:', coalUsage);
//   // return this.http.post<boolean>(this.apiUrl + 'updatesdata', coalUsage);

//   // Create an array of observables for each coalUsage model
//   // const requests = coalUsage.map((usage) => {
//   //   const params = new HttpParams()
//   //   .set('COAL_USAGE_ID', usage.COAL_USAGE_ID)
//   //   .set('SHIFT_RPT_NO', usage.SHIFT_RPT_NO)
//   //   .set('COAL_NAME', usage.COAL_NAME)
//   //   .set('CP2_BLEND_ID', usage.CP2_BLEND_ID)
//   //   .set('CP3_BLEND_ID', usage.CP3_BLEND_ID)
//   //   .set('BIN_ID', usage.BIN_ID || '')
//   //   .set('COAL_FLW_DESC', usage.COAL_FLW_DESC || '')
//   //   .set('COMNT', usage.COMNT)
//   //   .set('CP2_BLEND_PCT', usage.CP2_BLEND_PCT)
//   //   .set('CP3_BLEND_PCT', usage.CP3_BLEND_PCT);    

//   //   console.log('Calling updatesdata API with params:', params.toString());
//   //   // Return the observable for each post request
//   //   return this.http.post<boolean>(`${this.apiUrl}updatesdata`, null, { params });
//   // });

//   // // Use forkJoin to wait for all requests to complete
//   // return forkJoin(requests).pipe(
//   //   map((responses) => {
//   //     // Assuming you want to return true if all requests were successful
//   //     return responses.every(response => response === true);
//   //   })
//   // );
// }

// updatesData(coalUsage: CoalUsageModel[]): Observable<boolean> {
//   // Create an array of observables for each coalUsage model
//   const requests = coalUsage.map((usage) => {
//     const params = new HttpParams()
//       .set('coal_usage_id', usage.COAL_USAGE_ID)
//       .set('shift_rpt_no', usage.SHIFT_RPT_NO)
//       .set('coal_name', usage.COAL_NAME)
//       .set('cp2_blend_id', usage.CP2_BLEND_ID)
//       .set('cp3_blend_id', usage.CP3_BLEND_ID)
//       .set('bin_id', usage.BIN_ID || '')
//       .set('coal_flw_desc', usage.COAL_FLW_DESC || '')
//       .set('comnt', usage.COMNT)
//       .set('cp2_blend_pct', usage.CP2_BLEND_PCT)
//       .set('cp3_blend_pct', usage.CP3_BLEND_PCT);

//     console.log('Calling updatedata API with params:', params.toString());
//     // Return the observable for each post request
//     return this.http.post<boolean>(`${this.apiUrl}updatedata`, null, { params });
//   });

//   // Use forkJoin to wait for all requests to complete
//   return forkJoin(requests).pipe(
//     map((responses) => {
//       // Assuming you want to return true if all requests were successful
//       return responses.every(response => response === true);
//     })
//   );
// }

updatesData(coalUsage: CoalUsageModel[]): Observable<boolean> {
  // Create an array of observables by calling updateData for each coalUsage item
  const requests = coalUsage.map((usage) =>
    this.updateData(
      +usage.COAL_USAGE_ID,
      +usage.SHIFT_RPT_NO,
      usage.COAL_NAME,
      +usage.CP2_BLEND_ID,
      +usage.CP3_BLEND_ID,
      usage.BIN_ID ? +usage.BIN_ID : undefined,
      usage.COAL_FLW_DESC,
      usage.COMNT,
      +usage.CP2_BLEND_PCT,
      +usage.CP3_BLEND_PCT
    )
  );

  // Use forkJoin to wait for all requests to complete
  return forkJoin(requests).pipe(
    map((responses) => {
      // Return true if all responses are true
      return responses.every(response => response === true);
    })
  );
}

  // getCoalUsage(shiftRptNo: number): Observable<CoalUsage[]> {
  //   this.setCoalUsage(shiftRptNo);
  //   return this.coalUsageSubject.asObservable();
  // }

  // private setCoalUsage(shiftRptNo: number): void {
  //   this.shiftCommentsService.getScrapperLog(shiftRptNo).pipe(
  //     map((scrapperLogs: ScrapperLogModel[]) => {
  //       this.coalUsage = {};
  //       scrapperLogs.forEach(log => {
  //         if (this.coalUsage[log.SHORT_DESC]) {
  //           this.coalUsage[log.SHORT_DESC].scraperLoads++;
  //         } else {
  //           this.coalUsage[log.SHORT_DESC] = {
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
  //       return Object.values(this.coalUsage);
  //     })
  //   ).subscribe({
  //     next: (coalUsageArray) => {
  //       this.coalUsageSubject.next(coalUsageArray);
  //     },
  //     error: (err) => {
  //       console.error('Error fetching scrapper loads:', err);
  //       this.coalUsageSubject.error(err);
  //     }
  //   });
  // }
}
