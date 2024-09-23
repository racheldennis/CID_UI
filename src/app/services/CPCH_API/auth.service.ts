import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { WindowsAuthenticationModel } from '../../Models/header.model';
import { User } from '../../Models/common-data-interface';
import { ActiveDirectoryGroupsModel, ActiveDirectorySecurityModel } from '../../Models/Authentication.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = 'http://passtg/cml2/coke_apis/CPCH_API/api/';
  private headers = new HttpHeaders({ 'Content-Type': 'application/json' });
  private currentUserSubject: BehaviorSubject<User>;
  public currentUserModel: Observable<User>;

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

  constructor(private httpClient: HttpClient) {
    const storedUser = localStorage.getItem('currentUser');
    this.currentUserSubject = new BehaviorSubject<User>(storedUser ? JSON.parse(storedUser) : null);
    this.currentUserModel = this.currentUserSubject.asObservable();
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
  getAdminAccess(): boolean | undefined {
    return this.ActiveDirectorySecurity.groups.find(
      (x) => x.groupName === 'AMERICAS\\DOF-CokeCoalShiftReportUsers'
    )?.isInGroup;
  }

  // Get AD groups
  getUserADGroups(): Observable<ActiveDirectorySecurityModel> {
    return this.httpClient
      .get<ActiveDirectorySecurityModel>(`${this.apiUrl}getADGroups`, { headers: this.headers })
      .pipe(catchError(this.handleError));
  }

  // Get Windows Authentication
  getUserName(): Observable<WindowsAuthenticationModel[]> {
    return this.httpClient
      .get<WindowsAuthenticationModel[]>(`${this.apiUrl}getAuthentication`)
      .pipe(catchError(this.handleError));
  }

  // Get AD string list
  getADStringList(): string[] {
    return ['AMERICAS\\DOF-PA_LaunchAppAdmin'];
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
