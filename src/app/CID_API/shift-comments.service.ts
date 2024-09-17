import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { CoalCrewModel, CoalHandlingModel, CoalToCokePlantModel, CoalTreatmentModel, ScrapperLogModel } from '../Models/shift-comments.model';

@Injectable({
  providedIn: 'root'
})
export class ShiftCommentsService {
  private _baseApiUrl = 'http://passtg/cml2/CID_API/';

  private selectedturnNoSubject: BehaviorSubject<number | null> = new BehaviorSubject<number | null>(null);

  constructor(private http: HttpClient) {}

  setSelectedturnNo(turnNo: number) {
    console.log("TURN_NO selected: ", turnNo);
    this.selectedturnNoSubject.next(turnNo);
  }

  // Method to get the selected TURN_NO
  getSelectedturnNo(): Observable<number | null> {
    return this.selectedturnNoSubject.asObservable();
  }
  
  getCoalCrew(turnNo: number): Observable<CoalCrewModel[]> {
    const params = new HttpParams().set('TURN_NO', turnNo);
    console.log('Calling getCoalCrew API with params:', params.toString());
    console.log('Making GET request to:', this._baseApiUrl + 'CoalCrew/getCoalCrew');
    return this.http.get<CoalCrewModel[]>(this._baseApiUrl + 'CoalCrew/getCoalCrew', { params });
  }

  getCoalHandling(startEst: string, endEst: string): Observable<CoalHandlingModel[]> {
    const params = new HttpParams()
      .set('START_EST', startEst)
      .set('END_EST', endEst);
    console.log('Calling getCoalHandling API with params:', params.toString());
    console.log('Making GET request to:', this._baseApiUrl + 'CoalHandling/getCoalHandling');
    return this.http.get<CoalHandlingModel[]>(this._baseApiUrl + 'CoalHandling/getCoalHandling', { params });
  }

  getCoalToCokePlant(turnNo: number, plantNo: number): Observable<CoalToCokePlantModel[]> {
    const params = new HttpParams()
    .set('TURN_NO', turnNo)
    .set('COKE_PLANT_NO', plantNo);
    console.log('Calling getCoaltoCokePlant API with params:', params.toString());
    console.log('Making GET request to:', this._baseApiUrl + 'CoaltoCokePlant/getCoaltoCokePlant');
    return this.http.get<CoalToCokePlantModel[]>(this._baseApiUrl + 'CoaltoCokePlant/getCoaltoCokePlant', { params });
  }

  getCoalFlowRate(turnNo: number): Observable<number> {
    const params = new HttpParams().set('TURN_NO', turnNo.toString());
    console.log('Calling getCoalFlowRate API with params:', params.toString());
    console.log('Making GET request to:', this._baseApiUrl + 'CoaltoCokePlant/getCoalFlowRate');
    return this.http.get<number>(this._baseApiUrl + 'CoaltoCokePlant/getCoalFlowRate', { params });
  }
  

  getCoalTreatment(turnNo: number): Observable<CoalTreatmentModel[]> {
    const params = new HttpParams().set('TURN_NO', turnNo);
    console.log('Calling getCoalTreatment API with params:', params.toString());
    console.log('Making GET request to:', this._baseApiUrl + 'CoalTreatment/getCoalTreatment');
    return this.http.get<CoalTreatmentModel[]>(this._baseApiUrl + 'CoalTreatment/getCoalTreatment', { params });
  }

  getScrapperLog(turnNo: number): Observable<ScrapperLogModel[]> {
    const params = new HttpParams().set('TURN_NO', turnNo);
    console.log('Calling getScrapperLog API with params:', params.toString());
    console.log('Making GET request to:', this._baseApiUrl + 'ScrapperLog/getScrapperLog');
    return this.http.get<ScrapperLogModel[]>(this._baseApiUrl + 'ScrapperLog/getScrapperLog', { params });
  }

}
