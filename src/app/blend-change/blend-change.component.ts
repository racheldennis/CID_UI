import { Component, Inject, OnInit, TemplateRef, ViewChild, ViewEncapsulation } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { Observable, Subscription, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { CoalShiftService } from '../services/CPCH_API/coal-shift.service';
import { CoalBlendsService } from '../services/CPCH_API/coal-blends.service';
import { CoalBlendsModel, CoalsModel, CoalTypesModel, EmplModel } from '../models/CPCH_API.model';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { StateService } from '../services/state.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { DatePipe } from '@angular/common';
import { AuthService } from '../services/CPCH_API/auth.service';
import { SaveChangesService } from '../services/save-changes.service';
import { FormBuilder, FormControl, NgModel } from '@angular/forms';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { CoalUsageService } from '../services/CPCH_API/coal-usage.service';
import moment from 'moment';
import * as _ from 'lodash';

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

@Component({
    selector: 'app-blend-change',
    templateUrl: './blend-change.component.html',
    styleUrls: ['./blend-change.component.css'],
    providers: [],
    standalone: false
})
export class BlendChangeComponent implements OnInit {
  adminAccess: boolean = false;
  isLoading = true;
  operation_hide = true;
  displayedColumns: string[] = ['changedOn', 'cokePlant', 'previousBlend', 'newBlend', 'comment', 'operator'];
  // dataSource = new MatTableDataSource<BlendChange>(BLEND_CHANGE_DATA);
  // dataSource: BlendChange[] = []
  dataSource = new MatTableDataSource<BlendChange>();
  blendLogs: BlendChange[] = [];
  // pagedBlendLogs: BlendChange[] = [];

  shiftRptNo : number | null = null;
  private subscription!: Subscription;
  coalTypes : CoalsModel[] = [];
  coalAllTypes : CoalsModel[] = [];
  employeeNames!: { emplNo: string, emplName: string }[];
  previousBlendIds: number[] = [];
  operator!: string;
  count! : number;

  prevCoalData : CoalTypesModel[] = [];
  coalData : CoalTypesModel[] = [];

  // coalData = [
  //   {
  //     beltCode: '1',
  //     coalDesc: 'Affinity Coal \'H\' 2024', // Selected value
  //     availableCoalDescs: ['Affinity Coal \'H\' 2024', 'Coal Option 2', 'Coal Option 3'], // Sample options
  //     coalLabCode: 'CLCINT24',
  //     isActive: true // Checkbox is checked
  //   },
  //   {
  //     beltCode: '1b',
  //     coalDesc: 'Affinity Coal \'H\' 2024',
  //     availableCoalDescs: ['Affinity Coal \'H\' 2024', 'Coal Option 2', 'Coal Option 3'],
  //     coalLabCode: 'CLCARMEN25',
  //     isActive: false // Checkbox is unchecked
  //   },
  //   {
  //     beltCode: '2',
  //     coalDesc: 'Affinity Coal \'H\' 2024',
  //     availableCoalDescs: ['Affinity Coal \'H\' 2024', 'Coal Option 2', 'Coal Option 3'],
  //     coalLabCode: 'CLCOAL22',
  //     isActive: true // Checkbox is checked
  //   },
  //   {
  //     beltCode: '2b',
  //     coalDesc: 'Affinity Coal \'H\' 2024',
  //     availableCoalDescs: ['Affinity Coal \'H\' 2024', 'Coal Option 2', 'Coal Option 3'],
  //     coalLabCode: 'CLCARMEN25',
  //     isActive: false // Checkbox is unchecked
  //   },
  //   {
  //     beltCode: '3',
  //     coalDesc: 'Affinity Coal \'H\' 2024',
  //     availableCoalDescs: ['Affinity Coal \'H\' 2024', 'Coal Option 2', 'Coal Option 3'],
  //     coalLabCode: 'CLCARMEN25',
  //     isActive: true // Checkbox is checked
  //   },
  //   {
  //     beltCode: '3b',
  //     coalDesc: 'Affinity Coal \'H\' 2024',
  //     availableCoalDescs: ['Affinity Coal \'H\' 2024', 'Coal Option 2', 'Coal Option 3'],
  //     coalLabCode: 'CLCARMEN25',
  //     isActive: false // Checkbox is unchecked
  //   },
  //   {
  //     beltCode: '4',
  //     coalDesc: 'Affinity Coal \'H\' 2024',
  //     availableCoalDescs: ['Affinity Coal \'H\' 2024', 'Coal Option 2', 'Coal Option 3'],
  //     coalLabCode: 'CLCARMEN25',
  //     isActive: true // Checkbox is checked
  //   },
  //   {
  //     beltCode: '4b',
  //     coalDesc: 'Affinity Coal \'H\' 2024',
  //     availableCoalDescs: ['Affinity Coal \'H\' 2024', 'Coal Option 2', 'Coal Option 3'],
  //     coalLabCode: 'CLCARMEN25',
  //     isActive: false // Checkbox is unchecked
  //   }
  // ]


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
    change_edt: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),

    operator: this.operator,
  };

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
    private saveChangesService: SaveChangesService,
    private coalUsageService: CoalUsageService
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
    this.adminAccess = this.authService.getAdminAccess();
    this.getBlendChanges();
    this.getCoalTypes();
    this.getAllCoalTypes();
    this.getCoalsData();
    this.getEmployeeData();
    this.getUser();

  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    this.snackBar.dismiss();
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
  }

  // checks if Blend Change log is within 16 hours, if so it will allow the operator to edit the entry
  isWithin16Hours(blendDate: string): boolean {
    const currentDate = new Date();
    const blendDateObj = new Date(blendDate);

    // Calculate the difference in milliseconds
    const differenceInMilliseconds = Math.abs(currentDate.getTime() - blendDateObj.getTime());
    const differenceInHours = differenceInMilliseconds / (1000 * 60 * 60); // Convert milliseconds to hours
    
    return differenceInHours <= 16;
  }

// when there is an input change it is stored in the service so it keeps track when user decides to leave page
  onInputChange(unsavedData?: string): void {
  
    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    // console.log('Unsavedchanges true' + unsavedData);
  }

    // when coal type changes it keeps track of changes and stores the new coal type id
  onCoalTypeChange(element: any, unsavedData?: string) {
    const selectedCoalType = this.coalTypes.find(type => type.SHORT_DESC == element.coal.SHORT_DESC);
    if (selectedCoalType) {
      element.coal.SAMP_TYPE_CD = selectedCoalType.SAMP_TYPE_CD;
      console.log('onCoalTypeChange', element.coal.SHORT_DESC, selectedCoalType.SAMP_TYPE_CD);
    }
    
      this.saveChangesService.setUnsavedChanges(true, unsavedData);
      console.log('Unsavedchanges true' + unsavedData);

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

  // get current user's username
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

  // make sure that percentages of all coals for the blend equal to 100%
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
  
    return true; // Validation passed
  }


// gets all employee perm number and names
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

  // This method checks if a given string value exists as a SHORT_DESC
// within the provided coalTypesList.
public isValueNotInCoalTypes(valueToCheck: string | null | undefined, coalTypesList: any[]): boolean {
  // Return false if valueToCheck is null/undefined or if coalTypesList is null/undefined/empty
  if (!valueToCheck || !coalTypesList || coalTypesList.length === 0) {
    return false;
  }

  // Check if at least one item in coalTypesList matches the valueToCheck by SHORT_DESC
  const isFound = coalTypesList.some(coal => coal.SHORT_DESC === valueToCheck);

  // Return true if the value is NOT found, which means we need the separate option
  return !isFound;
}

  // get current coal types
  getCoalTypes() {
    this.coalBlendsService.getCoals().subscribe({
      next: (coalNames: CoalsModel[]) => {
        // Sort coalNames by the last two characters of each coalName
        this.coalTypes = coalNames.sort((a, b) => {
          const aLastTwo = a.SHORT_DESC.slice(-2).toLowerCase(); // Extract last two characters
          const bLastTwo = b.SHORT_DESC.slice(-2).toLowerCase();
          return bLastTwo.localeCompare(aLastTwo); // Compare alphabetically
        });
  
        console.log('Sorted Coal Types:', this.coalTypes);
      },
      error: (err) => {
        console.error('Error fetching coal names:', err);
      }
    });
  }

    // get current coal types
    getAllCoalTypes() {
      this.coalBlendsService.getAllCoals().subscribe({
        next: (coalNames: CoalsModel[]) => {
          // Sort coalNames by the last two characters of each coalName
          // this.coalAllTypes = coalNames.sort((a, b) => {
          //   const aLastTwo = a.SHORT_DESC.slice(-2).toLowerCase(); // Extract last two characters
          //   const bLastTwo = b.SHORT_DESC.slice(-2).toLowerCase();
          //   return bLastTwo.localeCompare(aLastTwo); // Compare alphabetically
          // });

          coalNames.sort((a, b) =>
            a.SHORT_DESC.localeCompare(b.SHORT_DESC)
          );
  
          this.coalAllTypes = coalNames;
    
          console.log('Sorted All Coal Types:', this.coalAllTypes);
        },
        error: (err) => {
          console.error('Error fetching All coal names:', err);
        }
      });
    }
    

    onCoalDescSelected(rowData: any, newValue: string | null): void {
      // Find the coal type object from the full list that matches the selected SHORT_DESC value
      const selectedCoalType = this.coalAllTypes.find(
        coal => coal.SHORT_DESC === newValue
      );
    
      // Update the SAMP_TYPE_CD property on the current rowData object
      // Use null or an empty string if the selected value doesn't match anything (shouldn't happen if options come from the list)
      if (rowData) {
        rowData.SAMP_TYPE_CD = selectedCoalType ? selectedCoalType.SAMP_TYPE_CD : null; // Or '';
      }

      this.onInputChange();
    
      // If you had other logic in your original (selectionChange)="onInputChange(...)",
      // call it here after updating rowData.
      // Example: this.onInputChange(/* appropriate arguments */);
    }

    resetFields(){
      console.log('resetFields', this.coalData, this.prevCoalData);
      this.coalData = _.cloneDeep(this.prevCoalData);
    }

      // save all scraper logs (entire table) according to new changes
    saveCoalsData() {
    // if (this.shiftRptNo !== null) {
      // const updateScraprLog = this.convertScraprLogToModel(this.scraprLog, this.shiftRptNo);
      // console.log(updateScraprLog);
      this.coalBlendsService.updateAllCoalsData(this.coalData
      ).subscribe(
        response => {
          if (response) {
            this.snackBar.open('Coal Data updated successfully!', 'Close', { duration: 3000 });
            this.getCoalsData();
            this.getCoalTypes();
            this.saveChangesService.setUnsavedChanges(false);
            console.log('Unsavedchanges false')
          } else {
            console.error('Failed to save data');
            this.snackBar.open('Failed to update Coal Data!', 'Close', { duration: 3000 });
          }
        },
        error => {
          // if (element.bin === undefined || element.coalFlw === undefined || element.comment == ""){
          //   console.error('All values must be filled');
          //   this.snackBar.open('Error updating log! : All values must be filled', 'Close', { duration: 3000 });
          // }
          // else{
            console.error('Error saving data:', error);
            this.snackBar.open('Error updating Coal Data!', 'Close', { duration: 3000 });
          // }

        }
      );
    // }
    console.log('Saving Coal Types:', this.coalTypes);
  }

  // updates blend change log 
  // saveCoalTypes() {

  //   for (prevCoalType, coalType in this.prevCoalData, this.coalData)
  //     if (prevCoalType != coalType){
  //       this.coalBlendsService.updateCoalsData(
  //         prevCoalType.COAL_TYPE_CD,
  //         element.COAL_TYPE_CD,
  //         element.SAMP_TYPE_CD,
  //         element.SHORT_DESC,
  //         element.LONG_DESC,
  //         element.ACTV_FLG).subscribe(
  //       response => {
  //         if (response) {
  //           // this.dataSource.data = [element, ...this.dataSource.data];
  //           this.getBlendChanges();
  //           this.saveChangesService.setUnsavedChanges(false);
  //           this.snackBar.open('Coal Types saved successfully!', 'Close', {
  //             duration: 4000,
  //             verticalPosition: 'bottom',
  //             horizontalPosition: 'center',
  //           });
  //         } else {
  //           console.error('Failed to save data');
  //           this.snackBar.open('Failed to save log.', 'Close', {
  //             duration: 4000,
  //             verticalPosition: 'bottom',
  //             horizontalPosition: 'center',
  //           });
  //         }
  //       },
  //       error => {
  //         console.error('Error saving data:', error);
  //         this.snackBar.open('Error occurred while saving log.', 'Close', {
  //           duration: 4000,
  //           verticalPosition: 'bottom',
  //           horizontalPosition: 'center',
  //         });
  //       }}}
  //     );
  //   // Implement logic to save the log
  //   console.log('Saving log:', element);
  //       setTimeout(() => {
  //         this.getBlendChanges();
  //       }, 1000); 
      
  // }

  getCoalsData() {
    this.coalBlendsService.getCoalsData().subscribe({
      next: (coalsData: CoalTypesModel[]) => {
        // Sort coalNames by COAL_TYPE_CD
        coalsData.sort((a, b) =>
          a.COAL_TYPE_CD.localeCompare(b.COAL_TYPE_CD)
        );

        this.coalData = coalsData;
        this.prevCoalData = _.cloneDeep(this.coalData);
  
        console.log('Sorted Coal Data:', this.coalData);
      },
      error: (err) => {
        console.error('Error fetching coal Data:', err);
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

  // updates blend change log 
  saveLog(element: BlendChange) {
    const getCoalCd = (coalNameCd: string) => {
      const coal = this.coalTypes.find(ct => ct.SHORT_DESC == coalNameCd);
      return coal ? coal.SAMP_TYPE_CD : '';
    };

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
          getCoalCd(element.newBlend.coalAName),
          getCoalCd(element.newBlend.coalBName),
          getCoalCd(element.newBlend.coalCName),
          getCoalCd(element.newBlend.coalDName),
          element.comment,
          this.formatDate(element.changedOn),
          element.operator).subscribe(
        response => {
          if (response) {
            // this.dataSource.data = [element, ...this.dataSource.data];
            this.getBlendChanges();
            this.saveChangesService.setUnsavedChanges(false);
            this.snackBar.open('Log saved successfully!', 'Close', {
              duration: 4000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
          } else {
            console.error('Failed to save data');
            this.snackBar.open('Failed to save log.', 'Close', {
              duration: 4000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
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

  // gets all blend change logs
  async getBlendChanges(): Promise<void> {
    this.isLoading = true;
    console.log('Getting BlendChanges');
    this.coalBlendsService.getBlends().subscribe({
      next: async (data: CoalBlendsModel[]) => {
        console.log('Blend changes data: ', data);
  
        // Map the API response to BlendChange using asynchronous map
        const blendChanges: BlendChange[] = await Promise.all(data.map(async (item) => ({
          changedOn: item.CHANGE_EDT,
          cokePlant: item.COKE_PLANT_NO.toString(),
          previousBlend: await this.mapBlend(+item.PREVIOUS_BLEND_ID, data),
          newBlend: await this.mapBlend(+item.BLEND_ID, data),
          comment: typeof item.COMNT === 'object' ? '' : item.COMNT,
          operator: item.CHANGE_USR_CD
        })));
  
        // Sort blendChanges by changedOn in descending order
        blendChanges.sort((a, b) => b.changedOn.localeCompare(a.changedOn));
  
        // Assign sorted blendChanges to dataSource
        this.blendLogs = blendChanges;
  
        console.log('BlendLogs: ', this.blendLogs);
  
        // Push previous blend IDs
        this.blendLogs.forEach((blendLog) => {
          this.previousBlendIds.push(blendLog.previousBlend.blendId);
        });
  
        this.dataSource.data = this.blendLogs;
        // this.dataSource.paginator = this.paginator;

        
  
        console.log('Coal count: ', this.count);
        console.log('PreviousBlendIds: ', this.previousBlendIds);
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Error fetching blend changes:', error);
      },
      complete: () => {
        this.isLoading = false;
        console.log('Fetch blend changes completed');
      }
    });
    
  }
  
  

  // maps coal name and percentages to blend id
  async mapBlend(blendId: number, data: CoalBlendsModel[]): Promise<BlendData> {
    const blend = data.find(item => +item.BLEND_ID === blendId);
  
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
      coalAName: await this.getCoalName(blend.COAL_A_TYPE_CD),
      coalAPct: +blend.COAL_A_PCT,
      coalBName: await this.getCoalName(blend.COAL_B_TYPE_CD),
      coalBPct: +blend.COAL_B_PCT,
      coalCName: await this.getCoalName(blend.COAL_C_TYPE_CD),
      coalCPct: +blend.COAL_C_PCT,
      coalDName: typeof blend.COAL_D_TYPE_CD === 'object' ? '' : await this.getCoalName(blend.COAL_D_TYPE_CD),
      coalDPct: typeof +blend.COAL_D_PCT === 'object' ? 0 : +blend.COAL_D_PCT
    };
  }
  

  // when date changes it formats it correctly and keep track of changes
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

  // when coal percentage changes it keeps track of changes and also if input is valid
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

  // initial values for dialog inputs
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
      change_edt: new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),

      operator: this.operator,
    };
  }

  compareObjects(obj1: any, obj2: any): boolean{
    // return JSON.stringify(this.editTargt) === JSON.stringify(this.prevEditTargt)
    return _.isEqual(obj1, obj2)
  }

    // when user clicks cancel when adding new blend
    async onCloseCoalTypes(): Promise<void> {
      // this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
        if (!this.compareObjects(this.prevCoalData, this.coalData)) { 
        const confirmed = await ConfirmationDialogComponent.showCancelWarning(this.dialog); // warning that changes will disappear if cancel
          if (confirmed) {
            this.dialog.closeAll(); // Proceed with closing the dialog
            this.getCoalsData();
            this.saveChangesService.setUnsavedChanges(false); // set changes to false
            // this.dialogInit();
          }
        }
        else{
          this.dialog.closeAll();
          this.getCoalsData();
        }
      // });
    }

  // when user clicks cancel when adding new blend
  async onCancelClick(): Promise<void> {
    this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      if (unsavedChanges) { 
      const confirmed = await ConfirmationDialogComponent.showCancelWarning(this.dialog); // warning that changes will disappear if cancel
        if (confirmed) {
          this.dialog.closeAll(); // Proceed with closing the dialog
          this.saveChangesService.setUnsavedChanges(false); // set changes to false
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

    // opens Add new blend dialog
    openCoalTypesDialog(dialogTemplate: TemplateRef<any>): void {
      // this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      //   if (unsavedChanges) {  // If there are unsaved changes
      //     // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nPlease choose an option:\n- Click "OK" to save changes.\n- Click "Cancel" to disregard changes and Add New Blend.`);
      //     // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nWould you like to leave this page? Your changes will be discarded if you proceed.\n\nClick "OK" to leave this page and discard changes.\nClick "Cancel" to stay on this page and save your changes.`);
      //     const confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, unsavedData); // warns user that any unsaved changes will be gone if you proceed to open dialog
  
      //     if (confirmed) {
      //       // User clicked "OK" to save changes
      //       this.getBlendChanges();
      //       this.dialogInit();
            this.dialog.open(dialogTemplate);
        //     this.saveChangesService.setUnsavedChanges(false);
        //     // console.log(this.newBlend);
    
        //   } 
    
        // } else {
        //   this.dialogInit();
        //   this.dialog.open(dialogTemplate);
        //   this.saveChangesService.setUnsavedChanges(false);
        //   // console.log(this.newBlend);
    
    
      //   }
      // });
    }

  // opens Add new blend dialog
  openAddLogDialog(dialogTemplate: TemplateRef<any>): void {
    this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      if (unsavedChanges) {  // If there are unsaved changes
        // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nPlease choose an option:\n- Click "OK" to save changes.\n- Click "Cancel" to disregard changes and Add New Blend.`);
        // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nWould you like to leave this page? Your changes will be discarded if you proceed.\n\nClick "OK" to leave this page and discard changes.\nClick "Cancel" to stay on this page and save your changes.`);
        const confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, unsavedData); // warns user that any unsaved changes will be gone if you proceed to open dialog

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

// adds new log from the add new blend dialog
  addLog(): void {
    const getCoalCd = (coalNameCd: string) => {
      const coal = this.coalTypes.find(ct => ct.SHORT_DESC == coalNameCd);
      return coal ? coal.SAMP_TYPE_CD : '';
    };

    const {coal_a_pct, coal_b_pct, coal_c_pct, coal_d_pct} = this.newBlend;
    let percentValidated = false;
    if (coal_d_pct == 0 && this.newBlend.coal_d_name == null){// checks if all percentages add up to 100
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
        getCoalCd(this.newBlend.coal_a_name),
        getCoalCd(this.newBlend.coal_b_name),
        getCoalCd(this.newBlend.coal_c_name),
        getCoalCd(this.newBlend.coal_d_name),
        this.newBlend.comnt,
        new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T'),
        this.operator
      )
      .subscribe(
        {
        next: (result: boolean) => {
          if (result) {
            console.log(`Data saved successfully`);
            this.snackBar.open(`Data saved successfully. You have 16 hours from now to make changes to the new Blend.`, 'Close', {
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

  // getCoalName(coalXName: CoalsModel){
  //   this.coalUsageService.getCoalName(coalXName.COAL_CD).subscribe({
  //     next: (response: string) => {
  //       console.log('Coal name received:', response);
  //       if (response != null){
  //         coalXName.SHORT_DESC = response;
  //       }
  //       else {
  //         console.error(`Value is null for coal name for coalCd: ${coalXName.COAL_CD}.`);
  //       }
  //     },
  //     error: (error: any) => {
  //       console.error(`Error fetching coal name for coalCd: ${coalXName.COAL_CD}`, error);
  //       this.snackBar.open(`Failed to fetch coal name for coalCd: ${coalXName.COAL_CD}. Try again later.`, 'Close', { duration: 3000 }); // Optional

  //     }
  //   });
  // }

  getCoalName(coalXNameCd: string): Promise<string> {
    return new Promise((resolve, reject) => {
      this.coalUsageService.getCoalName(coalXNameCd).subscribe({
        next: (response: string) => {
          if (response != null) {
            resolve(response);
          } else {
            console.error(`Value is null for coal name for coalCd: ${coalXNameCd}.`);
            resolve(''); // Return an empty string in case of null
          }
        },
        error: (error: any) => {
          console.error(`Error fetching coal name for coalCd: ${coalXNameCd}`, error);
          this.snackBar.open(`Failed to fetch coal name for coalCd: ${coalXNameCd}. Try again later.`, 'Close', { duration: 3000 });
          resolve(''); // Return an empty string in case of an error
        }
      });
    });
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

  // converts blend changes data to csv (excel), helper function for exportData
  convertToCSV(data: BlendChange[]): string {
    // Create the header: Date, Plant, Previous Blend, New Blend, Comment, Operator, followed by each coal type
    const coalHeaders = this.coalTypes.map(coalType => coalType.SHORT_DESC).join(',');
  
    // Build the header row with coal names as columns and other columns like Date, Plant, etc.
    const header = `Date,Plant,Previous Blend,New Blend,Comment,Operator,${coalHeaders}\n`;
  
    // Map the rows to include the coal percentages for each blend
    const rows = data.map(row => {
      const previousBlendString = this.formatBlendData(row.previousBlend);
      const newBlendString = this.formatBlendData(row.newBlend);
  
      // Collect the coal percentages for each coal type in newBlend
      const coalPercentages = this.coalTypes.map(coalType => {
        return this.getCoalPercentage(row.newBlend, coalType.SHORT_DESC);
      }).join(',');
  
      return `${row.changedOn},${row.cokePlant},"${previousBlendString}","${newBlendString}",${row.comment},${row.operator},${coalPercentages}`;
    }).join('\n');
  
    return header + rows;
  }
  
  // helper function to converttocsv
  formatBlendData(blend: BlendData): string {
    let blendDataString = `Coal A: ${blend.coalAName} ${blend.coalAPct}%\nCoal B: ${blend.coalBName} ${blend.coalBPct}%\nCoal C: ${blend.coalCName} ${blend.coalCPct}%`;
  
    // Only add Coal D if coalDName is not '[object Object]'
    if (blend.coalDName !== '') {
      blendDataString += `\nCoal D: ${blend.coalDName} ${blend.coalDPct}%`;
    }
    
    return blendDataString;
  }
  
  // helper function to download csv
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
  
  // exports csv to user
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
}