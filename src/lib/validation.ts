import { ValidationError, ExtractionRecord } from './storage';

const VALID_SHIFTS = ['A', 'B', 'C', 'Night', 'Morning', 'Evening', 'Day'];
const MACHINE_CODE_REGEX = /^[A-Z]{1,6}[-]?\d{2,6}$/i;
// Accept WO-12345, WO12345, WRK-221, etc.
const WORK_ORDER_REGEX = /^[A-Z0-9]{1,6}[-]?[A-Z0-9]{1,12}$/i;
const TIME_REGEX = /^(\d{1,2}):(\d{2})$|^\d+(\.\d+)?$/;

export function validateRecord(
  record: ExtractionRecord,
  allRecords: ExtractionRecord[]
): ValidationError[] {
  const errors: ValidationError[] = [];
  const f = record.fields;

  // 1. Required field checks — quantity=0 only counts as missing if it's truly empty
  const required: Array<keyof typeof f> = ['date', 'shift', 'employeeNumber', 'workOrderNumber', 'quantityProduced'];
  required.forEach(field => {
    const val = f[field]?.value;
    const isEmpty = val === undefined || val === null || String(val).trim() === '';
    // For quantity: 0 is only invalid if the field was never populated (not if user entered 0)
    const isZeroQty = field === 'quantityProduced' && Number(val) === 0 && !f[field]?.manuallyEdited;
    if (isEmpty || isZeroQty) {
      errors.push({
        field,
        message: `${fieldLabel(field)} is required`,
        severity: 'error',
      });
    }
  });

  // 2. Valid shift check
  const shiftVal = String(f.shift?.value || '').trim();
  if (shiftVal && !VALID_SHIFTS.some(s => s.toLowerCase() === shiftVal.toLowerCase())) {
    errors.push({
      field: 'shift',
      message: `Invalid shift "${shiftVal}". Must be one of: ${VALID_SHIFTS.join(', ')}`,
      severity: 'error',
    });
  }

  // 3. Machine code format
  const machineVal = String(f.machineNumber?.value || '').trim();
  if (machineVal && !MACHINE_CODE_REGEX.test(machineVal)) {
    errors.push({
      field: 'machineNumber',
      message: `Machine number "${machineVal}" format looks unusual (expected e.g. MC-001, LATHE-12)`,
      severity: 'warning',
    });
  }

  // 4. Work order format
  const woVal = String(f.workOrderNumber?.value || '').trim();
  if (woVal && !WORK_ORDER_REGEX.test(woVal)) {
    errors.push({
      field: 'workOrderNumber',
      message: `Work order "${woVal}" contains invalid characters`,
      severity: 'warning',
    });
  }

  // 5. Quantity range
  const qty = Number(f.quantityProduced?.value);
  if (f.quantityProduced?.value !== '' && !isNaN(qty)) {
    if (qty < 0) {
      errors.push({ field: 'quantityProduced', message: 'Quantity cannot be negative', severity: 'error' });
    } else if (qty === 0 && f.quantityProduced?.manuallyEdited) {
      // Only warn about zero if user explicitly entered it
      errors.push({ field: 'quantityProduced', message: 'Quantity produced is zero — confirm this is correct', severity: 'warning' });
    } else if (qty > 100000) {
      errors.push({ field: 'quantityProduced', message: `Quantity ${qty} seems unusually high`, severity: 'warning' });
    }
  }

  // 6. Time taken format
  const timeVal = String(f.timeTaken?.value || '').trim();
  if (timeVal && !TIME_REGEX.test(timeVal)) {
    errors.push({
      field: 'timeTaken',
      message: `Time format "${timeVal}" is unrecognized (use HH:MM or decimal hours)`,
      severity: 'warning',
    });
  }

  // 7. Date sanity check
  const dateVal = String(f.date?.value || '').trim();
  if (dateVal) {
    const parsed = new Date(dateVal);
    if (isNaN(parsed.getTime())) {
      errors.push({ field: 'date', message: `Date "${dateVal}" could not be parsed`, severity: 'error' });
    } else {
      const now = new Date();
      const oneYearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      if (parsed > now) {
        errors.push({ field: 'date', message: 'Date is in the future', severity: 'error' });
      } else if (parsed < oneYearAgo) {
        errors.push({ field: 'date', message: 'Date is more than 1 year old — verify correctness', severity: 'warning' });
      }
    }
  }

  // 8. Duplicate work order check
  if (woVal) {
    const duplicate = allRecords.find(r =>
      r.id !== record.id &&
      String(r.fields.workOrderNumber?.value || '').trim().toLowerCase() === woVal.toLowerCase() &&
      String(r.fields.date?.value || '') === String(f.date?.value || '') &&
      String(r.fields.shift?.value || '').toLowerCase() === shiftVal.toLowerCase()
    );
    if (duplicate) {
      errors.push({
        field: 'workOrderNumber',
        message: `Work order "${woVal}" already exists for the same date & shift (ID: ${duplicate.id.substring(0, 8)}...)`,
        severity: 'error',
      });
    }
  }

  // 9. Low confidence flags
  Object.entries(f).forEach(([field, data]) => {
    if (data && typeof data === 'object' && 'confidence' in data) {
      if ((data as { confidence: number }).confidence < 0.6 && String((data as { value: unknown }).value || '').trim()) {
        const alreadyHasError = errors.some(e => e.field === field);
        if (!alreadyHasError) {
          errors.push({
            field,
            message: `Low confidence (${Math.round((data as { confidence: number }).confidence * 100)}%) — please verify this field`,
            severity: 'warning',
          });
        }
      }
    }
  });

  return errors;
}

function fieldLabel(field: string): string {
  const labels: Record<string, string> = {
    date: 'Date',
    shift: 'Shift',
    employeeNumber: 'Employee Number',
    operationCode: 'Operation Code',
    machineNumber: 'Machine Number',
    workOrderNumber: 'Work Order Number',
    quantityProduced: 'Quantity Produced',
    timeTaken: 'Time Taken',
    supervisorName: 'Supervisor Name',
    remarks: 'Remarks',
  };
  return labels[field] || field;
}

export function getValidationSummary(errors: ValidationError[]) {
  return {
    hasErrors: errors.some(e => e.severity === 'error'),
    hasWarnings: errors.some(e => e.severity === 'warning'),
    errorCount: errors.filter(e => e.severity === 'error').length,
    warningCount: errors.filter(e => e.severity === 'warning').length,
  };
}
