// used for Blends Changes
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, mergeMap, of } from 'rxjs';
import { CoalBlendsModel, CoalsModel, CoalTypesModel } from '../../models/CPCH_API.model';
import { BaseApiUrl } from '../../base-api-url';

@Injectable({
  providedIn: 'root'
})
export class CoalBlendsService {
  // apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/CoalBlends/CoalBlendsData/'
  apiUrl = this._baseApiUrl.BaseApi + 'CoalBlends/CoalBlendsData/';


    constructor(private http: HttpClient, private _baseApiUrl: BaseApiUrl) {
    }
//   // Method to delete data
//   deleteData(shiftRptNo: number): Observable<boolean> {
//     const params = new HttpParams()
//       .set('SHIFT_RPT_NO', shiftRptNo);

//     console.log('Making DELETE request to:', this.apiUrl + 'delete');
//     console.log('With parameters:', params.toString());

//     return this.http.delete<boolean>(this.apiUrl + 'delete', { params }).pipe(
//       catchError((error: HttpErrorResponse) => {
//         console.error('Error during delete request:', error);
//         return of(false); // return a false observable in case of error
//       })
//     );
//   }


getCoals(): Observable<CoalsModel[]> {

  console.log('Making GET request to:', this.apiUrl + 'getcoals');

  return this.http.get<CoalsModel[]>(this.apiUrl + 'getcoals');
}

getCoalNames(): Observable<string[]> {
  console.log('Making GET request to:', this.apiUrl + 'getcoals AND getting ONLY coalNames');

  return this.http.get<CoalsModel[]>(this.apiUrl + 'getcoals').pipe(
    map((coalNames: CoalsModel[]) => 
      coalNames.map(coal => coal.SHORT_DESC).sort() // Sort the list if needed
    )
  );

}

getAllCoals(): Observable<CoalsModel[]> {

  console.log('Making GET request to:', this.apiUrl + 'getallcoals');

  return this.http.get<CoalsModel[]>(this.apiUrl + 'getallcoals');
}

getAllCoalNames(): Observable<string[]> {
  console.log('Making GET request to:', this.apiUrl + 'getcoals AND getting ONLY coalNames');

  return this.http.get<CoalsModel[]>(this.apiUrl + 'getallcoals').pipe(
    map((coalNames: CoalsModel[]) => 
      coalNames.map(coal => coal.SHORT_DESC).sort() // Sort the list if needed
    )
  );

}

getCoalsData(): Observable<CoalTypesModel[]> {

  console.log('Making GET request to:', this.apiUrl + 'getcoalsdata');

  return this.http.get<CoalTypesModel[]>(this.apiUrl + 'getcoalsdata');
}

updateCoalsData( 
  coalTypeCd: string, 
  sampTypeCd: string, 
  shortDesc?: string, 
  longDesc?: string, 
  actvFlg?: string
): Observable<boolean> {
  let params = new HttpParams()
  .set('coalTypeCd', coalTypeCd)
  .set('sampTypeCd', sampTypeCd);

  if (shortDesc) { params = params.set('shortDesc', shortDesc); }
  if (longDesc) { params = params.set('longDesc', longDesc); }
  if (actvFlg) { params = params.set('actvFlg', actvFlg); }

  console.log('Making PUT request to:', this.apiUrl + 'updatecoalsdata');
  console.log('With parameters:', params.toString());
// return this.http.put<boolean>(this.apiUrl + 'updateblend', null, { params });

return this.http.put<boolean>(this.apiUrl + 'updatecoalsdata', null, { params });

}

updateAllCoalsData(coalsData: CoalTypesModel[]): Observable<boolean> {
  const requests = (coalsData).map((coalType) =>
  this.updateCoalsData(
    coalType.COAL_TYPE_CD,
    coalType.SAMP_TYPE_CD,
    coalType.SHORT_DESC,
    coalType.LONG_DESC,
    coalType.ACTV_FLG
    )
  );
  
  // Use forkJoin to wait for all requests to complete
  // return forkJoin(requests).pipe(
  //   mergeMap((responses) => forkJoin(responses)),
  //   map((flattenedResponses) => {
  //     // Return true if all flattened responses are true
  //     return flattenedResponses.every(response => response === true);
  //   })
  // );

    // Use forkJoin to wait for all requests to complete
    return forkJoin(requests).pipe(
      map((responses) => {
        // Return true if all responses are true
        return responses.every(response => response === true);
      })
    );
}

getBlends(): Observable<CoalBlendsModel[]> {

  console.log('Making GET request to:', this.apiUrl + 'getblends');

  return this.http.get<CoalBlendsModel[]>(this.apiUrl + 'getblends');
}

addBlend( 
  cokePlantNo: number, 
  coalAPct: number, 
  coalBPct: number, 
  coalCPct: number, 
  coalDPct: number, 
  coalACd: string, 
  coalBCd: string, 
  coalCCd: string, 
  coalDCd: string, 
  comnt: string, 
  changeEdt: string, 
  changeUsrCd: string
): Observable<boolean> {
const params = new HttpParams()
.set('coke_plant_no', cokePlantNo.toString())
.set('coal_a_pct', coalAPct.toString())
.set('coal_b_pct', coalBPct.toString())
.set('coal_c_pct', coalCPct.toString())
.set('coal_d_pct', coalDPct.toString())
.set('coal_a_cd', coalACd)
.set('coal_b_cd', coalBCd)
.set('coal_c_cd', coalCCd)
.set('coal_d_cd', coalDCd)
.set('comnt', comnt)
.set('change_edt', changeEdt)
.set('change_usr_cd', changeUsrCd);

// return this.http.post<boolean>(this.apiUrl + 'addblend', null, { params });

return this.http.post<boolean>(this.apiUrl + 'addblend', null, { params });


}

// addBlend(
//   cokePlantNo: number,
//   coalAPct: number,
//   coalBPct: number,
//   coalCPct: number,
//   coalDPct: number | undefined,
//   coalAName: string,
//   coalBName: string,
//   coalCName: string,
//   coalDName: string | undefined,
//   comnt: string,
//   changeEdt: string,
//   changeUsrCd: string
// ): Observable<boolean> {
//   let params = new HttpParams()
//     .set('coke_plant_no', cokePlantNo.toString())
//     .set('coal_a_pct', coalAPct.toString())
//     .set('coal_b_pct', coalBPct.toString())
//     .set('coal_c_pct', coalCPct.toString())
//     .set('coal_a_name', coalAName)
//     .set('coal_b_name', coalBName)
//     .set('coal_c_name', coalCName)
//     .set('comnt', comnt)
//     .set('change_edt', changeEdt)
//     .set('change_usr_cd', changeUsrCd);

//   // Only add coal_d_pct if it's defined
//   if (coalDPct !== undefined) {
//     params = params.set('coal_d_pct', coalDPct.toString());
//   }

//   // Only add coal_d_name if it's not null
//   if (coalDName !== undefined) {
//     params = params.set('coal_d_name', coalDName);
//   }

//   return this.http.post<boolean>(this.apiUrl + 'addblend', null, { params });
// }

// updateBlend(
//   blendId: number,
//   previousBlendId: number,
//   cokePlantNo: number,
//   coalAPct: number,
//   coalBPct: number,
//   coalCPct: number,
//   coalDPct: number,
//   coalAName: string,
//   coalBName: string,
//   coalCName: string,
//   coalDName: string,
//   comnt: string,
//   changeEdt: string,
//   changeUsrCd: string
// ): Observable<boolean> {
//   const paramsObj: { [key: string]: any } = {
//     blend_id: blendId,
//     previous_blend_id: previousBlendId,
//     coke_plant_no: cokePlantNo,
//     coal_a_pct: coalAPct,
//     coal_b_pct: coalBPct,
//     coal_c_pct: coalCPct,
//     coal_d_pct: coalDPct,
//     coal_a_name: coalAName,
//     coal_b_name: coalBName,
//     coal_c_name: coalCName,
//     coal_d_name: coalDName,
//     comnt: comnt,
//     change_edt: changeEdt,
//     change_usr_cd: changeUsrCd,
//   };

//   let params = new HttpParams();

//   // Loop through paramsObj and set only defined values
//   for (const key in paramsObj) {
//     if (paramsObj[key] !== '') {
//       params = params.set(key, paramsObj[key].toString());
//     }
//   }

//   // Perform the HTTP PUT request
//   return this.http.put<boolean>(this.apiUrl + 'updateblend', null, { params });
// }

  updateBlend( blendId: number,
    previousBlendId: number, 
    cokePlantNo: number, 
    coalAPct: number, 
    coalBPct: number, 
    coalCPct: number, 
    coalDPct: number, 
    coalACd: string, 
    coalBCd: string, 
    coalCCd: string, 
    coalDCd: string, 
    comnt: string, 
    changeEdt: string, 
    changeUsrCd: string
  ): Observable<boolean> {
const params = new HttpParams()
.set('blend_id', blendId.toString())
.set('previous_blend_id', previousBlendId.toString())
.set('coke_plant_no', cokePlantNo.toString())
.set('coal_a_pct', coalAPct.toString())
.set('coal_b_pct', coalBPct.toString())
.set('coal_c_pct', coalCPct.toString())
.set('coal_d_pct', coalDPct.toString())
.set('coal_a_cd', coalACd)
.set('coal_b_cd', coalBCd)
.set('coal_c_cd', coalCCd)
.set('coal_d_cd', coalDCd)
.set('comnt', comnt)
.set('change_edt', changeEdt)
.set('change_usr_cd', changeUsrCd);

// return this.http.put<boolean>(this.apiUrl + 'updateblend', null, { params });

return this.http.put<boolean>(this.apiUrl + 'updateblend', null, { params });

}


//   getXCoalShiftHeaders(rowsToReturn: number): Observable<CoalShiftModel[]> {
//     const params = new HttpParams()
//     .set('rowsToReturn', rowsToReturn);

//   console.log('Making GET request to:', this.apiUrl + 'GetXCoalShiftHeaders');
//   console.log('With parameters:', params.toString());

//   return this.http.get<CoalShiftModel[]>(this.apiUrl + 'GetXCoalShiftHeaders', { params });
    
//   }

//   getCoalShiftData(shiftRptNo: number): Observable<CoalShiftModel[]> {
//     const params = new HttpParams()
//     .set('SHIFT_RPT_NO', shiftRptNo);

//   console.log('Making GET request to:', this.apiUrl + 'GetCoalShiftData');
//   console.log('With parameters:', params.toString());

//   return this.http.get<CoalShiftModel[]>(this.apiUrl + 'GetCoalShiftData', { params });
    
//   }

//   // Method to get data from a specific start date
//   getEmpl(): Observable<EmplModel[]> {

//     console.log('Making GET request to:', this.apiUrl + 'GetEmployees');

//     return this.http.get<EmplModel[]>(this.apiUrl + 'GetEmployees');
//   }

//   getEmplName(emplNo: string): Observable<string | null> {
//     const url = `${this.apiUrl}GetEmployees`;
//     return this.http.get<EmplModel[]>(url).pipe(
//       map((employees: EmplModel[]) => {
//         const employee = employees.find(emp => emp.EMPL_NO === emplNo);
//         console.log('fetched employee name:', employee);
//         return employee ? employee.EMPL_NAME : null;
//       }),
//       catchError((error: HttpErrorResponse) => {
//         console.error('Error fetching employee name:', error);
//         return of(null);
//       })
//     );
//   }

//   // Method to save data
//   saveData(rptDate: string, shiftCd: string, crewCd: string, empl1No: string, empl2No: string): Observable<boolean> {
//     let params = new HttpParams()
//       .set('RPT_DATE', rptDate)
//       .set('SHIFT_CD', shiftCd)
//       .set('CREW_CD', crewCd)
//       .set('EMPL_1_NO', empl1No)
//       .set('EMPL_1_NO', empl2No);

//     console.log('Calling saveData API with params:', params.toString());
//     return this.http.post<boolean>(this.apiUrl + 'postsave', null, { params });
// }

//   updateComments(shiftRptNo: number, healthSafetyComnt: string, shiftComnt: string): Observable<boolean> {
//     const params = new HttpParams()
//       .set('SHIFT_RPT_NO', shiftRptNo.toString())
//       .set('HEALTH_SAFETY_COMNT', healthSafetyComnt)
//       .set('SHIFT_COMNT', shiftComnt);
//     return this.http.put<boolean>(this.apiUrl + 'updatecomments', null, { params });
//   }

//   updateHammerMill(shiftRptNo: number, hamMillChuteCleanFlg: string, hamMillChuteCleanCmts: string, pantLegChuteCleanFlg: string,
//   pantLegChuteCleanCmts: string, buildUpCondCd: string, hamMillCmts: string): Observable<boolean> {
//     const params = new HttpParams()
//       .set('SHIFT_RPT_NO', shiftRptNo.toString())
//       .set('HAMMER_MILL_CHUTE_CLEAN_FLG', hamMillChuteCleanFlg)
//       .set('HAMMER_MILL_CHUTE_CLEAN_CMNTS', hamMillChuteCleanCmts)
//       .set('PANT_LEG_CHUTE_CLEAN_FLG', pantLegChuteCleanFlg)
//       .set('PANT_LEG_CHUTE_CLEAN_COMNTS', pantLegChuteCleanCmts)
//       .set('BUILD_UP_COND_CD', buildUpCondCd)
//       .set('HAMMER_MILL_COMNTS', hamMillCmts);
//     return this.http.put<boolean>(this.apiUrl + 'updatehammerMill', null, { params });
//   }

//   updateVacTruck(shiftRptNo: number, vacTruckFlg: string, areasCmnts: string, buildUpCondCmnts: string): Observable<boolean> {
//     const params = new HttpParams()
//       .set('SHIFT_RPT_NO', shiftRptNo.toString())
//       .set('VAC_TRUCK_FLG', vacTruckFlg)
//       .set('AREAS_COMNTS', areasCmnts)
//       .set('BUILD_UP_COND_COMNTS', buildUpCondCmnts);
//     return this.http.put<boolean>(this.apiUrl + 'updatevacTruck', null, { params });
//   }

//   updateRubberSide(shiftRptNo: number, rubberSideAdjFlg: string, rubberSideAdjCmnt: string): Observable<boolean> {
//     const params = new HttpParams()
//       .set('SHIFT_RPT_NO', shiftRptNo.toString())
//       .set('RUBBER_SIDE_ADJ_FLG', rubberSideAdjFlg)
//       .set('RUBBER_SIDE_ADJ_COMNT', rubberSideAdjCmnt);
//     return this.http.put<boolean>(this.apiUrl + 'updaterubberside', null, { params });
//   }
}
