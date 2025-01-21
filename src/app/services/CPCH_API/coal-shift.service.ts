// used for Shifts Tab and all shift-related tabs
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, map, of } from 'rxjs';
import { CoalShiftComplModel, CoalShiftModel, EmplModel } from '../../models/CPCH_API.model';
import { BaseApiUrl } from '../../base-api-url';


@Injectable({
  providedIn: 'root'
})
export class CoalShiftService {
  // apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalShift/CoalShiftData/'
    apiUrl = this._baseApiUrl.BaseApi + 'CoalShift/CoalShiftData/'

    private selectedShiftSubject: BehaviorSubject<{ shiftRptNo: number | null; shiftDate: string | null; warn: boolean }> = 
    new BehaviorSubject<{ shiftRptNo: number | null; shiftDate: string | null; warn: boolean }>({ shiftRptNo: null, shiftDate: null, warn: true });
  
    constructor(private http: HttpClient, private _baseApiUrl: BaseApiUrl) {}

  setSelectedShiftRptNo(shiftRptNo: number | null, shiftDate: string | null, warn: boolean = true): void {
    console.log("SHIFT_RPT_NO selected:", shiftRptNo, "Warn:", warn);
    this.selectedShiftSubject.next({ shiftRptNo, shiftDate, warn });
  }
    
  // Method to get the selected TURN_NO
  getSelectedShiftRptNo(): Observable<{ shiftRptNo: number | null; shiftDate: string | null, warn: boolean }> {
    return this.selectedShiftSubject.asObservable();
  }
  
  // Method to delete data
  deleteData(shiftRptNo: number): Observable<boolean> {
    const params = new HttpParams()
      .set('SHIFT_RPT_NO', shiftRptNo);

    console.log('Making DELETE request to:', this.apiUrl + 'delete');
    console.log('With parameters:', params.toString());

    return this.http.delete<boolean>(this.apiUrl + 'delete', { params }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error during delete request:', error);
        return of(false); // return a false observable in case of error
      })
    );
  }

  getXCoalShiftHeaders(): Observable<CoalShiftModel[]> {
    const params = new HttpParams()
    // .set('rowsToReturn', rowsToReturn);
    .set('rowsToReturn', 1400);

  console.log('Making GET request to:', this.apiUrl + 'GetXCoalShiftHeaders');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalShiftModel[]>(this.apiUrl + 'GetXCoalShiftHeaders', { params });
    
  }

  getCoalShiftData(shiftRptNo: number): Observable<CoalShiftModel> {
    const params = new HttpParams()
    .set('SHIFT_RPT_NO', shiftRptNo);

  console.log('Making GET request to:', this.apiUrl + 'GetCoalShiftData');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalShiftModel>(this.apiUrl + 'GetCoalShiftData', { params });
    
  }

  getCurrentDatabaseName(): Observable<string> {

  console.log('Making GET request to:', this.apiUrl + 'GetCurrentDatabaseName');

  return this.http.get(this.apiUrl + 'GetCurrentDatabaseName' , { responseType: 'text' });
    
  }

  // Method to get data from a specific start date
  getEmployees(): Observable<EmplModel[]> {

    console.log('Making GET request to:', this.apiUrl + 'GetEmployees');

    return this.http.get<EmplModel[]>(this.apiUrl + 'GetEmployees');
  }

  getEmployeeNames(): Observable<string[]> {

    console.log('Making GET request to:', this.apiUrl + 'GetEmployees AND getting ONLY EMPL_NAMES');
  
    return this.http.get<EmplModel[]>(this.apiUrl + 'GetEmployees').pipe(
      map((employeeData: EmplModel[]) => 
      employeeData.map(employee => employee.NOVL_IDENT_NAME).sort() // Sort the list if needed

      // employeeData.map(employee => employee.NOVL_IDENT_NAME === '' || !employee.NOVL_IDENT_NAME ? employee.LOGIN_IDENT_NAME : employee.NOVL_IDENT_NAME).sort() // Sort the list if needed
      )
    );
  }

  getEmployeeData(emplNo: string): Observable<EmplModel> {
    const params = new HttpParams()
    .set('EMPL_NO', emplNo);

    // console.log('Making GET request to:', this.apiUrl + 'GetEmployeeData');
    // console.log('With parameters:', params.toString());


    return this.http.get<EmplModel>(this.apiUrl + 'GetEmployeeData', { params });
  }

  getEmployeeDataByUsername(username: string): Observable<EmplModel> {
    const params = new HttpParams()
    .set('UserName', username);

    console.log('Making GET request to:', this.apiUrl + 'GetEmployeeDataByUsername');
    console.log('With parameters:', params.toString());


    return this.http.get<EmplModel>(this.apiUrl + 'GetEmployeeDataByUsername', { params });
  }

  getTodayCoalShiftData(rptDate: string): Observable<CoalShiftModel[]>{
    const params = new HttpParams()
    .set('RPT_DATE_EDT', rptDate);

  console.log('Making GET request to:', this.apiUrl + 'getTodayCoalShiftData');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalShiftModel[]>(this.apiUrl + 'getTodayCoalShiftData', { params });
  }

  // Method to save data
  saveData(rptDate: string, shiftCd: string, crewCd: string, opEmplNo: string, hoursWorked: string): Observable<number> {
    let params = new HttpParams()
    .set('rpt_date_edt', rptDate)
    .set('shift_cd', shiftCd)
    .set('crew_cd', crewCd)
    .set('op_empl_no', opEmplNo)
    .set('hoursWorked', hoursWorked);

    console.log(rptDate);
    console.log('Calling saveData API with params:', params.toString());
    return this.http.post<number>(this.apiUrl + 'save', null, { params });
}

  updateComments(shiftRptNo: number, healthSafetyComnt: string, shiftComnt: string): Observable<boolean> {
    const params = new HttpParams()
      .set('SHIFT_RPT_NO', shiftRptNo.toString())
      .set('HEALTH_SAFETY_COMNT', healthSafetyComnt)
      .set('SHIFT_COMNT', shiftComnt);
    return this.http.put<boolean>(this.apiUrl + 'updatecomments', null, { params });
  }

  updateHammerMill(shiftRptNo: number, hamMillChuteCleanFlg: string, hamMillChuteCleanCmts: string, buildUpCondCd: string, hamMillCmts: string): Observable<boolean> {
    const params = new HttpParams()
      .set('SHIFT_RPT_NO', shiftRptNo.toString())
      .set('HAMMER_MILL_CHUTE_CLEAN_FLG', hamMillChuteCleanFlg)
      .set('HAMMER_MILL_CHUTE_CLEAN_CMNTS', hamMillChuteCleanCmts)
      // .set('PANT_LEG_CHUTE_CLEAN_FLG', pantLegChuteCleanFlg)
      // .set('PANT_LEG_CHUTE_CLEAN_COMNTS', pantLegChuteCleanCmts)
      .set('BUILD_UP_COND_CD', buildUpCondCd)
      .set('HAMMER_MILL_COMNTS', hamMillCmts);
      console.log('Calling updatehammerMill API with params:', params.toString());
    return this.http.put<boolean>(this.apiUrl + 'updatehammerMill', null, { params });
  }

  updateVacTruck(shiftRptNo: number, vacTruckFlg: string, areasCmnts: string, buildUpCondCmnts: string): Observable<boolean> {
    const params = new HttpParams()
      .set('SHIFT_RPT_NO', shiftRptNo.toString())
      .set('VAC_TRUCK_FLG', vacTruckFlg)
      .set('AREAS_COMNTS', areasCmnts)
      .set('BUILD_UP_COND_COMNTS', buildUpCondCmnts);
      console.log('Calling updatevacTruck API with params:', params.toString());
    return this.http.put<boolean>(this.apiUrl + 'updatevacTruck', null, { params });
  }

  updateRubberSide(shiftRptNo: number, rubberSideAdjFlg: string, rubberSideAdjCmnt: string): Observable<boolean> {
    const params = new HttpParams()
      .set('SHIFT_RPT_NO', shiftRptNo.toString())
      .set('RUBBER_SIDE_ADJ_FLG', rubberSideAdjFlg)
      .set('RUBBER_SIDE_ADJ_COMNT', rubberSideAdjCmnt);
      console.log('Calling updaterubberside API with params:', params.toString());
    return this.http.put<boolean>(this.apiUrl + 'updaterubberside', null, { params });
  }

  getShiftCompletedFlag(shiftRptNo: number): Observable<CoalShiftComplModel> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo);

  console.log('Making GET request to:', this.apiUrl + 'GetShiftCompletedFlag');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalShiftComplModel>(this.apiUrl + 'GetShiftCompletedFlag', { params });
    
  }

  setShiftCompletedFlag(shiftRptNo: number, complFlg: string, complComnt: string): Observable<boolean> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('ComplFlg', complFlg)
    .set('ComplComnt', complComnt);
  return this.http.put<boolean>(this.apiUrl + 'SetShiftCompletedFlag', null, { params });
    
  }


  // updateEmployees(shiftRptNo: number, opEmplNo: string, empl2No: string, empl3No: string, empl1NoHrs: string, empl2NoHrs: string, empl3NoHrs: string, empl1PosFlg: string, empl2PosFlg: string, empl3PosFlg: string): Observable<boolean> {
  //   const params = new HttpParams()
  //   .set('shift_rpt_no', shiftRptNo.toString())
  //   .set('op_empl_no', opEmplNo)
  //   .set('empl_2_no', empl2No)
  //   .set('empl_3_no', empl3No)
  //   .set('empl_1_no_hrs', empl1NoHrs)
  //   .set('empl_2_no_hrs', empl2NoHrs)
  //   .set('empl_3_no_hrs', empl3NoHrs)
  //   .set('empl_1_pos_flg', empl1PosFlg)
  //   .set('empl_2_pos_flg', empl2PosFlg)
  //   .set('empl_3_pos_flg', empl3PosFlg)
  //     ;
  //   return this.http.put<boolean>(this.apiUrl + 'updateemployees', null, { params });
  // }
}
