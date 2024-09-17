import { Component, OnInit, Injectable, ViewEncapsulation, ViewChild, Inject, HostListener  } from '@angular/core';
import moment from 'moment';
import { Router, NavigationEnd} from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterModule } from '@angular/router';
import { WindowsAuth } from '../windowsAuth.service';
import { WindowsAuthenticationModel} from '../Models/header.model';
import { MatDialogRef, MatDialog, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconRegistry } from '@angular/material/icon';
import { MatTableDataSource } from '@angular/material/table';
import { MatSort } from '@angular/material/sort';
import { RouterLinkActive } from '@angular/router';
import { MatMenuTrigger, MatMenu } from '@angular/material/menu';
import { SaveChangesService } from '../save-changes.service';

import { DomSanitizer } from '@angular/platform-browser';
// import { ErrorConfirmDialogComponent, ConfirmationErrorOKDialogComponent, ConfirmationDialogComponent } from '../ConfirmDialog/confirmation-dialog.component';
// import { AddEditBannerDialogComponent} from '../add-edit-banner-dialog/add-edit-banner-dialog.component';


//AMOS-TEST-APRIL7,2021 - tryint to call AUDIT function
// import {  UpdateTabDataModel}  from '../Models/landing-page.model';

//rden 05-23-2024 (To use for ActiveDirectory)
import { AuthServiceService } from '../auth-service.service';

// import { UserCd } from '../Models/User';
// import { AnnotRestService } from '../Annotation/annot-rest.service';
// import { AnnotCompService } from '../Annotation/annot-comp.service';
import { MatInputModule } from '@angular/material/input';
import { TabService } from '../tab.service';



@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})

@Injectable()
export class HeaderComponent implements OnInit {
  navLinks: any[];
  mainMenu!: MatMenuTrigger;
  activeLinkIndex = -1;
  activeLink: any;
  Current_DateTime: string = '';
  UserName!: string;
  Login!: string;
  WindowsAuthentication!: WindowsAuthenticationModel[];
  operation_hide = true;
  highlightedAction = false;

  // _userCds : UserCd[];
  // someUser : string;

  // User_List: any[] = [
  //   {
  //     Index: 0,
  //     OS_User_Name: 'amosca',
  //     Full_Name: 'Angelo Mosca'
  //   }, {
  //     Index: 1,
  //     OS_User_Name: 'ktaylor',
  //     Full_Name: 'Karen Taylor'
  //   }, {
  //     Index: 2,
  //     OS_User_Name: 'vvaculik',
  //     Full_Name: 'Vit Vaculik'
  //   }, {
  //     Index: 3,
  //     OS_User_Name: 'mwemekam',
  //     Full_Name: 'Mark Wemekamp'
  //     },
  //      {
  //       Index: 4,
  //       OS_User_Name: 'mtolton',
  //       Full_Name: 'Mike Tolton'
  //     },
  //     {
  //       Index: 5,
  //       OS_User_Name: 'vroy',
  //       Full_Name: 'Vince Roy'
  //     },
  //     {
  //       Index: 6,
  //       OS_User_Name: 'rdennis',
  //       Full_Name: 'Rachel Dennis'
  //     }

  // ];

    // Confirmation Dialog
  // dialogRef: MatDialogRef<ConfirmationDialogComponent>;
  // ErrorOKdialogRef: MatDialogRef<ConfirmationErrorOKDialogComponent>;

  currentTab: string;

  constructor(
    private AuthService: AuthServiceService, 
    private WindowsAuth: WindowsAuth, 
    private router: Router,
    private dialog: MatDialog,
    iconRegistry: MatIconRegistry,
    sanitizer: DomSanitizer,
    private saveChanges: SaveChangesService,
    private tabService: TabService

  ) {


    this.navLinks = [
      { label: 'Shifts', link: '/shifts'},
      { 
        label: 'Main', 
        link: '/main', disabled: !this.highlightedAction 
      },
      { label: 'Scraper Log', link: '/scraper-log', disabled: !this.highlightedAction  },
      { label: 'Coke Plant 2', link: '/coke-plant-2', disabled: !this.highlightedAction  },
      { label: 'Coke Plant 3', link: '/coke-plant-3', disabled: !this.highlightedAction  },
      { label: 'Coal KPI\'s', link: '/coal-kpis' },
      { label: 'Blend Change', link: '/blend-change' },
    ];

    this.currentTab = this.router.url;

  }

  // isSelected(route: string): boolean {
  //   return this.router.url === route;
  // }

  // isSelected(route: string): boolean {
  //   console.log("isSelected ran");
  //   return this.router.isActive(route, true);
  // }

  retreivedAllData: boolean = false;

  ngOnInit(): void {

    this.checkHighlightedAction();
    this.updateNavLinksBasedOnAction();

    this.AuthService.getUserADGroups().subscribe(
      (value)=> {
        console.log("ADCalled, value is "+JSON.stringify(value) + "--And the AuthService.ActiveDirectorySecurity is set ");
        this.AuthService.ActiveDirectorySecurity=value;
        this.getAdministratorAccess(); // check if user has admin access
        this.retreivedAllData=true;
      },
      (error) => {console.log('Cant get getUserADGroups() ', error); }
    )

  //   this.router.events.subscribe((res) => {
  //     this.activeLinkIndex = this.navLinks.indexOf(this.navLinks.find(tab => tab.link === '.' + this.router.url));
  // });

  this.tabService.getTabsEnabled().subscribe(enabled => {
    this.highlightedAction = enabled;
    this.updateNavLinksBasedOnAction();
  });

  this.router.events.subscribe(event => {
    if (event instanceof NavigationEnd) {
      this.currentTab = this.router.url;
      this.updateActiveLink();
    }
  });
  // this.updateActiveLink();

    // this.restService.getUserPA().subscribe(  
    //   (usercds: UserCd[]) => {
    //     this._userCds = usercds;
    //     console.log("User  called" + this._userCds);    
    //   }
    // );
    // this.someUser = this.compService.getUser();
    
    setInterval(() => {
      this.Current_DateTime = moment().format('ddd MMM Do YYYY h:mm:ss A');      
    }, 1000); // Updates the time every second

    this.getUserName();

    this.currentTab = this.router.url; // Initialize the current tab

    

  }

  updateNavLinksBasedOnAction() {
    this.navLinks = this.navLinks.map(tab => {
      if (['/main', '/scraper-log', '/coke-plant-2', '/coke-plant-3'].includes(tab.link)) {
        tab.disabled = !this.highlightedAction;
      }
      return tab;
    });
  }

  checkHighlightedAction() {
    // Simulating the highlightedAction check
    if (this.highlightedAction === null) {
      // Disable specific tabs
      this.navLinks = this.navLinks.map(tab => {
        if (['/main', '/scraper-log', '/coke-plant-2', '/coke-plant-3'].includes(tab.link)) {
          tab.disabled = true;
        }
        return tab;
      });
    }
  }

  // onTabChange(newTab: string): void {
  //     this.saveChanges.getUnsavedChanges().subscribe(hasUnsavedChanges => {
  //       if (hasUnsavedChanges) {  // If there are unsaved changes
  //         const confirmed = confirm('You have unsaved changes. Do you want to save them before switching tabs?');
  //         if (confirmed) {
  //           // Save changes and switch tabs if user confirms
  //           this.saveChanges.saveChanges().subscribe(() => {
  //             this.currentTab = newTab;
  //             this.router.navigate([newTab]);
  //           });
  //         } 
          
  //       } else {
  //         // No unsaved changes, proceed to switch tabs
  //         this.currentTab = newTab;
  //         this.router.navigate([newTab]);
  //       }
  //     });
    
  // }

 updateActiveLink() {
    this.activeLink = this.navLinks.find(link => this.router.url.startsWith(link.link));
  }

  isSelected(route: string): boolean {
    return this.router.isActive(route, true);
  }


  // updateActiveLink() {
  //   const url = this.router.url;
  //   this.activeLink = this.navLinks.find(link => url.startsWith(link.link));
  // }

  toggleMainMenu(event: Event) {
    event.preventDefault();
    this.router.navigate(['/main']).then(() => {
      if (this.mainMenu) {
        this.mainMenu.openMenu();
      }
    });
  }

  // isActiveMainTab(link: any): boolean {
  //   if (!link.subLinks) {
  //     return this.router.isActive(link.link, false);
  //   } else {
  //     for (const subLink of link.subLinks) {
  //       if (this.router.isActive(subLink.link, false)) {
  //         return true;
  //       }
  //     }
  //     return false;
  //   }
  // }
  

  isActiveMainTab(link: string): boolean {
    // Add logic to determine if the tab is active
    return this.router.url === link;
  }
  


  getAdministratorAccess() {
    const isAdmin = this.AuthService.getAdminAccess();
    this.WindowsAuth.setOperationHide(!isAdmin);
    this.operation_hide = this.WindowsAuth.getOperationHide();
    console.log("admin: " + isAdmin);
    return isAdmin;
  }

  getUserName() 
  {
    //AMOS-Oct 27,2022-testing the updated function of WindowsAuthentication
    //If I ALREADY HAVE the username

    // get user name Web API call
     this.WindowsAuth.getUserName().subscribe((WindowsAuthenticationData) => {
      this.WindowsAuthentication = WindowsAuthenticationData;
      // console.log(this.WindowsAuthentication);
      if (this.WindowsAuthentication.length === 0)
      {
        console.log('Web API Error - WindowsAuthentication.length is empty.');
      } 
      else 
      {
        // create username session variable
        this.UserName = this.WindowsAuthentication[0].Full_User_Name;
        this.Login = this.WindowsAuthentication[0].OS_User_Name;
        localStorage.setItem('Full_Name', this.WindowsAuthentication[0].Full_User_Name);
        localStorage.setItem('OS_User_Name', this.WindowsAuthentication[0].OS_User_Name);
      
        //AMOS-TESTING ONLY
        /*
        this.WindowsAuthentication[0].OS_User_Name = 'amosca';
        this.WindowsAuthentication[0].Full_User_Name =  'AMOS-HARDCODED';
        this.UserName = 'AMOS-HARDCODED';
        localStorage.setItem('Full_Name', 'AMOS-HARDCODED');
        localStorage.setItem('OS_User_Name', 'amosca');
        */
        
        //console.log('getUserName:OS_User_name:' +  this.WindowsAuthentication[0].OS_User_Name);

      //not needed anymore since User_List not being used for Admin Access (replaced code with getAdministratorAccess())
      //   for (let i = 0; i < this.User_List.length; i++) {
      //     if (this.WindowsAuthentication[0].OS_User_Name === this.User_List[i].OS_User_Name) {
      //       this.operation_hide = false;
      //     }
      //   }
     }
    }, (error) => {
      // this.openErrorOKDialog(error['error']['Message']);
    }
    
    );
  }

  ClicktoHomeComponent() {
    this.router.navigate(['/']);
  }

}
