import { Component, OnInit, OnDestroy, TemplateRef, enableProdMode } from '@angular/core';
import { Subscription } from 'rxjs';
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
  styleUrls: ['./coke-plant-2.component.css']
})
export class CokePlant2Component implements OnInit, OnDestroy {
  private subscription!: Subscription;
  operator! : {emplNo: string, emplName: string};
  operation_hide = true;
  showTemplate1 = true; // Flag to toggle between templates
  lastDelivered = new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');
  addCoal: boolean = false;
    isView = false;
      private viewsubscription!: Subscription;




  cp2: CP2[] = [];
  displayedColumns: string[] = ['from', 'to', 'eventMinutes', 'tons', 'comment', 'deliveredOn', 'operator'];

  newLog = {
    seqId: '',
    from: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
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


  footerRows = [
    { from: '', to: 'Running:', eventMinutes: this.running.minutes, tons: this.running.tons, comment: '', deliveredOn: '', operator: ''},
    // { from: '', to: 'Delay:', eventMinutes: this.delay.minutes, tons: this.delay.tons, comment: '', deliveredOn: '', operator: ''},
    { from: '', to: 'Total Minutes:', eventMinutes: this.totalMinutes, tons: 0, comment: '', deliveredOn: '', operator: ''}
  ];

  combinedDataSource: any[] = [];
  shiftRptNo!: number | null;
  plantNo!: number;
  tonsPerHr: number = 180;
  searchTerm!: string;
  employeeNames!: { emplNo: string, emplName: string }[];
  dateError: boolean = false;
  timeError: boolean = false;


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
        this.getUser();
        this.loadCoalRuns();
        this.getEmployeeData();
        // this.getCokePlant2Data();
      }
    });





    // Fetch initial data
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    this.snackBar.dismiss();
  }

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
    // const now = new Date();
    // const hours = now.getHours().toString().padStart(2, '0');
    // const minutes = now.getMinutes().toString().padStart(2, '0');
    
    // this.newLog.from = `${hours}:${minutes}`; // Set current time in 'HH:mm' format
      this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
        if (unsavedChanges) {  // If there are unsaved changes
          // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nPlease choose an option:\n- Click "OK" to save changes.\n- Click "Cancel" to disregard changes and Add New Entry.`);
          const confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, unsavedData);
          
          if (confirmed) {
            // User clicked "OK" to save changes
            this.loadCoalRuns();
            this.dialog.open(dialogTemplate);
            this.saveChangesService.setUnsavedChanges(false);
            this.dialogInit();
    
          } 
    
        } else {
          this.dialog.open(dialogTemplate);
          this.saveChangesService.setUnsavedChanges(false);
          this.dialogInit();
    
    
        }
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
  


  loadCoalRuns(): void {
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
            deliveredOn: item.UPD_EDT, // Keep deliveredOn as a string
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
          console.error('Error fetching cp2 logs:', error);
        },
        complete: () => {
          console.log('Fetch cp2 logs completed (coalCrew)');
        }
      });
    } else {
      console.warn('shiftRptNo is null. Unable to fetch Coke Plant 2.');
    }
  }
  

  // getCokePlant2Data(): void {
  //   if (this.shiftRptNo !== null) {
  //     this.shiftCommentsService.getCoalToCokePlant(this.shiftRptNo, this.plantNo).subscribe({
  //       next: (data: CoalToCokePlantModel[]) => {
  //         console.log('CP2 data:', data);
  //         this.cp2 = data.map(item => ({
  //           from: item.RUN_ST_EST.toLocaleString(), // Assuming RUN_ST_EST is a timestamp
  //           to: item.RUN_END_EST.toLocaleString(), // Assuming RUN_END_EST is a timestamp
  //           eventMinutes: +item.MINUTES/* Uncomment and adjust if needed */,
  //           tons: +item.TONS,
  //           comment: item.COMNT,
  //           operator: item.GEN_USER_NAME,
  //           deliveredOn: item.GEN_EST.toLocaleString()
  //         }));

  //        // Update running totals
  //       this.running.minutes = this.cp2.reduce((sum, cp2) => sum + cp2.eventMinutes, 0);
  //       this.running.tons = this.cp2.reduce((sum, cp2) => sum + cp2.tons, 0);

  //       this.totalMinutes = this.running.minutes + this.delay.minutes;

  //       this.getTonsPerHour();
  //       this.updateFooterRows();


  //       },
  //       error: error => {
  //         console.error('Error fetching shift comment:', error);
  //       },
  //       complete: () => {
  //       console.log('Fetch shift comment completed (coalCrew)');
  //     }
  //   });
  // } else {
  //   console.warn('shiftRptNo is null. Unable to fetch Coal Crew.');
  //   // Optionally handle the case where shiftRptNo is null
  // }
  // }

  // calculateEventMinutes(element: any): number {
  //   const fromTime = new Date(`1970-01-01T${element.from}:00`);
  //   const toTime = new Date(`1970-01-01T${element.to}:00`);
  
  //   console.log('From Time:', fromTime);
  //   console.log('To Time:', toTime);
  
  //   // Calculate difference in minutes
  //   const differenceInMs = toTime.getTime() - fromTime.getTime();
  //   const differenceInMinutes = Math.round(differenceInMs / (1000 * 60));
  
  //   console.log('Difference in Milliseconds:', differenceInMs);
  //   console.log('Difference in Minutes:', differenceInMinutes);
  
  //   // Return the result
  //   return differenceInMinutes;
  // }
  
  
  // onTimeChange(event: any, element: any) {
  //   // Assuming the 'from' and 'to' values are in "HH:mm" format

  //   if (event.target) {
  //     const timeType = event.target.name; // Use the name attribute to identify 'from' or 'to'
  //     element[timeType] = event.target.value;
  //   }

  //   const input = event.target as HTMLInputElement;
  //   const newTime = input.value;

  //   if (input.name === 'from') {
  //     element.from = newTime;
  //   } else if (input.name === 'to') {
  //     element.to = newTime;
  //   }

  //   // Compare times
  //   if (element.from && element.to && element.from > element.to) {
  //     this.timeError = true;
  //   } else {
  //     this.timeError = false;
  //   }
  
  
  //   // Recalculate event minutes after time change
  //   // element.eventMinutes = this.calculateEventMinutes(element);

  //   // this.updateFooterRows();
  // }

  // onTimeChange(event: any, element: any) {

  //       if (event.target) {
  //     const timeType = event.target.name; // Use the name attribute to identify 'from' or 'to'
  //     element[timeType] = event.target.value;
  //   }
    
  //   const input = event.target as HTMLInputElement;
  //   const newTime = input.value;
  //   console.log('newTime', newTime);
  
  //   if (input.name === 'from') {
  //     element.from = newTime;
  //   } else if (input.name === 'to') {
  //     element.to = newTime;
  //   }
  
  //   // Compare times and update isTimeInvalid property
  //   if (element.from && element.to && element.from > element.to) {
  //     this.timeError = true;
  //   } else {
  //     this.timeError = false;
  //   }
  //   console.log('element.from', element.from);

  //   console.log('element.to', element.to);

  //   console.log('TimeError', this.timeError);
  // }

  onTimeChange(event: any, element: any, unsavedData?: string) {
    const input = event.target as HTMLInputElement;
    const newTime = input.value;  // 'HH:mm' value from the input
    const timeType = input.name;  // 'from' or 'to'
  
    // Get the current date (or use the actual date you need)
    const currentDate = new Date();
    const dateString = currentDate.toISOString().split('T')[0];  // 'YYYY-MM-DD'
  
    // Combine the date with the new time value
    const formattedDateTime = `${dateString}T${newTime}:00`;  // 'YYYY-MM-DDTHH:mm:ss'
  
    // Update the element's 'from' or 'to' field with the ISO date-time string
      if (timeType === 'from') {
        newTime != '' ? element.from = formattedDateTime : element.from = '';
      } else if (timeType === 'to') {
        newTime != '' ? element.to = formattedDateTime : element.to = '';
      }
  
    // Compare the ISO strings (they include both date and time)
    // if (element.from && element.to && element.from > element.to) {
    //   this.timeError = true;  // Set error flag if 'from' is later than 'to'
    // } 
    // else {
    //   this.timeError = false;
    // }
  
    this.timeError = element.from && element.to ? (element.from > element.to) || this.calculateDiffInTime(element.from, element.to) > 360: false;

    console.log('element.from', element.from);  // Full ISO string
    console.log('element.to', element.to);      // Full ISO string
    console.log('TimeError', this.timeError);   // Validation flag

    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    console.log('Unsavedchanges true' + unsavedData);
    
  }
  
  onDataChange(isDataIncomplete: boolean) {
    // Update the tab status based on the isDataIncomplete value
    this.tabService.setTabStatus(isDataIncomplete, '/coke-plant-2');
  
    if (this.shiftRptNo !== null) {
      let flag = isDataIncomplete ? 'Y' : 'N';
      console.log('setshiftcompletedflag', flag);
  
      // Subscribe to the Observable to get the shift data
      this.coalShiftService.getShiftCompletedFlag(this.shiftRptNo).subscribe(
        {
          next: (shiftFlag: CoalShiftComplModel) => {
            let complComnt = typeof shiftFlag.COMPL_CMNT === 'object' ? '': shiftFlag.COMPL_CMNT;
  
        // If the flag is 'N', remove 'Coke Plant 2' based on the current format
        if (flag === 'N') {
          if (complComnt === 'Coke Plant 2') {
            // Remove if it's exactly 'Coke Plant 2'
            complComnt = '';
          }
          // } else if (complComnt.endsWith(', Coke Plant 2')) {
          //   // Remove ', Coke Plant 2' if it appears at the end
          //   complComnt = complComnt.replace(', Coke Plant 2', '').trim();
          else if (complComnt.includes(', Coke Plant 2')) {
            // Remove ', Coke Plant 2' if it has a preceding comma
            complComnt = complComnt.replace(', Coke Plant 2', '').trim();
            flag = shiftFlag.COMPL_FLG;
          } else if (complComnt.startsWith('Coke Plant 2, ')) {
            // Remove 'Coke Plant 2, ' if it appears at the beginning
            complComnt = complComnt.replace('Coke Plant 2, ', '').trim();
            flag = shiftFlag.COMPL_FLG;
          }
          else{
            flag = shiftFlag.COMPL_FLG;
          }
        }
  
        // If the flag is 'Y' and 'Coke Plant 2' is not in COMPL_CMNT, add it
        else if (flag === 'Y' && !complComnt.includes('Coke Plant 2')) {
          complComnt = complComnt !== '' ? `${complComnt}, Coke Plant 2` : 'Coke Plant 2';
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
  
    
  


  // getTonsPerHour() {
  //   if (this.shiftRptNo !== null) { // Check if this.shiftRptNo is not null
  //     this.shiftCommentsService.getCoalFlowRate(this.shiftRptNo).subscribe({
  //         next: value => {
  //           this.tonsPerHr = value;
  //           console.log('Tons per hour: ', this.tonsPerHr);          
  //         },
  //         error: err => {
  //           console.error('Error occurred while subscribing to operationHide$: ', err);
  //         }
  //       });
  //     }
  //   }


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

  calculateDiffInTime(startTime: string, endTime: string): number {
    const startDate = new Date(startTime);
    const endDate = new Date(endTime);

    // console.log(startDate, endDate);
    // console.log(startDate.getTime(), endDate.getTime());

  
    // Calculate the difference in milliseconds
    const diffInMs = endDate.getTime() - startDate.getTime();
  
    // Convert milliseconds to minutes (1000 ms = 1 second, 60 seconds = 1 minute)
    const diffInMinutes = diffInMs / (1000 * 60);
  

    // console.log(diffInMs);
    // Return rounded value or just return without rounding
    return Math.round(diffInMinutes);
  }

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
              duration: 2000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
            this.dialog.closeAll();
          } else {
            console.error('Failed to save data');
            this.snackBar.open('Failed to save log.', 'Close', {
              duration: 2000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
          }
        },
        error => {
          console.error('Error saving data:', error);
          this.snackBar.open('Error occurred while saving log.', 'Close', {
            duration: 2000,
            verticalPosition: 'bottom',
            horizontalPosition: 'center',
          });
        }
      );
    }
  }

  saveLog(element: CP2) {
    console.log(element.deliveredOn, this.lastDelivered);
    console.log(element.deliveredOn > this.lastDelivered);

    // if (!this.timeError){
    if (this.shiftRptNo !== null) {
      this.coalRunSupplyService.updateRun(+element.seqId, this.shiftRptNo, this.plantNo, element.from, element.to, +element.operator.emplNo, element.comment).subscribe(
        response => {
          if (response) {
            this.loadCoalRuns();
            this.timeError = false;
            // this.cp2 = [element, ...this.cp2];
            this.saveChangesService.setUnsavedChanges(false);
            this.snackBar.open('Log saved successfully!', 'Close', {
              duration: 2000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
          } else {
            console.error('Failed to save data');
            this.snackBar.open('Failed to save log.', 'Close', {
              duration: 2000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
          }
        },
        error => {
          console.error('Error saving data:', error);
          this.snackBar.open('Error occurred while saving log.', 'Close', {
            duration: 2000,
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
      this.loadCoalRuns();
    // }, 1000); 
    }
  

  // saveLog(element: CP2) {
  //   if (this.shiftRptNo !== null) {

  //   if (element.seqId !== null && element.seqId == '') {
  //         this.coalRunSupplyService.addRun(this.shiftRptNo, this.plantNo, element.from, element.to, +element.operator, element.eventMinutes, element.tons, element.comment).subscribe(
  //           response => {
  //             if (response) {
  //               this.cp2 = [element, ...this.cp2];
  //               this.snackBar.open('Log saved successfully!', 'Close', {
  //                 duration: 2000,
  //                 verticalPosition: 'bottom',
  //                 horizontalPosition: 'center',
  //               });
  //             } else {
  //               console.error('Failed to save data');
  //               this.snackBar.open('Failed to save log.', 'Close', {
  //                 duration: 2000,
  //                 verticalPosition: 'bottom',
  //                 horizontalPosition: 'center',
  //               });
  //             }
  //           },
  //           error => {
  //             console.error('Error saving data:', error);
  //             this.snackBar.open('Error occurred while saving log.', 'Close', {
  //               duration: 2000,
  //               verticalPosition: 'bottom',
  //               horizontalPosition: 'center',
  //             });
  //           }
  //         );
  //   }
  //   else if (element.seqId !== null) {
  //     this.coalRunSupplyService.updateRun(+element.seqId, this.shiftRptNo, this.plantNo, element.from, element.to, +element.operator, element.eventMinutes, element.tons, element.comment).subscribe(
  //       response => {
  //         if (response) {
  //           this.cp2 = [element, ...this.cp2];
  //           this.snackBar.open('Log saved successfully!', 'Close', {
  //             duration: 2000,
  //             verticalPosition: 'bottom',
  //             horizontalPosition: 'center',
  //           });
  //         } else {
  //           console.error('Failed to save data');
  //           this.snackBar.open('Failed to save log.', 'Close', {
  //             duration: 2000,
  //             verticalPosition: 'bottom',
  //             horizontalPosition: 'center',
  //           });
  //         }
  //       },
  //       error => {
  //         console.error('Error saving data:', error);
  //         this.snackBar.open('Error occurred while saving log.', 'Close', {
  //           duration: 2000,
  //           verticalPosition: 'bottom',
  //           horizontalPosition: 'center',
  //         });
  //       }
  //     );

  //   } 
  //   }
  //   // Implement logic to save the log
  //   console.log('Saving log:', element);
  //   setTimeout(() => {
  //     this.loadCoalRuns();
  //   }, 1000); 
  //   }

  dialogInit(){
    this.newLog = {
      seqId: '',
      from: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
      to: '',
      eventMinutes: 0,
      tons: 0,
      comment: '',
      operator: {emplNo: '', emplName: ''},
  
      deliveredOn: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'), // Set default values as needed
    };
  }
      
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
      
      async deleteLog(element: CP2) {
        const confirmation = await ConfirmationDialogComponent.showDeleteWarning(this.dialog, 'Coke Plant 2');
        // const confirmation = confirm('Do you want to proceed with deleting this Coke Plant 2 Log?');

        if (confirmation && this.shiftRptNo !== null) {

          this.coalRunSupplyService.removeRun(this.shiftRptNo, +element.seqId)
            .subscribe((success) => {
              if (success) {
                this.snackBar.open('Data deleted successfully', 'Close', {
                  duration: 2000,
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
        setTimeout(() => {
          this.loadCoalRuns();
        }, 1000);       }
    }

}
