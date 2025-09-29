# Guidelines for Blueprint Ecosystem

Thorough guideline on working with `blueprint_application` &
`blueprint_function`.

## Development Strategy

Please adhere to the following practices when working with
`blueprint_application` & `blueprint_function`:

1. **Never Run in Isolation**:  
   We never run `blueprint_function` in isolation. No matter what, either there
   are package.json or npm scripts are properly setup, we never run it.

2. **Test from `blueprint_application`**:  
   Whatever processor you are refactoring, make sure to test it from the
   `blueprint_application`. For testing, use our testing suite, spin our staging
   docker compose and production docker compose to see if everything is building
   properly.

3. **Modular Refactoring**:  
   When refactoring or adding new features to `blueprint_function`, ensure that
   it is modular enough. Be mindful that we never change any configuration in
   `blueprint_function`. Instead, make it modular so that we can tweak and
   adjust based on the business requirements from `blueprint_application`.

4. **Treat as an npm Package**:  
   Consider `blueprint_function` as an npm package. Similar to how we refrain
   from directly modifying npm packages, apply the same approach to
   `blueprint_function`. Update it by modifying the submodule hash.

## Localization

Localization **must always** reside in the Presentation Layer and **never** in
the Source Code. The Source Code **must use English nomenclature consistently**
to ensure standardization and maintain readability.

In the Presentation Layer, you are free to use any language, provided
Localization is implemented accurately. This approach is non-negotiable as it
enhances code readability and fosters a shared understanding among all team
members, irrespective of individual language preferences.

**Why This Matters:**

- Ensures code remains accessible, maintainable, and readable.
- Promotes uniformity and clarity in the development process.

## API Testing

API testing in our ecosystem involves two phases to ensure thorough validation
and maintain consistency across environments. We use **Vitest** and
**Supertest** for API testing.

#### Prerequisite: Set `NODE_ENV` to `test`

Before running API tests, ensure that the `NODE_ENV` environment variable is set
to `test`. This ensures that the correct configurations and test databases are
loaded.

### Phase 1: Local Testing with Required Dependency Services

1. **Services Setup**:  
   All required services, such as **MongoDB**, **Redis**, and **Vault**, are
   dockerized. However, the tests themselves run locally.

2. **Running Tests**:  
   In our monorepo structure, we have configured testing for the following
   directories:

- **blueprint_application**
  - `backend`
  - `shared`

- **blueprint_function**
  - `backend`
  - `shared`

#### To run tests for individual directory,navigate to the directory and use the test command

```
cd backend
npm run test:dev
```

This will run the test for backend directory

#### If you wish to run tests across all directories concurrently from the `blueprint_application` root, use the following command

```
npm run test:dev
```

This will run the test for all the directories

3. **Visualizing Test Results**: To visualize test results for individual
   directory, navigate to the directory and use the visualization command

```
cd backend
npm run test:ui
```

This will visualize tests for backend directory

#### If you wish to visualize tests across all directories concurrently from the `blueprint_application` root, use the following command

```
cd backend
npm run test:ui
```

This will visualize tests for all directories

4. **Writing API Tests**:  
   If you wish to write API tests, follow these steps:
   - Ensure the services required for the API are up and running via Docker
     Compose.
   - Write your test cases using **Vitest** and **Supertest**.
   - Test cases should validate the API's behavior thoroughly, including edge
     cases.
   - Refer to existing test cases for structure and consistency.

   This will execute the tests locally and validate the functionality.

### Phase 2: Fully Dockerized Testing for CI Pipeline and JUnit output

1. **CI Pipeline Integration**:  
   All services, including the application and dependent systems, are completely
   dockerized in this phase. This ensures a consistent testing environment,
   especially for the Jenkins CI pipeline.

2. **Docker Isolation Testing**:  
   Tests run in complete Docker isolation to mimic the production environment
   closely.

3. **JUnit Output**:  
   Test results are saved as JUnit-compatible output for further processing and
   reporting in Jenkins.

## Bottom Lines

By following these guidelines, we ensure consistency and maintainability across
our projects.

Thank you for your attention and compliance.
