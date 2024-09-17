import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ShiftCommentsService } from '../CID_API/shift-comments.service';
import { ScrapperLogModel } from '../Models/shift-comments.model';
import { CoalScraprLogModel, CoalUsageModel } from '../Models/CPCH_API.model';
import { CoalScraprLogService } from './coal-scrapr-log.service';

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
  _baseApiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalUsage/CoalUsageData/'

  private coalUsage: { [key: string]: CoalUsage } = {};
  private coalUsageSubject: BehaviorSubject<CoalUsage[]> = new BehaviorSubject<CoalUsage[]>([]);

  constructor(private http: HttpClient, private shiftCommentsService: ShiftCommentsService, private coalScraprLogService: CoalScraprLogService) { }



  deleteData(coalUsageId: number): Observable<boolean> {
    const params = new HttpParams()
      .set('COAL_USAGE_ID', coalUsageId);

    console.log('Making DELETE request to:', this._baseApiUrl + 'delete');
    console.log('With parameters:', params.toString());

    return this.http.delete<boolean>(this._baseApiUrl + 'delete', { params }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error during delete request:', error);
        return of(false); // return a false observable in case of error
      })
    );
  }

  getData(shiftRptNo: number): Observable<CoalUsageModel[]> {
    const params = new HttpParams()
    .set('SHIFT_RPT_NO', shiftRptNo);

    console.log('Making GET request to:', this._baseApiUrl + 'getdata', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<CoalUsageModel[]>(this._baseApiUrl + 'getdata', { params });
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
    return this.http.put<boolean>(this._baseApiUrl + 'updatedata', null, { params });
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
