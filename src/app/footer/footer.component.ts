import { Component, OnInit, OnDestroy, ViewChild, TemplateRef } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { WindowsAuthenticationModel } from '../models/header.model';
import { AuthService } from '../services/CPCH_API/auth.service';
import { CoalShiftService } from '../services/CPCH_API/coal-shift.service';
import { EmplModel } from '../models/CPCH_API.model';
import { MatDialog } from '@angular/material/dialog';


@Component({
    selector: 'app-footer',
    templateUrl: './footer.component.html',
    styleUrls: ['./footer.component.css'],
    standalone: false
})
export class FooterComponent implements OnInit, OnDestroy {
  @ViewChild('employeeDialogTemplate') employeeDialogTemplate!: TemplateRef<any>; // Reference to the dialog template

  operation_hide = true;
  user! : string;
  WindowsAuthentication!: WindowsAuthenticationModel[];
  private subscription!: Subscription;
  private cokesubscription!: Subscription;
  employeeData!: any; // To hold the fetched employee data
  userRole: string = 'USER'; // To store the role (ADMIN, OPERATOR, USER)
  authenticatedUser: string | null = null;
  adminAccess!: boolean;
  opAccess!: boolean;

  
  constructor(private router: Router, private authService: AuthService, private dialog: MatDialog, private coalShiftService: CoalShiftService) { }

  ngOnInit(): void {
    this.subscription = this.authService.operationHide$.subscribe({
      next: value => {
        this.operation_hide = value;
      },
      error: err => {
        console.error('Error occurred while subscribing to operationHide$: ', err);
      }
    });

    this.getUser();

    // this.loadData(1, 2); // Example values for plantNo and battNo

  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  // when user clicks contact us it will generate email to send
  onEmailClick() {
    this.authService.getUserName().subscribe((WindowsAuthenticationData) => {
      this.WindowsAuthentication = WindowsAuthenticationData;
      if (this.WindowsAuthentication && this.WindowsAuthentication.length > 0) {
        const userName = this.WindowsAuthentication[0].OS_User_Name;
        const emailRecipient = 'PACOKESUPPORT@HAMILTON.DOFASCO.CA';
        let emailInfo = `${emailRecipient}?subject=USER SUBMITTED REQUEST: CID APPLICATION ISSUE - SUPPORT REQUESTED`;
        emailInfo += `&body=Good day Process Automation Support Group,%0d%0a%0d%0aRe: Issue with: CID application or Report. Here are the details:%0d%0a%0d%0aRequestor Name: ${userName}%0d%0a%0d%0aThank you.`;
        location.href = `mailto:${emailInfo}`;
      }
    });
  }

  // Fetch employee data and open the dialog
  openEmployeeDetails(): void {
    this.coalShiftService.getEmployeeDataByUsername(this.user).subscribe({
      next: (data: EmplModel) => {
        // Create a new object for the displayed values, defaulting to an empty string if undefined
        this.employeeData = {
          EMPL_FULL_NAME: data.EMPL_FULL_NAME || '',
          NOVL_IDENT_NAME: data.NOVL_IDENT_NAME || '',
          INTERNET_ADDR_NAME: data.INTERNET_ADDR_NAME || '',
          EMPL_NO: data.EMPL_NO || '',
          DEPT_NAME: data.DEPT_NAME || '',
          SUPERVISOR_NAME: data.SUPERVISOR_NAME || ''
        };
        
        this.dialog.open(this.employeeDialogTemplate); // Open the dialog with the template
      },
      error: err => {
        console.error('Error fetching employee data:', err);
      }
    });
  }

  // Set the user's role based on access level
  setUserRole(): void {
    this.authService.getUserADGroups().subscribe(
      (value) => {
        this.authService.ActiveDirectorySecurity = value;
        this.adminAccess = this.authService.getAdminAccess();
        this.opAccess = this.authService.getOpAccess();
        if (this.authService.getAdminAccess()) {
          this.userRole = 'ADMIN';
        } else if (this.authService.getOpAccess()) {
          this.userRole = 'OPERATOR';
        } else if (this.authService.getUserAccess()) {
          this.userRole = 'USER';
         }

      },
      (error) => { console.log('Cant get getUserADGroups()', error); }
    );
  }

  getUser(): void {
    this.authService.getUserName().subscribe(
      (userData) => {
        this.user = userData[0].OS_User_Name;
        console.log('user:', this.user);
        this.setUserRole();
      },
      error => {
        console.error('Error fetching current user:', error);
      }
    );
  }

  // allowOp(){
  //   this.operation_hide = !this.operation_hide;
  //   this.authService.setOperationHide(this.operation_hide);

  // }
}
