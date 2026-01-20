# Port Conflict Fix Plan for NurseryHub Application

## Problem Analysis
- Application fails to start with error: "Port 8080 was already in use"
- Java process (PID 12727) is currently occupying port 8080
- Need to free up the port or configure application to use a different port

## Plan Steps

### Step 1: Identify the conflicting process
- [x] Check what's using port 8080 using `lsof -i :8080`
- [x] Found: Java process with PID 12727

### Step 2: Terminate the conflicting process
- [ ] Kill the process using port 8080
- [ ] Verify the port is now available

### Step 3: Test the fix
- [ ] Attempt to start the Spring Boot application
- [ ] Confirm it starts successfully on port 8080

### Step 4: Alternative solution (if needed)
- [ ] Modify application.properties to use a different port (8081, 8082, etc.)
- [ ] Test the application on the new port

## Expected Outcome
- Spring Boot application starts successfully without port conflicts
- Application is accessible on port 8080 or configured alternative port

## Files to Monitor
- `/Users/Mac/Desktop/mandalasystem/nurseryhub/src/main/resources/application.properties` - for port configuration
