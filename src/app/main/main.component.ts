import { Component, OnInit, OnDestroy, ViewChild, TemplateRef } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatTableModule } from '@angular/material/table';
import { SaveChangesService } from '../services/save-changes.service';
import { StateService } from '../services/state.service';
import { Observable, Subscription, catchError, forkJoin, map, of } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { CoalUsageService } from '../services/CPCH_API/coal-usage.service';
import { CoalShiftService } from '../services/CPCH_API/coal-shift.service';
import { EmplModel, CoalShiftModel, CoalUsageModel, CoalScraprLogModel, CoalRunSupplyModel, CoalBulkMoistModel, MaintDataModel, CoalRunSummaryModel, CoalShiftCrewModel, CoalShiftComplModel } from '../models/CPCH_API.model';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { CoalScraprLogService } from '../services/CPCH_API/coal-scrapr-log.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CoalRunSupplyService } from '../services/CPCH_API/coal-run-supply.service';
import { CoalBulkMoistService } from '../services/CPCH_API/coal-bulk-moist.service';
import { MaintService } from '../services/CPCH_API/maint.service';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { AuthService } from '../services/CPCH_API/auth.service';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { CoalShiftCrewService } from '../services/CPCH_API/coal-shift-crew.service';
import { TabService } from '../services/tab.service';

interface Operator {
  isOperator: boolean;
  employee: {emplNo: string, emplName: string};
  workHours: string;
  // operator: string;
  // deliveredOn: string;
}

interface CoalTreatment {
  cp: string;
  sampleTime: string;
  oilFlow: string;
  waterOn: string;
  bulkDensity: string;
  moisture: string;
  comment: string;
}

interface MaintenanceCall {
  cokePlantNo: number;
  reportDate: string;
  cmmsNo: number;
  description: string;
  comment: string;
}

interface CoalUsage {
  coal: {coalId: number, coalName: string},
  blend2cp: {blendId: number, blendPct: number},
  blend3cp: {blendId: number, blendPct: number},
  scraperLoads: number,
  bin: string,
  coalFlw: string,
  comment: string
}

interface CoalRun {
  cp2 : { type: 'CP2', minutes: string, tons: string },
  cp3 : { type: 'CP3', minutes: string, tons: string }
}

@Component({
    selector: 'app-main',
    templateUrl: './main.component.html',
    styleUrls: ['./main.component.css'],
    standalone: false
})
export class MainComponent implements OnInit {
  addEmployee = {
    employee: {emplNo: null, emplName: null},
    workHours: 0
    }

  @ViewChild('addEmployeeDialogTemplate') dialogTemplate!: TemplateRef<any>;

  username!: string;
  currentDate: string = new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).split('T')[0]; // Today's date without time
  data: any;
  totalBlend2cp!: number;
  totalBlend3cp!: number;
  totalScraperLoads!: number;
  isView = false;
  operation_hide = true;
  adminAccess = false;
  opAccess= false;
  userAccess = false;
  opLogs: Operator[] = [];
  shiftRptNo : number | null = null;
  shiftRptDate!: string;
  coalRun: CoalRun = {
    cp2: { type: 'CP2', minutes: '0', tons: '0' },
    cp3: { type: 'CP3', minutes: '0', tons: '0' }
  };
  coalRunArray: any[] = [];
  treatLogs: CoalTreatment[] = [];
  private subscription!: Subscription;
  private viewsubscription!: Subscription;
  coalUsage: CoalUsage[] = [];
  // employee: EmplModel[] = [];
  // employeeName: string | null = null;
    employeeNames!: { emplNo: string, emplName: string }[];
selectedCokePlantNo: number = 0;
  maintenanceCP2Calls: MaintenanceCall[] = [];
  maintenanceCP3Calls: MaintenanceCall[] = [];
  maintenanceCalls: MaintenanceCall[] = [];
  dataSource: MatTableDataSource<MaintenanceCall> = new MatTableDataSource<MaintenanceCall>([]);
  binSaved!: boolean;
  isShiftComplete: boolean = false;
  shiftDate!: string | null;
  warnings = {
    coalUsage: '',
    hammerMill: '',
    coalBuildUp: ''
  }

  operatorColumns: string[] = ['isOperator', 'isHelper', 'employee', 'workHrs'];
  coalUsageColumns: string[] = ['coal', 'blend2cp', 'blend3cp', 'scraperLoads', 'bin', 'coalFlowability', 'comment'];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  pageSizeOptions: number[] = [];
  pageSize: number = 10;
  pageIndex: number = 0;
  totalItems: number = 0;

  constructor(private saveChangesService: SaveChangesService,
    private stateService: StateService,
    private authService: AuthService,
    private router: Router,
    private coalRunSupplyService: CoalRunSupplyService,
    private coalUsageService: CoalUsageService,
    private coalShiftService: CoalShiftService,
    private coalBulkMoistService: CoalBulkMoistService,
    private http: HttpClient,
    private coalScraprLogService: CoalScraprLogService,
    private snackBar: MatSnackBar,
    private maintService: MaintService,
    private dialog: MatDialog,
    private coalShiftCrewService: CoalShiftCrewService,
    private tabService: TabService

    // private route: ActivatedRoute
    ) {}

  ngOnInit(): void {
    // for (let i = 1; i < 3; i++) {
    //   this.opLogs[i] = {
    //     isOperator: false,
    //     employee: {emplNo: '', emplName: ''},
    //     workHours: '',
    //     operator: this.operator,
    //     deliveredOn: ''
    //   };
    // }

    // Access resolved data
    // this.route.data.subscribe(data => {
    //   const cokePlant2Data = data['cokePlant2Data'];
    //   // const cokePlant3Data = data['cokePlant3Data'];
    //   console.log('Resolved Coke Plant 2 Data:', cokePlant2Data);
    //   // console.log('Resolved Coke Plant 3 Data:', cokePlant3Data);
    //   // Perform further logic with cokePlant2Data and cokePlant3Data
    // });
    // this.calculateCoalUsageTotals();
    this.subscription = this.authService.operationHide$.subscribe({
      next: value => {
        this.operation_hide = value;
      },
      error: err => {
        console.error('Error occurred while subscribing to operationHide$: ', err);
      }
    });
    
    this.adminAccess = this.authService.getAdminAccess();
    this.opAccess= this.authService.getOpAccess();
    this.userAccess = this.authService.getUserAccess();
    this.username = this.authService.username;
    // Subscribe to changes in isView$
    this.viewsubscription = this.stateService.isView$.subscribe(isView => {
      this.isView = isView;
    });

    console.log('operation_hide', this.operation_hide, 'isView', this.isView);
    // if (!this.operation_hide && !this.isView) {
      if (!this.operation_hide) {
            this.operatorColumns.push('action');
      // this.coalUsageColumns.push('action');
    } else {
      this.operatorColumns = this.operatorColumns.filter(column => column !== 'action');
      // this.coalUsageColumns = this.coalUsageColumns.filter(column => column !== 'action');
    }
      // Optionally, you can update local variables or perform other actions based on isView
    
      this.coalShiftService.getSelectedShiftRptNo().subscribe(selectedShift => {
        this.shiftRptNo = selectedShift.shiftRptNo; // Assuming shiftRptNo is emitted as a string or null
        console.log("Main shiftRptNo: ", this.shiftRptNo);
        if (this.shiftRptNo) {
          this.shiftDate = selectedShift.shiftDate;
          // this.getEmployees();
          // this.opLogs[0] = {
          //   isOperator: true,
          //   employee: {emplNo: '', emplName: this.operator},
          //   workHours: '10',
          //   operator: this.operator,
          //   deliveredOn: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T')
          // };
          this.getEmployeeNames();
          this.getOperators();
          this.getComment();
          this.getCoalTreatment();
          this.getCoalRun();
          this.getCoalUsage();
        // this.getMaintData();
      }
      }); 

      this.coalShiftService.getShiftCompletedFlag(this.shiftRptNo == undefined ? 0 : this.shiftRptNo).subscribe({
        next: (shift: CoalShiftComplModel) => {
          if (shift.COMPL_FLG == 'Y' && shift.COMPL_CMNT == 'COMPLETE'){
            this.isShiftComplete = true;
          }
        }});

      // this.coalShiftService.getEmpl().subscribe

  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort; // Connect MatSort to the dataSource
    this.dataSource.paginator = this.paginator;

    // this.checkIfButtonsDisabled();

  
    // // Set default sorting to reportDate
    // this.dataSource.sortingDataAccessor = (data: MaintenanceCall, sortHeaderId: string) => {
    //   switch (sortHeaderId) {
    //     case 'reportDate':
    //       return new Date(data.reportDate).getTime(); // Sort by date
    //     case 'cmmsNo':
    //       return data.cmmsNo; // Sort by cmmsNo (number)
    //     case 'cokePlantNo':
    //       return data.cokePlantNo; // Sort by cokePlantNo (number)
    //     case 'description':
    //       return data.description ? data.description.toLowerCase() : ''; // Sort by description (string)
    //     case 'comment':
    //       return data.comment ? data.comment.toLowerCase() : ''; // Sort by comment (string)
    //     default:
    //       return ''; // Default case, should not happen
    //   }
    // };
  
    // this.sort.active = 'reportDate';
    // this.sort.direction = 'asc'; // Set default sort direction
  }


  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
      
    }

    if (this.viewsubscription) {
      this.subscription.unsubscribe();
      
    }
    this.snackBar.dismiss();
  }

  async completeShiftLog(): Promise<void> {
    if (this.shiftRptNo != null && this.shiftRptNo != 0) {
      try {
        const shiftFlagResponse = await this.coalShiftService.getShiftCompletedFlag(this.shiftRptNo).toPromise();
  
        // Check if shiftFlagResponse is defined
        if (!shiftFlagResponse) {
          console.error('ShiftFlag response is undefined.');
          return; 
        }
  
        const shiftFlag: CoalShiftComplModel = shiftFlagResponse; 
  
        let complFlg = typeof shiftFlag.COMPL_FLG === 'object' ? 'N' : shiftFlag.COMPL_FLG;
        let complComnt = typeof shiftFlag.COMPL_CMNT === 'object' ? '' : shiftFlag.COMPL_CMNT;
  
        let confirmed = false;  

        if (complComnt != '' && complComnt != 'COMPLETE'){
          await ConfirmationDialogComponent.showIncompleteShiftLogWarning(this.dialog, this.shiftDate ? this.shiftDate.replace('T', ' ') : this.shiftRptNo.toString(), complComnt);

        }
        else {
          confirmed = await ConfirmationDialogComponent.showCompleteShiftLogWarning(this.dialog, this.shiftDate ? this.shiftDate.replace('T', ' ') : this.shiftRptNo.toString());
        }
  
        if (confirmed) {
          this.saveChangesService.setUnsavedChanges(false);
          this.tabService.setTabStatus(false);
  
          await this.coalShiftService.setShiftCompletedFlag(this.shiftRptNo, 'Y', 'COMPLETE').toPromise();
          this.isShiftComplete = true;
          console.log('completeShiftLog was successful.'); 
          this.coalShiftService.setSelectedShiftRptNo(0, null);
          this.router.navigate(['/shifts']);
      }
      } catch (error) {
        console.error('Error completing shift log:', error);
      }
    }
  }

  isWithin16Hours(blendDate: string): boolean {
    const currentDate = new Date();
    const blendDateObj = new Date(blendDate);

    // Calculate the difference in milliseconds
    const differenceInMilliseconds = Math.abs(currentDate.getTime() - blendDateObj.getTime());
    const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60); // Convert milliseconds to hours
    
    return differenceInHours <= 16;
  }

  openDialog(): void {
    this.dialog.open(this.dialogTemplate, {
      width: '400px',
      // Add additional configuration if needed
    });
  }

    // when user clicks cancel when adding new employee for operators table
  onOpCancel(): void {
    this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      if (unsavedChanges) { 
      const confirmed = await ConfirmationDialogComponent.showCancelWarning(this.dialog);
        if (confirmed) {
          this.dialog.closeAll(); // Proceed with closing the dialog
          this.saveChangesService.setUnsavedChanges(false);
          this.addEmployee = {
            employee: {emplNo: null, emplName: null},
            workHours: 0
            }        }
      }
      else{
    this.dialog.closeAll();
        this.saveChangesService.setUnsavedChanges(false);
        this.addEmployee = {
          employee: {emplNo: null, emplName: null},
          workHours: 0
          }      }
    });
  }

  // add new employee to Operators table
  addOpEmployee(): void {
    // Call the service method with the inputted data
    console.log('addEmployee', this.addEmployee);
    if (this.shiftRptNo && this.addEmployee.employee.emplNo != null){
      this.coalShiftCrewService.addData(this.shiftRptNo, this.addEmployee.employee.emplNo, this.addEmployee.workHours.toString()).subscribe(
        (result: boolean) => {
          if (result) {
            console.log('AddEmployees Data added successfully');
            this.snackBar.open(`Employee: ${this.addEmployee.employee.emplName} added!`, 'Close', { duration: 3000 });
            this.getOperators();
            this.addEmployee = {
              employee: {emplNo: null, emplName: null},
              workHours: 0
              } 
          } else {
            console.error('Failed to add data');
            this.snackBar.open(`Failed to add data for ${this.addEmployee.employee.emplName}`, 'Close', { duration: 3000 });
          }
        },
        (error) => {
          console.error('Error adding data:', error);
          this.snackBar.open(`Error adding data: ${this.addEmployee.employee.emplName}`, 'Close', { duration: 3000 });
        }
      );
  
      this.dialog.closeAll();
    }
    
  }

  // delete employee from Operators table
  async deleteOpEmployee(element: Operator) {
    // warns user if they are sure to delete log
    const confirmation = await ConfirmationDialogComponent.showDeleteWarning(this.dialog, 'Operator');

    if (confirmation && this.shiftRptNo !== null){
      this.coalShiftCrewService.deleteData(this.shiftRptNo, +element.employee.emplNo).subscribe(
        (result: boolean) => {
          if (result) {
            console.log(`Data for ${element.employee.emplName}, ${element.employee.emplNo} deleted successfully`);
            this.snackBar.open(`Employee: ${element.employee.emplName} deleted successfully!`, 'Close', { duration: 3000 });
            this.getOperators();
            // Additional success handling if needed
          } else {
            console.error('Failed to delete data');
            this.snackBar.open(`Failed to delete data for ${element.employee.emplName}`, 'Close', { duration: 3000 });
          }
        },
        (error) => {
          console.error('Error deleting data:', error);
          this.snackBar.open(`Error deleting data for ${element.employee.emplName}`, 'Close', { duration: 3000 });
        }
      );
      }
  }

  getEmployeeNames(){
      this.coalShiftService.getEmployees().subscribe({
        next: (data: EmplModel[]) => {
          console.log('Employee data:', data);
          // Mapping the data array to employeeNames with only emplNo and emplName
          this.employeeNames = data.map(employee => ({
            emplNo: employee.EMPL_NO,
            emplName: employee.EMPL_FULL_NAME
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

  // keeps track of changes to employee and saves employee number according to employee name
  onEmployeeChange(element: any, unsavedData?: string) {
    const selectedEmployee = this.employeeNames.find(employee => employee.emplName === element.employee.emplName);
    console.log('selectedEmployee', selectedEmployee);
    console.log('element.employee.emplNo', element.employee.emplNo);
    if (selectedEmployee) {
      element.employee.emplNo = selectedEmployee.emplNo;
    }
    
      this.saveChangesService.setUnsavedChanges(true, unsavedData);
      console.log('Unsavedchanges true' + unsavedData);
  
  }
  
// when there is an input change it is stored in the service so it keeps track when user decides to leave page
  onInputChange(unsavedData?: string): void {

    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    console.log('Unsavedchanges true' + unsavedData);
  }
  
  // operatorColumns: string[] = ['isOperator', 'isHelper', 'employee', 'workHours', 'operator', 'deliveredOn'];
  

  comment = {
    hAndS: '',
    shift: '',
    // coalHandling: '',
    // hammerMill: '',
    // hammerMillChuteCleaning: '',
    // coalBuildUpCondition: '',
    // hammerMillPantLegChuteCleaning: '',
    // conveyorBelts: '',
    maintenanceCalls: ''
  };


  bins: any[] = [2, 3, 4, 5]; // Example bin list

  coalFlowabilities: string[] = ['Good', 'Somewhat Poor', 'Very Poor'];
  selectedFlowability: string | null = null;
  flowabilityColors: { [key: string]: string } = {
    'Good': 'green',
    'Somewhat Poor': 'yellow',
    'Very Poor': 'red'
  };

  // Method to handle selection change
  onSelectFlowability(flowability: string) {
    this.selectedFlowability = flowability;
  }

  // for coal usage calculates total values for the last rows of table
  calculateCoalUsageTotals(): void {
    this.totalBlend2cp = this.coalUsage.reduce((acc, row) => acc + row.blend2cp.blendPct, 0);
    this.totalBlend3cp = this.coalUsage.reduce((acc, row) => acc + row.blend3cp.blendPct, 0);
    this.totalScraperLoads = this.coalUsage.reduce((acc, row) => acc + row.scraperLoads, 0);
    if (!this.operation_hide && !this.isView){
      // this.checkIfButtonsDisabled();
    }
  }

  // checks if all required values are saved for Coal Usage
  get isBinEmpty(): boolean {
    if (this.binSaved){
      return !(this.coalUsage.every(row => row.coalFlw))
      return !(this.coalUsage.every(row => row.coalFlw))
      //  && (this.coalUsage.every(row => row.comment))
    }
    else {
      return !(this.coalUsage.every(row => row.bin));
      return !(this.coalUsage.every(row => row.bin));
    }
  }
  
  // updates coal Usage log according to new input changes
  updateUsageLog(element: CoalUsage) {
    console.log('update element data', element);
    console.log('coalflw', element.coalFlw);

    if (this.shiftRptNo !== null) {

      this.coalUsageService.updateData(
        element.coal.coalId,
        this.shiftRptNo,
        element.coal.coalName,
        element.blend2cp.blendId,
        element.blend3cp.blendId,
        +element.bin,
        element.coalFlw,
        element.comment,
        element.blend2cp.blendPct,
        element.blend3cp.blendPct
      ).subscribe(
        response => {
          if (response) {
            this.snackBar.open('Log updated successfully!', 'Close', { duration: 3000 });
            this.getCoalUsage();
            this.saveChangesService.setUnsavedChanges(false);
            console.log('Unsavedchanges false')
          } else {
            console.error('Failed to save data');
            this.snackBar.open('Failed to update log!', 'Close', { duration: 3000 });
          }
        },
        error => {
          // if (element.bin === undefined || element.coalFlw === undefined || element.comment == ""){
          //   console.error('All values must be filled');
          //   this.snackBar.open('Error updating log! : All values must be filled', 'Close', { duration: 3000 });
          // }
          // else{
            console.error('Error saving data:', error);
            this.snackBar.open('Error updating log!', 'Close', { duration: 3000 });
          // }

        }
      );
    }
    console.log('Saving log:', element);


  }
  
  // converts coalUsage data from api service call to coalusagemodel for table
  convertCoalUsageToModel(coalUsageArray: CoalUsage[], shiftRptNo: number): CoalUsageModel[] {
    return coalUsageArray.map(usage => ({
      COAL_USAGE_ID: usage.coal.coalId.toString(), // Replace with actual ID generation logic
      SHIFT_RPT_NO: shiftRptNo.toString(),
      COAL_NAME: usage.coal.coalName,
      CP2_BLEND_PCT: usage.blend2cp.blendPct.toString(), // Convert to string
      CP3_BLEND_PCT: usage.blend3cp.blendPct.toString(), // Convert to string
      CP2_BLEND_ID: usage.blend2cp.blendId.toString(), // Convert to string
      CP3_BLEND_ID: usage.blend3cp.blendId.toString(), // Convert to string
      SCRPR_LOAD_CNT: usage.scraperLoads.toString(), // Convert to string
      BIN_ID: usage.bin !== undefined ? usage.bin.toString() : '', // Convert to string or empty if undefined
      COAL_FLW_DESC: usage.coalFlw,
      COMNT: usage.comment
    }));
  }

  // updates all coal Usage logs (entire coal usage table) according to new input changes
  saveCoalUsage() {
    if (this.shiftRptNo !== null) {
      const updateCoalUsage = this.convertCoalUsageToModel(this.coalUsage, this.shiftRptNo);
      this.coalUsageService.updatesData(updateCoalUsage
      ).subscribe(
        response => {
          if (response) {
            this.snackBar.open('Coal Usage updated successfully!', 'Close', { duration: 3000 });
            this.getCoalUsage();
            this.saveChangesService.setUnsavedChanges(false);
            console.log('Unsavedchanges false')
          } else {
            console.error('Failed to save data');
            this.snackBar.open('Failed to update log!', 'Close', { duration: 3000 });
          }
        },
        error => {
          // if (element.bin === undefined || element.coalFlw === undefined || element.comment == ""){
          //   console.error('All values must be filled');
          //   this.snackBar.open('Error updating log! : All values must be filled', 'Close', { duration: 3000 });
          // }
          // else{
            console.error('Error saving data:', error);
            this.snackBar.open('Error updating log!', 'Close', { duration: 3000 });
          // }

        }
      );
    }
    console.log('Saving log:', this.coalUsage);


  }
  
  // deletes coal usage log
  async deleteUsageLog(element: CoalUsage) {
    // warns user if they are sure to delete log
    const confirmation = await ConfirmationDialogComponent.showDeleteWarning(this.dialog, 'Coal Usage');
    // const confirmation = confirm('Do you want to proceed with deleting this Coal Usage Log?');

    if (confirmation && this.shiftRptNo !== null) {
    this.coalUsageService.deleteData(element.coal.coalId)
    .subscribe((success) => {
      if (success) {
        this.snackBar.open('Data deleted successfully', 'Close', {
          duration: 4000,
          horizontalPosition: 'center',
          verticalPosition: 'bottom'
        });
        this.coalUsage = this.coalUsage.filter(data => data !== element);
        this.calculateCoalUsageTotals();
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
  }

console.log('Deleting log:', element);  }
  
  coalTreatmentColumns: string[] = ['cp', 'sampleTime', 'oilFlow', 'waterOn', 'bulkDensity', 'moisture', 'comment'];

  // dataSource = new MatTableDataSource(COALTREATMENT_CHANGE_DATA);

  
  onOilUsedChange(treatment: CoalTreatment): void {
    // Perform any action you want when the oil Flow value changes
    console.log('Oil Flow changed:', treatment.oilFlow);
  }
  
  // make sure oilUsed is in proper format
  validateOilUsed(oilFlow: string): boolean {
    // Validate if the oil Flow value is between 0 and 10 with at most 1 decimal place
    const oilFlowRegex = /^\d+(\.\d{1})?$/; // Regex to match numbers with at most one decimal place
    const numericValue = parseFloat(oilFlow);
    return oilFlowRegex.test(oilFlow) && numericValue >= 0 && numericValue <= 10;
  }
  

  waterOnOptions: string[] = ['On', 'Off'];
  coalRunColumns: string[] = ['type', 'minutes', 'tons'];

  hammerMill = {
    chuteCleaning: '',
    chuteCleaningCmnt: '',
    // pantLegChuteCleaning: false,
    // pantLegChuteCleaningCmnt: '',
    buildUpCondition: '',
    comment: ''
  };

  coalBuildUp = {
    vacTruckUsed: '',
    areasCleaned: '',
    buildUpCondition: ''
  };

  conveyorBelts = {
    sideRubberAdjustments: false,
    sideRubberAdjustmentsCmnt: ''
  };

  maintenanceCallColumns: string[] = ['cokePlantNo', 'reportDate', 'cmmsNo', 'description', 'comment'];
  // maintenanceCalls: MaintenanceCall[] = [
  //   { reportDate: '02/11/2024 12:07', cmmsNo: 120390, description: 'A#2CP 3PM CDO SLEW CYLINDER BROKE', comment: 'Rod snapped on slew cylinder. Replaced cylinder and clevis. Ordered another clevis to put back in shift locker. Old cylinder on bench in shop. Job complete.' },
  //   { reportDate: '02/11/2024 17:36', cmmsNo: 120394, description: 'A#2OP 2 LC CS DROP SLEEVE HITTING LID LIFTER', comment: 'Frame for jumper pipe hanging pretty bad on North side causing drop sleeve to sit high on the south side thus hiding the lid lifter as it raises and lowers. Lifted jumper pipe as high as I could with the adjustment rod but was still not enough. Lifted lid lifter from D lug at back putting slack in chain but was not to keen on cutting out a link so I shoved a couple bolts between links on chain for time being so drop sleeve will now clear lid litter. Follow up required for propper fix.' }
  // ];

  // maps operator and helper value for operator table according to isOperator value
  toggleRole(row: Operator, role: string): void {
    if (role === 'operator' && row.isOperator) {
      row.isOperator = true;
    } else if (role === 'helper' && !row.isOperator) {
      row.isOperator = false;
    }
  }

  
  getTotal(column: string): number {
    return this.coalUsage.reduce((total, item) => {
      let value = item[column as keyof CoalUsage] as unknown as number;
      if (value !== undefined && value !== null) {
        total += value;
      }
      return total;
    }, 0);
  }

  addTreatmentRow(): void {
    const newTreatment: CoalTreatment = {
      cp: '',
      sampleTime: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),

      oilFlow: 0.1.toString(),
      waterOn: '',
      bulkDensity: '',
      moisture: '',
      comment: ''
    };
    // this.dataSource.data = [newTreatment, ...this.dataSource.data];
    this.treatLogs = [newTreatment, ...this.treatLogs];

    // this.onInputChange();

    
  }

    // updates employee name according to employee number
    private updateName(opLog: Operator, emplNo?: string, ): void {
      if (emplNo){
      this.coalShiftService.getEmployeeData(emplNo).subscribe({
        next: (employee: EmplModel) => {

            opLog.employee.emplName = employee.NOVL_IDENT_NAME; // Assuming 'name' is the property in EmplModel that you want to use for operator
            console.log("oplog empl: ", employee.NOVL_IDENT_NAME);

          
          // if (!this.employeeNames.includes(employee.NOVL_IDENT_NAME)){
          //   this.employeeNames.push(employee.NOVL_IDENT_NAME);
          // }
          // this.updatePagedData(); // Call updatePagedData after the operator is updated
        },
        error: error => {
          console.error(`Error fetching employee data for EMPL_NO ${emplNo}:`, error);
        }
      });
      }
      else{
          // opLog.operator = emplNo; // Assuming 'name' is the property in EmplModel that you want to use for operator
          // console.log("oplog op: ", opLog.operator);

      }
      
    }

    // checks if work hours for operators table is valid
    isOpWorkHoursInvalid(): boolean {
      return this.opLogs.some(log => !log.workHours || +log.workHours < 0 || +log.workHours > 12);
    }

    // gets operator logs for operators table
    getOperators(): void {
      if (this.shiftRptNo !== null) {
        this.coalShiftCrewService.getData(this.shiftRptNo).pipe(
          map((crewData: CoalShiftCrewModel[]) => {
            return crewData.map((crewMember) => {
              
              return {
                isOperator: crewMember.POS_FLG === "Y",
                employee: {
                  emplNo: crewMember.EMPL_NO,
                  emplName: '',
                },
                workHours: typeof crewMember.HRS_CNT === 'object' ? '' : crewMember.HRS_CNT,
              };
            });
          })
        ).subscribe({
          next: (operators: Operator[]) => {
            // Sort operators so that those with isOperator = true come first
            this.opLogs = operators.sort((a, b) => {
              return (a.isOperator === b.isOperator) ? 0 : a.isOperator ? -1 : 1;
            });
    
            // Update each employees's name
            this.opLogs.forEach(opLog => {
              this.updateName(opLog, opLog.employee.emplNo as unknown as string);
            });

            // Update each operator's name
            // this.opLogs.forEach(opLog => {
            //   this.updateName(opLog);
            // });
    
            console.log('Operators initialized:', this.opLogs);
            // this.getMaintData();
          },
          error: (error) => {
            console.error('Failed to fetch operator data:', error);
          }
        });
      }
    }

      // Check if build-up condition is required based on checkboxes
    get isBuildUpConditionRequired(): boolean {
      // return (this.hammerMill.chuteCleaning || this.hammerMill.pantLegChuteCleaning) && !this.hammerMill.buildUpCondition;
      return (this.hammerMill.chuteCleaning !== '' && this.hammerMill.chuteCleaning != 'O') && !this.hammerMill.buildUpCondition;
    }

    // Check if Vac Truck condition is required based on checkboxes
    get isVacTruckConditionRequired(): boolean {
      return (this.coalBuildUp.vacTruckUsed === 'Y') && !this.coalBuildUp.areasCleaned;
    }

    // Check if Rubber Side condition is required based on checkboxes
    get isRubberSideConditionRequired(): boolean {
      return (this.conveyorBelts.sideRubberAdjustments) && !this.conveyorBelts.sideRubberAdjustmentsCmnt;
    }

    // gets all comments for shift report (omit h&s and shift comments)
    getComment(): void {
      if (this.shiftRptNo !== null) {

      this.coalShiftService.getCoalShiftData(this.shiftRptNo).subscribe({
        next: (data: CoalShiftModel) => {
          this.comment = {
            hAndS: typeof data.HEALTH_SAFETY_COMNT === 'object' ? '' : data.HEALTH_SAFETY_COMNT,
            shift: typeof data.SHIFT_COMNT === 'object' ? '' : data.SHIFT_COMNT,
            // coalHandling: typeof record.COMNT === 'object' ? '' : record.COMNT (data.HAMMER_MILL_CHUTE_CLEAN_CMNTS), // Update field names if different
            // hammerMill: typeof record.COMNT === 'object' ? '' : record.COMNT (data.HAMMER_MILL_COMNTS),
            // hammerMillChuteCleaning: typeof record.COMNT === 'object' ? '' : record.COMNT (data.HAMMER_MILL_CHUTE_CLEAN_CMNTS),
            // coalBuildUpCondition: typeof record.COMNT === 'object' ? '' : record.COMNT (data.BUILD_UP_COND_COMNTS),
            // hammerMillPantLegChuteCleaning: typeof record.COMNT === 'object' ? '' : record.COMNT (data.PANT_LEG_CHUTE_CLEAN_COMNTS),
            // conveyorBelts: typeof record.COMNT === 'object' ? '' : record.COMNT (data.RUBBER_SIDE_ADJ_COMNT), // Replace if a different field
            maintenanceCalls: ''
            
          };

          this.hammerMill.chuteCleaning = typeof data.HAMMER_MILL_CHUTE_CLEAN_FLG === 'object' ? '' : data.HAMMER_MILL_CHUTE_CLEAN_FLG;
          console.log('chute cleaning', this.hammerMill.chuteCleaning);

          // if (data.HAMMER_MILL_CHUTE_CLEAN_FLG === 'O') {
          //   this.hammerMill.chuteCleaning = 'O';
          // } else if (data.HAMMER_MILL_CHUTE_CLEAN_FLG === 'UP') {
          //   this.hammerMill.chuteCleaning = 'UP';
          // } else if (data.HAMMER_MILL_CHUTE_CLEAN_FLG === 'BTM') {
          //   this.hammerMill.chuteCleaning = 'BTM';
          // } else if (data.HAMMER_MILL_CHUTE_CLEAN_FLG === 'B') {
          //   this.hammerMill.chuteCleaning = 'B';
          // }

          // this.hammerMill.chuteCleaning = data.HAMMER_MILL_CHUTE_CLEAN_FLG === 'Y';
          this.hammerMill.chuteCleaningCmnt = typeof data.HAMMER_MILL_CHUTE_CLEAN_CMNTS === 'object' ? '' : data.HAMMER_MILL_CHUTE_CLEAN_CMNTS;
          // this.hammerMill.pantLegChuteCleaning = data.PANT_LEG_CHUTE_CLEAN_FLG === 'Y';
          // this.hammerMill.pantLegChuteCleaningCmnt = typeof data.PANT_LEG_CHUTE_CLEAN_COMNTS === 'object' ? '' : data.PANT_LEG_CHUTE_CLEAN_COMNTS;
          this.hammerMill.comment = typeof data.HAMMER_MILL_COMNTS === 'object' ? '' : data.HAMMER_MILL_COMNTS;

          // this.coalBuildUp.vacTruckUsed = data.VAC_TRUCK_FLG === 'Y';
          this.coalBuildUp.vacTruckUsed = typeof data.VAC_TRUCK_FLG === 'object' ? '' : data.VAC_TRUCK_FLG;

          this.coalBuildUp.areasCleaned = typeof data.AREAS_COMNTS === 'object' ? '' : data.AREAS_COMNTS;
          this.coalBuildUp.buildUpCondition = typeof data.BUILD_UP_COND_COMNTS === 'object' ? '' : data.BUILD_UP_COND_COMNTS;

          this.conveyorBelts.sideRubberAdjustments = data.RUBBER_SIDE_ADJ_FLG === 'Y';
          this.conveyorBelts.sideRubberAdjustmentsCmnt = typeof data.RUBBER_SIDE_ADJ_COMNT === 'object' ? '' : data.RUBBER_SIDE_ADJ_COMNT;

          if (data.BUILD_UP_COND_CD === 'M') {
            this.hammerMill.buildUpCondition = 'Minimal';
          } else if (data.BUILD_UP_COND_CD === 'A') {
            this.hammerMill.buildUpCondition = 'Average';
          } else if (data.BUILD_UP_COND_CD === 'H') {
            this.hammerMill.buildUpCondition = 'Heavy';
          }

          console.log('this.hammerMill.chuteCleaning', this.hammerMill.chuteCleaning);
          if (this.hammerMill.chuteCleaning === ''){
            this.warnings.hammerMill = 'Chute Cleaning'
            // this.onDataChange();
          }
          else {
            this.warnings.hammerMill = '';
            // this.onDataChange();
          }

          console.log('this.coalBuildUp.vacTruckUsed', this.coalBuildUp.vacTruckUsed);
          if (this.coalBuildUp.vacTruckUsed === ''){
            this.warnings.coalBuildUp = 'Vac Truck Used'
            // this.onDataChange();
          }
          else {
            this.warnings.coalBuildUp = '';
            // this.onDataChange();
          }

          
          console.log('Comment:', this.comment);
          console.log('Comment data: ', data);
          // this.onDataChange();
        },
        error: (error) => {
          console.error('Error fetching comment:', error);
        }
      });
    } else {
      console.warn('shiftRptNo is null. Unable to fetch Coal Crew.');
    }
    }

    // saves h&s and shift comments
    saveComment() {
      if (this.shiftRptNo !== null) {
        this.coalShiftService.updateComments(this.shiftRptNo, this.comment.hAndS, this.comment.shift)
          .subscribe(
            (response: boolean) => {
              if (response) {
                // Handle successful update
                console.log('Comment updated successfully');
                this.snackBar.open('Comment saved successfully!', 'Close', {
                  duration: 3000, // duration in milliseconds
                });
                this.saveChangesService.setUnsavedChanges(false);
                console.log('Unsavedchanges false')
              } else {
                // Handle failure scenario
                console.error('Failed to update comment');
                this.snackBar.open('Failed to save comment. Please try again.', 'Close', {
                  duration: 3000,
                });
              }
            },
            (error) => {
              // Handle error response
              console.error('Error updating comment:', error);
              this.snackBar.open('An error occurred while saving comment.', 'Close', {
                duration: 3000,
              });
            }
          );
      }
    }

    // save hammerMill values
    saveHammerMill() {
      if (this.shiftRptNo !== null) {
        // Convert boolean values to 'Y' or 'N'
        const chuteCleaningStatus = this.hammerMill.chuteCleaning;
        // const pantLegChuteCleaningStatus = this.hammerMill.pantLegChuteCleaning ? 'Y' : 'N';
    
        // Call updateHammerMill with the converted values
        this.coalShiftService.updateHammerMill(
          this.shiftRptNo,
          this.hammerMill.chuteCleaning,
          this.hammerMill.chuteCleaningCmnt,
          // pantLegChuteCleaningStatus,
          // this.hammerMill.pantLegChuteCleaningCmnt,
          this.hammerMill.buildUpCondition[0] || '',
          this.hammerMill.comment
        ).subscribe(
          (response: boolean) => {
            if (response) {
              // Handle successful update
              console.log('Comment updated successfully');
              this.snackBar.open('Comment saved successfully!', 'Close', {
                duration: 3000, // duration in milliseconds
              });
              this.saveChangesService.setUnsavedChanges(false);
              console.log('Unsavedchanges false')
              this.getComment();
            } else {
              // Handle failure scenario
              console.error('Failed to update comment');
              this.snackBar.open('Failed to save comment. Please try again.', 'Close', {
                duration: 3000,
              });
            }
          },
          (error) => {
            // Handle error response
            console.error('Error updating comment:', error);
            this.snackBar.open('An error occurred while saving comment.', 'Close', {
              duration: 3000,
            });
          }
        );
      }
    }
    
    // save coal build-up values
    saveCoalBuildUp() {
      if (this.shiftRptNo !== null) {
        // Convert boolean values to 'Y' or 'N'
        const vacTruckUsedStatus = this.coalBuildUp.vacTruckUsed ? 'Y' : 'N';
    
        this.coalShiftService.updateVacTruck(
          this.shiftRptNo,
          this.coalBuildUp.vacTruckUsed,
          this.coalBuildUp.areasCleaned,
          this.coalBuildUp.buildUpCondition
        ).subscribe(
          (response: boolean) => {
            if (response) {
              // Handle successful update
              console.log('Comment updated successfully');
              this.snackBar.open('Comment saved successfully!', 'Close', {
                duration: 3000, // duration in milliseconds
              });
              this.saveChangesService.setUnsavedChanges(false);
              console.log('Unsavedchanges false')
              this.getComment();
            } else {
              // Handle failure scenario
              console.error('Failed to update comment');
              this.snackBar.open('Failed to save comment. Please try again.', 'Close', {
                duration: 3000,
              });
            }
          },
          (error) => {
            // Handle error response
            console.error('Error updating comment:', error);
            this.snackBar.open('An error occurred while saving comment.', 'Close', {
              duration: 3000,
            });
          }
        );
      }
    }
    
    // save conveyor belts values
    saveConveyorBelts() {
      if (this.shiftRptNo !== null) {
        // Convert boolean values to 'Y' or 'N'
        const sideRubberAdjustmentsStatus = this.conveyorBelts.sideRubberAdjustments ? 'Y' : 'N';
    
        // Call updateRubberSide with the converted values
        this.coalShiftService.updateRubberSide(
          this.shiftRptNo,
          sideRubberAdjustmentsStatus,
          this.conveyorBelts.sideRubberAdjustmentsCmnt
        ).subscribe(
          (response: boolean) => {
            if (response) {
              // Handle successful update
              console.log('Comment updated successfully');
              this.snackBar.open('Comment saved successfully!', 'Close', {
                duration: 3000, // duration in milliseconds
              });
              this.saveChangesService.setUnsavedChanges(false);
              console.log('Unsavedchanges false')
              this.getComment();
            } else {
              // Handle failure scenario
              console.error('Failed to update comment');
              this.snackBar.open('Failed to save comment. Please try again.', 'Close', {
                duration: 3000,
              });
            }
          },
          (error) => {
            // Handle error response
            console.error('Error updating comment:', error);
            this.snackBar.open('An error occurred while saving comment.', 'Close', {
              duration: 3000,
            });
          }
        );
      }
    }
    
  

    // processObjString(comment: any): string {
    //   // Check if comment is null, 'NULL', an object, or '[object Object]' and return an empty string
    //   // console.log("comment value and type (processComment):", this.shiftLogs[comment], typeof(this.shiftLogs[comment]) );
    //   // console.log("comment** value and type (processComment):", comment, typeof(comment) );
  
  
    //   if (typeof(comment) == 'object') {
    //     // console.log("comment** value and type (processComment):", comment, typeof(comment) );
  
    //     return '';
    //   }
    //   return comment;
    // }
  
  
  // Fetch coal treatment data for table
  getCoalTreatment(): void {
    if (this.shiftRptNo !== null) { // Check if this.shiftRptNo is not null
    this.coalBulkMoistService.getLast().subscribe({
      next: (data: CoalBulkMoistModel[]) => {
        // Process coal treatment data as needed
        console.log('Coal treatment data:', data);
        this.treatLogs = data.map(item => ({
          cp: item.COKE_PLANT_NO,
          sampleTime: item.INPUT_EDT,
          oilFlow: typeof item.OIL_FLW == 'object' ? '' : item.OIL_FLW,
          waterOn: typeof item.H2O_FLG == 'object' ? '' : item.H2O_FLG,
          bulkDensity: typeof item.BULK_DENS_PCT === 'object' ? '' : item.BULK_DENS_PCT,
          moisture: typeof item.MOIST_PCT === 'object' ? '' : item.MOIST_PCT,
          comment: typeof item.COMNT === 'object' ? '' : item.COMNT
        }));
      },
      error: error => {
        console.error('Error fetching coalBulkMoist (coalTreatment):', error);
      },
      complete: () => {
        console.log('Fetch coalBulkMoist completed (coalTreatment)');
      }
    });
  } else {
    console.warn('shiftRptNo is null. Unable to fetch Coal Treatment.');
    // Optionally handle the case where shiftRptNo is null
  }
  }

// gets coal run data for table
getCoalRun(): void {
  // Fetch data for both cp2 and cp3
  if (this.shiftRptNo !== null) { // Check if this.shiftRptNo is not null
    forkJoin({
    cp2: this.coalRunSupplyService.getRunSummary(this.shiftRptNo, 2),
    cp3: this.coalRunSupplyService.getRunSummary(this.shiftRptNo, 3)
  }).subscribe({
    next: ({ cp2, cp3 }) => {
      console.log('Run Summary Data for CP2:', cp2);
      console.log('Run Summary Data for CP3:', cp3);

      // Process cp2 data
      if (cp2) {
        this.coalRun.cp2.minutes = cp2.TOTAL_MINUTES;
        console.log(cp2.TOTAL_MINUTES);
        this.coalRun.cp2.tons = cp2.TOTAL_TONS;
        console.log(cp2.TOTAL_TONS);

      }

      // Process cp3 data
      if (cp3) {
        this.coalRun.cp3.minutes = cp3.TOTAL_MINUTES;
        this.coalRun.cp3.tons = cp3.TOTAL_TONS;
      }

      console.log('Processed Coal Run:', this.coalRun);
      this.coalRunArray = [
        {...this.coalRun.cp2},
        {...this.coalRun.cp3}
      ];
      console.log('coalrunarray', this.coalRunArray);
    },
    error: (error) => {
      console.error('Error fetching or processing run summary:', error);
    }
  });
} else {
  console.warn('shiftRptNo is null. Unable to fetch Coal Treatment.');
  // Optionally handle the case where shiftRptNo is null
}
}

// gets coal usage data for table
getCoalUsage(): void {
  if (this.shiftRptNo !== null) { // Check if this.shiftRptNo is not null
    this.coalUsageService.getData(this.shiftRptNo).subscribe({
      next: (data: CoalUsageModel[] | null) => { // Allow data to be null
        if (data) { // Check if data is not null or undefined
          // Process coal treatment data as needed
          console.log('Coal Usage data:', data);
          // Filter out rows where CP2_BLEND_PCT, CP3_BLEND_PCT, and SCRPR_LOAD_CNT are all 0
          const filteredData = data.filter(item => 
            +item.CP2_BLEND_PCT !== 0 || 
            +item.CP3_BLEND_PCT !== 0 || 
            +item.SCRPR_LOAD_CNT !== 0
          );

          // Map the filtered data
          this.coalUsage = filteredData.map(item => ({
            coal: {coalId: +item.COAL_USAGE_ID, coalName: item.COAL_NAME},
            blend2cp: {blendId: +item.CP2_BLEND_ID, blendPct: +item.CP2_BLEND_PCT},
            blend3cp: {blendId: +item.CP3_BLEND_ID, blendPct: +item.CP3_BLEND_PCT},
            scraperLoads: +item.SCRPR_LOAD_CNT,
            bin: typeof item.BIN_ID === 'object' ? '' : item.BIN_ID,
            coalFlw: typeof item.COAL_FLW_DESC=== 'object' ? '' : item.COAL_FLW_DESC,
            comment: typeof item.COMNT=== 'object' ? '' : item.COMNT
          }))
          .sort((a, b) => a.coal.coalName.localeCompare(b.coal.coalName)); // Sort by coalName DESC

          console.log('Mapped Coal Usage data:', this.coalUsage);
          this.calculateCoalUsageTotals();

          // Check if any coalFlw or comment is an empty string
          const hasEmpty = this.coalUsage.some(item => (item.coalFlw === ''|| item.bin === ''));

          if (!this.operation_hide && !this.isView){
          // Pass the result to setTabStatus
          // this.tabService.setTabStatus(hasEmpty, '/main');

          this.binSaved =  this.coalUsage.every(row => row.bin);

          if (this.coalUsage.some(item => item.bin === '')){
            this.warnings.coalUsage = 'Bin, Coal Flowability';
            // this.onDataChange();
            // this.snackBar.open(`Coal Usage requires values for Bin and at the end of the shift Coal Flowability is required.`, 'Close', {
            //   verticalPosition: 'top',
            //   horizontalPosition: 'center',
            //   duration: 6000
            // });
          }
          else{
            if (hasEmpty){
              this.warnings.coalUsage = 'Coal Flowability';
              // this.onDataChange();
              // this.snackBar.open(`Coal Usage requires values for Coal Flowability.`, 'Close', {
              //   verticalPosition: 'top',
              //   horizontalPosition: 'center',
              //   duration: 6000
              // });
            }
            else{
              this.warnings.coalUsage = '';
              // this.onDataChange();
            }
          }
          this.onDataChange();
        }




          this.calculateCoalUsageTotals();


        } else {
          console.warn('Received null or undefined data from the API');
          this.coalUsage = []; // Set an empty array or handle it as required
        }
      },
      error: error => {
        console.error('Error fetching coalUsage:', error);
      },
      complete: () => {
        console.log('Fetch completed (coalUsage)');
      }
    });
  } else {
    console.warn('shiftRptNo is null. Unable to fetch coalUsage.');
    // Optionally handle the case where shiftRptNo is null
  }
}

  // updates COMPL_FLG for Coal shift table if there is still required values needed for this tab
onDataChange() {

  if (this.shiftRptNo !== null) {
    // let flag = isDataIncomplete ? 'N' : 'Y';
    // console.log('setshiftcompletedflag', flag);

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

        // Add warnings for each key based on conditions
        const warnings = {
          coalUsage: this.warnings.coalUsage ? `Coal Usage -> ${this.warnings.coalUsage}` : '',
          hammerMill: this.warnings.hammerMill ? `Hammer Mill -> ${this.warnings.hammerMill}` : '',
          coalBuildUp: this.warnings.coalBuildUp ? `Coal Build-Up -> ${this.warnings.coalBuildUp}` : '',
        };

        const isDataIncomplete = !(Object.values(warnings).every((warning) => warning === ''));
        const flag = isDataIncomplete ? 'N' : 'Y';
        this.tabService.setTabStatus(isDataIncomplete, '/main'); // Update the tab status based on the isDataIncomplete value
        
        console.log('MAIN TAB STATUS', isDataIncomplete, warnings);


      // If the flag is 'Y', remove 'Main' based on the current format
      // if (flag === 'Y') {
      //   if (complComnt === 'Main') {
      //     // Remove if it's exactly 'Main'
      //     complComnt = '';
      //   }
      //   // } else if (complComnt.endsWith(', Main')) {
      //   //   // Remove ', Main' if it appears at the end
      //   //   complComnt = complComnt.replace(', Main', '').trim();
      //   else if (complComnt.includes(', Main')) {
      //     // Remove ', Main' if it has a preceding comma
      //     complComnt = complComnt.replace(', Main', '').trim();
      //     flag = complFlg;
      //   } else if (complComnt.startsWith('Main, ')) {
      //     // Remove 'Main, ' if it appears at the beginning
      //     complComnt = complComnt.replace('Main, ', '').trim();
      //     flag = complFlg;
      //   }
      //   else{
      //     flag = complFlg;
      //   }
      // }

      // If the flag is 'N' and 'Main' is not in COMPL_CMNT, add it
      // else if (flag === 'N' && !complComnt.includes('Main')) {
      //   complComnt = complComnt !== '' ? `${complComnt}, Main` : 'Main';
      // }

      const mainRegex = /Main:.*?\./; // Regex to match "Main:" and everything up to the next period

      if (flag === 'Y') {
        
        if (mainRegex.test(complComnt)) {
          // Extract the "Main:" section
          const mainSection = complComnt.match(mainRegex)?.[0];
      
          if (mainSection) {
            // Perform actions based on the "Main:" content
            const mainContent = mainSection.replace('Main:', '').trim().slice(0, -1).trim(); // Remove "Main:" and trailing period
      
            if (!mainContent) {
              // If there's no meaningful content, remove the entire "Main:" section
              complComnt = complComnt.replace(mainRegex, '').trim();
            } else {
              // Optionally modify or retain the "Main:" section
              complComnt = complComnt.replace(mainRegex, '').trim(); // Example: Remove it entirely
            }
          }
        }
      } else if (flag === 'N') {
        // Construct the warnings for Main:
        const warnings = {
          coalUsage: this.warnings.coalUsage ? `Coal Usage -> ${this.warnings.coalUsage}` : '',
          hammerMill: this.warnings.hammerMill ? `Hammer Mill -> ${this.warnings.hammerMill}` : '',
          coalBuildUp: this.warnings.coalBuildUp ? `Coal Build-Up -> ${this.warnings.coalBuildUp}` : '',
        };

        // const warningsString = Object.values(warnings)
        // .filter((warning) => warning !== '') // Keep only non-empty values
        // .join('. ');

        const warningsList = Object.values(warnings)
        .filter((warning) => warning !== '') // Keep only non-empty values
        .map((warning) => (warning.endsWith('.') ? warning : `${warning}.`)); // Ensure each item ends with a period


        this.snackBar.open(`The following fields are required and are not saved:\n\n ${warningsList.join('\n\n')}`, 'Close', {
                verticalPosition: 'top',
                horizontalPosition: 'center',
                duration: 6000,
                panelClass: ['big-snackbar']
              });
      
        const mainWarnings = Object.values(warnings)
          .filter((warning) => warning) // Filter out empty warnings
          .join(', '); // Combine warnings with commas
      
        if (!complComnt.includes('Main:')) {
          // If "Main:" does not exist, add it
          complComnt = complComnt
            ? `${complComnt} Main: ${mainWarnings}.`
            : `Main: ${mainWarnings}.`;
        } else {
          // If "Main:" exists, replace its content with new warnings
          complComnt = complComnt.replace(mainRegex, `Main: ${mainWarnings}.`);
        }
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
          console.log('tabStatus for main', isDataIncomplete);
        },
        error: (error) => {
          console.error('Error fetching shift flag:', error);
        }
      }
    );
  }
}

// changes data according to what tab is selected
maintTabChange(event: MatTabChangeEvent) {
  // Switch the dataSource based on the selected tab
  if (event.index === 0) {
    this.dataSource.data = this.maintenanceCalls; // ALL
  } else if (event.index === 1) {
    this.dataSource.data = this.maintenanceCP2Calls; // CP2
  } else if (event.index === 2) {
    this.dataSource.data = this.maintenanceCP3Calls; // CP3
  }
  this.dataSource.paginator = this.paginator;
}

// gets all maintenance calls data
getMaintData() {
    if (this.shiftRptNo !== null) {
      const plant2Calls$ = this.maintService.getCalls(2, this.shiftRptDate);
      const plant3Calls$ = this.maintService.getCalls(3, this.shiftRptDate);

      forkJoin([plant2Calls$, plant3Calls$]).subscribe({
        next: ([plant2Data, plant3Data]) => {
          this.maintenanceCP2Calls = plant2Data.map(item => ({
            cokePlantNo: 2,
            reportDate: item.ReportDate,
            cmmsNo: +item.CmmsNo,
            description: item.Description,
            comment: item.Comments
          }));

          this.maintenanceCP3Calls = plant3Data.map(item => ({
            cokePlantNo: 3,
            reportDate: item.ReportDate,
            cmmsNo: +item.CmmsNo,
            description: item.Description,
            comment: item.Comments
          }));

          // Combine both CP2 and CP3 for the 'ALL' tab
          this.maintenanceCalls = [...this.maintenanceCP2Calls, ...this.maintenanceCP3Calls];

        this.dataSource.data = this.maintenanceCalls;
          // Set default data source to 'ALL'
        // Sort the table based on the `reportDate` after setting the data
        this.dataSource.sort = this.sort;  // Assign MatSort to dataSource
        this.dataSource.sort.active = 'reportDate';  // Sort by reportDate column
        this.dataSource.sort.direction = 'desc';  // Ascending order

        this.dataSource.paginator = this.paginator;
        },
        error: error => {
          console.error('Error fetching maintenance calls:', error);
        }
      });
    } else {
      console.warn('shiftRptNo is null. Unable to fetch maintenance calls.');
    }
  }

  saveAll() {
    if (this.shiftRptNo !== null) {
      console.log('Saving all updates for shift report number:', this.shiftRptNo);
  
      // Array to track failed operations
      const failedOperations: string[] = [];
  
      // Helper function to call a function, dismiss existing snackbars, and handle failures
      const callWithFailureHandling = (functionName: string, functionCall: () => void) => {
        // Dismiss any active snackbars before each function call
        this.snackBar.dismiss();
  
        try {
          functionCall();
          this.snackBar.dismiss();
        } catch (error) {
          console.error(`${functionName} failed:`, error);
          failedOperations.push(functionName);
        }
      };
  
      // Call each function and track failures
      callWithFailureHandling('H&S Comment, Shift Comment', () => this.saveComment());
      callWithFailureHandling('Hammer Mill', () => this.saveHammerMill());
      callWithFailureHandling('Coal Build-Up', () => this.saveCoalBuildUp());
      callWithFailureHandling('Conveyor Belts', () => this.saveConveyorBelts());
    if (!this.isBinEmpty) {
      callWithFailureHandling('Coal Usage', () => this.saveCoalUsage());
    } else {
      console.warn('saveCoalUsage skipped because isBinEmpty is true.');
      console.error(`${'saveCoalUsage'} failed`);
      failedOperations.push('Coal Usage --> Bin OR Coal Flowability values are missing');
    }  

      // Use a slight delay to ensure async operations have time to complete
      setTimeout(() => {
        if (failedOperations.length == 5) {
          // List the failed functions in the snackbar
          const failedList = failedOperations.join(', ');
          this.snackBar.open(
            `The following operations failed: ${failedList}`,
            'Close',
            { duration: 5000 }
          );
        } else if (failedOperations.length > 0) {
          // List the failed functions in the snackbar
          const failedList = failedOperations.join(', ');
          this.snackBar.open(
            `Save successfully EXCEPT the following operations failed: ${failedList}`,
            'Close',
            { duration: 10000 }
          );
        } 
        else {
          this.snackBar.open('All updates completed successfully!', 'Close', {
            duration: 5000,
          });
        }
      }, 1000); // Adjust timeout based on expected execution time
      
    } else {
      console.error('Shift Report Number is null. Cannot save updates.');
      this.snackBar.open('Failed to save updates. No Shift Report Number provided.', 'Close', { duration: 3000 });
    }
  }
  
  
  
  


}
