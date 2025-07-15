// component to handle all dialog popups for warnings
import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';

interface ConfirmationDialogData {
  dialogType: string;
  message: string;
  confirmButton: string;
  cancelButton: string;
  shiftRptNo?: string; // Make shiftRptNo optional
  warningComnt?: string; 
  remainingMessage?: string;
}

@Component({
    selector: 'app-confirmation-dialog',
    templateUrl: './confirmation-dialog.component.html',
    styleUrls: ['./confirmation-dialog.component.css'],
    standalone: false
})
export class ConfirmationDialogComponent {
  dialogType: string;

  constructor(
    public dialogRef: MatDialogRef<ConfirmationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationDialogData 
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

  static async showIncompleteShiftLogWarning(dialog: MatDialog, shiftRptNo: string, warningComnt?: string): Promise<boolean> {
  // static async showIncompleteShiftLogWarning(dialog: MatDialog, shiftRptNo: string, shiftRptCd: string, warningComnt: string): Promise<boolean> {
  //   //  Build the base message
  // let message = `Shift: ${shiftRptNo} has required fields that are missing data in the following tab(s): ${warningComnt}<br><br>Are you sure you would like to create a new Shift?`;

  // // Append additional warning only if shiftRptCd === 'D'
  // if (shiftRptCd === 'D') {
  //   message += `<br><br>You will no longer receive warnings for missing required data for Shift: ${shiftRptNo}.`;
  // }
  // else if (shiftRptCd === 'N') {
  //   message += `<br><br>You will continue to receive warnings for missing required data for Shift: ${shiftRptNo} however will not recieve warnings for the new Shift`;
  // }

  // Split warningComnt into an array of sentences

  let warningList: string[] = [];

  if (warningComnt)
  {
     warningList = warningComnt
    .split('.')  // Split the string by periods
    .map((sentence) => sentence.trim())  // Trim leading and trailing spaces
    .filter((sentence) => sentence)  // Remove empty sentences
    .map((sentence) => sentence.replace(/^\s*,/, ''))  // Remove commas at the beginning of each sentence
    .map((sentence) => sentence.replace(/^\s+/, ''));  // Remove any extra spaces at the beginning of the sentence
  
  
  // Format the warningComnt string
  const formattedWarnings = warningComnt
  .split(/(?<!\bTo)\s*:\s*/) // Split sections based on `:` while keeping "To" intact
  .map((section, index, sections) => {
    if (index === 0 || sections[index - 1].trim().endsWith(':')) {
      // Add the category header back for sections
      return `${sections[index - 1]?.trim() || ''}:\n\n${section.trim()}`;
    }
  
    // Within each section, process items split by commas or `->`
    return section
      .split(',')
      .map((item) => {
        // Ensure each "->" starts on a new line
        if (item.includes('->')) {
          return item.replace(/->/g, ' -> ');
        }
        return item.trim();
      })
      .join(', ')
      .replace(/,\s*$/, ''); // Remove trailing commas
  })
  .join('\n\n'); // Add double newlines between sections
  
  }

    const dialogRef = dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        dialogType: 'incomplete', // Set the dialog type
        shiftRptNo: shiftRptNo, 
        warningComnt: warningComnt ? warningList : null,
        message : `You cannot create a new Shift until the following required data is saved for Shift: ${shiftRptNo}.`,
        // message: `Shift: ${shiftRptNo} has required fields that are missing data in the following tab(s): ${warningComnt}<br><br>You cannot create a new Shift until the following required data is saved for Shift: ${shiftRptNo}.`,
        // message: `Shift: ${shiftRptNo} has required fields that are missing data in the following tab(s): ${warningComnt}<br><br>Are you sure you would like to create a new Shift?<br><br>You will no longer receive warnings for missing required data for Shift: ${shiftRptNo}.`,
        // confirmButton: 'Continue',
        cancelButton: 'Close',
      },
    });
    return dialogRef.afterClosed().toPromise();
  }

  static async enableWarnings(dialog: MatDialog, nShiftRptNo: string, dShiftRptNo: string, warningComnt: string): Promise<boolean> {
    const dialogRef = dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        dialogType: 'enableWarn', // Set the dialog type
        message: `The most recent Shift is: ${nShiftRptNo} which is an incomplete shift but you currently have warnings enabled for Shift: ${dShiftRptNo}.
        Would you like to enable warnings for Shift: ${nShiftRptNo}.<br><br>You will no longer receive warnings for missing required data for Shift: ${dShiftRptNo}.`,
        cancelButton: 'Cancel',
      },
    });
    return dialogRef.afterClosed().toPromise();
  }

  static async showCompleteShiftLogWarning(dialog: MatDialog, shiftRptNo: string): Promise<boolean> {
    let message = 'Are you sure you would like to create a new Shift?.';
    let remainingMessage = `You will no longer have access to edit `; 
  
    // let remainingMessage = message; 
  
    // if (warningComnt && warningComnt.trim() !== '') {
    //   message = `${warningComnt}` + message;
    //   remainingMessage = message.substring(message.indexOf('<br><br>')); 
    // }
  
    const dialogRef = dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        dialogType: 'complete', 
        shiftRptNo: shiftRptNo, 
        // warningComnt: warningComnt,
        message: message,
        remainingMessage: remainingMessage, 
        confirmButton: 'Continue',
        cancelButton: 'Cancel',
      },
    });
  
    return dialogRef.afterClosed().toPromise();
  }

}
