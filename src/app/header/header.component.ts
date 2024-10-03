import { Component, OnInit, Injectable, ViewEncapsulation, ViewChild, Inject, HostListener  } from '@angular/core';
import moment from 'moment';
import { Router, NavigationEnd} from '@angular/router';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterModule } from '@angular/router';
import { WindowsAuthenticationModel} from '../models/header.model';
import { MatDialogRef, MatDialog, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconRegistry } from '@angular/material/icon';
import { MatTableDataSource } from '@angular/material/table';
import { MatSort } from '@angular/material/sort';
import { RouterLinkActive } from '@angular/router';
import { MatMenuTrigger, MatMenu } from '@angular/material/menu';
import { SaveChangesService } from '../services/save-changes.service';
import { DomSanitizer } from '@angular/platform-browser';
import { MatInputModule } from '@angular/material/input';
import { TabService } from '../services/tab.service';
import { AuthService } from '../services/CPCH_API/auth.service';



@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})

@Injectable()
export class HeaderComponent implements OnInit { 
  navLinks!: any[]; // Array for storing tab links
  mainMenu!: MatMenuTrigger; // Main menu trigger variable
  activeLinkIndex = -1; // Index of the active link
  activeLink: any; // Currently active link
  current_DateTime: string = ''; // Current date and time string
  userName!: string; // Logged-in user's name
  login!: string; // User login name (OS)
  windowsAuthentication!: WindowsAuthenticationModel[]; // Array to hold Windows authentication data
  operation_hide = true; // Boolean to hide certain operations based on access
  highlightedAction = false; // Boolean to track whether tabs should be enabled
  retreivedAllData = false;
  currentTab: string; // Holds the currently selected tab
  isAdmin: boolean = false;
  isOp: boolean = false;

  mainNavLinks: any[];  // Main Navigation Links
  subNavLinks: any[];   // Sub Navigation Links for the Shifts

  constructor(
    private authService: AuthService, 
    private router: Router,
    private dialog: MatDialog,
    iconRegistry: MatIconRegistry,
    sanitizer: DomSanitizer,
    private saveChanges: SaveChangesService,
    private tabService: TabService

  ) {
    // Initialize navigation links for the header tabs
    // this.mainNavLinks = [
    //   { label: 'Shifts', link: '/shifts' },
    //   { label: 'Main', link: '/main', disabled: !this.highlightedAction },
    //   { label: 'Scraper Log', link: '/scraper-log', disabled: !this.highlightedAction },
    //   { label: 'Coke Plant 2', link: '/coke-plant-2', disabled: !this.highlightedAction },
    //   { label: 'Coke Plant 3', link: '/coke-plant-3', disabled: !this.highlightedAction },
    //   { label: 'Coal KPI\'s', link: '/coal-kpis' },
    //   { label: 'Blend Change', link: '/blend-change' },
    // ];

     // Initialize the Main Navigation Links
     this.mainNavLinks = [
      { label: 'Shifts', link: '/shifts' },
      { label: 'Coal KPI\'s', link: '/coal-kpis' },
      { label: 'Blend Change', link: '/blend-change' },
    ];

    // Initialize Sub Tab Links for Shifts
    this.subNavLinks = [
      { label: 'Main', link: '/main' },
      { label: 'Scraper Log', link: '/scraper-log' },
      { label: 'Coke Plant 2', link: '/coke-plant-2' },
      { label: 'Coke Plant 3', link: '/coke-plant-3' },
    ];


    this.currentTab = this.router.url; // Set the initial tab based on the router's current URL
  }

  ngOnInit(): void {
    this.checkHighlightedAction(); // Check if tabs should be enabled or disabled
    this.updateNavLinksBasedOnAction(); // Update tabs based on the highlighted action

    // Fetch user AD groups from the authService
    this.authService.getUserADGroups().subscribe(
      (value) => {
        console.log("ADCalled, value is " + JSON.stringify(value) + "--And the authService.ActiveDirectorySecurity is set ");
        this.authService.ActiveDirectorySecurity = value;
     // this.getAdministratorAccess(); // Check if the user has admin access
        this.isAdmin = this.authService.getAdminAccess();
        this.isOp = this.authService.getOpAccess();
        this.authService.setOperationHide(!(this.isAdmin || this.isOp));
        this.retreivedAllData = true; // Data retrieval flag
      },
      (error) => { console.log('Cant get getUserADGroups()', error); }
    );

    // Subscribe to tab enabling state from tabService
    this.tabService.getTabsEnabled().subscribe(enabled => {
      this.highlightedAction = enabled;
      this.updateNavLinksBasedOnAction();
    });

    // Listen for route changes to update the current tab
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.currentTab = this.router.url;
        this.updateActiveLink(); // Update the active tab link based on the URL
      }
    });

    // Set up an interval to update the current date and time every second
    setInterval(() => {
      this.current_DateTime = moment().format('ddd MMM Do YYYY h:mm:ss A'); // Format the date and time
    }, 1000);

    this.getUserName(); // Fetch the username from the authService
    this.currentTab = this.router.url; // Initialize the current tab based on the router's URL

    // this.highlightedAction = true;

    // this.router.events.subscribe(event => {
    //   if (event instanceof NavigationEnd) {
    //     this.currentTab = this.router.url;
    //     console.log('Route Changed to:', this.currentTab);
    //   }
    // });
  }

// if shift Log is selected then the following tabs is accessible to the user
  updateNavLinksBasedOnAction() {
    this.mainNavLinks = this.mainNavLinks.map(tab => {
      if (['/main', '/scraper-log', '/coke-plant-2', '/coke-plant-3'].includes(tab.link)) {
        tab.disabled = !this.highlightedAction;
      }
      return tab;
    });
  }

// check if shift log is selected
  checkHighlightedAction() {
    // Simulating the highlightedAction check
    if (this.highlightedAction === null) {
      // Disable specific tabs
      this.mainNavLinks = this.mainNavLinks.map(tab => {
        if (['/main', '/scraper-log', '/coke-plant-2', '/coke-plant-3'].includes(tab.link)) {
          tab.disabled = true;
        }
        return tab;
      });
    }
  }


  // Check if the 'Shifts' tab is active and if highlightedAction is true
  isShiftTabActive(): boolean {
    console.log('Checking if Shift Tab is active');
    console.log('Current Route:', this.router.url);
    console.log('highlightedAction:', this.highlightedAction);
  
    // Only return true if the current tab is 'Shifts' and highlightedAction is true
    const isShiftRoute = this.router.url === '/shifts' || this.subNavLinks.some(sub => this.router.url.startsWith(sub.link));
    return isShiftRoute && this.highlightedAction;
  }

  onTabChange(newTab: string): void {
      this.saveChanges.getUnsavedChanges().subscribe(hasUnsavedChanges => {
        if (hasUnsavedChanges) {  // If there are unsaved changes
          const confirmed = confirm('You have unsaved changes. Do you want to save them before switching tabs?');
          if (confirmed) {
            // Save changes and switch tabs if user confirms
            this.saveChanges.saveChanges().subscribe(() => {
              this.currentTab = newTab;
              this.router.navigate([newTab]);
            });
          } 
          
        } else {
          // No unsaved changes, proceed to switch tabs
          this.currentTab = newTab;
          this.router.navigate([newTab]);
        }
      });
    
  }

  // Update the currently active tab based on the router URL
  updateActiveLink() {
    this.activeLink = this.mainNavLinks.find(link => this.router.url.startsWith(link.link));
  }

  // Check if a specific route is selected
  isSelected(route: string): boolean {
    return this.router.isActive(route, true);
  }


  // updateActiveLink() {
  //   const url = this.router.url;
  //   this.activeLink = this.mainNavLinks.find(link => url.startsWith(link.link));
  // }

  // Navigate to the main menu and open it
  toggleMainMenu(event: Event) {
    event.preventDefault();
    this.router.navigate(['/main']).then(() => {
      if (this.mainMenu) {
        this.mainMenu.openMenu(); // Open the main menu if the menu trigger exists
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
  
  // Determine if the main tab is active based on the link
  isActiveMainTab(link: string): boolean {
    // Add logic to determine if the tab is active
    return this.router.url === link;
  }
  

  // Fetch administrator access from authService and hide operations based on admin status
  getAdministratorAccess() {
    const isAdmin = this.authService.getAdminAccess();
    this.authService.setOperationHide(!isAdmin); // Hide operations if the user is not an admin
    this.operation_hide = this.authService.getOperationHide();
    console.log("admin: " + isAdmin);
    return isAdmin;
  }

  // Fetch the username from the authentication service
  getUserName() {
    this.authService.getUserName().subscribe((WindowsAuthenticationData) => {
      this.windowsAuthentication = WindowsAuthenticationData; // Set Windows authentication data
      if (this.windowsAuthentication.length === 0) {
        console.log('Web API Error - windowsAuthentication.length is empty.');
      } else {
        this.userName = this.windowsAuthentication[0].Full_User_Name; // Set the user's full name
        this.login = this.windowsAuthentication[0].OS_User_Name; // Set the user's OS login name
        localStorage.setItem('Full_Name', this.windowsAuthentication[0].Full_User_Name); // Save full name to localStorage
        localStorage.setItem('OS_User_Name', this.windowsAuthentication[0].OS_User_Name); // Save OS username to localStorage
      }
    }, (error) => {
      // Handle error (optional)
    });
  }

  // Navigate to the home component when clicked
  homeClicked() {
    this.router.navigate(['/home']);
  }

  // Set the current tab based on navigation
  setCurrentTab() {
    this.currentTab = this.router.url;
  }

}
