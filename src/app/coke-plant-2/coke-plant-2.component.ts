import { Component, OnInit, OnDestroy, TemplateRef} from '@angular/core';
import { Subscription, from, Observable, of } from 'rxjs';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { CoalShiftService } from '../services/CPCH_API/coal-shift.service';
import { CoalRunSupplyService } from '../services/CPCH_API/coal-run-supply.service';
import { CoalRunSupplyModel, EmplModel, CoalShiftComplModel } from '../models/CPCH_API.model';
import { MatSnackBar, MatSnackBarRef } from '@angular/material/snack-bar';
import { StateService } from '../services/state.service';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../services/CPCH_API/auth.service';
import { SaveChangesService } from '../services/save-changes.service';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import moment from 'moment';
import { TabService } from '../services/tab.service';
import { FormControl, Validators } from '@angular/forms';


interface CP2 {
  seqId: string;
  from: string;
  to: string;
  eventMinutes: number;
  tons: number;
  comment: string;
  deliveredOn: string;
  operator: {emplNo: string, emplName: string};
  // action: boolean;
  // isNew: boolean;
}

@Component({
    selector: 'app-coke-plant-2',
    templateUrl: './coke-plant-2.component.html',
    styleUrls: ['./coke-plant-2.component.css'],
    standalone: false
})
export class CokePlant2Component implements OnInit, OnDestroy {
  isLoading = true;
  timeControl = new FormControl();
  private subscription!: Subscription;
  operator! : {emplNo: string, emplName: string};
  operation_hide = true;
  showTemplate1 = true; // Flag to toggle between templates
  lastDelivered = new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');
  addCoal: boolean = false;
  isPeriodAccountedFor: boolean = false;
    isView = false;
      private viewsubscription!: Subscription;

      // isFormChanged = false;




  cp2: CP2[] = [];
  displayedColumns: string[] = ['from', 'to', 'eventMinutes', 'tons', 'comment', 'operator'];
  showTimeError: boolean = false;
  isShiftComplete: boolean = false;

  newLog = {
    seqId: '',
    from: new Date(new Date().setSeconds(0, 0)).toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
    to: '',
    eventMinutes: 0,
    tons: 0,
    comment: '',
    operator: {emplNo: '', emplName: ''},

    deliveredOn: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'), // Set default values as needed
  };


  running = {
    minutes: this.cp2.reduce((sum, cp2) => sum + cp2.eventMinutes, 0),
    tons: this.cp2.reduce((sum, cp2) => sum + cp2.tons, 0),
  };

  // delay = {
  //   minutes: 0,
  //   tons: 0,
  // };

  // totalMinutes = this.running.minutes + this.delay.minutes;
  totalMinutes = this.running.minutes;
  formattedTime: string = ''; // Holds the formatted time with AM/PM


  footerRows = [
    { from: '', to: 'Running:', eventMinutes: this.running.minutes, tons: this.running.tons, comment: '', deliveredOn: '', operator: ''},
    // { from: '', to: 'Delay:', eventMinutes: this.delay.minutes, tons: this.delay.tons, comment: '', deliveredOn: '', operator: ''},
    { from: '', to: 'Total Minutes:', eventMinutes: this.totalMinutes, tons: 0, comment: '', deliveredOn: '', operator: ''}
  ];

  combinedDataSource: any[] = [];
  shiftRptNo!: number | null;
  shiftDate!: string | null;
  plantNo!: number;
  tonsPerHr: number = 180;
  searchTerm!: string;
  employeeNames!: { emplNo: string, emplName: string }[];
  dateError: boolean = false;
  timeError: boolean = false;
  timeErrorMessage: string = '';
  // dialogIsOpen = false;

  constructor(private authService: AuthService,  private coalShiftService: CoalShiftService, private router: Router,
    private coalRunSupplyService: CoalRunSupplyService,
    private snackBar: MatSnackBar,
    private stateService: StateService,
    private dialog: MatDialog,
    private saveChangesService: SaveChangesService,
    private tabService: TabService,

    // private cokePlant2Resolver: CokePlant2Resolver,
    //  private route: ActivatedRoute
     ) { }

  ngOnInit(): void { 
    this.timeControl = new FormControl('', [
      Validators.required,       // Make sure the field is not empty
      Validators.pattern(/^([01]?[0-9]|2[0-3]):([0-5]?[0-9])$/) // Validate HH:mm format
    ]);
    // // Access query parameter 'q'
    // this.route.queryParams.subscribe((params: Params) => {
    //   this.searchTerm = params['q']; });
    this.subscription = this.authService.operationHide$.subscribe({
      next: value => {
        this.operation_hide = value;
      },
      error: err => {
        console.error('Error occurred while subscribing to operationHide$: ', err);
      }
    });

        this.viewsubscription = this.stateService.isView$.subscribe(isView => {
      this.isView = isView;});

      // if (!this.operation_hide && !this.isView) {
      if (!this.operation_hide) {
              this.displayedColumns.push('action');
      } else {
        this.displayedColumns = this.displayedColumns.filter(column => column !== 'action');
      }

    this.coalShiftService.getSelectedShiftRptNo().subscribe(selectedShift=> {
      this.shiftRptNo = selectedShift.shiftRptNo; // Assuming shiftRptNo is emitted as a string or null
      console.log("CP2 shiftRptNo: ", this.shiftRptNo);
      if (this.shiftRptNo) {
        this.plantNo = 2;
        this.shiftDate = selectedShift.shiftDate;
        this.getUser();
        this.loadCoalRuns();
        this.getEmployeeData();
        // this.getCokePlant2Data();
      }
    });
    

    if (this.shiftRptNo !== null){
      this.coalShiftService.getShiftCompletedFlag(this.shiftRptNo).subscribe({
        next: (shift: CoalShiftComplModel) => {
          this.isShiftComplete = shift.COMPL_FLG === 'Y' && shift.COMPL_CMNT === 'COMPLETE';
        },
        error: (err) => {
          console.error(`Error fetching shift completion flag for shiftRptNo ${this.shiftRptNo}`, err);
        },
      });
    }

    // Fetch initial data
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    this.snackBar.dismiss();
  }

  isWithin16Hours(blendDate: string): boolean {
    const currentDate = new Date();
    const blendDateObj = new Date(blendDate);

    // Calculate the difference in milliseconds
    const differenceInMilliseconds = Math.abs(currentDate.getTime() - blendDateObj.getTime());
    const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60); // Convert milliseconds to hours
    
    return differenceInHours <= 16;
  }

  filterDate(date: Date | null): boolean {
    if (!date) {
      return false;
    }
  
    const today = new Date();
    return date.getTime() === today.getTime();
  }
// when there is an input change it is stored in the service so it keeps track when user decides to leave page
  onInputChange(unsavedData?: string): void {
  
    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    console.log('Unsavedchanges true' + unsavedData);
  }

  // onTimeChange(event: Event, element: any): void {
  //   const input = event.target as HTMLInputElement; // Type assertion
  //   if (input) {
  //     element.from = input.value; // Update the model with the new value
  //   }
  // }

  openAddCP2Dialog(dialogTemplate: TemplateRef<any>): void {
    let activeCoalRun = false;
    let complFlag = '';
    let complComnt = '';
  
    // Fetch the shift completion flag
    this.coalShiftService.getShiftCompletedFlag(this.shiftRptNo === null ? 0 : this.shiftRptNo).subscribe({
      next: (shift: CoalShiftComplModel) => {
        complFlag = typeof shift.COMPL_FLG === 'object' ? 'N' : shift.COMPL_FLG;
        complComnt = typeof shift.COMPL_CMNT === 'object' ? '' : shift.COMPL_CMNT;
  
        console.log('add new entry', complFlag == 'N', complComnt.includes('Coke Plant'));
  
        if (complFlag === 'N' && complComnt.includes('Coke Plant')) {
          activeCoalRun = true;
        }
  
        // Proceed based on the activeCoalRun flag
        if (!activeCoalRun) {
          this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
            if (unsavedChanges) {
              const confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, unsavedData);
              if (confirmed) {
                // User clicked "OK" to save changes
                this.loadCoalRuns();
                // const dialogRef = this.dialog.open(dialogTemplate);
                this.coalRunSupplyService.isPeriodAccountedFor(this.shiftRptNo == null ? 0 : this.shiftRptNo, this.newLog.from, this.newLog.to).subscribe(isAccounted=> {
                  this.isPeriodAccountedFor = isAccounted;
                  console.log('isPeriodAccountedFor',this.shiftRptNo, this.newLog.from, this.newLog.to, this.isPeriodAccountedFor);
                });
                this.dialog.open(dialogTemplate);
                // this.dialogIsOpen = true; // Set the flag to true
                // dialogRef.afterClosed().subscribe(() => {
                //   this.dialogIsOpen = false; // Set the flag to false when the dialog closes
                // });
                this.saveChangesService.setUnsavedChanges(false);
                this.dialogInit();
              }
            } else {
              // const dialogRef = this.dialog.open(dialogTemplate);
              this.coalRunSupplyService.isPeriodAccountedFor(this.shiftRptNo == null ? 0 : this.shiftRptNo, this.newLog.from, this.newLog.to).subscribe(isAccounted=> {
                this.isPeriodAccountedFor = isAccounted;
                console.log('isPeriodAccountedFor',this.shiftRptNo, this.newLog.from, this.newLog.to, this.isPeriodAccountedFor);
              });
              this.dialog.open(dialogTemplate);
              // this.dialogIsOpen = true; // Set the flag to true
              // dialogRef.afterClosed().subscribe(() => {
              //   this.dialogIsOpen = false; // Set the flag to false when the dialog closes
              // });
              this.saveChangesService.setUnsavedChanges(false);
              this.dialogInit();
            }
          });
        } else {
          // Show snack bar if activeCoalRun is false
          let message = '';
          complComnt.includes('Coke Plant 2') ? message = 'Coke Plant 2' : message = 'Coke Plant 3';
          this.snackBar.open(`You cannot Add New Entry because there is an active run in ${message}`, 'Close', {
            duration: 9000,
            verticalPosition: 'top',
          });
        }
      },
      error: (err) => {
        console.error('Error fetching shift completion flag:', err);

      },
    });
  }

  getUser(): void {
    let opName = this.authService.username;

        this.coalShiftService.getEmployeeDataByUsername(opName.toLowerCase()).subscribe(
          (userData) => {
            this.operator = {emplNo: userData.EMPL_NO, emplName: opName};
            console.log('operator', this.operator);

      },
      error => {
        console.error('Error fetching current user:', error);
      }
    );
  }

   updateOpName(emplNo: string, cpLog: CP2): void {
    this.coalShiftService.getEmployeeData(emplNo).subscribe({
      next: (employee: EmplModel) => {
        cpLog.operator = {emplNo: emplNo, emplName: employee.NOVL_IDENT_NAME} // Assuming 'name' is the property in EmplModel that you want to use for operator
        console.log(`operator:${cpLog.operator}`);

        // this.updatePagedData(); // Call updatePagedData after the operator is updated
      },
      error: error => {
        console.error(`Error fetching employee data for EMPL_NO ${emplNo}:`, error);
      }
    });
  }

  // validateDates(startDate: string, endDate: string) {
  // if (startDate && endDate) {
  //   this.dateError = startDate > endDate;
  // }
  // }


  validateDates(startTime: string, endTime: string) {
    console.log('Start Time:', startTime); // Debugging
    console.log('End Time:', endTime); // Debugging
  
    if (!startTime || !endTime) {
      console.log('One or both times are empty');
      this.dateError = false;
      return;
    }
  
    const [startHour, startMinute] = startTime.split(':').map(Number);
    const [endHour, endMinute] = endTime.split(':').map(Number);
  
    console.log('Parsed Start Time:', startHour, startMinute);
    console.log('Parsed End Time:', endHour, endMinute);
  
    if (startHour > endHour || (startHour === endHour && startMinute > endMinute)) {
      console.log('Start time is greater than end time');
      this.dateError = true;
    } else {
      console.log('Start time is less than or equal to end time');
      this.dateError = false;
    }
  }


  getEmployeeData() {
    this.coalShiftService.getEmployees().subscribe({
      next: (data: EmplModel[]) => {
        console.log('Employee data:', data);
        // Mapping the data array to employeeNames with only emplNo and emplName
        this.employeeNames = data.map(employee => ({
          emplNo: employee.EMPL_NO,
          emplName: employee.NOVL_IDENT_NAME
    //       emplName: employee.NOVL_IDENT_NAME !== " " 
    // ? employee.NOVL_IDENT_NAME 
    // : employee.LOGIN_IDENT_NAME
        }));
        console.log('Employee Names:', this.employeeNames);
      },
      error: (err) => {
        console.error('Error fetching Employee names:', err);
      }
    });
  }

  // addNewEntry(): void {
  //   this.addCoal = true;
  //   // Get the current time
  //   const now = new Date();
  
  //   // Create the 'from' and 'to' times
  //   const fromTime = now;
  //   const toTime = new Date(now.getTime() + 1.5 * 60 * 60 * 1000); // 1.5 hours later
  
  //   // Calculate the difference in milliseconds
  //   const differenceMs = toTime.getTime() - fromTime.getTime();
  
  //   // Convert milliseconds to minutes
  //   const eventMinutes = Math.round(differenceMs / (1000 * 60)); // 1000 ms in a second, 60 seconds in a minute
  
  //   // Create a new entry object with calculated eventMinutes
  //   const newEntry = {
  //     seqId: '',
  //     from: fromTime.toISOString(), // Set default values as needed
  //     to: toTime.toISOString(),
  //     eventMinutes: eventMinutes,
  //     tons: 0,
  //     comment: '',
  //     operator: '',
  //     deliveredOn: now.toISOString(), // Set default values as needed
  //     action: true,
  //     isNew: true
  //   };
    
  //   // Add the new entry to the data source
  //   this.cp2 = [newEntry, ...this.cp2];
  //   this.updateFooterRows();
  // }
  

  // gets all Coal Run logs for the following Coke Plant
  loadCoalRuns(): void {
    this.isLoading = true;
    if (this.shiftRptNo !== null){
      this.coalRunSupplyService.getRuns(this.shiftRptNo, this.plantNo).subscribe({
        next: (data: CoalRunSupplyModel[]) => {
          console.log('CP2 data:', data);
            this.cp2 = data.map(item => ({
            seqId: item.SEQ_ID,
            from: item.START_TIME_EDT,
            to: typeof item.END_TIME_EDT === 'object' ? '' : item.END_TIME_EDT,
            eventMinutes: +item.EVENT_MIN,
            tons: +item.TONS,
            comment: typeof item.COMNT === 'object' ? '' : item.COMNT,
            operator: { emplNo: item.EMPL_NO, emplName: '' },
            deliveredOn: item.GEN_EST, // Keep deliveredOn as a string
            action: true,
          }));
  
          const hasEmptyTo = this.cp2.some(cp2Log => cp2Log.to === '');
          if (!this.operation_hide && !this.isView){
          if (hasEmptyTo) {
            this.onDataChange(true);
            this.snackBar.open(`Coke Plant 2 requires a time value for To.`, 'Close', {
              verticalPosition: 'top',
              horizontalPosition: 'center',
              duration: 6000
            });
          }
          else{
            this.onDataChange(false);
          }
        }
  
          // Sort cp2 by deliveredOn in descending order
          this.cp2.sort((a, b) => b.from.localeCompare(a.deliveredOn));
  
          // Update operator names
          this.cp2.forEach(cp2Log => {
            this.updateOpName(cp2Log.operator.emplNo as unknown as string, cp2Log);
          });
  
          console.log('cp2 sorted:', this.cp2);
  
          // Check if cp2 is empty
          if (this.cp2.length === 0 && !this.operation_hide && !this.isView) {
            this.snackBar.open(
              'No Coke Plant 2 entries found. Please add a new log for Coke Plant 2.', 
              'Close', 
              { duration: 5000, verticalPosition: 'bottom', horizontalPosition: 'center' }
            );
          }
  
          // Update running totals
          this.running.minutes = this.cp2.reduce((sum, cp2) => sum + cp2.eventMinutes, 0);
          this.running.tons = this.cp2.reduce((sum, cp2) => sum + cp2.tons, 0);
  
          // this.totalMinutes = this.running.minutes + this.delay.minutes;
          this.totalMinutes = this.running.minutes;

  
          this.updateFooterRows();

        },
        error: error => {
          this.isLoading = false;
          console.error('Error fetching cp2 logs:', error);
        },
        complete: () => {
          this.isLoading = false;
          console.log('Fetch cp2 logs completed (coalCrew)');
        }
      });
    } else {
      this.isLoading = false;
      console.warn('shiftRptNo is null. Unable to fetch Coke Plant 2.');
    }
  }

  disableManualInput(event: KeyboardEvent): void {
    event.preventDefault(); // Prevent all keypresses
  }


  // formats form-field to input time and automatically adjusts according to input with --:-- format
  reformat(event: any): void {
    if (event.data) { // Only process input if a new character is entered
      let input = event.target.value;
  
      // Remove all colons
      input = input.replace(/:/g, '');
  
      // If the input length is 2 and the second digit is '0', auto-correct it to '0(digit):00'

      if (input.length === 2 && input[0] !== '0' && (input[0] != '1' && input[0] != '2') && input[1] < 6) {
        input = '0' + input[0] +  + input[1] + '0';
      }
      // else if (input.length === 2 && (input[0] == '1' || input[0] == '2')){
      else if (input.length === 2 && input[0] < 3) {
        input = input + '00';
      }
  
      // If the input length is more than 2, only keep the first two digits and add a colon
      if (input.length > 2) {
        input = input.substring(0, 2) + ':' + input.substring(2, 4);
      }
  
      // Ensure the value is truncated to a valid time format (HH:mm)
      event.target.value = input.substring(0, 5);
    }
  }

  // onTimeChange(event: any, element: any, unsavedData?: string) {
  //   console.log('element.from', element.from);
  //   const input = event.target as HTMLInputElement;
  //   const newTime = input.value; // 'HH:mm' value from the input
  //   const timeType = input.name; // 'from' or 'to'
  //   // console.log(timeType);
  
  //   const currentDate = new Date();
  //   currentDate.setSeconds(0,0);
  //   const dateString = currentDate.toISOString().split('T')[0]; // 'YYYY-MM-DD'
  
  //   // Combine the date with the new time value
  //   const formattedDateTime = `${dateString}T${newTime}:00`; // 'YYYY-MM-DDTHH:mm:ss'


  //   // if (!input.value) {
  //   //   console.log('The input is blank.');
  //   //   // Add additional logic here if needed
  //   // } else {
  //   //   console.log('Input value:', input.value);
  //   // }
  
  //   if (timeType == 'from') {
  //     newTime !== '' ? (element.from = formattedDateTime) : (element.from = '');
  //   } else if (timeType == 'to') {
  //     newTime !== '' ? (element.to = formattedDateTime) : (element.to = '');
  //   }
  
  //   console.log('Time changed:', formattedDateTime);
  
  //   if (element.from && element.to) {
  //     // Parse 'from' and 'to' as Date objects
  //     const fromDate = new Date(element.from);
  //     let toDate = new Date(element.to);

  //     console.log('element.from, element.to', element.from, element.to);
  //     console.log('fromdate, todate', fromDate, toDate);
  //     // Handle the case where 'to' occurs after midnight
  //     console.log('Before if check:', fromDate, toDate);

  //     if (fromDate.getTime() > toDate.getTime() && this.is12AMBetween(fromDate, toDate)) { 
  //       // toDate.setDate(toDate.getDate() + 1);
  //       // console.log('Inside if block:', toDate.toISOString());
  //       element.to = toDate.toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');
  //       this.timeError = false;
  //     } else {
  //       // console.log('Inside else block:', fromDate, toDate);
  //       this.timeError = (element.from > element.to) || this.calculateDiffInTime(element.from, element.to) >= 360 || (this.calculateDiffInTime(element.from, element.to) == 1440 || this.calculateDiffInTime(element.from, element.to) == 0);
  //       // console.log('timeerror', element.from > element.to, this.calculateDiffInTime(element.from, element.to) > 360);
  //     }


  //   } else {
  //     this.timeError = false;
  //   }
  
  //   console.log('element.from', element.from);
  //   console.log('element.to', element.to);
  //   console.log('TimeError', this.timeError);

  //   // this.isPeriodAccountedFor = this.coalRunSupplyService.isPeriodAccountedFor(this.shiftRptNo == null ? 0 : this.shiftRptNo, this.newLog.from, this.newLog.to);
  //     this.coalRunSupplyService.isPeriodAccountedFor(this.shiftRptNo == null ? 0 : this.shiftRptNo, element.from, element.to).subscribe(isAccounted=> {
  //       this.isPeriodAccountedFor = isAccounted;
  //       console.log('isPeriodAccountedFor',this.shiftRptNo, element.from, element.to, this.isPeriodAccountedFor);
  //     });

    

  //   // console.log('dialogIsOpen',this.dialogIsOpen);

  //   this.saveChangesService.setUnsavedChanges(true, unsavedData);
  //   console.log('Unsavedchanges true' + unsavedData);

  //   // this.isFormChanged = true;

  // }
  
  

  onTimeChange(event: any, element: any, unsavedData?: string) {
    console.log('element.from', element.from, event, typeof event, element.seqId);
    // const input = event.target as HTMLInputElement;
    let newTime = event.trim(); // 'HH:mm' value from the input

    if (newTime == '24:00'){
      newTime = '00:00';
    }

    if (newTime.length === 1 && newTime[0] == '0') {
      newTime = '00:00';
    }
    if (newTime.length === 1 && newTime[0] !== '0') {
      newTime = '0' + newTime[0];
    }

    let timeType = '';

    if (element.seqId == ''){ // if new coal run
      timeType = unsavedData?.includes('from')? 'from' : 'to';
      unsavedData = undefined;
    }
    else{ // adjusting existing data
      timeType = unsavedData?.includes('From')? 'from' : 'to';
    }

    // console.log(timeType);
  
    console.log('TIME TYPE', timeType);
    const currentDate = new Date();
    currentDate.setSeconds(0,0);
    // date of current shift date
    const dateString = this.shiftDate != null ? this.shiftDate.split('T')[0] : currentDate.toISOString().split('T')[0]; // 'YYYY-MM-DD'
    // time of current shift date
    const timeString = this.shiftDate != null ? this.shiftDate.split('T')[1] : currentDate.toISOString().split('T')[1]; // 'YYYY-MM-DD'
    // Combine the date with the new time value
    const formattedDateTime = `${dateString}T${newTime}:00`; // 'YYYY-MM-DDTHH:mm:ss'


    // if (!input.value) {
    //   console.log('The input is blank.');
    //   // Add additional logic here if needed
    // } else {
    //   console.log('Input value:', input.value);
    // }
  
    if (timeType == 'from') {
      newTime !== '' ? (element.from = formattedDateTime) : (element.from = '');
    } else if (timeType == 'to') {
      newTime !== '' ? (element.to = formattedDateTime) : (element.to = '');
    }
  
    console.log('Time changed:', formattedDateTime);
  
    const fromDate = new Date(element.from);
    let currentShiftDate = new Date(this.shiftDate !== null ? this.shiftDate : '');
    currentShiftDate.setMinutes(currentShiftDate.getMinutes() - 30); // subtracts 30 mins from current shift time
    
    if (element.from && element.to) {
      // Parse 'from' and 'to' as Date objects
      
      let toDate = new Date(element.to);

      console.log('element.from, element.to, currentShiftDate', element.from, element.to, this.shiftDate);
      console.log('fromdate, todate, currentShiftDate', fromDate, toDate, currentShiftDate);
      // Handle the case where 'to' occurs after midnight
      console.log('Before if check:', fromDate, toDate);

      if (currentShiftDate > fromDate){ // checks if shift date is greater than from date 
        fromDate.setDate(fromDate.getDate() + 1); // if time is after midnight and date is the same as current shift date, date is added by 1
        element.from = fromDate.toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');
      }
      if (currentShiftDate > toDate){ // checks if shift date is greater than to date 
        toDate.setDate(toDate.getDate() + 1);
        element.to = toDate.toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');

      }

      // console.log('fromdate, todate, currentShiftDate', fromDate, toDate, currentShiftDate);
      
      // console.log('TIME DIFF', fromDate.getTime(), toDate.getTime(), fromDate.getTime() > toDate.getTime());

      // console.log('CHECK FROM', currentShiftDate.getTime(), fromDate.getTime(), currentShiftDate.getTime() < fromDate.getTime());

      // console.log('CHECK TO', currentShiftDate.getTime(), toDate.getTime(), currentShiftDate.getTime() < toDate.getTime());

      // console.log('is12AMBetween', this.is12AMBetween(fromDate, toDate));

      if (fromDate.getTime() > toDate.getTime() && this.is12AMBetween(fromDate, toDate)) { 
        // toDate.setDate(toDate.getDate() + 1);
        // console.log('Inside if block:', toDate.toISOString());
        element.to = toDate.toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');
        this.timeError = false;
      } else {
        // console.log('Inside else block:', fromDate, toDate);
        this.timeError = (element.from > element.to) || this.calculateDiffInTime(element.from, element.to) >= 360 || (this.calculateDiffInTime(element.from, element.to) == 1440 || this.calculateDiffInTime(element.from, element.to) == 0);
        // console.log('timeerror', element.from > element.to, this.calculateDiffInTime(element.from, element.to) > 360);
      }


    } else {
      if (currentShiftDate > fromDate){
        fromDate.setDate(fromDate.getDate() + 1);
        element.from = fromDate.toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');
      }
      this.timeError = false;
    }
  
    console.log('element.from', element.from);
    console.log('element.to', element.to);
    console.log('TimeError', this.timeError);

    // this.isPeriodAccountedFor = this.coalRunSupplyService.isPeriodAccountedFor(this.shiftRptNo == null ? 0 : this.shiftRptNo, this.newLog.from, this.newLog.to);
      this.coalRunSupplyService.isPeriodAccountedFor(this.shiftRptNo == null ? 0 : this.shiftRptNo, element.from, element.to).subscribe(isAccounted=> {
        this.isPeriodAccountedFor = isAccounted;
        console.log('isPeriodAccountedFor',this.shiftRptNo, element.from, element.to, this.isPeriodAccountedFor);
      });

    

    // console.log('dialogIsOpen',this.dialogIsOpen);

    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    if (unsavedData == undefined){ // if unsaveddata is undefined then there is no unsaved changes
      this.saveChangesService.setUnsavedChanges(false);
    }
    console.log('Unsavedchanges true' + unsavedData);

    // this.isFormChanged = true;

  }

  // Helper function to check if 12 AM falls between or matches toDate
  is12AMBetween(fromDate: Date, toDate: Date): boolean {
    const fromTime = fromDate.getHours() * 60 + fromDate.getMinutes(); // Convert fromDate to total minutes
    const toTime = toDate.getHours() * 60 + toDate.getMinutes();      // Convert toDate to total minutes
  
    const midnight = 0; // Midnight is 0 minutes after midnight (12:00 AM)
  
      const toDateAddOne = toDate;
      toDateAddOne.setDate(toDate.getDate() + 1)
    if (toTime < fromTime && (this.calculateDiffInTime(fromDate, toDateAddOne) <= 360) && (this.calculateDiffInTime(fromDate, toDate) != 0)) {
      // If the range spans across midnight (e.g., 23:27 to 01:28)
      return midnight >= fromTime || midnight <= toTime;
    } else {
      // Normal case where toTime is after fromTime
      return midnight >= fromTime && midnight <= toTime;
    }
  }
  
  
  // updates COMPL_FLG for Coal shift table if there is still required values needed for this tab
  onDataChange(isDataIncomplete: boolean) {
    // Update the tab status based on the isDataIncomplete value
    this.tabService.setTabStatus(isDataIncomplete, '/coke-plant-2');
  
    if (this.shiftRptNo !== null) {
      let flag = isDataIncomplete ? 'N' : 'Y';
      console.log('setshiftcompletedflag', flag);
  
      // Subscribe to the Observable to get the shift data
      this.coalShiftService.getShiftCompletedFlag(this.shiftRptNo).subscribe(
        {
          next: (shiftFlag: CoalShiftComplModel) => {
            let complFlg = typeof shiftFlag.COMPL_FLG === 'object' ? 'N': shiftFlag.COMPL_FLG;
            let complComnt = typeof shiftFlag.COMPL_CMNT === 'object' ? '': shiftFlag.COMPL_CMNT;

            if (complComnt === 'COMPLETE' && complFlg === 'Y') {
              console.log('No further action required as the shift is already marked COMPLETE.');
              return; // Stop further execution
            }
  
        // If the flag is 'Y', remove 'Coke Plant 2' based on the current format
        if (flag === 'Y') {
          if (complComnt === 'Coke Plant 2: To') {
            // Remove if it's exactly 'Coke Plant 2'
            complComnt = '';
          }
          // } else if (complComnt.endsWith(', Coke Plant 2')) {
          //   // Remove ', Coke Plant 2' if it appears at the end
          //   complComnt = complComnt.replace(', Coke Plant 2', '').trim();
          else if (complComnt.includes(', Coke Plant 2: To')) {
            // Remove ', Coke Plant 2' if it has a preceding comma
            complComnt = complComnt.replace(', Coke Plant 2: To', '').trim();
            flag = complFlg;
          } else if (complComnt.startsWith('Coke Plant 2: To, ')) {
            // Remove 'Coke Plant 2, ' if it appears at the beginning
            complComnt = complComnt.replace('Coke Plant 2: To, ', '').trim();
            flag = complFlg;
          }
          else{
            flag = complFlg;
          }
        }
  
        // If the flag is 'N' and 'Coke Plant 2' is not in COMPL_CMNT, add it
        else if (flag === 'N' && !complComnt.includes('Coke Plant 2: To')) {
          complComnt = (complComnt !== '' ? `${complComnt}, Coke Plant 2: To` : 'Coke Plant 2: To');
        }

        // Call setShiftCompletedFlag and handle the response
        if (this.shiftRptNo !== null) {
          this.coalShiftService.setShiftCompletedFlag(this.shiftRptNo, flag, complComnt).subscribe(
            (response) => {
              // Log success
              console.log('setShiftCompletedFlag was successful. Response:', response);
            },
            (error) => {
              // Log error if the request fails
              console.error('Error setting shift completed flag:', error);
            }
          );
        }
  
            console.log('Updated complComnt:', complComnt);
            console.log('tabStatus for cokeplant2', isDataIncomplete);
          },
          error: (error) => {
            console.error('Error fetching shift flag:', error);
          }
        }
      );
    }
  }
  
  // updates the rows at the bottom of the table according to what is the running and total minutes after getting coal run data
    updateFooterRows() {
      this.footerRows = [
        { from: '', to: 'Running:', eventMinutes: this.running.minutes, tons: this.running.tons, comment: '', deliveredOn: '', operator: '' },
        // { from: '', to: 'Delay:', eventMinutes: this.delay.minutes, tons: this.delay.tons, comment: '', deliveredOn: '', operator: '' },
        { from: '', to: 'Total Minutes:', eventMinutes: this.totalMinutes, tons: this.running.tons, comment: '', deliveredOn: '', operator: '' }
      ];
      this.combinedDataSource = [...this.cp2, ...this.footerRows];
      console.log("Combined CP2 Data: ", this.combinedDataSource );
      
    }
  

  toggleTemplate() {
    this.showTemplate1 = !this.showTemplate1;
  }

  isSameDate(from: string, to: string): boolean {
    if (!from || !to) {
      return false; // Return false if either value is missing
    }
    
    const fromDate = new Date(from);
    const toDate = new Date(to);

    console.log('isSameDate', fromDate.toDateString() === toDate.toDateString());
  
    return fromDate.toDateString() === toDate.toDateString();
  }
  
  calculateDiffInTime(startDate: string | Date, endDate: string | Date): number {
    typeof startDate === 'string' ? startDate = new Date(startDate) : '';
    typeof endDate === 'string' ? endDate = new Date(endDate) : '';

    // Calculate the difference in milliseconds
    const diffInMs = endDate.getTime() - startDate.getTime();
  
    // Convert milliseconds to minutes (1000 ms = 1 second, 60 seconds = 1 minute)
    const diffInMinutes = diffInMs / (1000 * 60);


  
    // Return rounded value
    return Math.round(diffInMinutes);
  }
  

// convert time to ISO datetime string
  addCurrentDateToTime(time: string): string {
    // Regular expression to validate ISO date format

    const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  
    // Check if the time is already in ISO format
    if (isoRegex.test(time)) {
      console.log('ISO format detected, returning time as is');
      return time;
    } else {
      // Normalize time if in format 'HH"mm' by replacing the double quote with colon
      // let normalizedTime = time.replace('"', ':');
  
      // Validate the time string to ensure it matches 'HH:mm' format
      const timeRegex = /^\d{2}:\d{2}$/;
      if (!timeRegex.test(time)) {
        throw new Error('Invalid time format. Expected format is HH:mm or HH"mm"');
      }
  
      // Get the current date
      const currentDate = new Date();
  
      // Extract the current year, month, and day
      const year = currentDate.getFullYear();
      const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
      const day = String(currentDate.getDate()).padStart(2, '0');
  
      // Combine the current date with the normalized time string
      const dateTimeString = `${year}-${month}-${day}T${time}:00.000Z`; // Adding ":00" for seconds
  
      console.log('dateTimeString', dateTimeString);
      return dateTimeString;
    }
  }

  formatDate(date: string): string {
    // Decode the URL-encoded date string if needed
    let loadTimeString = decodeURIComponent(date);
  
    // Check if the date is already in the format YYYY-MM-DDTHH:mm:ss
    const isoFormatRegex = /^(?:\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?|\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d{1,3})?)$/;
    if (isoFormatRegex.test(loadTimeString)) {
      return loadTimeString;
  }

    // If not in the correct format, parse and convert to the desired format
    const formattedDate = moment(loadTimeString, "ddd MMM DD YYYY HH:mm:ss [GMT]ZZ").format("YYYY-MM-DDTHH:mm:ss");
    return formattedDate;
  }
  
  
  // adds new Coal Run log for the following coke plant
  addNewLog(): void {
        // Calculate the difference in milliseconds
        this.newLog.operator = this.operator;
        console.log('addNewlog',this.newLog);

      
    // this.newLog.from = this.addCurrentDateToTime(this.newLog.from);
    // this.newLog.to = this.addCurrentDateToTime(this.newLog.to);
    // console.log(this.newLog);

    // this.newLog.eventMinutes = this.calculateDiffInTime(this.newLog.from, this.newLog.to);
  
    console.log(this.newLog);
    if (this.shiftRptNo !== null) {
    this.coalRunSupplyService.addRun(this.shiftRptNo, this.plantNo, this.newLog.from, this.newLog.to, +this.newLog.operator.emplNo, this.newLog.comment).subscribe(
    response => {
          if (response) {
            // this.cp2 = [this.newLog, ...this.cp2];
            console.log('Add log:', this.newLog);
            this.newLog.to = '';
            this.newLog.from = '';
            this.loadCoalRuns();
            // this.dataSource = [this.newLog, ...this.dataSource];
            this.timeError = false;
            this.saveChangesService.setUnsavedChanges(false);
            this.snackBar.open('Log saved successfully!', 'Close', {
              duration: 4000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
            this.dialog.closeAll();
          } else {
            console.error('Failed to save data');

            if (this.newLog.from && this.newLog.to){
              this.coalRunSupplyService.isPeriodAccountedFor(this.shiftRptNo == null ? 0 : this.shiftRptNo, this.newLog.from, this.newLog.to).subscribe(isAccounted=> {
                this.isPeriodAccountedFor = isAccounted;
              });
            }
            console.log('isPeriodAccountedFor', this.isPeriodAccountedFor);
            if (this.isPeriodAccountedFor)
            {  
              console.log('Coal Run within this time period already exists');
              this.snackBar.open('Coal Run within this time period already exists', 'Close', {
                duration: 6000,
                verticalPosition: 'bottom',
                horizontalPosition: 'center',
              });
              this.dialogInit();
              this.timeError = false;
              this.saveChangesService.setUnsavedChanges(false);
            }      
            else {
              this.snackBar.open('Failed to save log.', 'Close', {
                duration: 4000,
                verticalPosition: 'bottom',
                horizontalPosition: 'center',
              });
            }
          }
        },
        error => {
          console.error('Error saving data:', error);
          this.snackBar.open('Error occurred while saving log.', 'Close', {
            duration: 4000,
            verticalPosition: 'bottom',
            horizontalPosition: 'center',
          });
        }
      );
    }
  }

  // updates coal run log according to the recent changes
  saveLog(element: CP2) {
    console.log(element.deliveredOn, this.lastDelivered);
    console.log(element.deliveredOn > this.lastDelivered);

    console.log('savelog', +element.seqId, this.shiftRptNo)
    // if (!this.timeError){
    if (this.shiftRptNo !== null) {
      this.coalRunSupplyService.updateRun(this.shiftRptNo, +element.seqId, element.from, element.to, +element.operator.emplNo, element.comment).subscribe(
        response => {
          if (response) {
            this.timeError = false;
            this.isPeriodAccountedFor = false;
            // this.cp2 = [element, ...this.cp2];
            // this.isFormChanged = false;
            this.loadCoalRuns();
            this.saveChangesService.setUnsavedChanges(false);
            this.snackBar.open('Coal Run saved successfully!', 'Close', {
              duration: 4000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
          
          } else {
            console.error('Failed to save data');
            if (element.from && element.to) {
              this.coalRunSupplyService
                .isPeriodAccountedFor(this.shiftRptNo == null ? 0 : this.shiftRptNo, element.from, element.to)
                .subscribe((isAccounted) => {
                  this.isPeriodAccountedFor = isAccounted;
            
                  console.log('saveLog isPeriodAccountedFor', this.shiftRptNo, element.from, element.to, this.isPeriodAccountedFor);
            
                  if (this.isPeriodAccountedFor) {
                    console.log('Coal Run within this time period already exists');
                    this.snackBar.open('Coal Run within this time period already exists', 'Close', {
                      duration: 6000,
                      verticalPosition: 'bottom',
                      horizontalPosition: 'center',
                    });
                  } else {
                    this.snackBar.open('Failed to save log.', 'Close', {
                      duration: 4000,
                      verticalPosition: 'bottom',
                      horizontalPosition: 'center',
                    });
                  }
                });
            } else {
              this.snackBar.open('Failed to save log.', 'Close', {
                duration: 4000,
                verticalPosition: 'bottom',
                horizontalPosition: 'center',
              });
            }
            
            // this.loadCoalRuns();
            this.snackBar.dismiss();
            this.timeError = false;
            // this.isFormChanged = false;
            this.saveChangesService.setUnsavedChanges(false);
          }
        },
        error => {
          console.error('Error saving data:', error);
          this.snackBar.open('Error occurred while saving log.', 'Close', {
            duration: 4000,
            verticalPosition: 'bottom',
            horizontalPosition: 'center',
          });
        }
      );
    // }
    // else {
    //   this.snackBar.open(`"From" time cannot be later than "To" time`, 'Close', {
    //     duration: 3000,
    //     panelClass: ['error-snackbar']
    //   });
    // }

    } 
    
    // Implement logic to save the log
    console.log('Saving log:', element);
    // setTimeout(() => {
      this.isPeriodAccountedFor = false;
      this.loadCoalRuns();
    // }, 1000); 
    }

  // initial values for dialog
  dialogInit(){
    this.newLog = {
      seqId: '',
      from: new Date(new Date().setSeconds(0, 0)).toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
      to: '',
      eventMinutes: 0,
      tons: 0,
      comment: '',
      operator: {emplNo: '', emplName: ''},
  
      deliveredOn: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'), // Set default values as needed
    };

    this.isPeriodAccountedFor = false;
  }
      
  // when user clicks cancel when adding new coal run
  async onCancelClick(): Promise<void> {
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
      
      // deletes coal run log
      async deleteLog(element: CP2) {
        // warns user if they are sure to delete log
    const confirmation = await ConfirmationDialogComponent.showDeleteWarning(this.dialog, 'Coke Plant 2');
        // const confirmation = confirm('Do you want to proceed with deleting this Coke Plant 2 Log?');

        if (confirmation && this.shiftRptNo !== null) {

          this.coalRunSupplyService.removeRun(this.shiftRptNo, +element.seqId)
            .subscribe((success) => {
              if (success) {
                this.snackBar.open('Data deleted successfully', 'Close', {
                  duration: 4000,
                  horizontalPosition: 'center',
                  verticalPosition: 'bottom'
                });
                this.cp2 = this.cp2.filter(data => data !== element);
                // const hasEmptyTo = this.cp2.some(cp2Log => cp2Log.to === '');
                // if (!hasEmptyTo) {
                //   this.onDataChange(false);
                // }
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
        setTimeout(() => {
          this.loadCoalRuns();
        }, 1000);       }
    }

}
