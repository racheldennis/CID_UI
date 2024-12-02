// used for Scraper Log page
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { CoalEquipNamesModel, CoalScraprLogModel } from '../../models/CPCH_API.model';
import { BaseApiUrl } from '../../base-api-url';

@Injectable({
  providedIn: 'root'
})
export class CoalScraprLogService {
  // apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalScraprLog/CoalScraprLogData/'
    apiUrl = this._baseApiUrl.BaseApi + 'CoalScraprLog/CoalScraprLogData/'

    constructor(private http: HttpClient, private _baseApiUrl: BaseApiUrl) {}


  getCoalEquip(): Observable<CoalEquipNamesModel[]> {

    console.log('Making GET request to:', this.apiUrl + 'getcoalequip');

    return this.http.get<CoalEquipNamesModel[]>(this.apiUrl + 'getcoalequip');
  }

  getCoalEquipName(coalEquipCd : string): Observable<string> {
    const params = new HttpParams()
    .set('COAL_EQUIP_CD', coalEquipCd);

    console.log('Making GET request to:', this.apiUrl + 'getcoalequipname', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<string>(this.apiUrl + 'getcoalequipname', { params, responseType: 'text' as 'json' });
  }

  getCoalEquipNameList(): Observable<string[]> {

    console.log('Making GET request to:', this.apiUrl + 'getcoalequip AND getting ONLY equipNames');

    return this.http.get<CoalEquipNamesModel[]>(this.apiUrl + 'getcoalequip').pipe(
      map((coalEquipNames: CoalEquipNamesModel[]) => 
        coalEquipNames.map(coal => coal.COAL_EQUIP_NAME).sort() // Sort the list if needed
      )
    );
  }



  getScraprData(shiftRptNo: number): Observable<CoalScraprLogModel[]> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo);

  console.log('Making GET request to:', this.apiUrl + 'getscraprdata');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalScraprLogModel[]>(this.apiUrl + 'getscraprdata', { params });
    
  }

  getOneScraprData(scraprLogId: number): Observable<CoalScraprLogModel[]> {
    const params = new HttpParams()
    .set('scrapr_log_id', scraprLogId);

  console.log('Making GET request to:', this.apiUrl + 'getonescraprdata');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalScraprLogModel[]>(this.apiUrl + 'getonescraprdata', { params });
    
  }

  // Method to save data
  addScraprLog(
    shiftRptNo: number,
    coalTypeCd: string,
    loadEdt: string,
    equipCd: string,
    chgUsrCd: string
  ): Observable<boolean> {
    const params = new HttpParams()
      .set('shift_rpt_no', shiftRptNo)
      .set('coal_type_cd', coalTypeCd)
      .set('load_edt', loadEdt)
      .set('equip_cd', equipCd)
      .set('chg_usr_cd', chgUsrCd);

    console.log('Calling addscraprlog API with params:', params.toString());
    return this.http.post<boolean>(this.apiUrl + 'addscraprlog', null, { params });
}

updateScraprLog(
  scraperLogId: number,
  shiftRptNo: number,
  coalTypeCd: string,
  loadEdt: string,
  equipCd: string,
  chgUsrCd: string
): Observable<boolean> {
  const params = new HttpParams()
  .set('scrapr_log_id', scraperLogId)
    .set('shift_rpt_no', shiftRptNo)
    .set('coal_type_cd', coalTypeCd)
    .set('load_edt', loadEdt)
    .set('equip_cd', equipCd)
    .set('chg_usr_cd', chgUsrCd);
  

    console.log('Calling updatescraprlog API with params:', params.toString());
  return this.http.put<boolean>(this.apiUrl + 'updatescraprlog', null,  { params });
}

updateScraprLogs(scraprLog: CoalScraprLogModel[]): Observable<boolean> {
  const requests = scraprLog.map((scrapr) =>
  this.updateScraprLog(
    +scrapr.SCRAPR_LOG_ID,
    +scrapr.SHIFT_RPT_NO,
    scrapr.COAL_TYPE_CD,
    scrapr.LOAD_EDT,
    scrapr.EQUIP_CD,
    scrapr.CHG_USR_CD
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

  deleteScraprLog(scraprLogId: number): Observable<boolean> {
    const params = new HttpParams()
      .set('scrapr_log_id', scraprLogId);

    console.log('Making DELETE request to:', this.apiUrl + 'deletescraprlog');
    console.log('With parameters:', params.toString());

    return this.http.delete<boolean>(this.apiUrl + 'deletescraprlog', { params }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error during delete request:', error);
        return of(false); // return a false observable in case of error
      })
    );
  }
}
