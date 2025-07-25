import { Component, Inject, OnInit, OnDestroy, ViewChild, TemplateRef, ViewEncapsulation } from '@angular/core';
import { BehaviorSubject, Observable, Subscription, catchError, forkJoin, map, of } from 'rxjs';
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
    styleUrls: ['./shifts.component.css'] // Correct property name is styleUrls
    ,
    standalone: false
})
export class ShiftsComponent implements OnInit, OnDestroy {
[x: string]: any;
  isLoading = true;
  currentuser!: string;
  shiftDialogHtml: string = '';
  dialogData!: ShiftLog;
  operation_hide = true;
  adminAccess = false;
  opAccess = false;
  userAccess = false;
  opName!: string;
  displayedColumns: string[] = ['action', 'shiftDate', 'shift', 'comment', 'operator', 'shiftRptNo'];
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
  highlightedDate: string | null = null;
  shiftData!: CoalShiftModel[];

  newShift = {
    crew: '',
    workHours: 0,
    // empl2No: {emplNo: '', emplName: ''},
    // empl3No: {emplNo: '', emplName: ''},
    operator: this.currentuser,
    rptDate: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),

    shiftCd: ''
  };

  // @ViewChild('shiftDialogTemplate') shiftDialogTemplate!: TemplateRef<any>;
  // @ViewChild('dialogTemplate', { static: true }) dialogTemplate!: TemplateRef<any>;  // Reference to dialog template

  @ViewChild('shiftDialogTemplate', { static: true }) shiftDialogTemplate!: TemplateRef<any>;
  // @ViewChild('shiftDialog', { static: true }) shiftDialog!: TemplateRef<any>;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  pageSizeOptions = [5, 10, 50, 100, 250, 500];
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
  selectedComplComnt: string = '';
  isView!: boolean;
  private snackBarRef: MatSnackBarRef<any> | null = null;
  private adGroupsLoadedSubscription!: Subscription;
  private isAdGroupsLoaded: boolean = false; // Flag to track if AD groups are loaded
  private shiftCompleteMap: { [key: number]: BehaviorSubject<boolean> } = {}; // Cache to store completion flags for shiftRptNo

  constructor(
    private authService: AuthService,
    private router: Router,
    private stateService: StateService,
    private coalShiftService: CoalShiftService,
    private dialog: MatDialog,
    private http: HttpClient,
    private snackBar: MatSnackBar,
    private tabService: TabService,
    private saveChangesService: SaveChangesService,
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
    this.opAccess = this.authService.getOpAccess();

    // if (this.adminAccess || this.opAccess) { // Add delete functionality for operators too
      if (this.adminAccess) {
      this.displayedColumns.push('delete');
    } else {
      this.displayedColumns = this.displayedColumns.filter(column => column !== 'delete');
    }

    console.log('adminaccess & opaccess', this.adminAccess, this.opAccess);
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
    this.highlightedAction !== null ? this.isShiftLogComplete(this.highlightedAction) : '';
   
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
      
    }

    if (this.viewsubscription) {
      this.subscription.unsubscribe();
      
    }
  }

  isShiftLogComplete(shiftRptNo: number): BehaviorSubject<boolean> {
    if (!this.shiftCompleteMap[shiftRptNo]) {
      this.shiftCompleteMap[shiftRptNo] = new BehaviorSubject<boolean>(false); // Initialize as false
  
      if (shiftRptNo !== undefined && shiftRptNo !== null) {
        this.coalShiftService.getShiftCompletedFlag(shiftRptNo).subscribe({
          next: (shift: CoalShiftComplModel) => {
            const isComplete = shift.COMPL_FLG === 'Y' && shift.COMPL_CMNT === 'COMPLETE';
            this.shiftCompleteMap[shiftRptNo].next(isComplete); // Update the BehaviorSubject value
            console.log('isCOMPLETE', isComplete);
          },
          error: (err) => {
            console.error(`Error fetching shift completion flag for shiftRptNo ${shiftRptNo}`, err);
          },
        });
      }
    }
  
    return this.shiftCompleteMap[shiftRptNo];
  }

  // initial values for dialog
  dialogInit(){
    this.newShift = {
      crew: '',
      workHours: 0,
      // empl2No: {emplNo: '', emplName: ''},
      // empl3No: {emplNo: '', emplName: ''},
      operator: this.currentuser,
      rptDate: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
      shiftCd: this.newShift.shiftCd
    };  
  }

// when there is an input change it is stored in the service so it keeps track when user decides to leave page
  onInputChange(unsavedData?: string): void {
  
    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    console.log('Unsavedchanges true' + unsavedData);
  }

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
          if (complFlag && !this.operation_hide && complComnt != 'COMPLETE') {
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

            const warningList = complComnt
            .split('.')  // Split the string by periods
            .map((sentence) => sentence.trim())  // Trim leading and trailing spaces
            .filter((sentence) => sentence)  // Remove empty sentences
            .map((sentence) => sentence.replace(/^\s*,/, ''))  // Remove commas at the beginning of each sentence
            .map((sentence) => sentence.replace(/^\s+/, ''));  // Remove any extra spaces at the beginning of the sentence

            this.snackBar.open(
              `Shift Log: ${this.highlightedAction} is not COMPLETE and have required values that are not saved. Click 'Edit' to COMPLETE shift after saving the required values for the following field(s):\n\n ` + warningList.join('\n\n'),
              'Close',
              {
                verticalPosition: 'top',
                horizontalPosition: 'center',
                duration: 24000,
                panelClass: ['big-snackbar']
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

  // open dialog to add new shift log
  async openShiftDialog(log?: any): Promise<void> {
    let confirmed = false;
    let confirmed2 = false;

    let recentShiftRptNo = this.shiftData[0].SHIFT_RPT_NO || null; // instead of highlightedAction
    let recentShiftDate = this.shiftData[0].RPT_DATE_EDT || null; // instead of highlightedDate
    let recentShiftFlg = this.shiftData[0].COMPL_FLG === 'Y'; // instead of selectedFlg
    let recentShiftComplComnt = typeof this.shiftData[0].COMPL_CMNT !== 'object' ? this.shiftData[0].COMPL_CMNT : ''; // instead selectedComplComnt

    // if ((this.highlightedAction == null || this.highlightedAction == 0) && this.isWithin16Hours(this.shiftData[0].RPT_DATE_EDT)){
    //   this.selectedComplComnt = this.shiftData[0].COMPL_CMNT;
    //   this.selectedFlg = this.shiftData[0].COMPL_FLG === 'Y';
    //   this.highlightedAction = +this.shiftData[0].SHIFT_RPT_NO;
    //   this.highlightedDate = this.shiftData[0].RPT_DATE_EDT;
    // }

    console.log('checkkkk', this.selectedFlg, recentShiftDate ? this.isWithin16Hours(recentShiftDate) : '');

    // if (this.highlightedAction !== null && this.highlightedAction !== 0)
    if (recentShiftRptNo !== null && recentShiftDate !== null
       && this.isWithin16Hours(recentShiftDate))
    { 
      if (recentShiftFlg && recentShiftComplComnt == 'COMPLETE'){
        confirmed = true;
      }
      else if (recentShiftFlg && recentShiftComplComnt == '') {
        // confirmed2 = await ConfirmationDialogComponent.showCompleteShiftLogWarning(this.dialog,this.highlightedAction.toString());
        await ConfirmationDialogComponent.showIncompleteShiftLogWarning(this.dialog, recentShiftDate ? recentShiftDate.replace('T', ' ') : recentShiftRptNo.toString());
      
      
        // if (confirmed2){
        //   await this.coalShiftService.setShiftCompletedFlag(this.highlightedAction, 'Y', 'COMPLETE').toPromise();
        // }
      }
      else if (!recentShiftFlg){
        await ConfirmationDialogComponent.showIncompleteShiftLogWarning(this.dialog, recentShiftDate ? recentShiftDate.replace('T', ' ') : recentShiftRptNo.toString(), recentShiftComplComnt);
        // confirmed = await ConfirmationDialogComponent.showIncompleteShiftLogWarning(this.dialog,this.highlightedAction.toString(), this.usedShiftCd, this.selectedComplComnt);
      }
      // else {
      //   confirmed = true;
      // }
    }
    else {
      confirmed = true;
    }

    //}
    // else {
    //   if (this.isWithin16Hours(this.shiftData[0].RPT_DATE_EDT)){
    //     this.shiftData[0].COMPL_CMNT == 'COMPLETE' && this.shiftData[0].COMPL_FLG == 'Y' ? confirmed = true : confirmed = false;
    //   }
    //   else {
    //     confimed = false;
    //   }
    // }

    // if (confirmed && this.highlightedAction !== null){
    //   confirmed2 = await ConfirmationDialogComponent.showCompleteShiftLogWarning(this.dialog,this.highlightedAction.toString());

    //   if (confirmed2){
    //     await this.coalShiftService.setShiftCompletedFlag(this.highlightedAction, 'Y', 'COMPLETE').toPromise();
    //   }

    // }

    // (this.highlightedAction == null || this.highlightedAction == 0) ? confirmed = true : '';

    recentShiftRptNo == null ? confirmed = true : '';

    if (confirmed){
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
  
  // close shift dialog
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

  // gets employee numbers and names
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

  // get coal shift data for today 
  getCoalShiftDataForToday(): void {
    const today = new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).split('T')[0]; // Format the current date as 'YYYY-MM-DD'
    console.log('getCoalShiftDataForToday', today);
    this.coalShiftService.getTodayCoalShiftData(today).subscribe(
      async (data: CoalShiftModel[]) => {
        this.todayShiftData = data;  // Store the data
        this.simplifiedCoalShiftData = data.map((shift: CoalShiftModel) => ({
          SHIFT_CD: shift.SHIFT_CD,
          RPT_DATE_EDT: shift.RPT_DATE_EDT,
          SHIFT_RPT_NO: shift.SHIFT_RPT_NO,
          COMPL_FLG: typeof shift.COMPL_FLG === 'object' ? 'N' : shift.COMPL_FLG,
          COMPL_CMNT: typeof shift.COMPL_CMNT === 'object' ? '' : shift.COMPL_CMNT,
        }));

          // Sort by RPT_DATE_EDT in descending order
        this.simplifiedCoalShiftData.sort((a, b) => {
          const dateA = new Date(a.RPT_DATE_EDT).getTime();
          const dateB = new Date(b.RPT_DATE_EDT).getTime();
          return dateB - dateA; // Newest dates first
        });

        // used to only allow user to make two shifts per day ( one day and night)
        this.rowCount = data.length;  // Count the number of rows
        console.log(`Number of rows returned: ${this.rowCount}`);
        if (this.rowCount > 0){
          this.highlightedAction = +this.simplifiedCoalShiftData[0].SHIFT_RPT_NO;
          this.highlightedDate = this.simplifiedCoalShiftData[0].RPT_DATE_EDT;
          this.usedShiftCd = this.simplifiedCoalShiftData[0].SHIFT_CD;
          this.newShift.shiftCd = this.simplifiedCoalShiftData[0].SHIFT_CD == 'D' ? 'N' : 'D'; //if admin deletes day shift when night shift exists
          console.log('usedShiftCd', this.usedShiftCd);
        }
        else {
          this.usedShiftCd = '';
          this.newShift.shiftCd = 'D';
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
        const incompleteLog = this.rowCount > 0 && this.simplifiedCoalShiftData?.[0]?.COMPL_FLG !== 'Y' && this.simplifiedCoalShiftData?.[0]?.COMPL_CMNT !== 'COMPLETE' ? this.simplifiedCoalShiftData[0] : '';
        // const incompleteLog = this.simplifiedCoalShiftData?.[0]?.COMPL_FLG === 'N' ? this.simplifiedCoalShiftData[0] : (this.simplifiedCoalShiftData?.[1]?.COMPL_FLG === 'N' ? this.simplifiedCoalShiftData[1] : '');
        // const incompleteLog = this.simplifiedCoalShiftData.find(log => log.COMPL_FLG == 'N');
        console.log('incompleteLog', incompleteLog);

        if (this.rowCount == 2 && this.simplifiedCoalShiftData?.[1]?.COMPL_FLG !== 'Y' && this.simplifiedCoalShiftData?.[1]?.COMPL_CMNT !== 'COMPLETE' && !incompleteLog){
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
          this.highlightedDate = incompleteLog.RPT_DATE_EDT || null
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

  // formats date to iso string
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

  // adds new shift log
  addDialog(): void {
    this.newShift.rptDate = new Date().toISOString(); // Outputs "2024-09-04"
    console.log(this.newShift.shiftCd, this.newShift.crew);
    // this.newShift.rptDate = new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).split('T')[0]; // Outputs "2024-09-04"
    console.log(this.newShift.rptDate);
    this.newShift.operator = this.currentuser;

    let todayTime = new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');

    // Function to format date to New York timezone with specified hours and minutes
    function setTimeForToday(baseDate: Date, hours: number, minutes: number): string {
      const newDate = new Date(baseDate);
      newDate.setHours(hours, minutes, 0, 0); // Set the desired time (hours, minutes)
      return newDate.toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'); // Localize and format
    }

    // Set todayDayTime to 5:30 AM in the New York timezone
    let todayDayTime = setTimeForToday(new Date(todayTime), 5, 30);

    // Set todayNightTime to 5:30 PM in the New York timezone
    let todayNightTime = setTimeForToday(new Date(todayTime), 17, 30);

    // Set tomorrowDayTime to 5:30 AM on the next day in the New York timezone
    let tomorrowDayTime = setTimeForToday(new Date(new Date(todayTime).getTime() + 24 * 60 * 60 * 1000), 5, 30); // Add 24 hours


    console.log('todayTime', todayTime);
    console.log('todayDayTime', todayDayTime);
    console.log('todayNightTime', todayNightTime);
    console.log('tomorrowDayTime', tomorrowDayTime);

    // console.log('todayTime, todayDayTime, todayNightTime, tomorrowDayTime', todayTime, todayDayTime, todayNightTime, tomorrowDayTime);

    console.log('todayDayTime < todayNightTime, todayNightTime < tomorrowDayTime', todayDayTime < todayNightTime, todayNightTime < tomorrowDayTime)
 
    if (this.rowCount != 2){

      if ((this.rowCount == 0 && todayTime > todayNightTime) || (this.rowCount == 1 && todayTime < tomorrowDayTime)){
        this.newShift.rptDate = todayNightTime;
        this.newShift.shiftCd = 'N';
        console.log('Night Shift created', (this.rowCount == 0 && todayTime > todayNightTime) , (this.rowCount == 1 && todayTime < tomorrowDayTime))

      }
      else if ((this.rowCount == 0 && todayTime < todayNightTime) || (this.rowCount == 1 && todayTime > todayDayTime)){
        (this.rowCount == 1 && this.simplifiedCoalShiftData[0].SHIFT_CD == 'D') ? this.newShift.rptDate = tomorrowDayTime : this.newShift.rptDate = todayDayTime; 
        this.newShift.shiftCd = 'D';
        console.log('Day Shift created', (this.rowCount == 0 && todayTime < todayNightTime) , (this.rowCount == 1 && todayTime > todayDayTime))
      }
      else {
        console.error('No Shift Created');
      }

      this.coalShiftService.saveData(this.newShift.rptDate, this.newShift.shiftCd, this.newShift.crew, this.newShift.operator, this.newShift.workHours.toString()).subscribe({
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
            this.coalShiftService.setSelectedShiftRptNo(result, this.newShift.rptDate);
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

  // checks if shift is within 16 hours
  isWithin16Hours(shiftDate: string): boolean {
    const currentDate = new Date();
    const shiftDateObj = new Date(shiftDate);

    // Calculate the difference in milliseconds
    const differenceInMilliseconds = currentDate.getTime() - shiftDateObj.getTime();
    const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60); // Convert milliseconds to hours

    // shiftDate == '2024-12-06T17:30:00' && differenceInHours > 16 ? console.log('isWithin16Hours: 2024-12-06T17:30:00 more than 16 hours and noeditaccess: ', differenceInHours, new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' })) : '';
    // shiftDate == '2024-12-07T05:30:00' && differenceInHours > 16 ? console.log('isWithin16Hours: 2024-12-07T05:30:00 more than 16 hours and noeditaccess: ', differenceInHours, new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' })) : '';
    // shiftDate == '2024-12-07T17:30:00' && differenceInHours > 16 ? console.log('isWithin16Hours: 2024-12-07T17:30:00 more than 16 hours and noeditaccess: ', differenceInHours, new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' })) : '';

    // Check if the difference is within 13 hours
    return differenceInHours <= 16;

    // // Calculate the difference in milliseconds
    // // const differenceInMilliseconds = Math.abs(currentDate.getTime() - shiftDateObj.getTime());
    // const differenceInMilliseconds = currentDate.getTime() - shiftDateObj.getTime();
    // const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60); // Convert milliseconds to hours

    // shiftDate == this.todayShiftData[0].RPT_DATE_EDT ? console.log('differenceInHours [1]', differenceInHours) : '';
    // shiftDate == this.todayShiftData[1].RPT_DATE_EDT ? console.log('differenceInHours [1]', differenceInHours) : '';

    // // Check if the difference is within 16 hours
    // return differenceInHours <= 16 && differenceInHours >= 0;
  }

  redirectToMainTab() {
    this.router.navigate(['/main']);
  }

  // warns user they cannot access shift
  noAccessSnackBar(){
    if (!this.operation_hide){
      this.snackBar.open(
        `Shift Access Denied: The following tab(s) for Shift ${this.highlightedDate} have required values that are not saved: ${this.selectedComplComnt}.`,
        'Close',
        {
          verticalPosition: 'top',
          horizontalPosition: 'center',
          duration: 6000
        }
      );
    }
  }

  // edit mode for shift
  onEditModeClick(log: ShiftLog) {
    if (this.adminAccess || (this.selectedFlg || this.operation_hide || (!this.selectedFlg && log.action == this.highlightedAction) || (this.rowCount == 2 && +this.simplifiedCoalShiftData[0].SHIFT_RPT_NO == log.action))){
    this.stateService.setIsView(false); // Set isView to false when "Edit" button is clicked
      this.isView = false;
      // this.coalShiftService.setSelectedShiftRptNo(log.action);
      this.selectedFlg && !this.selectedComplComnt ? this.coalShiftService.setSelectedShiftRptNo(log.action, log.shiftDate, false) : this.coalShiftService.setSelectedShiftRptNo(log.action, log.shiftDate, true);
      this.selectedShift();
      console.log('onedit', this.selectedFlg, this.selectedComplComnt, this.selectedFlg && !this.selectedComplComnt);
      if (this.selectedComplComnt.includes('Main') || (this.selectedFlg && !this.selectedComplComnt))
      {
        console.log('routing to main');
        this.router.navigate(['/main']);}
      else if (this.selectedComplComnt.includes('Coke Plant 2'))
      {this.router.navigate(['/coke-plant-2']);}
      else if (this.selectedComplComnt.includes('Coke Plant 3'))
      {this.router.navigate(['/coke-plant-3']);}
      else {
        this.router.navigate(['/main']);
      }
    }
    else {
      this.noAccessSnackBar();
    }
  }

  // view mode for shift
  onViewModeClick(log: ShiftLog) {
    console.log('ONVIEW', this.adminAccess , this.selectedFlg , this.operation_hide , this.rowCount == 2 && +this.simplifiedCoalShiftData[1].SHIFT_RPT_NO == this.highlightedAction )
    // if (this.adminAccess || (this.selectedFlg || this.operation_hide || this.rowCount == 2 && +this.simplifiedCoalShiftData[1].SHIFT_RPT_NO == this.highlightedAction )){
    this.stateService.setIsView(true); // Update the state to true when "View" button is clicked
      this.isView = true;
    this.coalShiftService.setSelectedShiftRptNo(log.action, log.shiftDate, false);
    this.selectedShift();
    this.router.navigate(['/main']);
    // }
    // else{
    //   this.noAccessSnackBar();
    // }
  }

  // checks selected shift for shifts tab
  selectedShift(): void {
    this.coalShiftService.getSelectedShiftRptNo().subscribe(selectedShift => {
      this.highlightedAction = selectedShift.shiftRptNo;
      this.highlightedDate = selectedShift.shiftDate;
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

  // sets status for tabs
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

  // does not allow operator to add any more shifts
  disableAddShift(): void {
    const today = new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).split('T')[0]; // Format the current date as 'YYYY-MM-DD'
    this.coalShiftService.getTodayCoalShiftData(today).subscribe(
      (data: CoalShiftModel[]) => {
        const rowCount = data.length;  // Count the number of rows
        this.disableShiftButton = (rowCount === 2 && this.selectedComplComnt == 'COMPLETE'); // Disable the button if two shifts already exist

        // this.disableShiftButton = rowCount === 2 && (this.isWithin16Hours(data[0].GEN_EST) && this.isWithin16Hours(data[1].GEN_EST)); // Disable the button if two shifts already exist
        // console.log('differenceInHours[0]', this.isWithin16Hours(this.todayShiftData[0].RPT_DATE_EDT));
        // console.log('differenceInHours[1]', this.isWithin16Hours(this.todayShiftData[1].RPT_DATE_EDT));
    
      },
      error => {
        console.error('Error fetching coal shift data:', error);
      }
    );
  }

  getUser(): void {
    this.authService.getUserName().subscribe(
      (userData) => {
        this.opName = userData[0].OS_User_Name;
        console.log('opName', this.opName);
        this.coalShiftService.getEmployeeDataByUsername(this.opName.toLowerCase()).subscribe(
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

  // gets all shift logs for table
  getShiftComments(): void {
    this.isLoading = true;
    // Call the service method to get data
    this.coalShiftService.getXCoalShiftHeaders().subscribe({
      next: (data: CoalShiftModel[]) => {
        // Map retrieved data to ShiftLog interface properties
        console.log('Shift data:', data);
        this.shiftData = data;
        this.shiftLogs = data.map(item => ({
          action: +item.SHIFT_RPT_NO, // Assuming 'View' action for fetched data
          shiftDate: item.RPT_DATE_EDT, // Format date as per requirement
          shift: item.SHIFT_CD,
          comment: typeof item.SHIFT_COMNT === 'object' ? '' : item.SHIFT_COMNT,
          // deliveredOn: item.GEN_EST.toLocaleString(), // Format date and time as per requirement
          operator: item.OP_EMPL_NO
        }));

      this.shiftData.sort((a, b) => {
        const dateA = new Date(a.RPT_DATE_EDT).getTime();
        const dateB = new Date(b.RPT_DATE_EDT).getTime();
        return dateB - dateA; // Sort in descending order
      });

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
        this.checkMaxRowsAndAdjustPaginator();
        // this.dataSource.paginator = this.paginator;
      },
      error: error => {
        this.isLoading = false;
        console.error('Error fetching coalShift Logs:', error);
      },
      complete: () => {
        this.isLoading = false;
        console.log('Fetch coalShift Logs completed');
      }
    });
    this.isLoading = false;
  }

  // delete shift log (only ADMIN)
  async deleteLog(element: ShiftLog) {
    // warns user if they are sure to delete log
    const confirmation = await ConfirmationDialogComponent.showDeleteWarning(this.dialog, `${element.shiftDate.replace('T', ' ')} Shift`);

    if (confirmation){
    this.coalShiftService.deleteData(element.action)
      .subscribe((success) => {
        if (success) {
          this.snackBar.open('Data deleted successfully', 'Close', {
            duration: 4000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom'
          });
          this.shiftLogs = this.shiftLogs.filter(data => data !== element);
          
          this.dataSource.data = this.shiftLogs;
          // this.dataSource.paginator = this.paginator;

          
          // this.getShiftComment();
          // this.coalShiftService.setSelectedShiftRptNo(0);
          // this.selectedShift();
          // this.getCoalShiftDataForToday();
          window.location.href = '/cml2/CID/';

        } else {
          this.snackBar.open('Failed to delete data', 'Close', {
            duration: 4000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom'
          });
        }
      }, (error) => {
        console.error('Error deleting data:', error);
        this.snackBar.open('An error occurred while deleting data', 'Close', {
          duration: 4000,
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

  // highlights log that is currently selected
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

  checkMaxRowsAndAdjustPaginator(): void {
    if (this.dataSource && this.dataSource.data) {
      const rowCount = this.dataSource.data.length;

      if (rowCount > 1000) {
        let currentMax = 1000;
        this.pageSizeOptions = [...this.pageSizeOptions, currentMax].sort((a, b) => a - b); // Add and sort
        while(currentMax < rowCount){
          currentMax += 1000;
          if (!this.pageSizeOptions.includes(currentMax)) {
            this.pageSizeOptions = [...this.pageSizeOptions, currentMax].sort((a, b) => a - b); // Add and sort
          }
        }

      }
      this.paginator.pageSizeOptions = this.pageSizeOptions;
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