// used for Main page (Maintenace calls)
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { CoalScraprLogModel, MaintDataModel } from '../../models/CPCH_API.model';
import { CoalScraprLogService } from './coal-scrapr-log.service';
import { BaseApiUrl } from '../../base-api-url';


@Injectable({
  providedIn: 'root'
})
export class MaintService {
  // apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/Maint/MaintData/'
  apiUrl = this._baseApiUrl.BaseApi + 'Maint/MaintData/';


  constructor(private http: HttpClient, private _baseApiUrl: BaseApiUrl) { }


  getCalls(plantNo: number, startDate: string): Observable<MaintDataModel[]> {
    const params = new HttpParams()
      .set('CokePlantNo', plantNo)
      .set('StartingDate', startDate);

    console.log('Calling getCalls API with params:', params.toString());
    console.log('Making GET request to:', this.apiUrl + 'getcalls');

    return this.http.get<MaintDataModel[]>(this.apiUrl + 'getcalls', { params });
  }
  
}
