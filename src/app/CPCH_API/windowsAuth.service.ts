
// Header footer service page include all web api calls related header and footer using base api
import { Injectable } from '@angular/core';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, delay } from 'rxjs/operators';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { BaseApiUrl } from '../base-api-url';
import { WindowsAuthenticationModel} from '../Models/header.model';
//import { stringify } from 'querystring';
//import { Console } from 'console';

// HTTP Options define credentials true
//AMOS-July 25, 2020, changed this to add headers...still testing...
let httpOptions = {
    withCredentials: true
    //headers: new HttpHeaders({ 'Content-Type':  'application/json' ,  
    //'Access-Control-Allow-Credentials':'true',
    //'Access-Control-Allow-Origin':'true'}), 
};

@Injectable()
export class WindowsAuth {
    private apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/api/';
    operationHide: boolean = true;
    private operationHideSource = new BehaviorSubject<boolean>(this.operationHide);
    operationHide$ = this.operationHideSource.asObservable();
    //rden 05-23-2024 (created variable in MainHeaderFooterService so MainLandingPageComponent can use stored value from MainHeaderFooterComponent)
    // operationHide: boolean = true;
    

    // constructor include required import of component
    constructor(private httpClient: HttpClient, private _baseApiUrl: BaseApiUrl) 
    
    {
    }
    
    sfunctionCalled = '';
    
    getUserName(): Observable<WindowsAuthenticationModel[]> {
        
        this.sfunctionCalled =  'getUserName()';
        //Using the HTTP_INTERCEPTOR
        // return this.httpClient.get<WindowsAuthenticationModel[]>(this._baseApiUrl.BaseApi + 'getAuthentication', httpOptions).pipe(catchError(this.handleError));
        // return this.httpClient.get<WindowsAuthenticationModel[]>(this._baseApiUrl.BaseApi + 'getAuthentication').pipe(catchError(this.handleError));
        return this.httpClient.get<WindowsAuthenticationModel[]>(this.apiUrl + 'getAuthentication').pipe(catchError(this.handleError));

        
    }

    getOperationHide(): boolean {
        return this.operationHide;
      }
    
      setOperationHide(value: boolean) {
        this.operationHide = false;
        this.operationHideSource.next(value);
      }

    // Handle Error function which return errors related web api calls
    private handleError(errorResponse: HttpErrorResponse) {
        if (errorResponse.error instanceof ErrorEvent) {
            console.error('MainHeaderFooterService: from function[' + this.sfunctionCalled  + '],Client Side Error: ' + errorResponse.error.message + ',Status:' + errorResponse.status);
        } else {
            console.error('MainHeaderFooterService:from function[' + this.sfunctionCalled  + '],Server Side Error: ' + errorResponse.error.message + ',Status:' + errorResponse.status);
        }
        return throwError(errorResponse);
    }
}
