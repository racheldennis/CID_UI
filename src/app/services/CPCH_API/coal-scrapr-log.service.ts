import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { CoalEquipNamesModel, CoalScraprLogModel, CoalShiftModel, EmplModel } from '../../Models/CPCH_API.model';

@Injectable({
  providedIn: 'root'
})
export class CoalScraprLogService {
  _baseApiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalScraprLog/CoalScraprLogData/'


  constructor(private http: HttpClient) {}

  getCoalEquip(): Observable<CoalEquipNamesModel[]> {

    console.log('Making GET request to:', this._baseApiUrl + 'getcoalequip');

    return this.http.get<CoalEquipNamesModel[]>(this._baseApiUrl + 'getcoalequip');
  }

  getCoalEquipName(coalEquipCd : string): Observable<string> {
    const params = new HttpParams()
    .set('COAL_EQUIP_CD', coalEquipCd);

    console.log('Making GET request to:', this._baseApiUrl + 'getcoalequipname', { params });
    console.log('With parameters:', params.toString());

    return this.http.get<string>(this._baseApiUrl + 'getcoalequipname', { params, responseType: 'text' as 'json' });
  }

  getCoalEquipNameList(): Observable<string[]> {

    console.log('Making GET request to:', this._baseApiUrl + 'getcoalequip AND getting ONLY equipNames');

    return this.http.get<CoalEquipNamesModel[]>(this._baseApiUrl + 'getcoalequip').pipe(
      map((coalEquipNames: CoalEquipNamesModel[]) => 
        coalEquipNames.map(coal => coal.COAL_EQUIP_NAME).sort() // Sort the list if needed
      )
    );
  }



  getScraprData(shiftRptNo: number): Observable<CoalScraprLogModel[]> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo);

  console.log('Making GET request to:', this._baseApiUrl + 'getscraprdata');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalScraprLogModel[]>(this._baseApiUrl + 'getscraprdata', { params });
    
  }

  getOneScraprData(scraprLogId: number): Observable<CoalScraprLogModel[]> {
    const params = new HttpParams()
    .set('scrapr_log_id', scraprLogId);

  console.log('Making GET request to:', this._baseApiUrl + 'getonescraprdata');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalScraprLogModel[]>(this._baseApiUrl + 'getonescraprdata', { params });
    
  }

  // Method to save data
  addScraprLog(
    shiftRptNo: number,
    coalTypeCd: number,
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
    return this.http.post<boolean>(this._baseApiUrl + 'addscraprlog', null, { params });
}

updateScraprLog(
  scraperLogId: number,
  shiftRptNo: number,
  coalTypeCd: number,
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
  return this.http.put<boolean>(this._baseApiUrl + 'updatescraprlog', null,  { params });
}

    deleteScraprLog(scraprLogId: number): Observable<boolean> {
    const params = new HttpParams()
      .set('scrapr_log_id', scraprLogId);

    console.log('Making DELETE request to:', this._baseApiUrl + 'deletescraprlog');
    console.log('With parameters:', params.toString());

    return this.http.delete<boolean>(this._baseApiUrl + 'deletescraprlog', { params }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error during delete request:', error);
        return of(false); // return a false observable in case of error
      })
    );
  }
}
