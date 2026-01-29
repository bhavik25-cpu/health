# Bug Report: BUG-001

## Bug Title
Doctor Dashboard Not Showing Newly Booked Patient Appointments

---

## Summary
When a patient books a new appointment with a doctor, the appointment does not appear on the doctor's dashboard or appointments page until the server is restarted. This affects the doctor's ability to see and manage patient appointments in real-time.

---

## Description
The doctor dashboard and appointments page fail to display appointments booked by patients during the same server session. The issue is related to how appointments are filtered when querying for a specific doctor's appointments. The in-memory storage was not persisting data properly, and ID comparison was failing due to type mismatches.

---

## Environment

| Property | Value |
|----------|-------|
| **Browser** | Chrome 120 / Firefox 121 / Edge 120 |
| **Operating System** | Windows 11 |
| **Node.js Version** | 18.x |
| **User Role** | Doctor |
| **Database** | In-memory storage |
| **Server** | Development (nodemon) |

---

## Steps to Reproduce

1. Start the application with `npm run dev`
2. Open browser and navigate to `http://localhost:5173`
3. Log in as patient:
   - Email: `patient@example.com`
   - Password: `password123`
4. Navigate to "Appointments" page
5. Click "Book New Appointment"
6. Select "Dr. Sarah Smith" as doctor
7. Select a future date and time
8. Enter a reason (at least 10 characters)
9. Click "Book Appointment"
10. Verify success message appears
11. Log out
12. Log in as doctor:
    - Email: `doctor@example.com`
    - Password: `password123`
13. Navigate to Dashboard
14. Check "Upcoming Appointments" section

---

## Expected Behavior

- The newly booked appointment should appear in the doctor's "Upcoming Appointments" section
- The appointment count should increase by 1
- Patient name, date, time, and reason should be displayed
- The appointment should also appear on the Appointments page

---

## Actual Behavior

- The new appointment does NOT appear in the doctor's dashboard
- Only sample/pre-existing appointments are shown
- The appointment count remains unchanged
- The Appointments page also does not show the new booking

---

## Root Cause Analysis

### Issue 1: Server Restart Clears Data
- **Problem:** nodemon restarts the server when files change, clearing in-memory data
- **Location:** `server/storage/inMemoryStore.js`
- **Fix:** Implemented file-based persistence (`.data.json`)

### Issue 2: ID Type Mismatch
- **Problem:** Doctor IDs stored as strings but compared with strict equality
- **Location:** `server/storage/inMemoryStore.js` - `appointmentStore.find()`
- **Fix:** Added `normalizeId()` function for consistent string comparison

### Issue 3: Query Filtering
- **Problem:** Query filter for doctor appointments not matching stored IDs
- **Location:** `server/controllers/appointmentController.js`
- **Fix:** Ensure IDs are normalized before comparison

---

## Visual Evidence

### Before Fix:
```
Doctor Dashboard:
- Total Appointments: 1 (only sample data)
- Upcoming Appointments: [Only sample appointment]
```

### After Fix:
```
Doctor Dashboard:
- Total Appointments: 2 (includes new booking)
- Upcoming Appointments: [Sample + New appointment]
```

---

## Severity Assessment

| Metric | Rating |
|--------|--------|
| **Severity** | High |
| **Priority** | P1 |
| **Impact** | Doctors cannot see patient appointments |
| **Users Affected** | All doctors |
| **Workaround** | Restart server (loses all data) |

---

## Resolution

### Files Modified:

1. **`server/storage/inMemoryStore.js`**
   - Added file persistence with `saveDataToFile()` and `loadDataFromFile()`
   - Added `normalizeId()` helper for consistent ID comparison
   - Updated all `find()` methods to use normalized ID comparison

2. **`server/nodemon.json`**
   - Created to ignore `.data.json` file changes

3. **`server/controllers/appointmentController.js`**
   - Ensured proper ID handling in create and query operations

### Verification Steps:

1. Delete existing data file: `server/storage/.data.json`
2. Restart server
3. Book appointment as patient
4. Log in as doctor
5. Verify appointment appears in dashboard

---

## Related Issues

- None

---

## Additional Notes

- This issue only affects in-memory storage mode
- MongoDB mode should work correctly as IDs are handled by Mongoose
- Consider adding automated tests for this scenario

---

## Status

| Status | Date | Author |
|--------|------|--------|
| **Open** | 2024-01-15 | QA Team |
| **Fixed** | 2024-01-15 | Development |
| **Verified** | Pending | QA Team |

---

## Test Cases to Add

1. TC-APT-001: New appointment visible to doctor immediately
2. TC-APT-002: Appointment persists after server restart
3. TC-APT-003: Doctor can update appointment status
4. TC-APT-004: Multiple doctors see only their appointments
