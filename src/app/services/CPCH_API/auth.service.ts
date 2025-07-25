// used for authentication and checking AD groups
import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { WindowsAuthenticationModel } from '../../models/header.model';
import { User } from '../../models/common-data-interface';
import { ActiveDirectoryGroupsModel, ActiveDirectorySecurityModel } from '../../models/Authentication.model';
import { BaseApiUrl } from '../../base-api-url';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  // private apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/Authentication/Authentication/';
  apiUrl = this._baseApiUrl.BaseApi + 'Authentication/Authentication/';
  private headers = new HttpHeaders({ 'Content-Type': 'application/json' });
  private currentUserSubject: BehaviorSubject<User>;
  public currentUserModel: Observable<User>;
  public username: string = '';
  private operationHide = true;
  private operationHideSource = new BehaviorSubject<boolean>(this.operationHide);
  operationHide$ = this.operationHideSource.asObservable();

  ActiveDirectoryGroups!: ActiveDirectoryGroupsModel[];
  ActiveDirectorySecurity: ActiveDirectorySecurityModel = {
    username: '',
    email: '',
    displayname: '',
    groups: []
  };

  private adGroupsLoadedSource = new BehaviorSubject<boolean>(false);  // BehaviorSubject to track if AD groups are loaded
  adGroupsLoaded$ = this.adGroupsLoadedSource.asObservable();  // Observable to be subscribed by components

  constructor(private http: HttpClient, private _baseApiUrl: BaseApiUrl) {
    const storedUser = localStorage.getItem('currentUser');
    this.currentUserSubject = new BehaviorSubject<User>(storedUser ? JSON.parse(storedUser) : null);
    this.currentUserModel = this.currentUserSubject.asObservable();
    this.loadUserADGroups();  // Load AD groups when the service is initialized

  }

  // Load Active Directory groups on service initialization
  private loadUserADGroups(): void {
    this.getUserADGroups().subscribe(
      (value) => {
        this.ActiveDirectorySecurity = value;
        this.adGroupsLoadedSource.next(true);  // Mark that AD groups are loaded
      },
      (error) => {
        console.error('Error loading AD groups:', error);
        this.adGroupsLoadedSource.next(false);  // If there's an error, indicate that data couldn't be loaded
      }
    );
  }

  // Handle operation hide/show
  getOperationHide(): boolean {
    return this.operationHide;
  }

  setOperationHide(value: boolean) {
    this.operationHide = value;
    this.operationHideSource.next(value);
  }

  // Get AD Username
  getADUsername(): string {
    return this.ActiveDirectorySecurity.username;
  }

  // Check if user has admin access
  getAdminAccess(): boolean {
    // return false; // uncomment this and in getOpAccess to be in Operator Mode
    return this.ActiveDirectorySecurity.groups.some(group => 
      group.groupName === "AMERICAS\\DOF-CokeCoalShiftReportAdmin" && group.isInGroup
    );
  }

  // Check if user has admin access
  getOpAccess(): boolean {
    // return true; // ^ uncomment this
    return this.ActiveDirectorySecurity.groups.some(group => 
      group.groupName === "AMERICAS\\DOF-CokeCoalShiftReportUsers" && group.isInGroup
    );
  }

      // Check if user has admin access
  getUserAccess(): boolean {
    //return true; // test
    return this.ActiveDirectorySecurity.groups.some(group => 
      group.groupName === "AMERICAS\\DOF-CokeCoalShiftReportView" && group.isInGroup
    );
  }

  // Get AD groups
  getUserADGroups(): Observable<ActiveDirectorySecurityModel> {
    return this.http
      .get<ActiveDirectorySecurityModel>(`${this.apiUrl}getADGroups`, { headers: this.headers })
      .pipe(catchError(this.handleError));
  }

  // Get Windows Authentication
  getUserName(): Observable<WindowsAuthenticationModel[]> {
    // Call the API and subscribe to store the username from the response
    this.http
      .get<WindowsAuthenticationModel[]>(`${this.apiUrl}getAuthentication`)
      .pipe(catchError(this.handleError))
      .subscribe(response => {
        // Assuming `response[0].username` exists and is the correct field
        this.username = response[0].OS_User_Name.toUpperCase();
      });
    
    // Return the observable so other components can subscribe to it if needed
    return this.http
      .get<WindowsAuthenticationModel[]>(`${this.apiUrl}getAuthentication`)
      .pipe(catchError(this.handleError));
  }
  

  // Get AD string list
  getOpADStringList(): string[] {
    return ['AMERICAS\\DOF-CokeCoalShiftReportAdmin'];
  }

  // Get AD string list
  getUserADStringList(): string[] {
    return ['AMERICAS\\DOF-CokeCoalShiftReportUsers'];
  }

      // Get AD string list
  getViewADStringList(): string[] {
    return ['AMERICAS\\DOF-CokeCoalShiftReportView'];
  }

  // Error handling
  private handleError(error: HttpErrorResponse): Observable<never> {
    if (error.error instanceof ErrorEvent) {
      console.error('Client Side Error:', error.error.message);
    } else {
      console.error(`Server Side Error: ${error.status}. Message: ${error.message}`);
    }
    return throwError('Server error - is the REST server running?');
  }

  // Current User access
  public get currentUserValue(): User {
    return this.currentUserSubject.value;
  }
}
