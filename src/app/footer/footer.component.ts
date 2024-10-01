import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { WindowsAuthenticationModel } from '../models/header.model';
import { AuthService } from '../services/CPCH_API/auth.service';


@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent implements OnInit, OnDestroy {
  operation_hide = true;
  WindowsAuthentication!: WindowsAuthenticationModel[];
  private subscription!: Subscription;
  private cokesubscription!: Subscription;


  authenticatedUser: string | null = null;

  
  constructor(private router: Router, private authService: AuthService) { }

  ngOnInit(): void {
    this.subscription = this.authService.operationHide$.subscribe({
      next: value => {
        this.operation_hide = value;
      },
      error: err => {
        console.error('Error occurred while subscribing to operationHide$: ', err);
      }
    });

    // this.loadData(1, 2); // Example values for plantNo and battNo

  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onAdminClick() {
    // Navigate to the administration route
    this.router.navigate(['/admin']);
  }

  onEmailClick() {
    this.authService.getUserName().subscribe((WindowsAuthenticationData) => {
      this.WindowsAuthentication = WindowsAuthenticationData;
      if (this.WindowsAuthentication && this.WindowsAuthentication.length > 0) {
        const userName = this.WindowsAuthentication[0].OS_User_Name;
        const emailRecipient = 'PACOKESUPPORT@HAMILTON.DOFASCO.CA';
        let emailInfo = `${emailRecipient}?subject=USER SUBMITTED REQUEST: CID APPLICATION ISSUE - SUPPORT REQUESTED`;
        emailInfo += `&body=Good day Process Automation Support Group,%0d%0a%0d%0aRe: Issue with: CID application or Report. Here are the details:%0d%0a%0d%0aRequestor Name: ${this.authenticatedUser}%0d%0a%0d%0aThank you.`;
        location.href = `mailto:${emailInfo}`;
      }
    });
  }

  // allowOp(){
  //   this.operation_hide = !this.operation_hide;
  //   this.authService.setOperationHide(this.operation_hide);

  // }
}
