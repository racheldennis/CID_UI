import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-confirmation-dialog',
  templateUrl: './confirmation-dialog.component.html',
  styleUrls: ['./confirmation-dialog.component.css'],
})
export class ConfirmationDialogComponent {
  dialogType: string;

  constructor(
    public dialogRef: MatDialogRef<ConfirmationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { message: string, confirmButton: string, cancelButton: string, dialogType: string }
  ) {
    this.dialogType = data.dialogType; // Add a dialogType field in data to identify which dialog to show
  }

  onConfirm(): void {
    this.dialogRef.close(true); // User confirmed action
  }

  onCancel(): void {
    this.dialogRef.close(false); // User cancelled action
  }

  static async showCancelWarning(dialog: MatDialog): Promise<boolean> {
    const dialogRef = dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        dialogType: 'cancel', // Set the dialog type
        message: 'Click Ok to proceed to cancel. Any unsaved changes will be lost.',
        confirmButton: 'Proceed to Cancel',
        cancelButton: 'Disregard',
      },
    });
    return dialogRef.afterClosed().toPromise();
  }

  static async showDeleteWarning(dialog: MatDialog, logName: string): Promise<boolean> {
    const dialogRef = dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        dialogType: 'delete', // Set the dialog type
        message: `Do you want to proceed with deleting this ${logName} log?`,
        confirmButton: 'Yes',
        cancelButton: 'No',
      },
    });
    return dialogRef.afterClosed().toPromise();
  }

  static async showUnsavedChangesWarning(dialog: MatDialog, unsavedData: string): Promise<boolean> {
    const dialogRef = dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        dialogType: 'unsaved', // Set the dialog type
        message: `You have unsaved changes: ${unsavedData}.<br><br>Would you like to leave this page? Your changes will be discarded if you proceed.`,
        confirmButton: 'Leave Page',
        cancelButton: 'Cancel',
      },
    });
    return dialogRef.afterClosed().toPromise();
  }

  static async showIncompleteShiftLogWarning(dialog: MatDialog, shiftRptNo: string, warningComnt: string): Promise<boolean> {
    const dialogRef = dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        dialogType: 'incomplete', // Set the dialog type
        message: `Shift: ${shiftRptNo} has required fields that are missing data in the following tab(s): ${warningComnt}<br><br>Are you sure you would like to create a new Shift?<br><br>You will no longer receive warnings for missing required data for Shift: ${shiftRptNo}.`,
        confirmButton: 'Continue',
        cancelButton: 'Cancel',
      },
    });
    return dialogRef.afterClosed().toPromise();
  }
}
