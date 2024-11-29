import { Component, Inject, OnInit, OnDestroy, ViewChild, TemplateRef, ViewEncapsulation } from '@angular/core';
import { Observable, Subscription, catchError, forkJoin, map, of } from 'rxjs';
import { Router } from '@angular/router';
import { StateService } from '../services/state.service';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { matSelectAnimations } from '@angular/material/select';
import { CoalShiftService } from '../services/CPCH_API/coal-shift.service';
import { CoalShiftComplModel, CoalShiftModel, EmplModel } from '../models/CPCH_API.model';
import { MatTableDataSource } from '@angular/material/table';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormsModule, ReactiveFormsModule } from '@angular/forms'; 
import { HttpClient } from '@angular/common/http';
import { MatSnackBar, MatSnackBarRef } from '@angular/material/snack-bar';
import { TabService } from '../services/tab.service';
import { AuthService } from '../services/CPCH_API/auth.service';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { SaveChangesService } from '../services/save-changes.service';


export interface ShiftLog {
  action: number;
  shiftDate: string;
  shift: string;
  comment: string;
  // deliveredOn: string;
  operator: string;
}


@Component({
  selector: 'app-shifts',
  templateUrl: './shifts.component.html',
  styleUrls: ['./shifts.component.css']  // Correct property name is styleUrls
})
export class ShiftsComponent implements OnInit, OnDestroy {
[x: string]: any;
  currentuser!: string;
  shiftDialogHtml: string = '';
  dialogData!: ShiftLog;
  operation_hide = true;
  adminAccess = false;
  opAccess = false;
  userAccess = false;
  displayedColumns: string[] = ['action', 'shiftDate', 'shift', 'comment', 'operator'];
  // , 'delete'];
  // shiftLogs = ELEMENT_DATA;
  shiftLogs: ShiftLog[] = [];
  dataSource =  new MatTableDataSource<ShiftLog>();
  // pagedShiftLogs: ShiftLog[] = [];
  // pagedShiftLogs = new MatTableDataSource<ShiftLog>([]);
  startEdt = ''; // Replace with actual start date if needed
  endEdt = ''; // Replace with actual end date if needed
  today = new Date();
  private subscription!: Subscription;
  private viewsubscription!: Subscription;
  highlightedAction: number | null = null;

  newShift = {
    crew: '',
    // empl2No: {emplNo: '', emplName: ''},
    // empl3No: {emplNo: '', emplName: ''},
    operator: this.currentuser,
    rptDate: new Date().toISOString(),
    shiftCd: ''
  };

  // @ViewChild('shiftDialogTemplate') shiftDialogTemplate!: TemplateRef<any>;
  // @ViewChild('dialogTemplate', { static: true }) dialogTemplate!: TemplateRef<any>;  // Reference to dialog template

  @ViewChild('shiftDialogTemplate', { static: true }) shiftDialogTemplate!: TemplateRef<any>;
  // @ViewChild('shiftDialog', { static: true }) shiftDialog!: TemplateRef<any>;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  pageSizeOptions: number[] = [];
  pageSize: number = 10;
  pageIndex: number = 0;
  totalItems: number = 0;
  // employeeNames!: string[];
  disableShiftButton: boolean = false;

  dialogVisible: boolean = false;
  employeeNames!: { emplNo: string, emplName: string }[];
  todayShiftData!: CoalShiftModel[];
  rowCount!: number;
  simplifiedCoalShiftData!: { SHIFT_CD: string,
    RPT_DATE_EDT: string,
    SHIFT_RPT_NO: string,
    COMPL_FLG: string,
    COMPL_CMNT: string}[];
  usedShiftCd!: string;
  selectedFlg: boolean = true;
  selectedComplFlg!: boolean;
  selectedComplComnt!: string;
  isView!: boolean;
  private snackBarRef: MatSnackBarRef<any> | null = null;
  private adGroupsLoadedSubscription!: Subscription;
  private isAdGroupsLoaded: boolean = false; // Flag to track if AD groups are loaded

  constructor(
    private authService: AuthService,
    private router: Router,
    private stateService: StateService,
    private coalShiftService: CoalShiftService,
    private dialog: MatDialog,
    private http: HttpClient,
    private snackBar: MatSnackBar,
    private tabService: TabService,
    private saveChangesService: SaveChangesService
    ) { }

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
    
    initializeComponent(){
    // this['dataSource']['sort'] = this.sort;

    // this.http.get('/shift-dialog.html', { responseType: 'text' }).subscribe(
    //   (html) => {
    //     this.shiftDialogHtml = html;
    //     console.log('Dialog HTML loaded:', this.shiftDialogHtml); // Debugging line
    //   },
    //   (error) => {
    //     console.error('Error loading dialog HTML:', error);
    //   }
    // );

    this.subscription = this.authService.operationHide$.subscribe({
      next: value => {
        this.operation_hide = value;
      },
      error: err => {
        console.error('Error occurred while subscribing to operationHide$: ', err);
      }
    });


    this.adminAccess = this.authService.getAdminAccess();

    if (this.adminAccess) {
      this.displayedColumns.push('delete');
    } else {
      this.displayedColumns = this.displayedColumns.filter(column => column !== 'delete');
    }

    console.log('adminaccess', this.adminAccess);
    // Subscribe to changes in isView$
    this.viewsubscription = this.stateService.isView$.subscribe(isView => {
      this.isView = isView;
      console.log('Is View Mode:', isView);
      // Optionally, you can update local variables or perform other actions based on isView
    });

    // this.startEdt = this.today.toISOString().split('T')[0];
    this.tabService.setTabsEnabled(false);

    this.getShiftComments();
    this.selectedShift();
    this.getUser();
    this.getEmployeeData();
    this.getCoalShiftDataForToday();
    // this.requiredValuesStatus();
    // this.setTabStatus();
    this.setPageForHighlightedRow();
   
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
      
    }

    if (this.viewsubscription) {
      this.subscription.unsubscribe();
      
    }
  }

  dialogInit(){
    this.newShift = {
      crew: '',
      // empl2No: {emplNo: '', emplName: ''},
      // empl3No: {emplNo: '', emplName: ''},
      operator: this.currentuser,
      rptDate: new Date().toISOString(),
      shiftCd: ''
    };  
  }

  onInputChange(unsavedData?: string): void {
  
    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    console.log('Unsavedchanges true' + unsavedData);
  }

  // requiredValuesStatus(): void {
  //   const subNavLinks = [
  //     { label: 'Main', link: '/main' },
  //     { label: 'Scraper Log', link: '/scraper-log' },
  //     { label: 'Coke Plant 2', link: '/coke-plant-2' },
  //     { label: 'Coke Plant 3', link: '/coke-plant-3' },
  //   ];
  
  //   // Iterate through each link and check for restrictions
  //   for (const link of subNavLinks) {
  //     const isTabRestricted = this.tabService.getTabStatus(link.link);
  
  //     if (isTabRestricted) {
  //       this.selectedFlg = true;
  //       }
  //     }
  //   }
    
    // Function to prevent dialog opening if getTabStatus returns true
    // addShiftDialogAccess(): boolean {
    //   // Define the sub-navigation links
    //   const subNavLinks = [
    //     { label: 'Main', link: '/main' },
    //     { label: 'Scraper Log', link: '/scraper-log' },
    //     { label: 'Coke Plant 2', link: '/coke-plant-2' },
    //     { label: 'Coke Plant 3', link: '/coke-plant-3' },
    //   ];
    
    //   // Initialize an array to collect labels of restricted tabs
    //   let restrictedTabs: string[] = [];
    
    //   // Iterate through each link and check for restrictions
    //   for (const link of subNavLinks) {
    //     const isTabRestricted = this.tabService.getTabStatus(link.link);
    
    //     if (isTabRestricted) {
    //       if (link.link == '/main'){
    //         link.label += ' (Coal Usage)';
    //       }
    //       restrictedTabs.push(link.label); // Add label to the list if tab is restricted
    //     }
    //   }
    
    //   // Show snackbar with the list of restricted tabs if any
    //   if (restrictedTabs.length > 0) {
    //     const restrictedTabsString = restrictedTabs.join(', ');
    //     this.snackBar.open(`Cannot Add New Shift: The following tab(s) have required values that are not saved: ${restrictedTabsString}.`, 'Close', {
    //       verticalPosition: 'top',
    //       horizontalPosition: 'center',
    //       duration: 6000
    //     });
    //     console.log('addShiftDialogAccess', false)
    //     return false; // Exit the function if any tab is restricted
    //   }
    //   console.log('addShiftDialogAccess', true)

    //   return true;
    // }

    // Function to prevent dialog opening if getTabStatus returns true
    addShiftDialogAccess(): boolean {
      if (this.highlightedAction) {
        this.coalShiftService.getShiftCompletedFlag(this.highlightedAction).subscribe({
          next: (shiftFlag: CoalShiftComplModel) => {
            console.log('data getshiftcompletedflag', shiftFlag);
            // Check if COMPL_FLG and COMPL_CMNT are non-object values
            let complFlag = shiftFlag.COMPL_FLG === 'N';
            console.log('complFlag', complFlag);
            let complComnt = typeof shiftFlag.COMPL_CMNT === 'object' ? '' : shiftFlag.COMPL_CMNT;
            // this.selectedComplFlg = shiftFlag.COMPL_FLG == 'N'? true : false;
            this.selectedComplComnt = complComnt;

            // Show snackbar with the list of restricted tabs if any
            if (complFlag && !this.operation_hide) {
              // this.tabService.getTabsEnabled().subscribe({
              //   next: (value) => {
              //     if (value){
              //       this.noAccessSnackBar();
              //     }
              //   }});
              console.log('snackBarRef', this.snackBarRef !== null);
              // if (this.snackBarRef === null){
              //   this.noAccessSnackBar();
              // }
              this.snackBar.open(
                `Shift Log: ${this.highlightedAction} have required values that are not saved. Click 'Edit' to save required values in : ${complComnt} tab(s).`,
                'Close',
                {
                  verticalPosition: 'top',
                  horizontalPosition: 'center',
                  duration: 24000
                }
              );
              // this.noAccessSnackBar();
                console.log('addShiftDialogAccess', false);
                  this.selectedFlg = false;
                  // if (+this.simplifiedCoalShiftData[1].SHIFT_RPT_NO == this.highlightedAction)
                  // {
                  //   this.highlightedAction = 0;
                  //   this.selectedFlg = true;
                  // }
                  return false; // Exit the function if any tab is restricted
            }
            this.selectedFlg = true;
            console.log('addShiftDialogAccess', true);
            return true;
          },
          error: (error) => {
            console.error('Error fetching shift flag:', error);
            this.selectedFlg = false;
            return false; // Exit if there's an error
          }
        });
      }
      return true;
    }


  async openShiftDialog(log?: any): Promise<void> {
    let confirmed = false;
    if (!this.selectedFlg && this.highlightedAction !== null){
      confirmed = await ConfirmationDialogComponent.showIncompleteShiftLogWarning(this.dialog,this.highlightedAction.toString(), this.selectedComplComnt);
      // confirmed = await ConfirmationDialogComponent.showIncompleteShiftLogWarning(this.dialog,this.highlightedAction.toString(), this.usedShiftCd, this.selectedComplComnt);
    }

    if (confirmed || this.selectedFlg){
      this.dialogData = log ? { ...log } : { action: 0, shiftDate: '', comment: '', operator: '' };
      const dialogRef = this.dialog.open(this.shiftDialogTemplate, {
        width: '300px',  // Customize dialog size as needed
        data: this.dialogData  // Pass data to the dialog if necessary
      });
    
      dialogRef.afterClosed().subscribe(result => {
        console.log('The dialog was closed', result);
        // Handle any logic after closing the dialog
      });
    }
    
  // }
  // else{
  //   this.noAccessSnackBar();
  // }
  }
  

  async closeShiftDialog(): Promise<void> {
    // this.dialogVisible = false;
    // this.dialog.closeAll();
    this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      if (unsavedChanges) { 
      const confirmed = await ConfirmationDialogComponent.showCancelWarning(this.dialog);
        if (confirmed) {
          this.dialog.closeAll(); // Proceed with closing the dialog
          this.saveChangesService.setUnsavedChanges(false);
          this.dialogInit();
        }
      }
      else{
    this.dialog.closeAll();
        this.saveChangesService.setUnsavedChanges(false);
        this.dialogInit();
      }
    });
  }

  saveShiftDialog(): void {
    // Save logic here
    this.snackBar.open('Shift saved', 'Close', { duration: 2000 });
    this.dialog.closeAll();  // Closes the dialog
  }
  

  getEmployeeData() {
    this.coalShiftService.getEmployees().subscribe({
      next: (data: EmplModel[]) => {
        console.log('Employee data:', data);
        // Mapping the data array to employeeNames with only emplNo and emplName
        this.employeeNames = data.map(employee => ({
          emplNo: employee.EMPL_NO,
          emplName: employee.NOVL_IDENT_NAME
  //         emplName: employee.NOVL_IDENT_NAME !== ' '
  // ? employee.NOVL_IDENT_NAME 
  // : 
        }));
        console.log('Employee Names:', this.employeeNames);
      },
      error: (err) => {
        console.error('Error fetching Employee names:', err);
      }
    });
  }

  getCoalShiftDataForToday(): void {
    const today = new Date().toISOString().split('T')[0]; // Format the current date as 'YYYY-MM-DD'
    this.coalShiftService.getTodayCoalShiftData(today).subscribe(
      async (data: CoalShiftModel[]) => {
        this.todayShiftData = data;  // Store the data
        this.simplifiedCoalShiftData = data.map((shift: CoalShiftModel) => ({
          SHIFT_CD: shift.SHIFT_CD,
          RPT_DATE_EDT: shift.RPT_DATE_EDT,
          SHIFT_RPT_NO: shift.SHIFT_RPT_NO,
          COMPL_FLG: typeof shift.COMPL_FLG === 'object' ? 'N' : shift.COMPL_FLG,
          COMPL_CMNT: shift.COMPL_CMNT
        }));

          // Sort by RPT_DATE_EDT in descending order
        // this.simplifiedCoalShiftData.sort((a, b) => {
        //   const dateA = new Date(a.RPT_DATE_EDT).getTime();
        //   const dateB = new Date(b.RPT_DATE_EDT).getTime();
        //   return dateB - dateA; // Newest dates first
        // });

        this.rowCount = data.length;  // Count the number of rows
        console.log(`Number of rows returned: ${this.rowCount}`);
        if (this.rowCount == 1){
          this.usedShiftCd = this.simplifiedCoalShiftData[0].SHIFT_CD;
          console.log('usedShiftCd', this.usedShiftCd);
        }
        else {
          this.usedShiftCd = '';
        }

        // console.log('simplifeddata', this.simplifiedCoalShiftData);
        // let confirmed = false;
        // if (this.rowCount == 2 && this.simplifiedCoalShiftData[1].COMPL_FLG == 'N' && this.simplifiedCoalShiftData[0].COMPL_FLG == 'N' && this.simplifiedCoalShiftData[1].SHIFT_CD == 'N'){
        //   confirmed = await ConfirmationDialogComponent.enableWarnings(this.dialog, this.simplifiedCoalShiftData[0].SHIFT_RPT_NO, this.simplifiedCoalShiftData[1].SHIFT_RPT_NO, this.selectedComplComnt);
        //   if (confirmed){
        //   // Sort by RPT_DATE_EDT in descending order
        //     this.simplifiedCoalShiftData.sort((a, b) => {
        //       const dateA = new Date(a.RPT_DATE_EDT).getTime();
        //       const dateB = new Date(b.RPT_DATE_EDT).getTime();
        //       return dateB - dateA; // Newest dates first
        //     });
        //   }
        // }

        if(this.simplifiedCoalShiftData.find(log => +log.SHIFT_RPT_NO === this.highlightedAction)?.RPT_DATE_EDT || ''){
          this.addShiftDialogAccess();
        }

        console.log('simplifiedshiftdata', this.simplifiedCoalShiftData);
        const incompleteLog = this.simplifiedCoalShiftData?.[0]?.COMPL_FLG === 'N' ? this.simplifiedCoalShiftData[0] : '';
        // const incompleteLog = this.simplifiedCoalShiftData?.[0]?.COMPL_FLG === 'N' ? this.simplifiedCoalShiftData[0] : (this.simplifiedCoalShiftData?.[1]?.COMPL_FLG === 'N' ? this.simplifiedCoalShiftData[1] : '');
        // const incompleteLog = this.simplifiedCoalShiftData.find(log => log.COMPL_FLG == 'N');
        console.log('incompleteLog', incompleteLog);

        if (this.simplifiedCoalShiftData?.[1]?.COMPL_FLG === 'N' && !incompleteLog){
          this.selectedComplComnt = this.simplifiedCoalShiftData[1].COMPL_CMNT;
        //   this.highlightedAction == null;
        //   // this.selectedComplFlg = this.simplifiedCoalShiftData[1].COMPL_FLG === 'N';
        //   // this.selectedFlg = !this.selectedComplFlg;
        // this.tabService.setTabStatus(false, '/shifts');
        // this.tabService.setTabsEnabled(false);
        }

        if (incompleteLog) {
          // this.coalShiftService.setSelectedShiftRptNo(this.highlightedAction);
          this.selectedComplComnt = incompleteLog.COMPL_CMNT;
          this.selectedComplFlg = incompleteLog.COMPL_FLG === 'N';
          this.selectedFlg = !this.selectedComplFlg;
          this.setTabStatus();
          this.highlightedAction = +incompleteLog.SHIFT_RPT_NO || null;
          // this.tabService.setTabStatus(true, incompleteLog.COMPL_CMNT);
          // this.tabService.setTabsEnabled(false);
          this.addShiftDialogAccess();
          if (this.snackBarRef !== null) {
            return; // Exit if a snackbar is currently open
          }
          // this.snackBar.dismiss();
          // this.snackBarRef = this.snackBar.open(
          //   `Shift Log: ${this.highlightedAction} have required values that are not saved. Click 'Edit' to save required values in : ${incompleteLog.COMPL_CMNT} tab(s).`,
          //   'Close',
          //   {
          //     verticalPosition: 'top',
          //     horizontalPosition: 'center',
          //     duration: 24000
          //   }
          // );
          // this.snackBarRef.afterDismissed().subscribe(() => {
          //   this.snackBarRef = null;
          // });
          
          console.log('displayedcolumns',this.displayedColumns);
        //   this.coalShiftService.setSelectedShiftRptNo(this.highlightedAction, true);
        // }
        // else{
        //   this.coalShiftService.setSelectedShiftRptNo(this.highlightedAction, false);
        }
        
        // if (this.rowCount == 0){
        //   this.snackBar.open('Exceeded number of shift reports for today', 'Close', {
        //     duration: 3000,
        //     verticalPosition: 'bottom',
        //     horizontalPosition: 'center',
        //     panelClass: ['error-snackbar']
        //   });
        //   this.dialogRef.close({ disableButton: true });
        // }
      },
      error => {
        console.error('Error fetching coal shift data:', error);
      }
    );
  }

  // filteredEmployees(field: string): any[] {
  //   return this.employeeNames.filter(employee => {
  //     const empNo = employee.emplNo;
      
  //     // For 'operator', exclude employee 2 and employee 3
  //     // if (field === 'operator') {
  //     //   return empNo !== this.empl2No?.emplNo && empNo !== this.empl3No?.emplNo;
  //     // }
  
  //     // For 'empl2', exclude operator and employee 3
  //     if (field === 'empl2') {
  //       return empNo !== this.newShift.empl3No?.emplNo;
  //     }
  
  //     // For 'empl3', exclude operator and employee 2
  //     if (field === 'empl3') {
  //       return empNo !== this.newShift.empl2No?.emplNo;
  //     }
  
  //     return true;
  //   });
  // }

  onDateChange(event: any) {
    console.log(event.value);
    const date = new Date(event.value).toLocaleString('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).replace(/,/, ' ').replace(/:/g, ':').replace(/\//g, '-');
    console.log('formattedLoadTime: ', date);
    this.newShift.rptDate = date;
  }

  addDialog(): void {
    this.newShift.rptDate = new Date().toISOString(); // Outputs "2024-09-04"
    console.log(this.newShift.shiftCd, this.newShift.crew);
    // this.newShift.rptDate = new Date().toISOString().split('T')[0]; // Outputs "2024-09-04"
    console.log(this.newShift.rptDate);
    this.newShift.operator = this.currentuser;

    if (this.rowCount != 2){

      this.coalShiftService.saveData(this.newShift.rptDate, this.newShift.shiftCd, this.newShift.crew, this.newShift.operator).subscribe({
        next: (result: number) => {
          if (result && result != -1) {
            this.saveChangesService.setUnsavedChanges(false);
            console.log(`Data saved successfully with ID: ${result}`);
            this.snackBar.open(`Data saved successfully with ID: ${result}`, 'Close', {
              duration: 3000, // Duration in milliseconds
              verticalPosition: 'bottom', // Position of the snackbar
              horizontalPosition: 'center', // Position of the snackbar
              panelClass: ['success-snackbar'] // Optional: Custom CSS class
            });
            this.dialog.closeAll(); // Optionally close the dialog after saving
            this.stateService.setIsView(false); // Set isView to false when "Edit" button is clicked
            this.coalShiftService.setSelectedShiftRptNo(result);
            this.selectedShift();
            this.router.navigate(['/main']);

          } else {
            console.error('Failed to save data: unexpected result', result);
            this.snackBar.open('Failed to save data', 'Close', {
              duration: 3000, // Duration in milliseconds
              verticalPosition: 'bottom', // Position of the snackbar
              horizontalPosition: 'center', // Position of the snackbar
              panelClass: ['error-snackbar'] // Optional: Custom CSS class
            });
          }
        },
        error: (error) => {
          console.error('Error while saving data:', error);
          this.snackBar.open('Error while saving data', 'Close', {
            duration: 3000, // Duration in milliseconds
            verticalPosition: 'bottom', // Position of the snackbar
            horizontalPosition: 'center', // Position of the snackbar
            panelClass: ['error-snackbar'] // Optional: Custom CSS class
          });
        },
      });
  }      
  else {
    this.snackBar.open('Exceeded number of shift reports for today', 'Close', {
      duration: 3000,
      verticalPosition: 'bottom',
      horizontalPosition: 'center',
      panelClass: ['error-snackbar']
    });
  }
}


  
  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;

  }

  isWithin13Hours(shiftDate: string): boolean {
    const currentDate = new Date();
    const shiftDateObj = new Date(shiftDate);

    // Calculate the difference in milliseconds
    const differenceInMilliseconds = Math.abs(currentDate.getTime() - shiftDateObj.getTime());
    const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60); // Convert milliseconds to hours

    // Check if the difference is within 13 hours
    return differenceInHours <= 13;
  }

  redirectToMainTab() {
    this.router.navigate(['/main']);
  }

  noAccessSnackBar(){
    if (!this.operation_hide){
      this.snackBar.open(
        `Shift Access Denied: The following tab(s) for Shift ${this.highlightedAction} have required values that are not saved: ${this.selectedComplComnt}.`,
        'Close',
        {
          verticalPosition: 'top',
          horizontalPosition: 'center',
          duration: 6000
        }
      );
    }
  }

  onEditModeClick(log: ShiftLog) {
    if (this.selectedFlg || this.operation_hide || (!this.selectedFlg && log.action == this.highlightedAction) || (this.rowCount == 2 && +this.simplifiedCoalShiftData[0].SHIFT_RPT_NO == log.action)){
    this.stateService.setIsView(false); // Set isView to false when "Edit" button is clicked
      this.isView = false;
      // this.coalShiftService.setSelectedShiftRptNo(log.action);
      this.selectedFlg && !this.selectedComplComnt ? this.coalShiftService.setSelectedShiftRptNo(log.action, false) : this.coalShiftService.setSelectedShiftRptNo(log.action, false);
    this.selectedShift();
      console.log('onedit', this.selectedFlg, this.selectedComplComnt);
      if (this.selectedComplComnt.includes('Main') || this.selectedFlg && !this.selectedComplComnt)
      {this.router.navigate(['/main']);}
      else if (this.selectedComplComnt.includes('Coke Plant 2'))
      {this.router.navigate(['/coke-plant-2']);}
      else if (this.selectedComplComnt.includes('Coke Plant 3'))
      {this.router.navigate(['/coke-plant-3']);}
    }
    else {
      this.noAccessSnackBar();
    }
  }

  onViewModeClick(log: ShiftLog) {
    if (this.selectedFlg|| this.operation_hide || this.rowCount == 2 && +this.simplifiedCoalShiftData[1].SHIFT_RPT_NO == this.highlightedAction ){
    this.stateService.setIsView(true); // Update the state to true when "View" button is clicked
      this.isView = true;
    this.coalShiftService.setSelectedShiftRptNo(log.action, false);
    this.selectedShift();
    this.router.navigate(['/main']);
    }
    else{
      this.noAccessSnackBar();
    }
  }

  selectedShift(): void {
    this.coalShiftService.getSelectedShiftRptNo().subscribe(selectedShift => {
      this.highlightedAction = selectedShift.shiftRptNo;
      // Check if highlightedAction is 0 or null
      if (this.highlightedAction === null || this.highlightedAction === 0) {
        // Show MatSnackBar prompt
        const text = !this.operation_hide ? 'No Shift is selected. Please select a Shift or add a new shift.' : 'No Shift is selected. Please select a Shift.';
        this.snackBar.open(
          text, 
          'Close', 
          { duration: 5000,
            verticalPosition: 'bottom',  // Position the snackbar at the top
            horizontalPosition: 'center'  // Center it horizontally (optional)}
          } 
        );
      } else {
        // Enable tabs if highlightedAction is valid (not null and not 0)
        const matchingShiftLog = this.shiftLogs.find(log => log.action === selectedShift.shiftRptNo);
        this.snackBar.open(
          `Shift selected: ${selectedShift.shiftRptNo}`, 
          'Close', 
          { duration: 5000,
            verticalPosition: 'bottom',  // Position the snackbar at the top
            horizontalPosition: 'center'  // Center it horizontally (optional)}
          } 
        );
      }
    });
  }

  setTabStatus(): void {
      // Define the sub-navigation links
      const subNavLinks = [
        { label: 'Main', link: '/main' },
        { label: 'Scraper Log', link: '/scraper-log' },
        { label: 'Coke Plant 2', link: '/coke-plant-2' },
        { label: 'Coke Plant 3', link: '/coke-plant-3' },
      ];

      console.log('selectedComplFlg and ComplComnt', this.selectedComplFlg, this.selectedComplComnt);

      if (this.selectedComplFlg){
        // Loop through each link and check if it exists in selectedComplComnt
        subNavLinks.forEach(subNavLink => {
          if (this.selectedComplComnt.includes(subNavLink.label)) {
            // Run setTabStatus if the label exists in the comment
            this.tabService.setTabStatus(this.selectedComplFlg, subNavLink.link);
            console.log(`${subNavLink.label} setTabStatus is ${this.selectedComplFlg}`);
      }
    });
      }
  }

  disableAddShift(): void {
    const today = new Date().toISOString().split('T')[0]; // Format the current date as 'YYYY-MM-DD'
    this.coalShiftService.getTodayCoalShiftData(today).subscribe(
      (data: CoalShiftModel[]) => {
        const rowCount = data.length;  // Count the number of rows
        this.disableShiftButton = rowCount === 2; // Disable the button if two shifts already exist
      },
      error => {
        console.error('Error fetching coal shift data:', error);
      }
    );
  }

  getUser(): void {
    let opName = '';
    this.authService.getUserName().subscribe(
      (userData) => {
        opName = userData[0].OS_User_Name;
        console.log('opName', opName);
        this.coalShiftService.getEmployeeDataByUsername(opName.toLowerCase()).subscribe(
          (userData) => {
            this.currentuser = userData.EMPL_NO;
            console.log('current user: ', this.currentuser);

          },
          error => {
            console.error('Error fetching current user:', error);
          }
        );
      },
      error => {
        console.error('Error fetching current user:', error);
      }
    );
  }
        
  private updateOpName(emplNo: string, shiftLog: ShiftLog): void {
    this.coalShiftService.getEmployeeData(emplNo).subscribe({
      next: (employee: EmplModel) => {
        // if (employee.NOVL_IDENT_NAME && employee.NOVL_IDENT_NAME != " "){
          shiftLog.operator = employee.NOVL_IDENT_NAME; // Assuming 'name' is the property in EmplModel that you want to use for operator
        // }
        // else {
        //   shiftLog.operator = employee.LOGIN_IDENT_NAME;
        //   shiftLog.operator = emplNo.toString(); // Assuming 'name' is the property in EmplModel that you want to use for operator
        // }
        // this.updatePagedData(); // Call updatePagedData after the operator is updated
      },
      error: error => {
        console.error(`Error fetching employee data for EMPL_NO ${emplNo}:`, error);
      }
    });
  }

  getShiftComments(): void {
    // Call the service method to get data
    this.coalShiftService.getXCoalShiftHeaders().subscribe({
      next: (data: CoalShiftModel[]) => {
        // Map retrieved data to ShiftLog interface properties
        console.log('Shift data:', data);
        this.shiftLogs = data.map(item => ({
          action: +item.SHIFT_RPT_NO, // Assuming 'View' action for fetched data
          shiftDate: item.RPT_DATE_EDT, // Format date as per requirement
          shift: item.SHIFT_CD,
          comment: typeof item.SHIFT_COMNT === 'object' ? '' : item.SHIFT_COMNT,
          // deliveredOn: item.GEN_EST.toLocaleString(), // Format date and time as per requirement
          operator: item.OP_EMPL_NO
        }));

      // Sort shiftLogs in descending order by shiftDate
      this.shiftLogs.sort((a, b) => {
        const dateA = new Date(a.shiftDate).getTime();
        const dateB = new Date(b.shiftDate).getTime();
        return dateB - dateA; // Sort in descending order
      });

        this.disableAddShift();
        // this.updatePagedData();

        this.shiftLogs.forEach(shiftLog => {
          this.updateOpName(shiftLog.operator as unknown as string, shiftLog); // Assuming operator is initially an employee number
        });

        this.dataSource.data = this.shiftLogs;
        this.dataSource.paginator = this.paginator;
      },
      error: error => {
        console.error('Error fetching coalShift Logs:', error);
      },
      complete: () => {
        console.log('Fetch coalShift Logs completed');
      }
    });
  }

  async deleteLog(element: ShiftLog) {
    const confirmation = await ConfirmationDialogComponent.showDeleteWarning(this.dialog, 'Shift');

    if (confirmation){
    this.coalShiftService.deleteData(element.action)
      .subscribe((success) => {
        if (success) {
          this.snackBar.open('Data deleted successfully', 'Close', {
            duration: 2000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom'
          });
          this.shiftLogs = this.shiftLogs.filter(data => data !== element);
          
          this.dataSource.data = this.shiftLogs;
          this.dataSource.paginator = this.paginator;

          
          // this.getShiftComment();
          // this.coalShiftService.setSelectedShiftRptNo(0);
          // this.selectedShift();
          // this.getCoalShiftDataForToday();
          window.location.href = '/cml2/CID/';

        } else {
          this.snackBar.open('Failed to delete data', 'Close', {
            duration: 2000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom'
          });
        }
      }, (error) => {
        console.error('Error deleting data:', error);
        this.snackBar.open('An error occurred while deleting data', 'Close', {
          duration: 2000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom'
        });
      });


  
  console.log('Deleting log:', element);
    }
}

  // processComment(comment: any): string {
  //   // Check if comment is null, 'NULL', an object, or '[object Object]' and return an empty string
  //   // console.log("comment value and type (processComment):", this.shiftLogs[comment], typeof(this.shiftLogs[comment]) );
  //   // console.log("comment** value and type (processComment):", comment, typeof(comment) );


  //   if (typeof(comment) == 'object') {
  //     // console.log("comment** value and type (processComment):", comment, typeof(comment) );

  //     return '';
  //   }
  //   return comment;
  // }

  setPageForHighlightedRow() { //fix
    // Find the index of the highlighted row in the data source
    const highlightedIndex = this.dataSource.data.findIndex(log => log.action === this.highlightedAction);

    if (highlightedIndex !== -1) {
      // Calculate the page that contains the highlighted row
      const pageIndex = Math.floor(highlightedIndex / this.pageSize);

      // Set paginator to that page with a delay to ensure correct rendering
      setTimeout(() => {
        this.paginator.pageIndex = pageIndex;
        this.paginator._changePageSize(this.pageSize); // Refresh paginator
      }, 0);
    }
  }

  // onPageChange(event: PageEvent) {
  //   this.pageSize = event.pageSize;
  //   this.pageIndex = event.pageIndex;
  //   this.updatePagedData();
  // }

  // private updatePagedData() {
  //   const startIndex = this.pageIndex * this.pageSize;
  //   const endIndex = startIndex + this.pageSize;
  //   this.pagedShiftLogs = this.shiftLogs.slice(startIndex, endIndex);
  //   this.totalItems = this.shiftLogs.length;
  
  //   // Set base pageSizeOptions and calculate the largest 100s-based option
  //   const numberOfOptions = Math.ceil(this.totalItems / 100);
  //   const baseOptions = [5, 10];
  //   const calculatedOptions = Array.from({ length: numberOfOptions }, (_, i) => (i + 1) * 100);
  
  //   // Add an additional option that is greater than totalItems if needed
  //   const maxCalculatedOption = calculatedOptions[calculatedOptions.length - 1];
  //   if (maxCalculatedOption <= this.totalItems) {
  //     calculatedOptions.push(maxCalculatedOption + 100);
  //   }
  
  //   // Combine base and calculated options
  //   this.pageSizeOptions = baseOptions.concat(calculatedOptions);
  // }


  // private updatePagedData() {
  //   // Update the data in MatTableDataSource
  //   this.pagedShiftLogs.data = this.shiftLogs.slice(this.pageIndex * this.pageSize, (this.pageIndex + 1) * this.pageSize);
  //   this.totalItems = this.shiftLogs.length;
  
  //   // Update pageSizeOptions based on totalItems
  //   const numberOfOptions = Math.ceil(this.totalItems / 100); // Example: Change 100 to your desired increment
  //   this.pageSizeOptions = [5, 10].concat(Array.from({ length: numberOfOptions }, (_, i) => (i + 1) * 100));
    
  //   // Set paginator
  //   if (this.paginator) {
  //     this.paginator.pageIndex = this.pageIndex;
  //     this.paginator.pageSize = this.pageSize;
  //     this.paginator.length = this.totalItems;
  //   }
  // }


}

/*****************************************************************************
 * 
 *     Shifts Dialog box component
 *      
  *****************************************************************************/

// @Component({
//   selector: 'shifts-dialog',
//   templateUrl: './shifts-dialog.html',
//   styleUrls: ['./shifts.component.css'],
//   encapsulation: ViewEncapsulation.None,
//   providers: [ShiftsComponent]
// })
//   export class ShiftsDialog {
//     crew!: string;
//     empl2No!: {emplNo: string, emplName: string};
//     empl3No!: {emplNo: string, emplName: string};
//     operator!: string;
//     rptDate!: string;
//     shiftCd!: string;
//     employeeNames!: { emplNo: string, emplName: string }[];
//     todayShiftData!: CoalShiftModel[];
//     rowCount!: number;
//     simplifiedCoalShiftData!: { SHIFT_CD: string,
//       RPT_DATE_EDT: string,
//       SHIFT_RPT_NO: string}[];
//     usedShiftCd!: string;
//     private subscription!: Subscription;

//     constructor(
//       @Inject(MAT_DIALOG_DATA) public data: ShiftLog,
//        private dialogRef: MatDialogRef<ShiftsDialog>,
//        private coalShiftService: CoalShiftService,
//        private shiftsComponent: ShiftsComponent,
//        private snackBar: MatSnackBar,
//        private router: Router,
//        private stateService: StateService,
//        private tabService: TabService,
//        private authService: AuthService

//        ) {}

       
//        ngOnInit(): void {

//         this.getEmployeeData();
//         this.getCoalShiftDataForToday();
//         this.getUser();
    

       
//       }
  

//       getUser(): void {
//         let opName = '';
//         this.authService.getUserName().subscribe(
//           (userData) => {
//             opName = userData[0].OS_User_Name;
//             console.log('opName', opName);
//             this.coalShiftService.getEmployeeDataByUsername(opName.toLowerCase()).subscribe(
//               (userData) => {
//                 this.operator = userData.EMPL_NO;
//                 console.log('operator', this.operator);

//               },
//               error => {
//                 console.error('Error fetching current user:', error);
//               }
//             );
//           },
//           error => {
//             console.error('Error fetching current user:', error);
//           }
//         );
//       }

//     getEmployeeData() {
//       this.coalShiftService.getEmployees().subscribe({
//         next: (data: EmplModel[]) => {
//           console.log('Employee data:', data);
//           // Mapping the data array to employeeNames with only emplNo and emplName
//           this.employeeNames = data.map(employee => ({
//             emplNo: employee.EMPL_NO,
//             emplName: employee.NOVL_IDENT_NAME
//     //         emplName: employee.NOVL_IDENT_NAME !== ' '
//     // ? employee.NOVL_IDENT_NAME 
//     // : 
//           }));
//           console.log('Employee Names:', this.employeeNames);
//         },
//         error: (err) => {
//           console.error('Error fetching Employee names:', err);
//         }
//       });
//     }

//     getCoalShiftDataForToday(): void {
//       const today = new Date().toISOString().split('T')[0]; // Format the current date as 'YYYY-MM-DD'
//       this.coalShiftService.getTodayCoalShiftData(today).subscribe(
//         (data: CoalShiftModel[]) => {
//           this.todayShiftData = data;  // Store the data
//           this.simplifiedCoalShiftData = data.map((shift: CoalShiftModel) => ({
//             SHIFT_CD: shift.SHIFT_CD,
//             RPT_DATE_EDT: shift.RPT_DATE_EDT,
//             SHIFT_RPT_NO: shift.SHIFT_RPT_NO
//           }));
//           this.rowCount = data.length;  // Count the number of rows
//           console.log(`Number of rows returned: ${this.rowCount}`);
//           if (this.rowCount == 1){
//             this.usedShiftCd = this.simplifiedCoalShiftData[0].SHIFT_CD;
//             console.log('usedShiftCd', this.usedShiftCd);
//           }
//           // if (this.rowCount == 0){
//           //   this.snackBar.open('Exceeded number of shift reports for today', 'Close', {
//           //     duration: 3000,
//           //     verticalPosition: 'bottom',
//           //     horizontalPosition: 'center',
//           //     panelClass: ['error-snackbar']
//           //   });
//           //   this.dialogRef.close({ disableButton: true });
//           // }
//         },
//         error => {
//           console.error('Error fetching coal shift data:', error);
//         }
//       );
//     }

//     filteredEmployees(field: string): any[] {
//       return this.employeeNames.filter(employee => {
//         const empNo = employee.emplNo;
        
//         // For 'operator', exclude employee 2 and employee 3
//         // if (field === 'operator') {
//         //   return empNo !== this.empl2No?.emplNo && empNo !== this.empl3No?.emplNo;
//         // }
    
//         // For 'empl2', exclude operator and employee 3
//         if (field === 'empl2') {
//           return empNo !== this.empl3No?.emplNo;
//         }
    
//         // For 'empl3', exclude operator and employee 2
//         if (field === 'empl3') {
//           return empNo !== this.empl2No?.emplNo;
//         }
    
//         return true;
//       });
//     }
    
    

//     onDateChange(event: any) {
//       console.log(event.value);
//       const date = new Date(event.value).toLocaleString('en-CA', {
//         year: 'numeric',
//         month: '2-digit',
//         day: '2-digit',
//         hour: '2-digit',
//         minute: '2-digit',
//         second: '2-digit',
//         hour12: false
//       }).replace(/,/, ' ').replace(/:/g, ':').replace(/\//g, '-');
//       console.log('formattedLoadTime: ', date);
//       this.rptDate = date;
//     }
    

//     closeDialog(): void {
//       this.dialogRef.close();
//     }
  
//     addDialog(): void {
//       this.rptDate = new Date().toISOString(); // Outputs "2024-09-04"
//       console.log(this.shiftCd, this.crew);
//       // this.rptDate = new Date().toISOString().split('T')[0]; // Outputs "2024-09-04"
//       console.log(this.rptDate);

//       if (this.rowCount != 2){

//         this.coalShiftService.saveData(this.rptDate, this.shiftCd, this.crew, this.empl2No.emplNo, this.empl3No.emplNo, this.operator).subscribe({
//           next: (result: number) => {
//             if (result && result != -1) {
//               console.log(`Data saved successfully with ID: ${result}`);
//               this.snackBar.open(`Data saved successfully with ID: ${result}`, 'Close', {
//                 duration: 3000, // Duration in milliseconds
//                 verticalPosition: 'bottom', // Position of the snackbar
//                 horizontalPosition: 'center', // Position of the snackbar
//                 panelClass: ['success-snackbar'] // Optional: Custom CSS class
//               });
//               this.closeDialog(); // Optionally close the dialog after saving
//               this.stateService.setIsView(false); // Set isView to false when "Edit" button is clicked
//               this.coalShiftService.setSelectedShiftRptNo(result);
//               this.shiftsComponent.selectedShift();
//               this.router.navigate(['/main']);

//             } else {
//               console.error('Failed to save data: unexpected result', result);
//               this.snackBar.open('Failed to save data', 'Close', {
//                 duration: 3000, // Duration in milliseconds
//                 verticalPosition: 'bottom', // Position of the snackbar
//                 horizontalPosition: 'center', // Position of the snackbar
//                 panelClass: ['error-snackbar'] // Optional: Custom CSS class
//               });
//             }
//           },
//           error: (error) => {
//             console.error('Error while saving data:', error);
//             this.snackBar.open('Error while saving data', 'Close', {
//               duration: 3000, // Duration in milliseconds
//               verticalPosition: 'bottom', // Position of the snackbar
//               horizontalPosition: 'center', // Position of the snackbar
//               panelClass: ['error-snackbar'] // Optional: Custom CSS class
//             });
//           },
//         });
//     }      
//     else {
//       this.snackBar.open('Exceeded number of shift reports for today', 'Close', {
//         duration: 3000,
//         verticalPosition: 'bottom',
//         horizontalPosition: 'center',
//         panelClass: ['error-snackbar']
//       });
//       this.dialogRef.close({ disableButton: true });
//     }
//   }
// }
  
    
  