// used for Coal KPI's
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { CoalBulkMoistModel } from '../../models/CPCH_API.model';
import { BaseApiUrl } from '../../base-api-url';

@Injectable({
  providedIn: 'root'
})
export class CoalBulkMoistService {
  // apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalBulkMoist/CoalBulkMoistData/'
  apiUrl = this._baseApiUrl.BaseApi + 'CoalBulkMoist/CoalBulkMoistData/';

    constructor(private http: HttpClient, private _baseApiUrl: BaseApiUrl) {}


// Method to delete data
deleteData(plantNo: number, inputEdt: string): Observable<boolean> {
  const params = new HttpParams()
  // .set('SHIFT_RPT_NO', shiftRptNo)
  .set('COKE_PLANT_NO', plantNo)
  .set('INPUT_EDT', inputEdt);

  console.log('Making DELETE request to:', this.apiUrl + 'delete');
  console.log('With parameters:', params.toString());

  return this.http.delete<boolean>(this.apiUrl + 'delete', { params }).pipe(
    catchError((error: HttpErrorResponse) => {
      console.error('Error during delete request:', error);
      return of(false); // return a false observable in case of error
    })
  );
}


  // Method to get data from a specific start date
  getDataFromStart(plantNo: number, startEdt: string): Observable<CoalBulkMoistModel[]> {
    const params = new HttpParams()
    // .set('SHIFT_RPT_NO', shiftRptNo)
      .set('COKE_PLANT_NO', plantNo)
      .set('START_EDT', startEdt);

    console.log('Calling getDataFromStart API with params:', params.toString());
    console.log('Making GET request to:', this.apiUrl + 'fromstart');

    return this.http.get<CoalBulkMoistModel[]>(this.apiUrl + 'fromstart', { params });
  }

  // Method to get last ten records
  getLastTenRecords(plantNo: number): Observable<CoalBulkMoistModel[]> {
    const params = new HttpParams()
    // .set('SHIFT_RPT_NO', shiftRptNo)
    .set('COKE_PLANT_NO', plantNo.toString())
    ;
    return this.http.get<CoalBulkMoistModel[]>(this.apiUrl + 'lastten', { params });
  }

  // Method to get data within a date range
  getDataFromStartToEnd(plantNo: number, startEdt: string, endEdt: string): Observable<CoalBulkMoistModel[]> {
    let params = new HttpParams()
    // .set('SHIFT_RPT_NO', shiftRptNo)
    .set('COKE_PLANT_NO', plantNo.toString())
    ;

    if (startEdt) {
      params = params.set('START_EDT', startEdt);
    }
    if (endEdt) {
      params = params.set('END_EDT', endEdt);
    }

    console.log('startdate and enddate', startEdt, endEdt);
    console.log('Calling getDataFromStartToEnd API with params:', params.toString());
    console.log('Making GET request to:', this.apiUrl + 'fromstarttoend');

    return this.http.get<CoalBulkMoistModel[]>(this.apiUrl + 'fromstarttoend', { params });
  }

  // Method to save data
  saveData(plantNo: string, inputEdt: string, bulkDensity: string, moisture: string, emplName: string, oilFlw: string, h20Flg: string, coalDesc?: string, comnt?: string): Observable<boolean> {
    // console.log("comment value and type (saveData):", comment, typeof(comment));

    let params = new HttpParams()
    // .set('SHIFT_RPT_NO', shiftRptNo)
      .set('COKE_PLANT_NO', plantNo)
      .set('InputEdt', inputEdt)
      .set('BULK_DENS_PCT', bulkDensity)
      .set('MOIST_PCT', moisture)
      .set('EMPL_NAME', emplName)
      .set('OIL_FLW', oilFlw)
      .set('H2O_FLG', h20Flg)
      // .set('COAL_DESC', coalDesc)
      ;

    if (coalDesc) {
        params = params.set('COAL_DESC', coalDesc);
    }

    if (comnt) {
        params = params.set('COMNT', comnt);
    }

    // Conditionally add 'COMNT' only if comment is not null
    // if (comment !== null) {
    //     params = params.set('COMNT', comment);
    // }

    console.log('Calling saveData API with params:', params.toString());
    return this.http.post<boolean>(this.apiUrl + 'save', null, { params });
}

getLast(): Observable<CoalBulkMoistModel[]> {

  console.log('Making GET request to:', this.apiUrl + 'getlast');

  return this.http.get<CoalBulkMoistModel[]>(this.apiUrl + 'getlast');
}



  // Method to update data
  // updateData(shiftRptNo: number, plantNo: number, bulkDensity: number, moisture: number, emplName: string, oilFlw: number, h20Flg: string, comnt: string | null): Observable<boolean> {
  //   let params = new HttpParams()
  //   .set('SHIFT_RPT_NO', shiftRptNo)
  //     .set('COKE_PLANT_NO', plantNo.toString())
  //     .set('BULK_DENS_PCT', bulkDensity.toString())
  //     .set('MOIST_PCT', moisture.toString())
  //     .set('EMPL_NAME', emplName)
  //     .set('OIL_FLW', oilFlw)
  //     .set('H2O_FLG', h20Flg)
  //     ;

  //     if (comnt !== null) {
  //       params = params.set('COMNT', comnt);
  //   }

  //   console.log('Calling updateData API with params:', params.toString());
  //   return this.http.put<boolean>(this.apiUrl + 'update', null, { params });
  // }
}

