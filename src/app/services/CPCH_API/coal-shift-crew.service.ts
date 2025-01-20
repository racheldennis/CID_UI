// used for Main Page (Operators table)
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, map, of } from 'rxjs';
import { CoalShiftCrewModel } from '../../models/CPCH_API.model';
import { BaseApiUrl } from '../../base-api-url';


@Injectable({
  providedIn: 'root'
})
export class CoalShiftCrewService {
  // apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalShiftCrew/CoalShiftCrewData/'
    apiUrl = this._baseApiUrl.BaseApi + 'CoalShiftCrew/CoalShiftCrewData/'

    constructor(private http: HttpClient, private _baseApiUrl: BaseApiUrl) {}

  // Method to delete data
  deleteData(shiftRptNo: number, emplNo: number): Observable<boolean> {
    const params = new HttpParams()
      .set('shift_rpt_no', shiftRptNo)
      .set('empl_no', emplNo);

    console.log('Making DELETE request to:', this.apiUrl + 'delete');
    console.log('With parameters:', params.toString());

    return this.http.delete<boolean>(this.apiUrl + 'delete', { params }).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Error during delete request:', error);
        return of(false); // return a false observable in case of error
      })
    );
  }

  // Method to add data
  addData(shiftRptNo: number, emplNo: number, hoursWorked: string): Observable<boolean> {
    let params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo)
    .set('empl_no', emplNo)
    .set('HoursWorked', hoursWorked)

    console.log('Calling addData API with params:', params.toString());
    return this.http.post<boolean>(this.apiUrl + 'add', null, { params });
  }

  // updateData(shiftRptNo: number, emplNo: number): Observable<boolean> {
  //   let params = new HttpParams()
  //   .set('shift_rpt_no', shiftRptNo)
  //   .set('empl_no', emplNo)

  //   console.log('Calling addData API with params:', params.toString());
  //   return this.http.put<boolean>(this.apiUrl + 'updatedata', null, { params });
  // }

  getData(shiftRptNo: number): Observable<CoalShiftCrewModel[]> {
    const params = new HttpParams()
    .set('shift_rpt_no', shiftRptNo);

  console.log('Making GET request to:', this.apiUrl + 'getdata');
  console.log('With parameters:', params.toString());

  return this.http.get<CoalShiftCrewModel[]>(this.apiUrl + 'getdata', { params });
    
  }


}