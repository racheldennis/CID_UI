import { Injectable } from '@angular/core';
import { HttpClient,HttpErrorResponse,HttpParams, HttpHeaders} from '@angular/common/http';
import { Observable, BehaviorSubject,throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from './Models/common-data-interface';
import { BaseApiUrl } from './base-api-url';
import {ActiveDirectorySecurityModel} from './Models/Authentication.model';
import {ActiveDirectoryGroupsModel} from './Models/Authentication.model';

import { catchError } from 'rxjs/operators';

//rden 05-23-2024 (For retrieving API getADGroups for ActiveDirectory)

@Injectable({
  providedIn: 'root'
})
// Not currently being used, just seemed useful
export class AuthServiceService  {
    private apiUrl = 'http://dofpavmwebdev/Launch/LaunchAPI/api/';

    ActiveDirectoryGroups!: ActiveDirectoryGroupsModel[];
    ActiveDirectorySecurity!: ActiveDirectorySecurityModel;
    
  private currentUserSubject: BehaviorSubject<User>;
  public currentUserModel: Observable<User>;


  private headers = new HttpHeaders({'Content-Type': 'application/json'});
  constructor(private http: HttpClient, private _baseApiUrl: BaseApiUrl) {
    const storedUser = localStorage.getItem('currentUser');
    this.currentUserSubject = new BehaviorSubject<User>(storedUser ? JSON.parse(storedUser) : {} as User);
    this.currentUserModel = this.currentUserSubject.asObservable();


      // this.httpOptions.headers.append('Access-Control-Allow-Origin', '*');
      // this.httpOptions.headers.append('Content-Type', 'application/json');
      // this.httpOptions.headers.append('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8')
     

      
  }

 

  // httpOptions = {
  //   //headers: new HttpHeaders({ 'Content-Type':  'application/json'}), 
  //   //withCredentials: true
  // }



  public get currentUserValue(): User {
      return this.currentUserSubject.value;
  }

    
//AMOS-Mar 16,2022- https://www.codegrepper.com/code-examples/javascript/how+to+fix+cors+in+angular
  public getUserADGroups(): Observable<ActiveDirectorySecurityModel> 
  {
    // console.log(this.httpOptions);
    // return this.http.get<ActiveDirectorySecurityModel>(this._baseApiUrl.BaseApi+'getADGroups').pipe(catchError(this.handleError));
        return this.http.get<ActiveDirectorySecurityModel>(this.apiUrl+'getADGroups').pipe(catchError(this.handleError));

   
  }

  getADStringList(){
    let ADString: string[]=[ "AMERICAS\\DOF-PA_LaunchAppAdmin"]
    return(ADString);
 
  
 
  }

  getAdminAccess(): boolean {
    if (this.ActiveDirectorySecurity && this.ActiveDirectorySecurity.groups) {
      const adminGroup = this.ActiveDirectorySecurity.groups.find(x => x.groupName === "AMERICAS\\DOF-PA_LaunchAppAdmin");
      return adminGroup ? adminGroup.isInGroup : false;
    }
    return false;
  }

 getADUsername(){
   
  return( this.ActiveDirectorySecurity.username);
}

 private handleError (error: HttpErrorResponse )  {
  if(error.error instanceof ErrorEvent){
    // Client error
    console.error('Http communication error:', error.error.message )
  } else {
    // Server error
    console.error(`Server error: ${error.status}. Message body: ${error.message}`)
  }
  return throwError( 'Server error - is the REST server running?');
}

//httpOptions = {
//
//    'Content-Type':  'application/json'
//  }),
//  //withCredentials: true
//


}



