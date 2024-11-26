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
import { MatSnackBar } from '@angular/material/snack-bar';
import { CoalShiftService } from '../services/CPCH_API/coal-shift.service';
import { Subscription } from 'rxjs';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { StateService } from '../services/state.service';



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
  retrievedAllData = false;
  currentTab: string; // Holds the currently selected tab
  adminAccess: boolean = false;
  opAccess: boolean = false;
  userAccess: boolean = true;
  isUser: boolean = false;
  tabAsterick: boolean = false;
  selectedShift: number | null = null;
  warn = true;
  private adGroupsLoadedSubscription!: Subscription;
  private isAdGroupsLoaded: boolean = false; // Flag to track if AD groups are loaded
  confirmed = false;
  
  mainNavLinks: any[];  // Main Navigation Links
  subNavLinks: any[];   // Sub Navigation Links for the Shifts
  dropdownLinks: any[];   // Dropdown Link Tabs for the Links Tab

  constructor(
    private authService: AuthService, 
    private router: Router,
    private dialog: MatDialog,
    iconRegistry: MatIconRegistry,
    sanitizer: DomSanitizer,
    private saveChangesService: SaveChangesService,
    public tabService: TabService,
    private snackBar: MatSnackBar,
    private coalShiftService: CoalShiftService,
    private stateService: StateService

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



    // this.navLinks = [
    //   { label: 'Shifts', link: '/shifts' },
    //   { label: 'Main', link: '/main', disabled: !this.highlightedAction },
    //   { label: 'Scraper Log', link: '/scraper-log', disabled: !this.highlightedAction },
    //   { label: 'Coke Plant 2', link: '/coke-plant-2', disabled: !this.highlightedAction },
    //   { label: 'Coke Plant 3', link: '/coke-plant-3', disabled: !this.highlightedAction },
    //   { label: 'Coal KPI\'s', link: '/coal-kpis' },
    //   { label: 'Blend Change', link: '/blend-change' },
    // ];


    //  Initialize the Main Navigation Links and sub tab links
     this.mainNavLinks = [
      { label: 'Shifts', link: '/shifts' },
      { label: 'Coal KPI\'s', link: '/coal-kpis' },
      { label: 'Blend Change', link: '/blend-change' },
      // { label: 'Links'},
    ];

    // Initialize Sub Tab Links for Shifts
    this.subNavLinks = [
      { label: 'Main', link: '/main' },
      { label: 'Scraper Log', link: '/scraper-log' },
      { label: 'Coke Plant 2', link: '/coke-plant-2' },
      { label: 'Coke Plant 3', link: '/coke-plant-3' },
    ];

    this.dropdownLinks = [
      { label: 'Link 1', url: 'https://example.com/link1' },
      { label: 'Link 2', url: 'https://example.com/link2' },
      { label: 'Link 3', url: 'https://example.com/link3' },
      { label: 'Link 4', url: 'https://example.com/link4' },
    ];


    this.currentTab = this.router.url; // Set the initial tab based on the router's current URL
  }

  ngOnInit(): void {
    // Subscribe to adGroupsLoaded$ to wait for AD groups to load
    this.adGroupsLoadedSubscription = this.authService.adGroupsLoaded$.subscribe({
      next: (isLoaded) => {
        if (isLoaded) {
          this.isAdGroupsLoaded = true;
          console.log('AD groups loaded, proceeding with component initialization...');
          this.initializeComponent();
        } else {
          console.log('Waiting for AD groups to load...');
        }
      },
      error: (error) => {
        console.error('Error checking AD groups loading:', error);
      }
    });
  }

  initializeComponent(): void {
    this.getSelectedShift();
    this.checkHighlightedAction(); // Check if tabs should be enabled or disabled
    this.updateNavLinksBasedOnAction(); // Update tabs based on the highlighted action

    // Fetch user AD groups from the authService
    // this.authService.getUserADGroups().subscribe(
    //   (value) => {
    //     // console.log("ADCalled, value is " + JSON.stringify(value) + "--And the authService.ActiveDirectorySecurity is set ");
    //     this.authService.ActiveDirectorySecurity = value;
    //  // this.getAdministratorAccess(); // Check if the user has admin access
    //     this.adminAccess = this.authService.getAdminAccess();
    //     console.log('adminaccess header', this.adminAccess)
    //     this.opAccess = this.authService.getOpAccess();
    //     this.authService.setOperationHide(!(this.adminAccess || this.opAccess));
    //     // this.authService.setOperationHide(true);
    //     this.retrievedAllData = true; // Data retrieval flag
    //   },
    //   (error) => { console.log('Cant get getUserADGroups()', error); }
    // );

    this.adminAccess = this.authService.getAdminAccess();
    this.opAccess = this.authService.getOpAccess();
    this.userAccess = this.authService.getUserAccess();
    console.log('ACCESS: ADMIN, OP, USER:', this.adminAccess, this.opAccess, this.userAccess);

    this.authService.setOperationHide(!(this.adminAccess || this.opAccess));
    // this.authService.setOperationHide(this.userAccess); // test user access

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

    this.updateSubNavLinkLabels();

    // this.highlightedAction = true;

    // this.router.events.subscribe(event => {
    //   if (event instanceof NavigationEnd) {
    //     this.currentTab = this.router.url;
    //     console.log('Route Changed to:', this.currentTab);
    //   }
    // });
  }

  @HostListener('window:beforeunload', ['$event'])
  async handleBeforeUnload(event: BeforeUnloadEvent): Promise<void> {
    this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      if (unsavedChanges) { 
        event.preventDefault();
        event.returnValue = ''; // Required for the browser to show a confirmation dialog
      }
    });
  }

  redirectTo(url: string) {
    window.open(url, '_blank'); // Opens the URL in a new tab
  }

// if shift Log is selected then the following tabs is accessible to the user
  updateNavLinksBasedOnAction() {
    // this.navLinks = this.navLinks.map(tab => {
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
      // this.navLinks = this.navLinks.map(tab => {
      this.mainNavLinks = this.mainNavLinks.map(tab => {
        if (['/main', '/scraper-log', '/coke-plant-2', '/coke-plant-3'].includes(tab.link)) {
          tab.disabled = true;
        }
        return tab;
      });
    }
  }


  // Check if the 'Shifts' tab is active and if highlightedAction is true for subtask bars
  isShiftTabActive(): boolean {
    // Only return true if the current tab is 'Shifts' and highlightedAction is true
    const isShiftRoute = this.router.url === '/shifts' || this.subNavLinks.some(sub => this.router.url.startsWith(sub.link));
    return isShiftRoute && this.highlightedAction;
  }

  getSelectedShift(){
    this.coalShiftService.getSelectedShiftRptNo().subscribe(selectedShift => {
      this.selectedShift = selectedShift.shiftRptNo;
      this.warn = selectedShift.warn;  
      // Check if selectedShift is 0 or null
      if (!this.operation_hide && (this.selectedShift === null || this.selectedShift === 0)) {
        this.highlightedAction = false;
        // this.tabAsterick = false;
        // this.tabService.setTabStatus(false);
      } else {
        this.highlightedAction = true;
      }
    });
  }

  updateSubNavLinkLabels() {
    console.log('updateSubNav ophide', this.operation_hide);
    if (!this.userAccess){
    let anyTabStatusTrue = false;
  
    this.subNavLinks = this.subNavLinks.map(link => {
      const tabStatus = this.tabService.getTabStatus(link.link);
      if (tabStatus && this.warn) {
        anyTabStatusTrue = true;
      }
      return {
        ...link,
        label: tabStatus && this.warn && this.currentTab != '/shifts'
          ? `${link.label.replace(/\*$/, '')} *` // Add a space before the asterisk
          : link.label.replace(/\s?\*$/, '')  // Remove any space and asterisk (if present)
      };
    });
  
    // Set tabAsterick based on whether any tabStatus is true
        this.tabAsterick = anyTabStatusTrue;
  }
  }
  

  onTabChange(newTab: string): void {
      this.confirmed = false;
    // if (this.saveChangesService.requiredNeeded == true){
    //   this.snackBar.open(
    //     'You have required fields that are not saved or initialized. Please fill out the following fields and save before switching tabs.',
    //     'Close',
    //     {
    //       duration: 5000, // Duration in milliseconds (5 seconds in this case)
    //       verticalPosition: 'bottom', // You can adjust the position as needed
    //       horizontalPosition: 'center',
    //       panelClass: ['warning-snackbar'], // Optional: Add a warning class for styling
    //     }
    //   );
    // }
    this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      if (unsavedChanges) {
        // Show the dialog and wait for the user's response
        this.confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, unsavedData);
        console.log('header confirmed', this.confirmed);
        
        if (this.confirmed) {
          // User clicked "OK" to save changes
          this.updateSubNavLinkLabels();
          console.log('currentTab newTab', this.currentTab, newTab, this.currentTab == newTab);
          this.currentTab == newTab ? window.location.reload() : this.router.navigate([newTab]);
          this.saveChangesService.setUnsavedChanges(false);
        } else {
          // User clicked "Cancel" to disregard changes
          // Stay on the current tab
          this.updateSubNavLinkLabels();
          this.router.navigate([this.currentTab]);
          // this.router.navigate([this.currentTab]);
        }
      } else {
        // No unsaved changes, proceed to switch tabs
        this.updateSubNavLinkLabels();
        this.router.navigate([newTab]);
        this.saveChangesService.setUnsavedChanges(false);
      }
      // this.updateSubNavLinkLabels();
      // this.router.navigate([this.currentTab]);
    });


  }

  // onTabChange(newTab: string): void {
  //   this.updateSubNavLinkLabels();
  //   if (this.saveChangesService.requiredNeeded == true){
  //     this.snackBar.open(
  //       'You have required fields that are not saved or initialized. Please fill out the following fields and save before switching tabs.',
  //       'Close',
  //       {
  //         duration: 5000, // Duration in milliseconds (5 seconds in this case)
  //         verticalPosition: 'bottom', // You can adjust the position as needed
  //         horizontalPosition: 'center',
  //         panelClass: ['warning-snackbar'], // Optional: Add a warning class for styling
  //       }
  //     );
  //   }
  //   this.saveChangesService.getUnsavedChanges().subscribe(({ unsavedChanges, unsavedData }) => {
  //     if (unsavedChanges) {  // If there are unsaved changes
  //       // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nPlease choose an option:\n- Click "OK" to save changes.\n- Click "Cancel" to disregard changes and switch tabs.`);
  //       const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nWould you like to leave this page? Your changes will be discarded if you proceed.\n\nClick "OK" to leave this page and discard changes.\nClick "Cancel" to stay on this page and save your changes.`);
  //       console.log('confirmed', confirmed);
  //       if (confirmed) {
  //         // User clicked "OK" to save changes
  //         this.currentTab = newTab;
  //         this.router.navigate([newTab]);
  //         this.saveChangesService.setUnsavedChanges(false);
  //       } else {
  //         // User clicked "Cancel" to disregard changes and switch tabs
  //         this.router.navigate([this.currentTab]);

  //       }
  
  //     } else {
  //       // No unsaved changes, proceed to switch tabs
  //       this.currentTab = newTab;
  //       this.router.navigate([newTab]);
  //       this.saveChangesService.setUnsavedChanges(false);
  //     }
  //   });
  // }

  // onTabChange(newTab: string): void {
  //   this.saveChanges.getUnsavedChanges().subscribe(({ unsavedChanges, unsavedData }) => {
  //     if (unsavedChanges) {
  //       const snackBarRef = this.snackBar.open(
  //         `You have unsaved changes: "${unsavedData}". Please ensure you save your changes, or they will be discarded.`,
  //         'Disregard',
  //         {
  //           duration: 5000,
  //           horizontalPosition: 'center',
  //           verticalPosition: 'bottom',
  //         }
  //       );

  //       this.currentTab = this.router.url;  
  //       // snackBarRef.onAction().subscribe(() => {
  //       //   // User clicked "Disregard"
  //       //   this.currentTab = newTab;
  //       //   this.router.navigate([newTab]);
  //       // });
  
  //       // // Prevent switching tabs if "Disregard" is not clicked
  //       // snackBarRef.afterDismissed().subscribe(() => {
  //       //   if (this.currentTab !== newTab) {
  //       //     // User didn't click "Disregard", so stay on the current tab
  //       //     this.currentTab = this.router.url;
  //       //   }
  //       // });
  //     } 
  //     // else {
  //     //   // No unsaved changes, proceed to switch tabs
  //     //   this.currentTab = newTab;
  //     //   this.router.navigate([newTab]);
  //     // }
  //   });
  // }
  


  // Update the currently active tab based on the router URL
  updateActiveLink() {
    this.activeLink = this.mainNavLinks.find(link => this.router.url.startsWith(link.link));
    // this.activeLink = this.navLinks.find(link => this.router.url.startsWith(link.link));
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
    const adminAccess = this.authService.getAdminAccess();
    this.authService.setOperationHide(!adminAccess); // Hide operations if the user is not an admin
    this.operation_hide = this.authService.getOperationHide();
    console.log("admin: " + adminAccess);
    return adminAccess;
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
    this.coalShiftService.setSelectedShiftRptNo(null);
    window.location.href = '/cml2/CID/';
    // this.router.navigate(['/shifts']);
    // location.reload();
  }

  // Set the current tab based on navigation
  setCurrentTab() {
    this.currentTab = this.router.url;
  }

}
