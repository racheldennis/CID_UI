import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { Subscription, catchError, of } from 'rxjs';
import { CoalShiftService } from '../services/CPCH_API/coal-shift.service';
import { CoalScraprLogService } from '../services/CPCH_API/coal-scrapr-log.service';
import { CoalScraprLogModel, CoalEquipNamesModel, CoalNamesModel, EmplModel } from '../models/CPCH_API.model';
import { CoalBlendsService } from '../services/CPCH_API/coal-blends.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { StateService } from '../services/state.service';
import { AuthService } from '../services/CPCH_API/auth.service';
import { SaveChangesService } from '../services/save-changes.service';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import moment from 'moment';
import { MatSort } from '@angular/material/sort';


export interface ScraperLog {
  scraperId: number;
  coal: CoalNamesModel;
  loadTime: string;
  equip: CoalEquipNamesModel;
  // deliveredOn: string;
  operator: string;
}


// const SCRAPER_LOG_DATA: ScraperLog[] = [
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer', coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   { coalType: '2023 Teck', loadTime: new Date('2023-12-06T12:15:05'), equipment: '262', deliveredOn: new Date('2023-12-06T12:15:00'), operator: 'cchalmer' , coalT: '' },
//   // Add more sample data as needed
// ];

@Component({
  selector: 'app-scraper-log',
  templateUrl: './scraper-log.component.html',
  styleUrl: './scraper-log.component.css'
})

export class ScraperLogComponent implements OnInit {
  operator!: string;
  displayedColumns: string[] = ['coalType', 'loadTime', 'equipment',  'operator'];
  // displayedColumns: string[] = ['coalType', 'loadTime', 'equipment', 'deliveredOn', 'operator'];

  dataSource = new MatTableDataSource<ScraperLog>();
  scraprLog : ScraperLog[] = []
  shiftRptNo : number | null = null;
  coalTypes : CoalNamesModel[] = [];
  equipments : CoalEquipNamesModel[] = [];
    isView = false;
  employeeNames!: { emplNo: string, emplName: string }[];

  // coalTypes = [
  //   '2023 Logan County B',
  //   '2022 Carmen',
  //   '2024 Leer HV\'A\'',
  //   '2024 Affinity LV',
  //   '2022 Affinity',
  //   '2022 Wentz HV\'C\'',
  //   '2023 Wentz HV\'C\'',
  //   '2024 Clintwood HV\'A\'',
  //   '2023 Teck',
  //   '2024 Affinity',
  //   '2021 Coal Bank 30',
  //   '2024 Teck MV',
  //   '2023 Itmann',
  //   '2023 Affinity',
  //   '2024 Logan County B',
  //   '2022 Teck',
  //   '2022 Leer HV \'A\'',
  //   '2022 Logan County B',
  //   '2021 Leer',
  //   '2021 Carmen',
  //   '2023 Leer',
  //   '2023 Teck MV',
  //   'Coal Scraper - 263',
  //   'Coal Scraper - 476',
  //   'Affinity LV 24',
  //   'Leer HV \'A\' 24',
  //   'Teck MV 23',
  //   'Logan County HV \'B\' 24'

  // ]

  // equipments = [
  //   '305',
  //   '476',
  //   '958',
  //   '303',
  //   '959',
  //   '262',
  //   '1',
  //   '2'
  // ]

  private subscription!: Subscription;
    private viewsubscription!: Subscription;
  operation_hide = true;
  adminAccess = false;
  opAccess = false;
  userAccess = false;

  newLog: ScraperLog = {
    scraperId: 0,
    coal: { COAL_TYPE_CD: '', COAL_NAME: '' },
    loadTime: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
    equip: { COAL_EQUIP_CD: '', COAL_EQUIP_NAME: '' },
    operator: ''
  };

  selectedCoalType: string | null = null; // Variable to hold the selected coal type
  @ViewChild(MatSort) sort!: MatSort;

  constructor(private authService: AuthService,
    private coalShiftService: CoalShiftService,
    private coalScraprLogService: CoalScraprLogService,
    private coalBlendsService: CoalBlendsService,
    private snackBar: MatSnackBar,
    private stateService: StateService,
    private dialog: MatDialog,
    private saveChangesService: SaveChangesService
    ) {}

  ngOnInit(): void {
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
      console.log("Scrapper log shiftRptNo: ", this.shiftRptNo);
      if (this.shiftRptNo) {
        this.getScrapper();
      }
    });
    this.getUser();
    this.getCoalTypes();
    this.getEquipNames();
    this.getEmployeeData();

  }

    ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    this.snackBar.dismiss();
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;

    // // Set the default sort to 'changedOn' in descending order
    // this.sort.active = 'loadTime';   // Set your desired column here
    // this.sort.direction = 'desc';
    // this.sort.sortChange.emit();      // Trigger the sorting change
  }

  onInputChange(unsavedData?: string): void {
  
    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    console.log('Unsavedchanges true' + unsavedData);
  }

  // private getScrapper(): void {
  //   if (this.shiftRptNo !== null) { // Check if this.shiftRptNo is not null
  //     this.shiftCommentsService.getScrapperLog(this.shiftRptNo).subscribe({
  //       next: (data: ScrapperLogModel[]) => {
  //         // Process coal treatment data as needed
  //         console.log('Scrapper log data:', data);
  //         this.scraprLog = data.map(item => ({
  //           coalType: item.SHORT_DESC,
  //           loadTime: item.LOAD_EST,
  //           equipment: item.EQUIP_CD,
  //           // deliveredOn: item.GEN_EST,
  //           operator: item.GEN_USER_NAME
  //         }));
  //       },
  //       error: error => {
  //         console.error('Error fetching shift comment (coalTreatment):', error);
  //       },
  //       complete: () => {
  //         console.log('Fetch shift comment completed (coalTreatment)');
  //       }
  //     });
  //   } else {
  //     console.warn('shiftRptNo is null. Unable to fetch Scrapper Log.');
  //     // Optionally handle the case where shiftRptNo is null
  //   }
  // }

  // getCoalEquipName(coalNo:number): Observable<string>{
  //     this.coalShiftService.getCoalEquipName(coalNo.toString()).subscribe({
  //       next: (name: string) => {
  //         console.log('Coal Equipment Name:', this.coalEquipName);
  //         return name;
  //       },
  //       catchError: ((error) => {
  //         return of('');   
  //     }));
  //   }

  getUser(): void {
    let opName = this.authService.username;
        this.coalShiftService.getEmployeeDataByUsername(opName.toLowerCase()).subscribe(
          (userData) => {
            this.operator = userData.EMPL_NO;
            console.log('operator', this.operator);

          },
          error => {
            console.error('Error fetching current user:', error);
          }
        );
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

  getCoalTypes(){
    this.coalBlendsService.getCoals().subscribe({
      next: (coalNames: CoalNamesModel[]) => {
        this.coalTypes = coalNames;
        console.log('Coal Types:', this.coalTypes);
      },
      error: (err) => {
        console.error('Error fetching coal names:', err);
      }
    });
  }

  getEquipNames(){
    this.coalScraprLogService.getCoalEquip().subscribe({
      next: (equipNames: CoalEquipNamesModel[]) => {
        this.equipments = equipNames;
        console.log('Equip Names:', this.equipments);
      },
      error: (err) => {
        console.error('Error fetching equip names:', err);
      }
    });
  }

  private updateEquipName(equipCd: string, scrapLog: ScraperLog): void {
    this.coalScraprLogService.getCoalEquipName(equipCd).subscribe({
        next: (equipment: string) => {
          // console.log("scrapLog.equipment", scrapLog.equip.COAL_EQUIP_NAME);
            scrapLog.equip.COAL_EQUIP_NAME = equipment; // Update the equipment property
            // this.updatePagedData(); // Call this if needed to refresh data
        },
        error: error => {
            console.error(`Error fetching equipment name for COAL_EQUIP_CD ${equipCd}:`, error);
        }
    });
}

onCoalTypeChange(element: any, unsavedData?: string) {
  const selectedCoalType = this.coalTypes.find(type => type.COAL_NAME === element.coal.COAL_NAME);
  if (selectedCoalType) {
    element.coal.COAL_TYPE_CD = selectedCoalType.COAL_TYPE_CD;
  }
  
    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    console.log('Unsavedchanges true' + unsavedData);

}

onEquipChange(element: any, unsavedData?: string) {
  const selectedEquip = this.equipments.find(equip => equip.COAL_EQUIP_NAME === element.equip.COAL_EQUIP_NAME);
  if (selectedEquip) {
    element.equip.COAL_EQUIP_CD = selectedEquip.COAL_EQUIP_CD;
  }

    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    console.log('Unsavedchanges true' + unsavedData);

}

updateOpName(emplNo: string, scraprLog: ScraperLog): void {
  console.log(emplNo, scraprLog);
  this.coalShiftService.getEmployeeData(emplNo).subscribe({
    next: (employee: EmplModel) => {
      // if (employee.NOVL_IDENT_NAME && employee.NOVL_IDENT_NAME != " "){
        console.log(employee.NOVL_IDENT_NAME);
        scraprLog.operator = employee.NOVL_IDENT_NAME; // Assuming 'name' is the property in EmplModel that you want to use for operator
      // }
      // else {
      //   scraprLog.operator = employee.LOGIN_IDENT_NAME; // Assuming 'name' is the property in EmplModel that you want to use for operator
      //   // scraprLog.operator = emplNo.toString(); // Assuming 'name' is the property in EmplModel that you want to use for operator
      // }
    },
    error: error => {
      console.error(`Error fetching employee data for EMPL_NO ${emplNo}:`, error);
    }
  });
}
  
private getScrapper(): void {
  if (this.shiftRptNo !== null) {
    this.coalScraprLogService.getScraprData(this.shiftRptNo).subscribe({
      next: (data: CoalScraprLogModel[]) => {
        console.log('Scrapper log data:', data);

        // Map the API response to scraprLog
        this.scraprLog = data.map(item => ({
          scraperId: +item.SCRAPR_LOG_ID,
          coal: {
            COAL_TYPE_CD: item.COAL_TYPE_CD,
            COAL_NAME: item.COAL_NAME
          },
          loadTime: item.LOAD_EDT, // Keep loadTime as a string
          equip: {
            COAL_EQUIP_CD: item.EQUIP_CD,
            COAL_EQUIP_NAME: item.EQUIP_CD
          },
          operator: item.CHG_USR_CD
        }));

        // Sort scraprLog by loadTime in descending order
        this.scraprLog.sort((a, b) => b.loadTime.localeCompare(a.loadTime));

        // Update equipment and operator names
        this.scraprLog.forEach(scrapLog => {
          this.updateEquipName(scrapLog.equip.COAL_EQUIP_CD, scrapLog);
          this.updateOpName(scrapLog.operator, scrapLog);
        });

        this.dataSource.data = this.scraprLog;

        console.log('Mapped Scraper data:', this.scraprLog);

        // Check if scraprLog is empty
        if (this.scraprLog.length === 0 && !this.operation_hide && !this.isView) {
          this.snackBar.open(
            'No Scrapper Log entries found. Please add a new log for Scrapper Log.', 
            'Close', 
            { duration: 5000, verticalPosition: 'bottom', horizontalPosition: 'center' }
          );
        }
      },
      error: error => {
        console.error('Error fetching shift comment (scrapperLog):', error);
      },
      complete: () => {
        console.log('Fetch shift comment completed (scrapperLog)');
      }
    });
  } else {
    console.warn('shiftRptNo is null. Unable to fetch Scrapper Log.');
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



  // onDateChange(date: Date) {
  //   console.log(date);
  //   const changedDate = new Date(date).toLocaleString('en-CA', {
  //     year: 'numeric',
  //     month: '2-digit',
  //     day: '2-digit',
  //     hour: '2-digit',
  //     minute: '2-digit',
  //     second: '2-digit',
  //     hour12: false
  //   }).replace(/,/, ' ').replace(/:/g, ':').replace(/\//g, '-');
  //   console.log('formattedLoadTime: ', changedDate);
  //   return changedDate;

  // }

openAddLogDialog(dialogTemplate: TemplateRef<any>): void {
  this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
    if (unsavedChanges) {  // If there are unsaved changes
      // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nPlease choose an option:\n- Click "OK" to save changes.\n- Click "Cancel" to disregard changes and Add New Log.`);
      const confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, unsavedData);
      
      if (confirmed) {
        // User clicked "OK" to save changes
        this.getScrapper();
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

addNewLog(): void {
  this.newLog.operator = this.operator;
  console.log(this.newLog);
  if (this.shiftRptNo !== null) {
    this.coalScraprLogService.addScraprLog(this.shiftRptNo, this.newLog.coal.COAL_TYPE_CD, this.formatDate(this.newLog.loadTime), this.newLog.equip.COAL_EQUIP_CD, this.newLog.operator).subscribe(
      response => {
        if (response) {
          this.getScrapper();
          // this.scraprLog = [this.newLog, ...this.scraprLog];
          this.saveChangesService.setUnsavedChanges(false);
          this.dialogInit();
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
  // // Assign a new scraperId for the log
  // this.newLog.scraperId = this.scraprLog.length ? Math.max(...this.scraprLog.map(log => log.scraperId)) + 1 : 1;

  // // Add the new log to the data source
  // this.scraprLog = [this.newLog, ...this.scraprLog];

  // // Close the dialog
  // this.dialog.closeAll();

  // // Show a snack bar notification
  // this.snackBar.open('New log added successfully!', 'Close', {
  //   duration: 2000,
  //   verticalPosition: 'bottom',
  //   horizontalPosition: 'center',
  // });

  // // Reset the new log object for future use
  // this.newLog = {
  //   scraperId: 0,
  //   coal: { COAL_TYPE_CD: '', COAL_NAME: '' },
  //   loadTime: new Date,
  //   equip: { COAL_EQUIP_CD: '', COAL_EQUIP_NAME: '' },
  //   operator: this.currentuser
  // };
}



  
  // addNewLog() {

    
  //   const lastBlend = this.scraprLog[this.scraprLog.length - 1];

  //   const newLog: ScraperLog = {
  //     scraperId: lastBlend.scraperId+1,
  //     coal: {COAL_TYPE_CD: '', COAL_NAME: ''}, // Default value or replace with your default
  //     loadTime: '', // Default value or replace with your default
  //     equip: {COAL_EQUIP_CD: '', COAL_EQUIP_NAME: ''}, // Default value or replace with your default
  //     operator: this.currentuser // Default value or replace with your default
  //   };

  //   // Add new log entry to the data source
  //   this.scraprLog = [newLog, ...this.scraprLog];
  // }

  // saveLog(element: ScraperLog) {

  //   const formattedLoadTime = new Date(element.loadTime).toISOString().slice(0, 19);
  //   console.log('formattedLoadTime: ', formattedLoadTime);

  //   if (this.shiftRptNo !== null){
  //   this.coalScraprLogService.addScraprLog(this.shiftRptNo, element.coal.COAL_TYPE_CD, formattedLoadTime, element.equip.COAL_EQUIP_CD, element.operator).subscribe(
  //       response => {
  //         if (response) {
  //           this.scraprLog = [element, ...this.scraprLog];
  //         } else {
  //           console.error('Failed to save data');
  //         }
  //       },
  //       error => {
  //         console.error('Error saving data:', error);
  //       }
  //     );
  //   }
  //   // Implement logic to save the log
  //   console.log('Saving log:', element);
  //   this.getScrapper();
  // }

  saveLog(element: ScraperLog) {

    if (this.shiftRptNo !== null) {
      this.coalScraprLogService.updateScraprLog(element.scraperId, this.shiftRptNo, element.coal.COAL_TYPE_CD, this.formatDate(element.loadTime)
, element.equip.COAL_EQUIP_CD, element.operator).subscribe(
        response => {
          if (response) {
            this.getScrapper();
            // this.scraprLog = [element, ...this.scraprLog];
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
    }
    // Implement logic to save the log
    console.log('Saving log:', element);
    this.getScrapper();
  }

  convertScraprLogToModel(scraprLogArray: ScraperLog[], shiftRptNo: number): CoalScraprLogModel[] {
    return scraprLogArray.map(scrapr => ({
      SCRAPR_LOG_ID: scrapr.scraperId.toString(),
      SHIFT_RPT_NO: shiftRptNo.toString(),
      COAL_TYPE_CD: scrapr.coal.COAL_TYPE_CD,
      COAL_NAME: scrapr.coal.COAL_NAME,
      LOAD_EDT: this.formatDate(scrapr.loadTime),
      EQUIP_CD: scrapr.equip.COAL_EQUIP_CD,
      CHG_USR_CD: scrapr.operator

    }));
  }

  saveScraprLog() {
    if (this.shiftRptNo !== null) {
      const updateScraprLog = this.convertScraprLogToModel(this.scraprLog, this.shiftRptNo);
      console.log(updateScraprLog);
      this.coalScraprLogService.updateScraprLogs(updateScraprLog
      ).subscribe(
        response => {
          if (response) {
            this.snackBar.open('Scraper Log updated successfully!', 'Close', { duration: 3000 });
            this.getScrapper();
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
    console.log('Saving log:', this.scraprLog);
  }

  dialogInit(){
    this.newLog = {
      scraperId: 0,
      coal: { COAL_TYPE_CD: '', COAL_NAME: '' },
      loadTime: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
      equip: { COAL_EQUIP_CD: '', COAL_EQUIP_NAME: '' },
      operator: ''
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
  
  async deleteLog(element: ScraperLog) {
    const confirmation = await ConfirmationDialogComponent.showDeleteWarning(this.dialog, 'Scraper Log');

    if (confirmation && this.shiftRptNo !== null){

      this.coalScraprLogService.deleteScraprLog(element.scraperId)
        .subscribe((success) => {
          if (success) {
            this.getScrapper();
            this.snackBar.open('Data deleted successfully', 'Close', {
              duration: 2000,
              horizontalPosition: 'center',
              verticalPosition: 'bottom'
            });
            this.scraprLog = this.scraprLog.filter(data => data !== element);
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

      // this.coalScraprLogService.deleteScraprLog(element.scraperId).subscribe({
      //   next: (response: boolean) => {
      //     if (response) {
      //       console.log('Log deleted successfully:', element.scraperId);
      //       // Remove the log from the data source if the delete was successful
      //       this.scraprLog = this.scraprLog.filter(log => log.scraperId !== element.scraperId);
      //     } else {
      //       console.warn('Log could not be deleted:', element.scraperId);
      //     }
      //   },
      //   error: err => {
      //     console.error('Error deleting log:', err);
      //   }
      // });
    
    console.log('Deleting log:', element);
    this.getScrapper();
      }


  }


}

