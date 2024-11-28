import { Component, Inject, OnInit, TemplateRef, ViewChild, ViewEncapsulation } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { Observable, Subscription, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { CoalShiftService } from '../services/CPCH_API/coal-shift.service';
import { CoalBlendsService } from '../services/CPCH_API/coal-blends.service';
import { CoalBlendsModel, EmplModel } from '../models/CPCH_API.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { StateService } from '../services/state.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { DatePipe } from '@angular/common';
import { AuthService } from '../services/CPCH_API/auth.service';
import { SaveChangesService } from '../services/save-changes.service';
import { NgModel } from '@angular/forms';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import moment from 'moment';
import { MatSort } from '@angular/material/sort';

export interface BlendChange {
  changedOn: string;
  cokePlant: string;
  previousBlend: BlendData;
  newBlend: BlendData; 
  comment: string;
  operator: string;
  // changeNo: number;
}

export interface BlendData
  {
    blendId: number,
    coalAName: string,
    coalAPct: number,
    coalBName: string,
    coalBPct: number,
    coalCName: string,
    coalCPct: number,
    coalDName: string,
    coalDPct: number
  }

// export interface BlendData
//   {
//     blendId: number,
//     coalA: [name: string, percent: number],
//     coalB: [name: string, percent: number],
//     coalC: [name: string, percent: number],
//     coalD: [name: string, percent: number],

//   }



// const BLEND_CHANGE_DATA: BlendChange[] = [
//   {
//     changedOn: new Date('2023-10-19T15:33'),
//     cokePlant: '2 or 3',
//     previousBlend: ['Coal A: 50%', 'Coal B: 60%', 'Coal C: 70%', 'Coal D: 80%'],
//     newBlend: ['Coal A: 50%', 'Coal B: 60%', 'Coal C: 70%', 'Coal D: 80%'],
//     comment: 'Removed Wentz, replaced with Logan',
//     operator: 'Doe, John',
//     // changeNo: 43104
//   },
//   {
//     changedOn: new Date('2023-08-19T15:33'),
//     cokePlant: '2 or 3',
//     previousBlend: ['Coal A: 55%', 'Coal B: 65%', 'Coal C: 75%', 'Coal D: 85%'],
//     newBlend: ['Coal A: 55%', 'Coal B: 65%', 'Coal C: 75%', 'Coal D: 85%'],
//     comment: '',
//     operator: 'Doe, John',
//     // changeNo: 43103
//   }
// ];

@Component({
  selector: 'app-blend-change',
  templateUrl: './blend-change.component.html',
  styleUrls: ['./blend-change.component.css'],
  providers: [DatePipe]
})
export class BlendChangeComponent implements OnInit {
  operation_hide = true;
  displayedColumns: string[] = ['changedOn', 'cokePlant', 'previousBlend', 'newBlend', 'comment', 'operator'];
  // dataSource = new MatTableDataSource<BlendChange>(BLEND_CHANGE_DATA);
  // dataSource: BlendChange[] = []
  dataSource = new MatTableDataSource<BlendChange>();
  blendLogs: BlendChange[] = [];
  // pagedBlendLogs: BlendChange[] = [];

  shiftRptNo : number | null = null;
  private subscription!: Subscription;
  coalTypes: string[] = [];
  employeeNames!: { emplNo: string, emplName: string }[];
  previousBlendIds: number[] = [];
  operator!: string;


  newBlend = {
    previous_blend_id: undefined,
    coke_plant_no: undefined,
    coal_a_pct: 0,
    coal_b_pct: 0,
    coal_c_pct: 0,
    coal_d_pct: 0,
    coal_a_name: '',
    coal_b_name: '',
    coal_c_name: '',
    coal_d_name: '',
    comnt: '',
    change_edt: new Date().toISOString(),
    operator: this.operator,
  };

  //   coalTypes = [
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
  //   'Affinity LV 24',
  //   'Leer HV \'A\' 24',
  //   'Teck MV 23',
  //   'Logan County HV \'B\' 24'
  // ]

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  pageSizeOptions: number[] = [];
  pageSize: number = 5;
  pageIndex: number = 0;
  totalItems: number = 0;

  constructor(
    private authService: AuthService,
    private coalShiftService: CoalShiftService,
    private coalBlendsService: CoalBlendsService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private saveChangesService: SaveChangesService
    ) {}

ngOnInit(): void {
  this.operator = this.authService.username;
    this.subscription = this.authService.operationHide$.subscribe({
      next: value => {
        this.operation_hide = value;
        if (!this.operation_hide) {
          this.displayedColumns.push('action');
        } else {
          this.displayedColumns = this.displayedColumns.filter(column => column !== 'action');
        }
      },
      error: err => {
        console.error('Error occurred while subscribing to operationHide$: ', err);
      }
    });
    this.getBlendChanges();
    this.getCoalTypes();
    this.getEmployeeData();
    this.getUser();

    // this.coalShiftService.getSelectedShiftRptNo().subscribe(shiftRptNo => {
    //   this.shiftRptNo = shiftRptNo; // Assuming shiftRptNo is emitted as a string or null
    //   console.log("Scrapper log shiftRptNo: ", this.shiftRptNo);
    //   if (this.shiftRptNo) {
    //     this.getBlendChanges();
    //   }
    // });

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
    // this.sort.active = 'changedOn';   // Set your desired column here
    // this.sort.direction = 'desc';
    // this.sort.sortChange.emit();      // Trigger the sorting change
  }

  isWithin2Hours(blendDate: string): boolean {
    const currentDate = new Date();
    const blendDateObj = new Date(blendDate);

    // Calculate the difference in milliseconds
    const differenceInMilliseconds = Math.abs(currentDate.getTime() - blendDateObj.getTime());
    const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60); // Convert milliseconds to hours
    
    return differenceInHours <= 2;
  }

  onInputChange(unsavedData?: string): void {
  
    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    // console.log('Unsavedchanges true' + unsavedData);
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

  getUser(): void {
    this.authService.getUserName().subscribe(
      (userData) => {
        this.operator = userData[0].OS_User_Name;
        console.log('Current user:', this.operator);
      },
      error => {
        console.error('Error fetching current user:', error);
      }
    );
  }
  
  // addNewBlend(): void {
  //   const newBlend: BlendChange = {
  //     changedOn: new Date(),
  //     cokePlant: '2',
  //     previousBlend: ['Coal A: 50%', 'Coal B: 60%', 'Coal C: 70%', 'Coal D: 80%'],
  //     newBlend: ['Coal A: 50%', 'Coal B: 60%', 'Coal C: 70%', 'Coal D: 80%'],
  //     comment: '',
  //     operator: 'New User',
  //     // changeNo: this.dataSource.data.length + 43105
  //   };
  //   this.dataSource.data = [newBlend, ...this.dataSource.data];
  // }

  // openAddBlendDialog(): void {
  //   const dialogRef = this.dialog.open(AddBlendDialog, {
  //     width: '600px', // Set the desired width of the dialog
  //     data: {
  //       currentuser: 'rdennis', // Pass the current user or other data you need
  //       coalTypes: this.coalTypes // Pass the coal types
  //     }
  //   });

  //   dialogRef.afterClosed().subscribe(result => {
  //     if (result) {
  //       console.log('Dialog result:', result);
  //       // You can handle the result here, like adding the new blend to the dataSource
  //     }
  //   });
  // }

  validatePercentages(coalPcts: { [key: string]: number }): boolean {
    // Get all values from the coalPcts object
    const values = Object.values(coalPcts);
  
    // Sum the values
    const total = values.reduce((acc, curr) => acc + curr, 0);

    console.log('validatepcts', values, total);
  
    // Validate total percentage
    if (total !== 100) {
      this.snackBar.open(`Total percentage must equal 100%. Current total: ${total}%`, 'Close', {
        duration: 3000,
        panelClass: ['error-snackbar']
      });
      this.getBlendChanges();
      return false;
    }
  
    // Check individual percentages
    const [coalAPct, coalBPct, coalCPct, coalDPct] = values;
  
    // if (
    //   coalAPct < 0 || coalAPct > 100 ||
    //   coalBPct < 0 || coalBPct > 100 ||
    //   coalCPct < 0 || coalCPct > 100 ||
    //   coalDPct < 0 || coalDPct > 100
    // ) {
    //   this.snackBar.open('Each percentage must be between 0 and 100.', 'Close', {
    //     duration: 3000,
    //     panelClass: ['error-snackbar']
    //   });
    //   return false;
    // }
  
    return true; // Validation passed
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
    this.coalBlendsService.getCoalNames().subscribe({
      next: (names: string[]) => {
        this.coalTypes = names;
        console.log('Coal Types:', this.coalTypes);
      },
      error: (err) => {
        console.error('Error fetching coal names:', err);
      }
    });
  }

  formatPercentage(value: string): string {
    // Extract the number part from the string (`xx%`)
    const num = parseInt(value.replace(/[^\d]/g, ''), 10);
    return isNaN(num) ? '' : num.toString();
  }

  getCoalLetter(index: number): string {
    return String.fromCharCode(65 + index); // A, B, C, ... for Coal A, Coal B, Coal C, ...
  }

  saveLog(element: BlendChange) {
    const {coalAPct, coalBPct, coalCPct, coalDPct} = element.newBlend;
    let percentValidated = false;
    if (coalDPct == 0 && element.newBlend.coalDName == null){
      percentValidated = this.validatePercentages({coalAPct, coalBPct, coalCPct});
    }
    else {
      percentValidated = this.validatePercentages({coalAPct, coalBPct, coalCPct, coalDPct});
    }
    if (percentValidated){
        this.coalBlendsService.updateBlend(
          element.newBlend.blendId,
          element.previousBlend.blendId,
          +element.cokePlant,
          element.newBlend.coalAPct,
          element.newBlend.coalBPct,
          element.newBlend.coalCPct,
          element.newBlend.coalDPct,
          element.newBlend.coalAName,
          element.newBlend.coalBName,
          element.newBlend.coalCName,
          element.newBlend.coalDName,
          element.comment,
          this.formatDate(element.changedOn),
          element.operator).subscribe(
        response => {
          if (response) {
            // this.dataSource.data = [element, ...this.dataSource.data];
            this.getBlendChanges();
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
    // Implement logic to save the log
    console.log('Saving log:', element);
        setTimeout(() => {
          this.getBlendChanges();
        }, 1000); 
      }
  }
  
  // private updateOpName(emplNo: number, blendLog: BlendChange): void {
  //   this.coalShiftService.getEmployeeData(emplNo).subscribe({
  //     next: (employee: EmplModel) => {
  //       blendLog.operator.emplName = employee.NOVL_IDENT_NAME; // Assuming 'name' is the property in EmplModel that you want to use for operator
  //       console.log(`emplname:${blendLog.operator.emplName} and emplno:${blendLog.operator.emplNo}`);
  //       // this.updatePagedData(); // Call updatePagedData after the operator is updated
  //     },
  //     error: error => {
  //       console.error(`Error fetching employee data for EMPL_NO ${emplNo}:`, error);
  //     }
  //   });
  // }

  getBlendChanges(): void {
    console.log('getting BlendChanges');
    this.coalBlendsService.getBlends().subscribe({
      next: (data: CoalBlendsModel[]) => {
        console.log('Blend changes data: ', data);
        // Map the API response to BlendChange
        const blendChanges: BlendChange[] = data.map(item => ({
          changedOn: item.CHANGE_EDT,
          cokePlant: item.COKE_PLANT_NO.toString(),
          previousBlend: this.mapBlend(+item.PREVIOUS_BLEND_ID, data),
          newBlend: this.mapBlend(+item.BLEND_ID, data),
          comment: typeof item.COMNT === 'object' ? '' : item.COMNT,
          operator: item.CHANGE_USR_CD
        }));
  
        // Sort blendChanges by changedOn in descending order
        blendChanges.sort((a, b) => b.changedOn.localeCompare(a.changedOn));
  
        // Assign sorted blendChanges to dataSource
        this.blendLogs = blendChanges;
  
        // Push previous blend IDs
        this.blendLogs.forEach(blendLog => {
          this.previousBlendIds.push(blendLog.previousBlend.blendId);
        });

        this.dataSource.data = this.blendLogs;
        this.dataSource.paginator = this.paginator;
  
        // this.updatePagedData();
        console.log('previousBlendIds', this.previousBlendIds);
      },
      error: error => {
        console.error('Error fetching blend changes:', error);
      },
      complete: () => {
        console.log('Fetch blend changes completed');
      }
    });
  }
  
  // onPageChange(event: PageEvent) {
  //   this.pageSize = event.pageSize;
  //   this.pageIndex = event.pageIndex;
  //   this.updatePagedData();
  // }

  // // private updatePagedData() {
  // //   const startIndex = this.pageIndex * this.pageSize;
  // //   const endIndex = startIndex + this.pageSize;
  // //   this.pagedBlendLogs = this.blendLogs.slice(startIndex, endIndex);
  // //   this.totalItems = this.blendLogs.length;

  // //   // Update pageSizeOptions based on totalItems
  // //   const numberOfOptions = Math.ceil(this.totalItems / 100); // Example: Change 100 to your desired increment
  // //   this.pageSizeOptions = [5, 10].concat(Array.from({ length: numberOfOptions }, (_, i) => (i + 1) * 100));
  // // }

  // private updatePagedData() {
  //   const startIndex = this.pageIndex * this.pageSize;
  //   const endIndex = startIndex + this.pageSize;
  //   this.pagedBlendLogs = this.blendLogs.slice(startIndex, endIndex);
  //   this.totalItems = this.blendLogs.length;
  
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
  
  
  
  // getBlendChanges(): void {
  //   this.coalBlendsService.getBlends().pipe(
  //     switchMap(data => {
  //       // Map employee requests
  //       const employeeRequests = data.map(item => this.getEmployees(item.operator));
  
  //       // Wait for all employee requests to complete
  //       return forkJoin(employeeRequests).pipe(
  //         map(employeeNames => {
  //           // Map the API response to BlendChange
  //           return data.map((item, index) => ({
  //             changedOn: new Date(item.CHANGE_EDT), // Convert to Date if necessary
  //             cokePlant: item.COKE_PLANT_NO.toString(), // Convert to string if necessary
  //             previousBlend: this.mapBlend(+item.PREVIOUS_BLEND_ID, data),
  //             newBlend: this.mapBlend(+item.BLEND_ID, data),
  //             comment: item.COMNT,
  //             operator: employeeNames[index] || ''
  //           }));
  //         })
  //       );
  //     })
  //   ).subscribe({
  //     next: (blendChanges: BlendChange[]) => {
  //       this.dataSource.data = blendChanges;
  //     },
  //     error: error => {
  //       console.error('Error fetching blend changes:', error);
  //     },
  //     complete: () => {
  //       console.log('Fetch blend changes completed');
  //     }
  //   });
  // }


  mapBlend(blendId: number, data: CoalBlendsModel[]): BlendData {
    const blend = data.find(item => +item.BLEND_ID === blendId);

    // if (!blend) {
    //   return {
    //     blendId: 0,
    //     coalA: [name: '', percent: 0],
    //     coalB: [name: '', percent: 0],
    //     coalC: [name: '', percent: 0],
    //     coalD: [name: '', percent: 0],
    //   };
    // }

    
    // return {
    //   blendId,
    //   coalAName: blend.COAL_A_NAME,
    //   coalAPct: +blend.COAL_A_PCT,
    //   coalBName: blend.COAL_B_NAME,
    //   coalBPct: +blend.COAL_B_PCT,
    //   coalCName: blend.COAL_C_NAME,
    //   coalCPct: +blend.COAL_C_PCT,
    //   coalDName: blend.COAL_D_NAME,
    //   coalDPct: +blend.COAL_D_PCT
    // };


    if (!blend) {
      return {
        blendId,
        coalAName: '',
        coalAPct: 0,
        coalBName: '',
        coalBPct: 0,
        coalCName: '',
        coalCPct: 0,
        coalDName: '',
        coalDPct: 0
      };
    }

    
    return {
      blendId,
      coalAName: blend.COAL_A_NAME,
      coalAPct: +blend.COAL_A_PCT,
      coalBName: blend.COAL_B_NAME,
      coalBPct: +blend.COAL_B_PCT,
      coalCName: blend.COAL_C_NAME,
      coalCPct: +blend.COAL_C_PCT,
      coalDName: typeof blend.COAL_D_NAME === 'object' ? '' : blend.COAL_D_NAME,
      coalDPct: typeof +blend.COAL_D_PCT === 'object' ? 0 : +blend.COAL_D_PCT
    };
  }

  onDateChange(event: any, changeValue: any, unsavedData?: string) {
    const date = new Date(event.value).toLocaleString('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).replace(/,/, ' ').replace(/:/g, ':').replace(/\//g, '-');
    // console.log('formattedLoadTime: ', date);
    changeValue = date;

    if (unsavedData != undefined){
      this.saveChangesService.setUnsavedChanges(true, unsavedData);
      // console.log('Unsavedchanges true' + unsavedData);
    }
  }

  onCoalPctChange(coalPct: NgModel, element?: any, unsavedData?: string): void {
    // Update the value and validity whenever the input changes
    coalPct.control.updateValueAndValidity();
    
    if (element){
    // console.log(`${unsavedData} changed: `, element.newBlend.coalAPct);
    }
    // Additional logic can go here if needed

      this.saveChangesService.setUnsavedChanges(true, unsavedData);
      // console.log('Unsavedchanges true' + unsavedData);
      // console.log(this.saveChangesService.getUnsavedChanges());
  }

  dialogInit(){
    this.newBlend = {
      previous_blend_id: undefined,
      coke_plant_no: undefined,
      coal_a_pct: 0,
      coal_b_pct: 0,
      coal_c_pct: 0,
      coal_d_pct: 0,
      coal_a_name: '',
      coal_b_name: '',
      coal_c_name: '',
      coal_d_name: '',
      comnt: '',
      change_edt: new Date().toISOString(),
      operator: this.operator,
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

  // onCancelClick(): void {
  //   const confirmed = confirm('Click Ok to proceed to cancel. Any unsaved changes will be lost.');
  //   if (confirmed) {
  //     this.dialog.closeAll();
  //   }
  // }

  openAddLogDialog(dialogTemplate: TemplateRef<any>): void {
    this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      if (unsavedChanges) {  // If there are unsaved changes
        // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nPlease choose an option:\n- Click "OK" to save changes.\n- Click "Cancel" to disregard changes and Add New Blend.`);
        // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nWould you like to leave this page? Your changes will be discarded if you proceed.\n\nClick "OK" to leave this page and discard changes.\nClick "Cancel" to stay on this page and save your changes.`);
        const confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, unsavedData);

        if (confirmed) {
          // User clicked "OK" to save changes
          this.getBlendChanges();
          this.dialogInit();
          this.dialog.open(dialogTemplate);
          this.saveChangesService.setUnsavedChanges(false);
          // console.log(this.newBlend);
  
        } 
  
      } else {
        this.dialogInit();
        this.dialog.open(dialogTemplate);
        this.saveChangesService.setUnsavedChanges(false);
        // console.log(this.newBlend);
  
  
      }
    });
  }


  addLog(): void {
    const {coal_a_pct, coal_b_pct, coal_c_pct, coal_d_pct} = this.newBlend;
    let percentValidated = false;
    if (coal_d_pct == 0 && this.newBlend.coal_d_name == null){
      percentValidated = this.validatePercentages({coal_a_pct, coal_b_pct, coal_c_pct});
    }
    else {
      percentValidated = this.validatePercentages({coal_a_pct, coal_b_pct, coal_c_pct, coal_d_pct});
    }
    if (percentValidated){
    this.coalBlendsService
      .addBlend(
        this.newBlend.coke_plant_no || 0,
        this.newBlend.coal_a_pct,
        this.newBlend.coal_b_pct,
        this.newBlend.coal_c_pct,
        this.newBlend.coal_d_pct,
        this.newBlend.coal_a_name,
        this.newBlend.coal_b_name,
        this.newBlend.coal_c_name,
        this.newBlend.coal_d_name,
        this.newBlend.comnt,
        new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
        this.operator
      )
      .subscribe(
        {
        next: (result: boolean) => {
          if (result) {
            console.log(`Data saved successfully`);
            this.snackBar.open(`Data saved successfully. You have 2 hours from now to make changes to the new Blend.`, 'Close', {
              duration: 9000, // Duration in milliseconds
              verticalPosition: 'bottom', // Position of the snackbar
              horizontalPosition: 'center', // Position of the snackbar
              panelClass: ['success-snackbar'], // Optional: Custom CSS class
            });
            this.dialog.closeAll();
            this.getBlendChanges();
            this.saveChangesService.setUnsavedChanges(false);
            // this.closeDialog(); // Optionally close the dialog after saving
            // this.getBlendChanges();
            // Clear newBlend values after successful save
            this.dialogInit();
          } else {
            console.error('Failed to save data: unexpected result');
            this.snackBar.open('Failed to save data', 'Close', {
              duration: 3000, // Duration in milliseconds
              verticalPosition: 'bottom', // Position of the snackbar
              horizontalPosition: 'center', // Position of the snackbar
              panelClass: ['error-snackbar'], // Optional: Custom CSS class
            });
          }
        },
        error: (error) => {
          console.error('Error while saving data:', error);
          this.snackBar.open('Error while saving data', 'Close', {
            duration: 3000, // Duration in milliseconds
            verticalPosition: 'bottom', // Position of the snackbar
            horizontalPosition: 'center', // Position of the snackbar
            panelClass: ['error-snackbar'], // Optional: Custom CSS class
          });
        },
      });
    }
  }

    // Helper method to get the percentage for a specific coal type from the blend data
  getCoalPercentage(blend: BlendData, coalType: string): string {
    // Check if the coal type is present in the newBlend (this can be extended for more coal types)
    if (blend.coalAName === coalType) {
      return `${blend.coalAPct}%`;
    } else if (blend.coalBName === coalType) {
      return `${blend.coalBPct}%`;
    } else if (blend.coalCName === coalType) {
      return `${blend.coalCPct}%`;
    } else if (blend.coalDName === coalType) {
      return `${blend.coalDPct}%`;
    } else {
      // If the coal type is not found, return 0%
      return '0%';
    }
  }

  convertToCSV(data: BlendChange[]): string {
    // Create the header: Date, Plant, Previous Blend, New Blend, Comment, Operator, followed by each coal type
    const coalHeaders = this.coalTypes.map(coalType => coalType).join(',');
  
    // Build the header row with coal names as columns and other columns like Date, Plant, etc.
    const header = `Date,Plant,Previous Blend,New Blend,Comment,Operator,${coalHeaders}\n`;
  
    // Map the rows to include the coal percentages for each blend
    const rows = data.map(row => {
      const previousBlendString = this.formatBlendData(row.previousBlend);
      const newBlendString = this.formatBlendData(row.newBlend);
  
      // Collect the coal percentages for each coal type in newBlend
      const coalPercentages = this.coalTypes.map(coalType => {
        return this.getCoalPercentage(row.newBlend, coalType);
      }).join(',');
  
      return `${row.changedOn},${row.cokePlant},"${previousBlendString}","${newBlendString}",${row.comment},${row.operator},${coalPercentages}`;
    }).join('\n');
  
    return header + rows;
  }
  
  formatBlendData(blend: BlendData): string {
    let blendDataString = `Coal A: ${blend.coalAName} ${blend.coalAPct}%\nCoal B: ${blend.coalBName} ${blend.coalBPct}%\nCoal C: ${blend.coalCName} ${blend.coalCPct}%`;
  
    // Only add Coal D if coalDName is not '[object Object]'
    if (blend.coalDName !== '') {
      blendDataString += `\nCoal D: ${blend.coalDName} ${blend.coalDPct}%`;
    }
    
    return blendDataString;
  }
  
  downloadCSV(csv: string, filename: string): void {
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
  
  exportData(): void {
    try {
      const csv = this.convertToCSV(this.dataSource.data);
      this.downloadCSV(csv, 'exportedData(coalBlend).csv');
  
      // Show success notification
      this.snackBar.open('Data exported successfully!', 'Close', {
        duration: 3000, // Duration in milliseconds
      });
    } catch (error) {
      const errorMessage = 'Failed to export data. Please try again.';
  
      // Log the error
      console.error('Error during data export:', error);
  
      // Show error notification
      this.snackBar.open(errorMessage, 'Close', {
        duration: 3000, // Duration in milliseconds
      });
    }
  }
  

  // addNewLog(): void {
  //   console.log(this.newLog);
  //   if (this.shiftRptNo !== null) {
  //     this.coalScraprLogService.addScraprLog(this.shiftRptNo, +this.newLog.coal.COAL_TYPE_CD, this.formatDate(this.newLog.loadTime), this.newLog.equip.COAL_EQUIP_CD, 'rdennis').subscribe(
  //       response => {
  //         if (response) {
  //           this.dataSource = [this.newLog, ...this.dataSource];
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





}



/*****************************************************************************
 *
 *     Add Blend Dialog box component
 *
 *****************************************************************************/

// @Component({
//   selector: 'add-blend-dialog',
//   templateUrl: './add-blend-dialog.html',
//   styleUrls: ['./blend-change.component.css'],
//   encapsulation: ViewEncapsulation.None,
//   providers: [BlendChangeComponent],
// })
// export class AddBlendDialog {
//   currentuser = 'rdennis';

//   newBlend = {
//     previous_blend_id: 0,
//     coke_plant_no: 0,
//     coal_a_pct: 0,
//     coal_b_pct: 0,
//     coal_c_pct: 0,
//     coal_d_pct: 0,
//     coal_a_name: '',
//     coal_b_name: '',
//     coal_c_name: '',
//     coal_d_name: '',
//     comnt: '',
//     change_edt: '',
//     operator: '',
//   };

//   coalTypes: string[];

//   constructor(
//     public dialogRef: MatDialogRef<AddBlendDialog>,
//     private coalBlendsService: CoalBlendsService,
//     private blendChangesComponent: BlendChangeComponent,
//     private snackBar: MatSnackBar,
//     private router: Router,
//     private stateService: StateService,
//     @Inject(MAT_DIALOG_DATA) public data: any
//   ) {
//     this.newBlend.operator = data.currentuser; // Use the operator passed from the main component
//     this.coalTypes = data.coalTypes; // Coal types passed from the main component
//   }

//   saveDialog(): void {
//     // Call the service method and pass the blend data
//     this.coalBlendsService
//       .addBlend(
//         this.newBlend.previous_blend_id,
//         this.newBlend.coke_plant_no,
//         this.newBlend.coal_a_pct,
//         this.newBlend.coal_b_pct,
//         this.newBlend.coal_c_pct,
//         this.newBlend.coal_d_pct,
//         this.newBlend.coal_a_name,
//         this.newBlend.coal_b_name,
//         this.newBlend.coal_c_name,
//         this.newBlend.coal_d_name,
//         this.newBlend.comnt,
//         this.blendChangesComponent.formatDate(this.newBlend.change_edt),
//         this.newBlend.operator
//       )
//       .subscribe({
//         next: (result: boolean) => {
//           if (result) {
//             console.log(`Data saved successfully with ID: ${result}`);
//             this.snackBar.open(`Data saved successfully with ID: ${result}`, 'Close', {
//               duration: 3000, // Duration in milliseconds
//               verticalPosition: 'bottom', // Position of the snackbar
//               horizontalPosition: 'center', // Position of the snackbar
//               panelClass: ['success-snackbar'], // Optional: Custom CSS class
//             });
//             this.closeDialog(); // Optionally close the dialog after saving
//             this.blendChangesComponent.getBlendChanges();
//             this.router.navigate(['/main']);
//             this.router.navigate(['/blend-change']);
//           } else {
//             console.error('Failed to save data: unexpected result', result);
//             this.snackBar.open('Failed to save data', 'Close', {
//               duration: 3000, // Duration in milliseconds
//               verticalPosition: 'bottom', // Position of the snackbar
//               horizontalPosition: 'center', // Position of the snackbar
//               panelClass: ['error-snackbar'], // Optional: Custom CSS class
//             });
//           }
//         },
//         error: (error) => {
//           console.error('Error while saving data:', error);
//           this.snackBar.open('Error while saving data', 'Close', {
//             duration: 3000, // Duration in milliseconds
//             verticalPosition: 'bottom', // Position of the snackbar
//             horizontalPosition: 'center', // Position of the snackbar
//             panelClass: ['error-snackbar'], // Optional: Custom CSS class
//           });
//         },
//       });
//   }

//   closeDialog(): void {
//     this.dialogRef.close();
//   }


//   // onDateChange(event: any, changeValue: any) {
//   //   console.log(event.value);
//   //   const date = new Date(event.value).toLocaleString('en-CA', {
//   //     year: 'numeric',
//   //     month: '2-digit',
//   //     day: '2-digit',
//   //     hour: '2-digit',
//   //     minute: '2-digit',
//   //     second: '2-digit',
//   //     hour12: false
//   //   }).replace(/,/, ' ').replace(/:/g, ':').replace(/\//g, '-');
//   //   console.log('formattedLoadTime: ', date);
//   //   changeValue = date;
//   // }

//     // crew!: string;
//     // empl1No!: string;
//     // empl2No!: string;
//     // opEmplNo!: string;
//     // rptDate!: string;
//     // shiftCd!: string;

//     // constructor(
//     //   @Inject(MAT_DIALOG_DATA) public data: BlendData,
//     //    private dialogRef: MatDialogRef<AddBlendDialog>,
//     //    private coalShiftService: CoalShiftService,
//     //    private blendChangesComponent: BlendChangeComponent,
//     //    private snackBar: MatSnackBar,
//     //    private router: Router,
//     //    private stateService: StateService,

//     //    ) {}

       
  
//     // onDateChange(event: any) {
//     //   console.log(event);
//     //   this.rptDate = new Date(event).toLocaleString('en-CA', {
//     //     year: 'numeric',
//     //     month: '2-digit',
//     //     day: '2-digit',
//     //     hour: '2-digit',
//     //     minute: '2-digit',
//     //     second: '2-digit',
//     //     hour12: false
//     //   }).replace(/,/, ' ').replace(/:/g, ':').replace(/\//g, '-');
//     //   console.log('formattedLoadTime: ', this.rptDate);
//     // }
    

//     // onDateChange(event: any) {
//     //   if (event && event.value) {
//     //     // Assuming event.value is a Date object
//     //     const date = new Date(event.value);
        
//     //     // Check if date is valid
//     //     if (isNaN(date.getTime())) {
//     //       console.error('Invalid date format:', event);
//     //       return;
//     //     }
    
//     //     // Format the date to 'YYYY-MM-DD HH:mm:ss'
//     //     this.rptDate = date.toLocaleString('en-CA', {
//     //       year: 'numeric',
//     //       month: '2-digit',
//     //       day: '2-digit',
//     //       hour: '2-digit',
//     //       minute: '2-digit',
//     //       second: '2-digit',
//     //       hour12: false
//     //     }).replace(/,/, ' ').replace(/:/g, ':').replace(/\//g, '-');
    
//     //     console.log('Formatted report date:', this.rptDate);
//     //   } else {
//     //     console.error('Invalid date format:', event);
//     //   }
//     // }

//     // onDateChange(event: any) {
//     //   const date = new Date(event.value).toLocaleString('en-CA', {
//     //     year: 'numeric',
//     //     month: '2-digit',
//     //     day: '2-digit',
//     //     hour: '2-digit',
//     //     minute: '2-digit',
//     //     second: '2-digit',
//     //     hour12: false
//     //   }).replace(/,/, ' ').replace(/:/g, ':').replace(/\//g, '-');
//     //   console.log('formattedLoadTime: ', date);
//     //   this.newBlend.change_edt = date;
//     // }



    


//     // closeDialog(): void {
//     //   this.dialogRef.close();
//     // }
  
//     // saveDialog(): void {
//     //   console.log(this.rptDate);
//     //   this.coalShiftService.saveData(this.rptDate, this.shiftCd, this.crew, this.empl1No, this.empl2No, this.opEmplNo).subscribe({
//     //     next: (result: number) => {
//     //       if (result) {
//     //         console.log(`Data saved successfully with ID: ${result}`);
//     //         this.snackBar.open(`Data saved successfully with ID: ${result}`, 'Close', {
//     //           duration: 3000, // Duration in milliseconds
//     //           verticalPosition: 'bottom', // Position of the snackbar
//     //           horizontalPosition: 'center', // Position of the snackbar
//     //           panelClass: ['success-snackbar'] // Optional: Custom CSS class
//     //         });
//     //         this.closeDialog(); // Optionally close the dialog after saving
//     //         this.stateService.setIsView(false); // Set isView to false when "Edit" button is clicked
//     //         this.coalShiftService.setSelectedShiftRptNo(result);
//     //         this.shiftsComponent.selectedShift();
//     //         this.router.navigate(['/main']);

//     //       } else {
//     //         console.error('Failed to save data: unexpected result', result);
//     //         this.snackBar.open('Failed to save data', 'Close', {
//     //           duration: 3000, // Duration in milliseconds
//     //           verticalPosition: 'bottom', // Position of the snackbar
//     //           horizontalPosition: 'center', // Position of the snackbar
//     //           panelClass: ['error-snackbar'] // Optional: Custom CSS class
//     //         });
//     //       }
//     //     },
//     //     error: (error) => {
//     //       console.error('Error while saving data:', error);
//     //       this.snackBar.open('Error while saving data', 'Close', {
//     //         duration: 3000, // Duration in milliseconds
//     //         verticalPosition: 'bottom', // Position of the snackbar
//     //         horizontalPosition: 'center', // Position of the snackbar
//     //         panelClass: ['error-snackbar'] // Optional: Custom CSS class
//     //       });
//     //     },
//     //   });
//     // }
// }
