import { Component, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { CoalBulkMoistService } from '../services/CPCH_API/coal-bulk-moist.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CoalBulkMoistModel, CoalsModel } from '../models/CPCH_API.model';
import moment from 'moment';
import { Subscription } from 'rxjs';
import { MatSort } from '@angular/material/sort';
import { AuthService } from '../services/CPCH_API/auth.service';
import { SaveChangesService } from '../services/save-changes.service';
import { Router } from '@angular/router';
import { BaseApiUrl } from '../base-api-url';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { CoalBlendsService } from '../services/CPCH_API/coal-blends.service';

interface HistoricalData {
  date: string;
  plant: string;
  oilFlow: string;
  waterOn: string;
  bulkDensity: string;
  moisture: string;
  coalType: string;
  user: string;
  comment: string;
  action: string,
  // [key: string]: any

}

@Component({
    selector: 'app-coal-kpis',
    templateUrl: './coal-kpis.component.html',
    styleUrls: ['./coal-kpis.component.css'],
    standalone: false
})
export class CoalKpisComponent implements OnInit, OnDestroy {
  isLoading = true;
  currentuser!: string;
  coalTypes : CoalsModel[] = [];
  coalType!: string;
  selectedDate!: string;
  selectedFilterPlants: string[] = [];
  plants: string[] = ['2', '3'];
  selectedPlant!: string;
  dateUpdater!: any; // To store the interval reference
  oilFlow!: string;
  waterOn: 'Off' | 'On' = 'Off'; // Set default or initial value
  bulkDensity!: string;
  moisture!: string;
  comment!: string;
  startDate!: string;
  endDate!: string;
  selectedFilterPlant!: string;
  pagedCoalKPILogs! : any [];
  dataSource = new MatTableDataSource<HistoricalData>();
  displayedColumns: string[] = ['date', 'plant', 'oilFlow', 'waterOn', 'bulkDensity', 'moisture', 'coalType', 'user', 'comment'];
  private subscription!: Subscription;
  operation_hide = true;
  dateError: boolean = false;
  isStartDateInvalid: boolean = false;
  isEndDateInvalid: boolean = false;


  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  pageSizeOptions = [5, 10, 50, 100, 250, 500, 1000];
  pageSize: number = 10;
  pageIndex: number = 0;
  totalItems: number = 0;

  
  constructor(
    private coalBulkMoistService: CoalBulkMoistService,
    private coalBlendsService: CoalBlendsService,
    private snackBar: MatSnackBar,
    private authService: AuthService,
    private saveChangesService: SaveChangesService,
    private router: Router,
    private _baseApiUrl: BaseApiUrl,
    private dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.comment = '';
    this.updateSelectedDate(); // Set initial date
    this.startDateUpdater(); // Start updating the date in a loop
    this.getCoalTypes();
    this.selectedFilterPlant = '0';
    this.getLastTenRecords(); // default displays last ten logs for historical data
    this.getUser();
    this.subscription = this.authService.operationHide$.subscribe({
      next: value => {
        this.operation_hide = value;
        if (!this.operation_hide){
          this.displayedColumns.push('action');
        }
      else {
        this.displayedColumns = this.displayedColumns.filter(column => column !== 'action');
      }
      },
      error: err => {
        console.error('Error occurred while subscribing to operationHide$: ', err);
      }
    });
  }
  
  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    this.snackBar.dismiss();

    // updates date Input continously
    if (this.dateUpdater) {
      clearInterval(this.dateUpdater);
    }
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort; // sorts data in table
    this.dataSource.paginator = this.paginator;
  }

  updateSelectedDate(): void {
    this.selectedDate = new Date()
      .toLocaleString('sv-SE', { timeZone: 'America/New_York' })
      .replace(' ', 'T');
  }

  // updates date input every second
  startDateUpdater(): void {
    this.dateUpdater = setInterval(() => {
      this.updateSelectedDate();
    }, 1000); // Update every second
  }

  // stops date updater used when user clicks datepicker
  stopDateUpdater(): void {
    if (this.dateUpdater) {
      clearInterval(this.dateUpdater); // Stop updating the date
      this.dateUpdater = null;
    }
  }

  restartDateUpdater(): void {
    if (!this.dateUpdater) {
      this.startDateUpdater(); // Restart the interval
    }
  }

  
// when there is an input change it is stored in the service so it keeps track when user decides to leave page
  onInputChange(unsavedData?: string): void {
    
    this.saveChangesService.setUnsavedChanges(true, unsavedData);
    // console.log('Unsavedchanges true' + unsavedData);
  }

  // makes sure that startDate is before endDate
  validateDates(unsavedData?: string) {
    console.log('validateDates startDate endDate', this.startDate, this.endDate);
    if (this.startDate && this.endDate) {
      this.dateError = this.startDate > this.endDate;
    }
    console.log('dateError', this.dateError);
    
    // if (unsavedData != undefined){
    //   this.saveChangesService.setUnsavedChanges(true, unsavedData);
    //   // console.log('Unsavedchanges true' + unsavedData);
    // }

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
        this.currentuser = userData[0].OS_User_Name.toUpperCase();
        console.log('Current user:', this.currentuser);
      },
      error => {
        console.error('Error fetching current user:', error);
      }
    );
  }

  // make sure it is one decimal place
  isValidOneDecimalPlace(value: number): boolean {
    const regex = /^([0-9]|10)(\.\d{1})?$/;
    return regex.test(value.toString());
  }

  // gets last ten logs of historical data
  getLastTenRecords(): void {
    this.isLoading = true;
    this.coalBulkMoistService.getLastTenRecords(+this.selectedFilterPlant)
      .subscribe(
        (data: CoalBulkMoistModel[]) => {
          console.log('Data received:', data);
          this.dataSource.data = data.map(record => ({
            date: record.INPUT_EDT,
            plant: record.COKE_PLANT_NO,
            oilFlow: typeof record.OIL_FLW === 'object' ? '' : record.OIL_FLW,
            waterOn: record.H2O_FLG === 'N' ? 'Off' : record.H2O_FLG === 'Y' ? 'On' : typeof record.H2O_FLG === 'object' ? '' : record.H2O_FLG,
            bulkDensity: typeof record.BULK_DENS_PCT === 'object' ? '' : record.BULK_DENS_PCT,
            moisture: typeof record.MOIST_PCT === 'object' ? '' : record.MOIST_PCT,
            coalType: typeof record.COAL_DESC === 'object' ? '' : record.COAL_DESC,
            user: typeof record.EMPL_NAME === 'object' ? '' : record.EMPL_NAME.toUpperCase(),
            comment: typeof record.COMNT === 'object' ? '' : record.COMNT,
            action: ''
          }));
          // this.updatePagedData();
          // this.dataSource.paginator = this.paginator; // Assign the paginator
          this.isLoading = false;
        },
        error => {
          this.isLoading = false;
          console.error('Error fetching data:', error);
        }
      );
      
  }

    // get all coal types
    getCoalTypes() {
      this.coalBlendsService.getCoals().subscribe({
        next: (coalTypes: CoalsModel[]) => {
          // Sort coalTypes by the last two characters of each coalType
          this.coalTypes = coalTypes.sort((a, b) => {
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
  
  // saves data for historical data
  saveData(): void {

    const getCoalCd = (coalTypeCd: string) => {
      const coal = this.coalTypes.find(ct => ct.SHORT_DESC == coalTypeCd);
      return coal ? coal.SAMP_TYPE_CD : '';
    };

    const waterOnValue = this.waterOn === 'On' ? 'Y' : 'N';
    const date = new Date().toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');
    this.selectedDate = new Date(this.selectedDate).toLocaleString('sv-SE', { timeZone: 'America/New_York' }).replace(' ', 'T');

    const newData: HistoricalData = {
      date: this.selectedDate,
      plant: this.selectedPlant,
      oilFlow: this.oilFlow,
      waterOn: this.waterOn,
      bulkDensity: this.bulkDensity,
      moisture: this.moisture,
      coalType: this.coalType,
      user: this.currentuser,
      comment: this.comment || '',
      action: ''
    };

    console.log('saveData', newData);

    this.coalBulkMoistService.saveData(this.selectedPlant, this.selectedDate, this.bulkDensity || '', this.moisture || '', this.currentuser.toUpperCase(), this.oilFlow, waterOnValue, this.coalType, this.comment)
      .subscribe(
        response => {
          if (response) {
            this.snackBar.open('Entry saved successfully!', 'Close', {
              duration: 4000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
            this.dataSource.data = [newData, ...this.dataSource.data];
            this.selectedDate = date;
            this.selectedPlant = '';
            this.oilFlow = '';
            this.waterOn = 'Off';
            this.bulkDensity = '';
            this.moisture = '';
            this.coalType = '';
            this.comment = '';
            this.selectedFilterPlant = '0';
            this.getLastTenRecords();
            this.saveChangesService.setUnsavedChanges(false);
          } else {
            console.error('Failed to save data');
            this.snackBar.open('Failed to save entry.', 'Close', {
              duration: 4000,
              verticalPosition: 'bottom',
              horizontalPosition: 'center',
            });
          }
        },
        error => {
          console.error('Error saving data:', error);
        }
      );
  }

  // gets data for historical data 
  requeryData(): void {
    this.isLoading = true;
    if (!this.dateError) {
      if (!this.endDate && !this.startDate) {
        this.getLastTenRecords();
      }
      else {
        const plantNo = this.selectedFilterPlant === 'ALL' ? 0 : +this.selectedFilterPlant;
        let params: { [param: string]: any } = { COKE_PLANT_NO: plantNo.toString() };
        this.startDate = new Date(this.startDate).toISOString();

        // gets data from startDate to endDate
        if (this.endDate) {
          this.endDate = new Date(this.endDate).toISOString();
          console.log('has endDate', params['END_EDT']);
          this.coalBulkMoistService.getDataFromStartToEnd(plantNo, this.startDate, this.endDate).subscribe(
            (data: CoalBulkMoistModel[]) => {
              this.dataSource.data = data.map(record => ({
                date: typeof record.INPUT_EDT === 'object' ? (typeof record.INPUT_EST === 'object' ? '' : record.INPUT_EST) : record.INPUT_EDT,
                plant: record.COKE_PLANT_NO,
                oilFlow: typeof record.OIL_FLW === 'object' ? '' : record.OIL_FLW,
                waterOn: record.H2O_FLG === 'N' ? 'Off' : record.H2O_FLG === 'Y' ? 'On' : typeof record.H2O_FLG === 'object' ? '' : record.H2O_FLG,
                bulkDensity: typeof record.BULK_DENS_PCT === 'object' ? '' : record.BULK_DENS_PCT,
                moisture: typeof record.MOIST_PCT === 'object' ? '' : record.MOIST_PCT,
                coalType: typeof record.COAL_DESC === 'object' ? '' : record.COAL_DESC,
                user: typeof record.EMPL_NAME === 'object' ? (typeof record.GEN_USER_CD === 'object' ? '' : record.GEN_USER_CD.toUpperCase()) : record.EMPL_NAME.toUpperCase(),
                comment: typeof record.COMNT === 'object' ? '' : record.COMNT,
                action: ''
              }));
              // this.dataSource.paginator = this.paginator; // Reassign paginator after data update
              this.isLoading = false;
            },
            error => {
              this.isLoading = false;
              console.error('Error fetching data:', error);
            }
          );
        }
        else {
          // gets data from startDate to current date
          this.coalBulkMoistService.getDataFromStart(plantNo, this.startDate).subscribe(
            (data: CoalBulkMoistModel[]) => {
              this.dataSource.data = data.map(record => ({
                date: typeof record.INPUT_EDT === 'object' ? (typeof record.INPUT_EST === 'object' ? '' : record.INPUT_EST) : record.INPUT_EDT,
                plant: record.COKE_PLANT_NO,
                oilFlow: typeof record.OIL_FLW === 'object' ? '' : record.OIL_FLW,
                waterOn: record.H2O_FLG === 'N' ? 'Off' : record.H2O_FLG === 'Y' ? 'On' : typeof record.H2O_FLG === 'object' ? '' : record.H2O_FLG,
                bulkDensity: typeof record.BULK_DENS_PCT === 'object' ? '' : record.BULK_DENS_PCT,
                moisture: typeof record.MOIST_PCT === 'object' ? '' : record.MOIST_PCT,
                coalType: typeof record.COAL_DESC === 'object' ? '' : record.COAL_DESC,
                user: typeof record.EMPL_NAME === 'object' ? (typeof record.GEN_USER_CD === 'object' ? '' : record.GEN_USER_CD.toUpperCase()) : record.EMPL_NAME.toUpperCase(),
                comment: typeof record.COMNT === 'object' ? '' : record.COMNT,
                action: ''
              }));
              // this.dataSource.paginator = this.paginator; // Reassign paginator after data update
              this.isLoading = false;
            },
            error => {
              this.isLoading = false;
              console.error('Error fetching data:', error);
            }
          );
        }
      }
  }
  else {
    this.isLoading = false;
    console.error('Start Date is later than End Date ')

  }
  }

  // editRow(userObj: any){
  //   if (userObj.isEdit = false || !userObj.isEdit){
  //     this.dataSource.data.forEach(element =>{
  //       element['isEdit'] = false;
  //     });
  //     userObj.isEdit = true;
  //   }
  //   else {
  //     userObj.isEdit = false;
  //   }

  // }
  // delete log from historical data
  async deleteRow(element: HistoricalData): Promise<void> {
    const confirmed = await ConfirmationDialogComponent.showDeleteWarning(this.dialog, 'Coal Bulk Moisture');
    // const confirmation = confirm('Do you want to proceed with deleting this Coal Bulk Moisture Log?');

    if (confirmed) {
    this.coalBulkMoistService.deleteData(+element.plant, element.date)
      .subscribe((success) => {
        if (success) {
          this.snackBar.open('Data deleted successfully', 'Close', {
            duration: 4000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom'
          });
          this.dataSource.data = this.dataSource.data.filter(data => data !== element);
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
    } else {
      console.log('Deletion canceled by the user.');
  }
  }
  

  // processComment(comment: any): string {
  //   if (typeof(comment) === 'object') {
  //     return '';
  //   }
  //   return comment;
  // }

  // redirects to coal handling page
  redirectToCPCoalHandling() {
    this.saveChangesService.getUnsavedChanges().subscribe(async ({ unsavedChanges, unsavedData }) => {
      if (unsavedChanges) {  // If there are unsaved changes
        // const confirmed = confirm(`You have unsaved changes: "${unsavedData}".\nPlease choose an option:\n- Click "OK" to save changes.\n- Click "Cancel" to disregard changes and Display KPI's.`);
        const confirmed = await ConfirmationDialogComponent.showUnsavedChangesWarning(this.dialog, unsavedData);

        if (confirmed) {
        // Reset input fields
        this.resetForm();

        // Fetch the latest data
        this.getLastTenRecords();
        
        // Navigate to the new page
        // this.router.navigate(['/coal-kpis']);
          window.open(this._baseApiUrl.BaseApi.split('coke_apis/CPCH_API/')[0] + 'CPCoalHandling/?CPNo=2/3', '_blank');
          this.saveChangesService.setUnsavedChanges(false);
  
        } 
  
      } else {
        window.open(this._baseApiUrl.BaseApi.split('coke_apis/CPCH_API/')[0] + 'CPCoalHandling/?CPNo=2/3', '_blank');
        this.saveChangesService.setUnsavedChanges(false);
  
  
      }
    });
  }

  // onPageChange(event: PageEvent) {
  //   // this.pageSize = event.pageSize;
  //   // this.pageIndex = event.pageIndex;
  //   this.updatePagedData();
  // }

  // private updatePagedData() {
  //   const startIndex = this.pageIndex * this.pageSize;
  //   const endIndex = startIndex + this.pageSize;
  //   let data = this.dataSource.data.slice(startIndex, endIndex);
  //   this.totalItems = data.length;
  
  //   // Set base pageSizeOptions and calculate the largest 100s-based option
  //   const numberOfOptions = Math.ceil(this.totalItems / 100);
  //   const baseOptions = [5, 10, 25];
  //   const calculatedOptions = Array.from({ length: numberOfOptions }, (_, i) => (i + 1) * 100);
  
  //   // Add an additional option that is greater than totalItems if needed
  //   const maxCalculatedOption = calculatedOptions[calculatedOptions.length - 1];
  //   if (maxCalculatedOption <= this.totalItems) {
  //     calculatedOptions.push(maxCalculatedOption + 100);
  //   }
  
  //   // Combine base and calculated options
  //   this.pageSizeOptions = baseOptions.concat(calculatedOptions);
  // }

  // resets data to initial values
  resetForm(): void {
    // Reset all the input fields to their default values
    this.selectedDate = '';
    this.selectedPlant = '';
    this.oilFlow = '';
    this.waterOn = 'Off';
    this.bulkDensity = '';
    this.moisture = '';
    this.comment = '';
    this.selectedFilterPlant = '0'; // Reset to default
  }

  // helper function to convert to csv
  convertToCSV(data: HistoricalData[]): string {
    const header = 'Date,Plant #,Oil Flow,Water On,Bulk Density,Moisture,Coal Name,User,Comment\n';
    const rows = data.map(row => 
      `${row.date},${row.plant},${row.oilFlow},${row.waterOn},${row.bulkDensity},${row.moisture},${row.coalType},${row.user},${row.comment}`
    ).join('\n');
    return header + rows;
  }

  // downloads csv (helper function for exportData)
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

  // exports historical data into csv file
  exportData(): void {
    if (!this.dateError) {
      try {
    const csv = this.convertToCSV(this.dataSource.data);
    this.downloadCSV(csv, 'exportedData(coalKpis).csv');
  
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
    } else {
      const errorMessage = 'Start date cannot be later than the End Date';
  
      // Log the error
      console.error(errorMessage);
  
      // Show error notification
      this.snackBar.open(errorMessage, 'Close', {
        duration: 3000, // Duration in milliseconds
      });
  }
}
  
}
