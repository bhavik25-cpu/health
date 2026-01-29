# Login Feature - Test Cases

## Overview
This document contains comprehensive test cases for the login functionality of the Healthcare AI application.

**Feature:** User Authentication - Login
**Module:** Authentication
**Created:** 2024-01-15
**Last Updated:** 2024-01-15

---

## Test Case TC-LOGIN-001: Valid User Login

**Priority:** P1 (Critical)
**Test Type:** Positive

### Description
Verify that a registered user can successfully log in with valid credentials.

### Preconditions
- User exists in the system with email `patient@example.com`
- User account is active

### Test Data
- Email: `patient@example.com`
- Password: `password123`

### Test Steps
1. Navigate to `/login`
2. Enter email: `patient@example.com`
3. Enter password: `password123`
4. Click "Login" button

### Expected Result
- User is redirected to their role-specific dashboard
- JWT token is stored in localStorage
- User information is displayed in the header
- No error messages are shown

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-002: Invalid Email Format

**Priority:** P2 (High)
**Test Type:** Negative

### Description
Verify that the system properly validates email format.

### Preconditions
- Login page is accessible

### Test Data
- Email: `invalid-email`
- Password: `password123`

### Test Steps
1. Navigate to `/login`
2. Enter email: `invalid-email`
3. Enter password: `password123`
4. Click "Login" button

### Expected Result
- Error message displayed: "Please enter a valid email address"
- User remains on login page
- No API call is made

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-003: Invalid Password

**Priority:** P1 (Critical)
**Test Type:** Negative

### Description
Verify that login fails with incorrect password.

### Preconditions
- User exists with email `patient@example.com`

### Test Data
- Email: `patient@example.com`
- Password: `wrongpassword`

### Test Steps
1. Navigate to `/login`
2. Enter email: `patient@example.com`
3. Enter password: `wrongpassword`
4. Click "Login" button

### Expected Result
- Error message displayed: "Invalid credentials"
- User remains on login page
- Password field is cleared
- No sensitive information is revealed

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-004: Non-Existent User

**Priority:** P2 (High)
**Test Type:** Negative

### Description
Verify that login fails for non-existent user.

### Preconditions
- User with email `nonexistent@example.com` does not exist

### Test Data
- Email: `nonexistent@example.com`
- Password: `password123`

### Test Steps
1. Navigate to `/login`
2. Enter email: `nonexistent@example.com`
3. Enter password: `password123`
4. Click "Login" button

### Expected Result
- Error message displayed: "Invalid credentials"
- Same error message as wrong password (security)
- User remains on login page

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-005: Empty Email Field

**Priority:** P2 (High)
**Test Type:** Negative

### Description
Verify validation when email field is empty.

### Preconditions
- Login page is accessible

### Test Data
- Email: (empty)
- Password: `password123`

### Test Steps
1. Navigate to `/login`
2. Leave email field empty
3. Enter password: `password123`
4. Click "Login" button

### Expected Result
- Error message displayed: "Email is required"
- Email input field shows error state (red border)
- Form is not submitted

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-006: Empty Password Field

**Priority:** P2 (High)
**Test Type:** Negative

### Description
Verify validation when password field is empty.

### Preconditions
- Login page is accessible

### Test Data
- Email: `patient@example.com`
- Password: (empty)

### Test Steps
1. Navigate to `/login`
2. Enter email: `patient@example.com`
3. Leave password field empty
4. Click "Login" button

### Expected Result
- Error message displayed: "Password is required"
- Password input field shows error state (red border)
- Form is not submitted

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-007: Both Fields Empty

**Priority:** P2 (High)
**Test Type:** Negative

### Description
Verify validation when both fields are empty.

### Preconditions
- Login page is accessible

### Test Data
- Email: (empty)
- Password: (empty)

### Test Steps
1. Navigate to `/login`
2. Leave both fields empty
3. Click "Login" button

### Expected Result
- Error messages displayed for both fields
- Both input fields show error state
- Form is not submitted

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-008: Case-Insensitive Email

**Priority:** P3 (Medium)
**Test Type:** Positive

### Description
Verify that email comparison is case-insensitive.

### Preconditions
- User exists with email `patient@example.com`

### Test Data
- Email: `PATIENT@EXAMPLE.COM`
- Password: `password123`

### Test Steps
1. Navigate to `/login`
2. Enter email: `PATIENT@EXAMPLE.COM` (uppercase)
3. Enter password: `password123`
4. Click "Login" button

### Expected Result
- User successfully logs in
- Redirected to dashboard
- Email case does not affect authentication

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-009: Deactivated Account

**Priority:** P1 (Critical)
**Test Type:** Negative

### Description
Verify that deactivated accounts cannot log in.

### Preconditions
- User exists but `isActive` is set to `false`

### Test Data
- Email: `deactivated@example.com`
- Password: `password123`

### Test Steps
1. Navigate to `/login`
2. Enter email: `deactivated@example.com`
3. Enter password: `password123`
4. Click "Login" button

### Expected Result
- Error message displayed: "Account is deactivated"
- User cannot access the application
- No token is issued

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-010: Password with Special Characters

**Priority:** P3 (Medium)
**Test Type:** Positive

### Description
Verify login works with passwords containing special characters.

### Preconditions
- User exists with password containing special characters

### Test Data
- Email: `special@example.com`
- Password: `P@ssw0rd!#$%`

### Test Steps
1. Navigate to `/login`
2. Enter email: `special@example.com`
3. Enter password: `P@ssw0rd!#$%`
4. Click "Login" button

### Expected Result
- User successfully logs in
- Special characters handled correctly

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-011: Network Error Handling

**Priority:** P2 (High)
**Test Type:** Negative

### Description
Verify graceful handling of network errors during login.

### Preconditions
- Server is unreachable or network is disconnected

### Test Data
- Email: `patient@example.com`
- Password: `password123`

### Test Steps
1. Disconnect network or stop server
2. Navigate to `/login`
3. Enter valid credentials
4. Click "Login" button

### Expected Result
- Appropriate error message: "Network error. Please try again."
- Loading state ends
- User can retry

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-012: SQL Injection Attempt

**Priority:** P1 (Critical)
**Test Type:** Security

### Description
Verify system is protected against SQL injection.

### Preconditions
- Login page is accessible

### Test Data
- Email: `' OR '1'='1`
- Password: `' OR '1'='1`

### Test Steps
1. Navigate to `/login`
2. Enter email: `' OR '1'='1`
3. Enter password: `' OR '1'='1`
4. Click "Login" button

### Expected Result
- Login fails with "Invalid credentials"
- No unauthorized access
- Input is properly sanitized

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-013: XSS Prevention

**Priority:** P1 (Critical)
**Test Type:** Security

### Description
Verify system prevents XSS attacks in login fields.

### Preconditions
- Login page is accessible

### Test Data
- Email: `<script>alert('xss')</script>@test.com`
- Password: `password123`

### Test Steps
1. Navigate to `/login`
2. Enter email with script tag
3. Enter password
4. Observe page behavior

### Expected Result
- Script is not executed
- Input is properly escaped
- Error message shows sanitized input

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-014: Remember Me / Session Persistence

**Priority:** P3 (Medium)
**Test Type:** Positive

### Description
Verify user session persists across browser refresh.

### Preconditions
- User successfully logged in

### Test Data
- Valid user credentials

### Test Steps
1. Log in successfully
2. Refresh the browser page
3. Observe user state

### Expected Result
- User remains logged in after refresh
- Token is preserved in storage
- User can continue using application

### Status: [ ] Pass / [ ] Fail

---

## Test Case TC-LOGIN-015: Login Button Loading State

**Priority:** P4 (Low)
**Test Type:** UI/UX

### Description
Verify login button shows loading state during authentication.

### Preconditions
- Login page is accessible

### Test Data
- Valid user credentials

### Test Steps
1. Navigate to `/login`
2. Enter valid credentials
3. Click "Login" button
4. Observe button state during API call

### Expected Result
- Button shows loading spinner
- Button is disabled during request
- Prevents multiple submissions

### Status: [ ] Pass / [ ] Fail

---

## Summary

| Test Case ID | Description | Priority | Status |
|--------------|-------------|----------|--------|
| TC-LOGIN-001 | Valid User Login | P1 | |
| TC-LOGIN-002 | Invalid Email Format | P2 | |
| TC-LOGIN-003 | Invalid Password | P1 | |
| TC-LOGIN-004 | Non-Existent User | P2 | |
| TC-LOGIN-005 | Empty Email Field | P2 | |
| TC-LOGIN-006 | Empty Password Field | P2 | |
| TC-LOGIN-007 | Both Fields Empty | P2 | |
| TC-LOGIN-008 | Case-Insensitive Email | P3 | |
| TC-LOGIN-009 | Deactivated Account | P1 | |
| TC-LOGIN-010 | Password with Special Characters | P3 | |
| TC-LOGIN-011 | Network Error Handling | P2 | |
| TC-LOGIN-012 | SQL Injection Attempt | P1 | |
| TC-LOGIN-013 | XSS Prevention | P1 | |
| TC-LOGIN-014 | Session Persistence | P3 | |
| TC-LOGIN-015 | Login Button Loading State | P4 | |

**Total Test Cases:** 15
**P1 (Critical):** 5
**P2 (High):** 5
**P3 (Medium):** 3
**P4 (Low):** 2
