import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, of } from 'rxjs';
import { CoalBulkMoistModel } from '../../models/CPCH_API.model';

@Injectable({
  providedIn: 'root'
})
export class CoalBulkMoistService {
  _baseApiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalBulkMoist/CoalBulkMoistData/'


  constructor(private http: HttpClient) {}

// Method to delete data
deleteData(plantNo: number, inputEdt: string): Observable<boolean> {
  const params = new HttpParams()
  // .set('SHIFT_RPT_NO', shiftRptNo)
  .set('COKE_PLANT_NO', plantNo)
  .set('INPUT_EDT', inputEdt);

  console.log('Making DELETE request to:', this._baseApiUrl + 'delete');
  console.log('With parameters:', params.toString());

  return this.http.delete<boolean>(this._baseApiUrl + 'delete', { params }).pipe(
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
    console.log('Making GET request to:', this._baseApiUrl + 'fromstart');

    return this.http.get<CoalBulkMoistModel[]>(this._baseApiUrl + 'fromstart', { params });
  }

  // Method to get last ten records
  getLastTenRecords(plantNo: number): Observable<CoalBulkMoistModel[]> {
    const params = new HttpParams()
    // .set('SHIFT_RPT_NO', shiftRptNo)
    .set('COKE_PLANT_NO', plantNo.toString())
    ;
    return this.http.get<CoalBulkMoistModel[]>(this._baseApiUrl + 'lastten', { params });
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
    console.log('Making GET request to:', this._baseApiUrl + 'fromstarttoend');

    return this.http.get<CoalBulkMoistModel[]>(this._baseApiUrl + 'fromstarttoend', { params });
  }

  // Method to save data
  saveData(plantNo: number, inputEdt: string, bulkDensity: number, moisture: number, emplName: string, oilFlw: number, h20Flg: string, comnt: string | null): Observable<boolean> {
    // console.log("comments value and type (saveData):", comments, typeof(comments));

    let params = new HttpParams()
    // .set('SHIFT_RPT_NO', shiftRptNo)
      .set('COKE_PLANT_NO', plantNo.toString())
      .set('InputEdt', inputEdt)
      .set('BULK_DENS_PCT', bulkDensity.toString())
      .set('MOIST_PCT', moisture.toString())
      .set('EMPL_NAME', emplName)
      .set('OIL_FLW', oilFlw)
      .set('H2O_FLG', h20Flg)
      ;

    if (comnt !== null) {
        params = params.set('COMNT', comnt);
    }

    // Conditionally add 'COMNT' only if comments is not null
    // if (comments !== null) {
    //     params = params.set('COMNT', comments);
    // }

    console.log('Calling saveData API with params:', params.toString());
    return this.http.post<boolean>(this._baseApiUrl + 'save', null, { params });
}

getLast(): Observable<CoalBulkMoistModel[]> {

  console.log('Making GET request to:', this._baseApiUrl + 'getlast');

  return this.http.get<CoalBulkMoistModel[]>(this._baseApiUrl + 'getlast');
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
  //   return this.http.put<boolean>(this._baseApiUrl + 'update', null, { params });
  // }
}

