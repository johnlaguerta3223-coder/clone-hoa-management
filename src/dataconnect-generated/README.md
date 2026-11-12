# Generated TypeScript README
This README will guide you through the process of using the generated JavaScript SDK package for the connector `example`. It will also provide examples on how to use your generated SDK to call your Data Connect queries and mutations.

**If you're looking for the `React README`, you can find it at [`dataconnect-generated/react/README.md`](./react/README.md)**

***NOTE:** This README is generated alongside the generated SDK. If you make changes to this file, they will be overwritten when the SDK is regenerated.*

# Table of Contents
- [**Overview**](#generated-javascript-readme)
- [**Accessing the connector**](#accessing-the-connector)
  - [*Connecting to the local Emulator*](#connecting-to-the-local-emulator)
- [**Queries**](#queries)
  - [*GetStudent*](#getstudent)
  - [*ListStudents*](#liststudents)
  - [*GetSchool*](#getschool)
  - [*ListSchools*](#listschools)
  - [*GetCounselor*](#getcounselor)
  - [*ListCounselors*](#listcounselors)
  - [*GetWellnessEntry*](#getwellnessentry)
  - [*ListWellnessEntries*](#listwellnessentries)
  - [*GetAlert*](#getalert)
  - [*ListAlerts*](#listalerts)
  - [*GetWellnessTip*](#getwellnesstip)
  - [*ListWellnessTips*](#listwellnesstips)
- [**Mutations**](#mutations)
  - [*CreateStudentData*](#createstudentdata)
  - [*UpdateStudentGrade*](#updatestudentgrade)
  - [*DeleteStudent*](#deletestudent)
  - [*CreateSchoolData*](#createschooldata)
  - [*UpdateSchoolAddress*](#updateschooladdress)
  - [*DeleteSchool*](#deleteschool)
  - [*CreateCounselor*](#createcounselor)
  - [*UpdateCounselorOffice*](#updatecounseloroffice)
  - [*DeleteCounselor*](#deletecounselor)
  - [*CreateWellnessEntry*](#createwellnessentry)
  - [*UpdateWellnessNotes*](#updatewellnessnotes)
  - [*DeleteWellnessEntry*](#deletewellnessentry)
  - [*CreateAlert*](#createalert)
  - [*ResolveAlert*](#resolvealert)
  - [*DeleteAlert*](#deletealert)
  - [*CreateWellnessTip*](#createwellnesstip)
  - [*UpdateWellnessTip*](#updatewellnesstip)
  - [*DeleteWellnessTip*](#deletewellnesstip)

# Accessing the connector
A connector is a collection of Queries and Mutations. One SDK is generated for each connector - this SDK is generated for the connector `example`. You can find more information about connectors in the [Data Connect documentation](https://firebase.google.com/docs/data-connect#how-does).

You can use this generated SDK by importing from the package `@dataconnect/generated` as shown below. Both CommonJS and ESM imports are supported.

You can also follow the instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#set-client).

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
```

## Connecting to the local Emulator
By default, the connector will connect to the production service.

To connect to the emulator, you can use the following code.
You can also follow the emulator instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#instrument-clients).

```typescript
import { connectDataConnectEmulator, getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
connectDataConnectEmulator(dataConnect, 'localhost', 9399);
```

After it's initialized, you can call your Data Connect [queries](#queries) and [mutations](#mutations) from your generated SDK.

# Queries

There are two ways to execute a Data Connect Query using the generated Web SDK:
- Using a Query Reference function, which returns a `QueryRef`
  - The `QueryRef` can be used as an argument to `executeQuery()`, which will execute the Query and return a `QueryPromise`
- Using an action shortcut function, which returns a `QueryPromise`
  - Calling the action shortcut function will execute the Query and return a `QueryPromise`

The following is true for both the action shortcut function and the `QueryRef` function:
- The `QueryPromise` returned will resolve to the result of the Query once it has finished executing
- If the Query accepts arguments, both the action shortcut function and the `QueryRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Query
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each query. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-queries).

## GetStudent
You can execute the `GetStudent` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getStudent(vars: GetStudentVariables, options?: ExecuteQueryOptions): QueryPromise<GetStudentData, GetStudentVariables>;

interface GetStudentRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetStudentVariables): QueryRef<GetStudentData, GetStudentVariables>;
}
export const getStudentRef: GetStudentRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getStudent(dc: DataConnect, vars: GetStudentVariables, options?: ExecuteQueryOptions): QueryPromise<GetStudentData, GetStudentVariables>;

interface GetStudentRef {
  ...
  (dc: DataConnect, vars: GetStudentVariables): QueryRef<GetStudentData, GetStudentVariables>;
}
export const getStudentRef: GetStudentRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getStudentRef:
```typescript
const name = getStudentRef.operationName;
console.log(name);
```

### Variables
The `GetStudent` query requires an argument of type `GetStudentVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetStudentVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetStudent` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetStudentData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetStudentData {
  student?: {
    name: string;
    email: string;
    gradeLevel: number;
  };
}
```
### Using `GetStudent`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getStudent, GetStudentVariables } from '@dataconnect/generated';

// The `GetStudent` query requires an argument of type `GetStudentVariables`:
const getStudentVars: GetStudentVariables = {
  id: ..., 
};

// Call the `getStudent()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getStudent(getStudentVars);
// Variables can be defined inline as well.
const { data } = await getStudent({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getStudent(dataConnect, getStudentVars);

console.log(data.student);

// Or, you can use the `Promise` API.
getStudent(getStudentVars).then((response) => {
  const data = response.data;
  console.log(data.student);
});
```

### Using `GetStudent`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getStudentRef, GetStudentVariables } from '@dataconnect/generated';

// The `GetStudent` query requires an argument of type `GetStudentVariables`:
const getStudentVars: GetStudentVariables = {
  id: ..., 
};

// Call the `getStudentRef()` function to get a reference to the query.
const ref = getStudentRef(getStudentVars);
// Variables can be defined inline as well.
const ref = getStudentRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getStudentRef(dataConnect, getStudentVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.student);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.student);
});
```

## ListStudents
You can execute the `ListStudents` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listStudents(options?: ExecuteQueryOptions): QueryPromise<ListStudentsData, undefined>;

interface ListStudentsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListStudentsData, undefined>;
}
export const listStudentsRef: ListStudentsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listStudents(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListStudentsData, undefined>;

interface ListStudentsRef {
  ...
  (dc: DataConnect): QueryRef<ListStudentsData, undefined>;
}
export const listStudentsRef: ListStudentsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listStudentsRef:
```typescript
const name = listStudentsRef.operationName;
console.log(name);
```

### Variables
The `ListStudents` query has no variables.
### Return Type
Recall that executing the `ListStudents` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListStudentsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListStudentsData {
  students: ({
    name: string;
    email: string;
    gradeLevel: number;
  })[];
}
```
### Using `ListStudents`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listStudents } from '@dataconnect/generated';


// Call the `listStudents()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listStudents();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listStudents(dataConnect);

console.log(data.students);

// Or, you can use the `Promise` API.
listStudents().then((response) => {
  const data = response.data;
  console.log(data.students);
});
```

### Using `ListStudents`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listStudentsRef } from '@dataconnect/generated';


// Call the `listStudentsRef()` function to get a reference to the query.
const ref = listStudentsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listStudentsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.students);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.students);
});
```

## GetSchool
You can execute the `GetSchool` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getSchool(vars: GetSchoolVariables, options?: ExecuteQueryOptions): QueryPromise<GetSchoolData, GetSchoolVariables>;

interface GetSchoolRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetSchoolVariables): QueryRef<GetSchoolData, GetSchoolVariables>;
}
export const getSchoolRef: GetSchoolRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getSchool(dc: DataConnect, vars: GetSchoolVariables, options?: ExecuteQueryOptions): QueryPromise<GetSchoolData, GetSchoolVariables>;

interface GetSchoolRef {
  ...
  (dc: DataConnect, vars: GetSchoolVariables): QueryRef<GetSchoolData, GetSchoolVariables>;
}
export const getSchoolRef: GetSchoolRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getSchoolRef:
```typescript
const name = getSchoolRef.operationName;
console.log(name);
```

### Variables
The `GetSchool` query requires an argument of type `GetSchoolVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetSchoolVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetSchool` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetSchoolData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetSchoolData {
  school?: {
    name: string;
    districtName: string;
    address?: string | null;
  };
}
```
### Using `GetSchool`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getSchool, GetSchoolVariables } from '@dataconnect/generated';

// The `GetSchool` query requires an argument of type `GetSchoolVariables`:
const getSchoolVars: GetSchoolVariables = {
  id: ..., 
};

// Call the `getSchool()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getSchool(getSchoolVars);
// Variables can be defined inline as well.
const { data } = await getSchool({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getSchool(dataConnect, getSchoolVars);

console.log(data.school);

// Or, you can use the `Promise` API.
getSchool(getSchoolVars).then((response) => {
  const data = response.data;
  console.log(data.school);
});
```

### Using `GetSchool`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getSchoolRef, GetSchoolVariables } from '@dataconnect/generated';

// The `GetSchool` query requires an argument of type `GetSchoolVariables`:
const getSchoolVars: GetSchoolVariables = {
  id: ..., 
};

// Call the `getSchoolRef()` function to get a reference to the query.
const ref = getSchoolRef(getSchoolVars);
// Variables can be defined inline as well.
const ref = getSchoolRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getSchoolRef(dataConnect, getSchoolVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.school);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.school);
});
```

## ListSchools
You can execute the `ListSchools` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listSchools(options?: ExecuteQueryOptions): QueryPromise<ListSchoolsData, undefined>;

interface ListSchoolsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListSchoolsData, undefined>;
}
export const listSchoolsRef: ListSchoolsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listSchools(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListSchoolsData, undefined>;

interface ListSchoolsRef {
  ...
  (dc: DataConnect): QueryRef<ListSchoolsData, undefined>;
}
export const listSchoolsRef: ListSchoolsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listSchoolsRef:
```typescript
const name = listSchoolsRef.operationName;
console.log(name);
```

### Variables
The `ListSchools` query has no variables.
### Return Type
Recall that executing the `ListSchools` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListSchoolsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListSchoolsData {
  schools: ({
    name: string;
    districtName: string;
  })[];
}
```
### Using `ListSchools`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listSchools } from '@dataconnect/generated';


// Call the `listSchools()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listSchools();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listSchools(dataConnect);

console.log(data.schools);

// Or, you can use the `Promise` API.
listSchools().then((response) => {
  const data = response.data;
  console.log(data.schools);
});
```

### Using `ListSchools`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listSchoolsRef } from '@dataconnect/generated';


// Call the `listSchoolsRef()` function to get a reference to the query.
const ref = listSchoolsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listSchoolsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.schools);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.schools);
});
```

## GetCounselor
You can execute the `GetCounselor` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getCounselor(vars: GetCounselorVariables, options?: ExecuteQueryOptions): QueryPromise<GetCounselorData, GetCounselorVariables>;

interface GetCounselorRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetCounselorVariables): QueryRef<GetCounselorData, GetCounselorVariables>;
}
export const getCounselorRef: GetCounselorRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getCounselor(dc: DataConnect, vars: GetCounselorVariables, options?: ExecuteQueryOptions): QueryPromise<GetCounselorData, GetCounselorVariables>;

interface GetCounselorRef {
  ...
  (dc: DataConnect, vars: GetCounselorVariables): QueryRef<GetCounselorData, GetCounselorVariables>;
}
export const getCounselorRef: GetCounselorRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getCounselorRef:
```typescript
const name = getCounselorRef.operationName;
console.log(name);
```

### Variables
The `GetCounselor` query requires an argument of type `GetCounselorVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetCounselorVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetCounselor` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetCounselorData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetCounselorData {
  counselor?: {
    name: string;
    email: string;
    officeLocation?: string | null;
  };
}
```
### Using `GetCounselor`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getCounselor, GetCounselorVariables } from '@dataconnect/generated';

// The `GetCounselor` query requires an argument of type `GetCounselorVariables`:
const getCounselorVars: GetCounselorVariables = {
  id: ..., 
};

// Call the `getCounselor()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getCounselor(getCounselorVars);
// Variables can be defined inline as well.
const { data } = await getCounselor({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getCounselor(dataConnect, getCounselorVars);

console.log(data.counselor);

// Or, you can use the `Promise` API.
getCounselor(getCounselorVars).then((response) => {
  const data = response.data;
  console.log(data.counselor);
});
```

### Using `GetCounselor`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getCounselorRef, GetCounselorVariables } from '@dataconnect/generated';

// The `GetCounselor` query requires an argument of type `GetCounselorVariables`:
const getCounselorVars: GetCounselorVariables = {
  id: ..., 
};

// Call the `getCounselorRef()` function to get a reference to the query.
const ref = getCounselorRef(getCounselorVars);
// Variables can be defined inline as well.
const ref = getCounselorRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getCounselorRef(dataConnect, getCounselorVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.counselor);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.counselor);
});
```

## ListCounselors
You can execute the `ListCounselors` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listCounselors(options?: ExecuteQueryOptions): QueryPromise<ListCounselorsData, undefined>;

interface ListCounselorsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListCounselorsData, undefined>;
}
export const listCounselorsRef: ListCounselorsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listCounselors(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListCounselorsData, undefined>;

interface ListCounselorsRef {
  ...
  (dc: DataConnect): QueryRef<ListCounselorsData, undefined>;
}
export const listCounselorsRef: ListCounselorsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listCounselorsRef:
```typescript
const name = listCounselorsRef.operationName;
console.log(name);
```

### Variables
The `ListCounselors` query has no variables.
### Return Type
Recall that executing the `ListCounselors` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListCounselorsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListCounselorsData {
  counselors: ({
    name: string;
    email: string;
  })[];
}
```
### Using `ListCounselors`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listCounselors } from '@dataconnect/generated';


// Call the `listCounselors()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listCounselors();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listCounselors(dataConnect);

console.log(data.counselors);

// Or, you can use the `Promise` API.
listCounselors().then((response) => {
  const data = response.data;
  console.log(data.counselors);
});
```

### Using `ListCounselors`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listCounselorsRef } from '@dataconnect/generated';


// Call the `listCounselorsRef()` function to get a reference to the query.
const ref = listCounselorsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listCounselorsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.counselors);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.counselors);
});
```

## GetWellnessEntry
You can execute the `GetWellnessEntry` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getWellnessEntry(vars: GetWellnessEntryVariables, options?: ExecuteQueryOptions): QueryPromise<GetWellnessEntryData, GetWellnessEntryVariables>;

interface GetWellnessEntryRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetWellnessEntryVariables): QueryRef<GetWellnessEntryData, GetWellnessEntryVariables>;
}
export const getWellnessEntryRef: GetWellnessEntryRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getWellnessEntry(dc: DataConnect, vars: GetWellnessEntryVariables, options?: ExecuteQueryOptions): QueryPromise<GetWellnessEntryData, GetWellnessEntryVariables>;

interface GetWellnessEntryRef {
  ...
  (dc: DataConnect, vars: GetWellnessEntryVariables): QueryRef<GetWellnessEntryData, GetWellnessEntryVariables>;
}
export const getWellnessEntryRef: GetWellnessEntryRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getWellnessEntryRef:
```typescript
const name = getWellnessEntryRef.operationName;
console.log(name);
```

### Variables
The `GetWellnessEntry` query requires an argument of type `GetWellnessEntryVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetWellnessEntryVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetWellnessEntry` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetWellnessEntryData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetWellnessEntryData {
  wellnessEntry?: {
    moodScore: number;
    stressLevel: number;
    notes?: string | null;
  };
}
```
### Using `GetWellnessEntry`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getWellnessEntry, GetWellnessEntryVariables } from '@dataconnect/generated';

// The `GetWellnessEntry` query requires an argument of type `GetWellnessEntryVariables`:
const getWellnessEntryVars: GetWellnessEntryVariables = {
  id: ..., 
};

// Call the `getWellnessEntry()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getWellnessEntry(getWellnessEntryVars);
// Variables can be defined inline as well.
const { data } = await getWellnessEntry({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getWellnessEntry(dataConnect, getWellnessEntryVars);

console.log(data.wellnessEntry);

// Or, you can use the `Promise` API.
getWellnessEntry(getWellnessEntryVars).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntry);
});
```

### Using `GetWellnessEntry`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getWellnessEntryRef, GetWellnessEntryVariables } from '@dataconnect/generated';

// The `GetWellnessEntry` query requires an argument of type `GetWellnessEntryVariables`:
const getWellnessEntryVars: GetWellnessEntryVariables = {
  id: ..., 
};

// Call the `getWellnessEntryRef()` function to get a reference to the query.
const ref = getWellnessEntryRef(getWellnessEntryVars);
// Variables can be defined inline as well.
const ref = getWellnessEntryRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getWellnessEntryRef(dataConnect, getWellnessEntryVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.wellnessEntry);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntry);
});
```

## ListWellnessEntries
You can execute the `ListWellnessEntries` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listWellnessEntries(options?: ExecuteQueryOptions): QueryPromise<ListWellnessEntriesData, undefined>;

interface ListWellnessEntriesRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListWellnessEntriesData, undefined>;
}
export const listWellnessEntriesRef: ListWellnessEntriesRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listWellnessEntries(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListWellnessEntriesData, undefined>;

interface ListWellnessEntriesRef {
  ...
  (dc: DataConnect): QueryRef<ListWellnessEntriesData, undefined>;
}
export const listWellnessEntriesRef: ListWellnessEntriesRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listWellnessEntriesRef:
```typescript
const name = listWellnessEntriesRef.operationName;
console.log(name);
```

### Variables
The `ListWellnessEntries` query has no variables.
### Return Type
Recall that executing the `ListWellnessEntries` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListWellnessEntriesData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListWellnessEntriesData {
  wellnessEntries: ({
    timestamp: TimestampString;
    moodScore: number;
    stressLevel: number;
  })[];
}
```
### Using `ListWellnessEntries`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listWellnessEntries } from '@dataconnect/generated';


// Call the `listWellnessEntries()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listWellnessEntries();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listWellnessEntries(dataConnect);

console.log(data.wellnessEntries);

// Or, you can use the `Promise` API.
listWellnessEntries().then((response) => {
  const data = response.data;
  console.log(data.wellnessEntries);
});
```

### Using `ListWellnessEntries`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listWellnessEntriesRef } from '@dataconnect/generated';


// Call the `listWellnessEntriesRef()` function to get a reference to the query.
const ref = listWellnessEntriesRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listWellnessEntriesRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.wellnessEntries);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntries);
});
```

## GetAlert
You can execute the `GetAlert` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getAlert(vars: GetAlertVariables, options?: ExecuteQueryOptions): QueryPromise<GetAlertData, GetAlertVariables>;

interface GetAlertRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetAlertVariables): QueryRef<GetAlertData, GetAlertVariables>;
}
export const getAlertRef: GetAlertRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getAlert(dc: DataConnect, vars: GetAlertVariables, options?: ExecuteQueryOptions): QueryPromise<GetAlertData, GetAlertVariables>;

interface GetAlertRef {
  ...
  (dc: DataConnect, vars: GetAlertVariables): QueryRef<GetAlertData, GetAlertVariables>;
}
export const getAlertRef: GetAlertRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getAlertRef:
```typescript
const name = getAlertRef.operationName;
console.log(name);
```

### Variables
The `GetAlert` query requires an argument of type `GetAlertVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetAlertVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetAlert` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetAlertData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetAlertData {
  alert?: {
    severityLevel: string;
    resolvedStatus?: boolean | null;
    counselorNotes?: string | null;
  };
}
```
### Using `GetAlert`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getAlert, GetAlertVariables } from '@dataconnect/generated';

// The `GetAlert` query requires an argument of type `GetAlertVariables`:
const getAlertVars: GetAlertVariables = {
  id: ..., 
};

// Call the `getAlert()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getAlert(getAlertVars);
// Variables can be defined inline as well.
const { data } = await getAlert({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getAlert(dataConnect, getAlertVars);

console.log(data.alert);

// Or, you can use the `Promise` API.
getAlert(getAlertVars).then((response) => {
  const data = response.data;
  console.log(data.alert);
});
```

### Using `GetAlert`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getAlertRef, GetAlertVariables } from '@dataconnect/generated';

// The `GetAlert` query requires an argument of type `GetAlertVariables`:
const getAlertVars: GetAlertVariables = {
  id: ..., 
};

// Call the `getAlertRef()` function to get a reference to the query.
const ref = getAlertRef(getAlertVars);
// Variables can be defined inline as well.
const ref = getAlertRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getAlertRef(dataConnect, getAlertVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.alert);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.alert);
});
```

## ListAlerts
You can execute the `ListAlerts` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listAlerts(options?: ExecuteQueryOptions): QueryPromise<ListAlertsData, undefined>;

interface ListAlertsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListAlertsData, undefined>;
}
export const listAlertsRef: ListAlertsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listAlerts(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListAlertsData, undefined>;

interface ListAlertsRef {
  ...
  (dc: DataConnect): QueryRef<ListAlertsData, undefined>;
}
export const listAlertsRef: ListAlertsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listAlertsRef:
```typescript
const name = listAlertsRef.operationName;
console.log(name);
```

### Variables
The `ListAlerts` query has no variables.
### Return Type
Recall that executing the `ListAlerts` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListAlertsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListAlertsData {
  alerts: ({
    severityLevel: string;
    triggerDate: TimestampString;
  })[];
}
```
### Using `ListAlerts`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listAlerts } from '@dataconnect/generated';


// Call the `listAlerts()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listAlerts();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listAlerts(dataConnect);

console.log(data.alerts);

// Or, you can use the `Promise` API.
listAlerts().then((response) => {
  const data = response.data;
  console.log(data.alerts);
});
```

### Using `ListAlerts`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listAlertsRef } from '@dataconnect/generated';


// Call the `listAlertsRef()` function to get a reference to the query.
const ref = listAlertsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listAlertsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.alerts);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.alerts);
});
```

## GetWellnessTip
You can execute the `GetWellnessTip` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getWellnessTip(vars: GetWellnessTipVariables, options?: ExecuteQueryOptions): QueryPromise<GetWellnessTipData, GetWellnessTipVariables>;

interface GetWellnessTipRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetWellnessTipVariables): QueryRef<GetWellnessTipData, GetWellnessTipVariables>;
}
export const getWellnessTipRef: GetWellnessTipRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getWellnessTip(dc: DataConnect, vars: GetWellnessTipVariables, options?: ExecuteQueryOptions): QueryPromise<GetWellnessTipData, GetWellnessTipVariables>;

interface GetWellnessTipRef {
  ...
  (dc: DataConnect, vars: GetWellnessTipVariables): QueryRef<GetWellnessTipData, GetWellnessTipVariables>;
}
export const getWellnessTipRef: GetWellnessTipRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getWellnessTipRef:
```typescript
const name = getWellnessTipRef.operationName;
console.log(name);
```

### Variables
The `GetWellnessTip` query requires an argument of type `GetWellnessTipVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetWellnessTipVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetWellnessTip` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetWellnessTipData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetWellnessTipData {
  wellnessTip?: {
    title: string;
    content: string;
    category: string;
  };
}
```
### Using `GetWellnessTip`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getWellnessTip, GetWellnessTipVariables } from '@dataconnect/generated';

// The `GetWellnessTip` query requires an argument of type `GetWellnessTipVariables`:
const getWellnessTipVars: GetWellnessTipVariables = {
  id: ..., 
};

// Call the `getWellnessTip()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getWellnessTip(getWellnessTipVars);
// Variables can be defined inline as well.
const { data } = await getWellnessTip({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getWellnessTip(dataConnect, getWellnessTipVars);

console.log(data.wellnessTip);

// Or, you can use the `Promise` API.
getWellnessTip(getWellnessTipVars).then((response) => {
  const data = response.data;
  console.log(data.wellnessTip);
});
```

### Using `GetWellnessTip`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getWellnessTipRef, GetWellnessTipVariables } from '@dataconnect/generated';

// The `GetWellnessTip` query requires an argument of type `GetWellnessTipVariables`:
const getWellnessTipVars: GetWellnessTipVariables = {
  id: ..., 
};

// Call the `getWellnessTipRef()` function to get a reference to the query.
const ref = getWellnessTipRef(getWellnessTipVars);
// Variables can be defined inline as well.
const ref = getWellnessTipRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getWellnessTipRef(dataConnect, getWellnessTipVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.wellnessTip);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessTip);
});
```

## ListWellnessTips
You can execute the `ListWellnessTips` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listWellnessTips(options?: ExecuteQueryOptions): QueryPromise<ListWellnessTipsData, undefined>;

interface ListWellnessTipsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListWellnessTipsData, undefined>;
}
export const listWellnessTipsRef: ListWellnessTipsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listWellnessTips(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListWellnessTipsData, undefined>;

interface ListWellnessTipsRef {
  ...
  (dc: DataConnect): QueryRef<ListWellnessTipsData, undefined>;
}
export const listWellnessTipsRef: ListWellnessTipsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listWellnessTipsRef:
```typescript
const name = listWellnessTipsRef.operationName;
console.log(name);
```

### Variables
The `ListWellnessTips` query has no variables.
### Return Type
Recall that executing the `ListWellnessTips` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListWellnessTipsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListWellnessTipsData {
  wellnessTips: ({
    title: string;
    category: string;
  })[];
}
```
### Using `ListWellnessTips`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listWellnessTips } from '@dataconnect/generated';


// Call the `listWellnessTips()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listWellnessTips();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listWellnessTips(dataConnect);

console.log(data.wellnessTips);

// Or, you can use the `Promise` API.
listWellnessTips().then((response) => {
  const data = response.data;
  console.log(data.wellnessTips);
});
```

### Using `ListWellnessTips`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listWellnessTipsRef } from '@dataconnect/generated';


// Call the `listWellnessTipsRef()` function to get a reference to the query.
const ref = listWellnessTipsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listWellnessTipsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.wellnessTips);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessTips);
});
```

# Mutations

There are two ways to execute a Data Connect Mutation using the generated Web SDK:
- Using a Mutation Reference function, which returns a `MutationRef`
  - The `MutationRef` can be used as an argument to `executeMutation()`, which will execute the Mutation and return a `MutationPromise`
- Using an action shortcut function, which returns a `MutationPromise`
  - Calling the action shortcut function will execute the Mutation and return a `MutationPromise`

The following is true for both the action shortcut function and the `MutationRef` function:
- The `MutationPromise` returned will resolve to the result of the Mutation once it has finished executing
- If the Mutation accepts arguments, both the action shortcut function and the `MutationRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Mutation
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each mutation. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-mutations).

## CreateStudentData
You can execute the `CreateStudentData` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createStudentData(vars: CreateStudentDataVariables): MutationPromise<CreateStudentDataData, CreateStudentDataVariables>;

interface CreateStudentDataRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateStudentDataVariables): MutationRef<CreateStudentDataData, CreateStudentDataVariables>;
}
export const createStudentDataRef: CreateStudentDataRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createStudentData(dc: DataConnect, vars: CreateStudentDataVariables): MutationPromise<CreateStudentDataData, CreateStudentDataVariables>;

interface CreateStudentDataRef {
  ...
  (dc: DataConnect, vars: CreateStudentDataVariables): MutationRef<CreateStudentDataData, CreateStudentDataVariables>;
}
export const createStudentDataRef: CreateStudentDataRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createStudentDataRef:
```typescript
const name = createStudentDataRef.operationName;
console.log(name);
```

### Variables
The `CreateStudentData` mutation requires an argument of type `CreateStudentDataVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateStudentDataVariables {
  name: string;
  email: string;
  gradeLevel: number;
}
```
### Return Type
Recall that executing the `CreateStudentData` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateStudentDataData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateStudentDataData {
  student_insert: Student_Key;
}
```
### Using `CreateStudentData`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createStudentData, CreateStudentDataVariables } from '@dataconnect/generated';

// The `CreateStudentData` mutation requires an argument of type `CreateStudentDataVariables`:
const createStudentDataVars: CreateStudentDataVariables = {
  name: ..., 
  email: ..., 
  gradeLevel: ..., 
};

// Call the `createStudentData()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createStudentData(createStudentDataVars);
// Variables can be defined inline as well.
const { data } = await createStudentData({ name: ..., email: ..., gradeLevel: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createStudentData(dataConnect, createStudentDataVars);

console.log(data.student_insert);

// Or, you can use the `Promise` API.
createStudentData(createStudentDataVars).then((response) => {
  const data = response.data;
  console.log(data.student_insert);
});
```

### Using `CreateStudentData`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createStudentDataRef, CreateStudentDataVariables } from '@dataconnect/generated';

// The `CreateStudentData` mutation requires an argument of type `CreateStudentDataVariables`:
const createStudentDataVars: CreateStudentDataVariables = {
  name: ..., 
  email: ..., 
  gradeLevel: ..., 
};

// Call the `createStudentDataRef()` function to get a reference to the mutation.
const ref = createStudentDataRef(createStudentDataVars);
// Variables can be defined inline as well.
const ref = createStudentDataRef({ name: ..., email: ..., gradeLevel: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createStudentDataRef(dataConnect, createStudentDataVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.student_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.student_insert);
});
```

## UpdateStudentGrade
You can execute the `UpdateStudentGrade` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateStudentGrade(vars: UpdateStudentGradeVariables): MutationPromise<UpdateStudentGradeData, UpdateStudentGradeVariables>;

interface UpdateStudentGradeRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateStudentGradeVariables): MutationRef<UpdateStudentGradeData, UpdateStudentGradeVariables>;
}
export const updateStudentGradeRef: UpdateStudentGradeRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateStudentGrade(dc: DataConnect, vars: UpdateStudentGradeVariables): MutationPromise<UpdateStudentGradeData, UpdateStudentGradeVariables>;

interface UpdateStudentGradeRef {
  ...
  (dc: DataConnect, vars: UpdateStudentGradeVariables): MutationRef<UpdateStudentGradeData, UpdateStudentGradeVariables>;
}
export const updateStudentGradeRef: UpdateStudentGradeRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateStudentGradeRef:
```typescript
const name = updateStudentGradeRef.operationName;
console.log(name);
```

### Variables
The `UpdateStudentGrade` mutation requires an argument of type `UpdateStudentGradeVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateStudentGradeVariables {
  id: UUIDString;
  newGrade: number;
}
```
### Return Type
Recall that executing the `UpdateStudentGrade` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateStudentGradeData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateStudentGradeData {
  student_update?: Student_Key | null;
}
```
### Using `UpdateStudentGrade`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateStudentGrade, UpdateStudentGradeVariables } from '@dataconnect/generated';

// The `UpdateStudentGrade` mutation requires an argument of type `UpdateStudentGradeVariables`:
const updateStudentGradeVars: UpdateStudentGradeVariables = {
  id: ..., 
  newGrade: ..., 
};

// Call the `updateStudentGrade()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateStudentGrade(updateStudentGradeVars);
// Variables can be defined inline as well.
const { data } = await updateStudentGrade({ id: ..., newGrade: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateStudentGrade(dataConnect, updateStudentGradeVars);

console.log(data.student_update);

// Or, you can use the `Promise` API.
updateStudentGrade(updateStudentGradeVars).then((response) => {
  const data = response.data;
  console.log(data.student_update);
});
```

### Using `UpdateStudentGrade`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateStudentGradeRef, UpdateStudentGradeVariables } from '@dataconnect/generated';

// The `UpdateStudentGrade` mutation requires an argument of type `UpdateStudentGradeVariables`:
const updateStudentGradeVars: UpdateStudentGradeVariables = {
  id: ..., 
  newGrade: ..., 
};

// Call the `updateStudentGradeRef()` function to get a reference to the mutation.
const ref = updateStudentGradeRef(updateStudentGradeVars);
// Variables can be defined inline as well.
const ref = updateStudentGradeRef({ id: ..., newGrade: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateStudentGradeRef(dataConnect, updateStudentGradeVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.student_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.student_update);
});
```

## DeleteStudent
You can execute the `DeleteStudent` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteStudent(vars: DeleteStudentVariables): MutationPromise<DeleteStudentData, DeleteStudentVariables>;

interface DeleteStudentRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteStudentVariables): MutationRef<DeleteStudentData, DeleteStudentVariables>;
}
export const deleteStudentRef: DeleteStudentRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteStudent(dc: DataConnect, vars: DeleteStudentVariables): MutationPromise<DeleteStudentData, DeleteStudentVariables>;

interface DeleteStudentRef {
  ...
  (dc: DataConnect, vars: DeleteStudentVariables): MutationRef<DeleteStudentData, DeleteStudentVariables>;
}
export const deleteStudentRef: DeleteStudentRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteStudentRef:
```typescript
const name = deleteStudentRef.operationName;
console.log(name);
```

### Variables
The `DeleteStudent` mutation requires an argument of type `DeleteStudentVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteStudentVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteStudent` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteStudentData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteStudentData {
  student_delete?: Student_Key | null;
}
```
### Using `DeleteStudent`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteStudent, DeleteStudentVariables } from '@dataconnect/generated';

// The `DeleteStudent` mutation requires an argument of type `DeleteStudentVariables`:
const deleteStudentVars: DeleteStudentVariables = {
  id: ..., 
};

// Call the `deleteStudent()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteStudent(deleteStudentVars);
// Variables can be defined inline as well.
const { data } = await deleteStudent({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteStudent(dataConnect, deleteStudentVars);

console.log(data.student_delete);

// Or, you can use the `Promise` API.
deleteStudent(deleteStudentVars).then((response) => {
  const data = response.data;
  console.log(data.student_delete);
});
```

### Using `DeleteStudent`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteStudentRef, DeleteStudentVariables } from '@dataconnect/generated';

// The `DeleteStudent` mutation requires an argument of type `DeleteStudentVariables`:
const deleteStudentVars: DeleteStudentVariables = {
  id: ..., 
};

// Call the `deleteStudentRef()` function to get a reference to the mutation.
const ref = deleteStudentRef(deleteStudentVars);
// Variables can be defined inline as well.
const ref = deleteStudentRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteStudentRef(dataConnect, deleteStudentVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.student_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.student_delete);
});
```

## CreateSchoolData
You can execute the `CreateSchoolData` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createSchoolData(vars: CreateSchoolDataVariables): MutationPromise<CreateSchoolDataData, CreateSchoolDataVariables>;

interface CreateSchoolDataRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateSchoolDataVariables): MutationRef<CreateSchoolDataData, CreateSchoolDataVariables>;
}
export const createSchoolDataRef: CreateSchoolDataRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createSchoolData(dc: DataConnect, vars: CreateSchoolDataVariables): MutationPromise<CreateSchoolDataData, CreateSchoolDataVariables>;

interface CreateSchoolDataRef {
  ...
  (dc: DataConnect, vars: CreateSchoolDataVariables): MutationRef<CreateSchoolDataData, CreateSchoolDataVariables>;
}
export const createSchoolDataRef: CreateSchoolDataRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createSchoolDataRef:
```typescript
const name = createSchoolDataRef.operationName;
console.log(name);
```

### Variables
The `CreateSchoolData` mutation requires an argument of type `CreateSchoolDataVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateSchoolDataVariables {
  name: string;
  district: string;
}
```
### Return Type
Recall that executing the `CreateSchoolData` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateSchoolDataData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateSchoolDataData {
  school_insert: School_Key;
}
```
### Using `CreateSchoolData`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createSchoolData, CreateSchoolDataVariables } from '@dataconnect/generated';

// The `CreateSchoolData` mutation requires an argument of type `CreateSchoolDataVariables`:
const createSchoolDataVars: CreateSchoolDataVariables = {
  name: ..., 
  district: ..., 
};

// Call the `createSchoolData()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createSchoolData(createSchoolDataVars);
// Variables can be defined inline as well.
const { data } = await createSchoolData({ name: ..., district: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createSchoolData(dataConnect, createSchoolDataVars);

console.log(data.school_insert);

// Or, you can use the `Promise` API.
createSchoolData(createSchoolDataVars).then((response) => {
  const data = response.data;
  console.log(data.school_insert);
});
```

### Using `CreateSchoolData`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createSchoolDataRef, CreateSchoolDataVariables } from '@dataconnect/generated';

// The `CreateSchoolData` mutation requires an argument of type `CreateSchoolDataVariables`:
const createSchoolDataVars: CreateSchoolDataVariables = {
  name: ..., 
  district: ..., 
};

// Call the `createSchoolDataRef()` function to get a reference to the mutation.
const ref = createSchoolDataRef(createSchoolDataVars);
// Variables can be defined inline as well.
const ref = createSchoolDataRef({ name: ..., district: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createSchoolDataRef(dataConnect, createSchoolDataVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.school_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.school_insert);
});
```

## UpdateSchoolAddress
You can execute the `UpdateSchoolAddress` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateSchoolAddress(vars: UpdateSchoolAddressVariables): MutationPromise<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;

interface UpdateSchoolAddressRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateSchoolAddressVariables): MutationRef<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;
}
export const updateSchoolAddressRef: UpdateSchoolAddressRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateSchoolAddress(dc: DataConnect, vars: UpdateSchoolAddressVariables): MutationPromise<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;

interface UpdateSchoolAddressRef {
  ...
  (dc: DataConnect, vars: UpdateSchoolAddressVariables): MutationRef<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;
}
export const updateSchoolAddressRef: UpdateSchoolAddressRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateSchoolAddressRef:
```typescript
const name = updateSchoolAddressRef.operationName;
console.log(name);
```

### Variables
The `UpdateSchoolAddress` mutation requires an argument of type `UpdateSchoolAddressVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateSchoolAddressVariables {
  id: UUIDString;
  address: string;
}
```
### Return Type
Recall that executing the `UpdateSchoolAddress` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateSchoolAddressData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateSchoolAddressData {
  school_update?: School_Key | null;
}
```
### Using `UpdateSchoolAddress`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateSchoolAddress, UpdateSchoolAddressVariables } from '@dataconnect/generated';

// The `UpdateSchoolAddress` mutation requires an argument of type `UpdateSchoolAddressVariables`:
const updateSchoolAddressVars: UpdateSchoolAddressVariables = {
  id: ..., 
  address: ..., 
};

// Call the `updateSchoolAddress()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateSchoolAddress(updateSchoolAddressVars);
// Variables can be defined inline as well.
const { data } = await updateSchoolAddress({ id: ..., address: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateSchoolAddress(dataConnect, updateSchoolAddressVars);

console.log(data.school_update);

// Or, you can use the `Promise` API.
updateSchoolAddress(updateSchoolAddressVars).then((response) => {
  const data = response.data;
  console.log(data.school_update);
});
```

### Using `UpdateSchoolAddress`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateSchoolAddressRef, UpdateSchoolAddressVariables } from '@dataconnect/generated';

// The `UpdateSchoolAddress` mutation requires an argument of type `UpdateSchoolAddressVariables`:
const updateSchoolAddressVars: UpdateSchoolAddressVariables = {
  id: ..., 
  address: ..., 
};

// Call the `updateSchoolAddressRef()` function to get a reference to the mutation.
const ref = updateSchoolAddressRef(updateSchoolAddressVars);
// Variables can be defined inline as well.
const ref = updateSchoolAddressRef({ id: ..., address: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateSchoolAddressRef(dataConnect, updateSchoolAddressVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.school_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.school_update);
});
```

## DeleteSchool
You can execute the `DeleteSchool` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteSchool(vars: DeleteSchoolVariables): MutationPromise<DeleteSchoolData, DeleteSchoolVariables>;

interface DeleteSchoolRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteSchoolVariables): MutationRef<DeleteSchoolData, DeleteSchoolVariables>;
}
export const deleteSchoolRef: DeleteSchoolRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteSchool(dc: DataConnect, vars: DeleteSchoolVariables): MutationPromise<DeleteSchoolData, DeleteSchoolVariables>;

interface DeleteSchoolRef {
  ...
  (dc: DataConnect, vars: DeleteSchoolVariables): MutationRef<DeleteSchoolData, DeleteSchoolVariables>;
}
export const deleteSchoolRef: DeleteSchoolRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteSchoolRef:
```typescript
const name = deleteSchoolRef.operationName;
console.log(name);
```

### Variables
The `DeleteSchool` mutation requires an argument of type `DeleteSchoolVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteSchoolVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteSchool` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteSchoolData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteSchoolData {
  school_delete?: School_Key | null;
}
```
### Using `DeleteSchool`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteSchool, DeleteSchoolVariables } from '@dataconnect/generated';

// The `DeleteSchool` mutation requires an argument of type `DeleteSchoolVariables`:
const deleteSchoolVars: DeleteSchoolVariables = {
  id: ..., 
};

// Call the `deleteSchool()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteSchool(deleteSchoolVars);
// Variables can be defined inline as well.
const { data } = await deleteSchool({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteSchool(dataConnect, deleteSchoolVars);

console.log(data.school_delete);

// Or, you can use the `Promise` API.
deleteSchool(deleteSchoolVars).then((response) => {
  const data = response.data;
  console.log(data.school_delete);
});
```

### Using `DeleteSchool`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteSchoolRef, DeleteSchoolVariables } from '@dataconnect/generated';

// The `DeleteSchool` mutation requires an argument of type `DeleteSchoolVariables`:
const deleteSchoolVars: DeleteSchoolVariables = {
  id: ..., 
};

// Call the `deleteSchoolRef()` function to get a reference to the mutation.
const ref = deleteSchoolRef(deleteSchoolVars);
// Variables can be defined inline as well.
const ref = deleteSchoolRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteSchoolRef(dataConnect, deleteSchoolVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.school_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.school_delete);
});
```

## CreateCounselor
You can execute the `CreateCounselor` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createCounselor(vars: CreateCounselorVariables): MutationPromise<CreateCounselorData, CreateCounselorVariables>;

interface CreateCounselorRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateCounselorVariables): MutationRef<CreateCounselorData, CreateCounselorVariables>;
}
export const createCounselorRef: CreateCounselorRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createCounselor(dc: DataConnect, vars: CreateCounselorVariables): MutationPromise<CreateCounselorData, CreateCounselorVariables>;

interface CreateCounselorRef {
  ...
  (dc: DataConnect, vars: CreateCounselorVariables): MutationRef<CreateCounselorData, CreateCounselorVariables>;
}
export const createCounselorRef: CreateCounselorRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createCounselorRef:
```typescript
const name = createCounselorRef.operationName;
console.log(name);
```

### Variables
The `CreateCounselor` mutation requires an argument of type `CreateCounselorVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateCounselorVariables {
  name: string;
  email: string;
}
```
### Return Type
Recall that executing the `CreateCounselor` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateCounselorData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateCounselorData {
  counselor_insert: Counselor_Key;
}
```
### Using `CreateCounselor`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createCounselor, CreateCounselorVariables } from '@dataconnect/generated';

// The `CreateCounselor` mutation requires an argument of type `CreateCounselorVariables`:
const createCounselorVars: CreateCounselorVariables = {
  name: ..., 
  email: ..., 
};

// Call the `createCounselor()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createCounselor(createCounselorVars);
// Variables can be defined inline as well.
const { data } = await createCounselor({ name: ..., email: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createCounselor(dataConnect, createCounselorVars);

console.log(data.counselor_insert);

// Or, you can use the `Promise` API.
createCounselor(createCounselorVars).then((response) => {
  const data = response.data;
  console.log(data.counselor_insert);
});
```

### Using `CreateCounselor`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createCounselorRef, CreateCounselorVariables } from '@dataconnect/generated';

// The `CreateCounselor` mutation requires an argument of type `CreateCounselorVariables`:
const createCounselorVars: CreateCounselorVariables = {
  name: ..., 
  email: ..., 
};

// Call the `createCounselorRef()` function to get a reference to the mutation.
const ref = createCounselorRef(createCounselorVars);
// Variables can be defined inline as well.
const ref = createCounselorRef({ name: ..., email: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createCounselorRef(dataConnect, createCounselorVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.counselor_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.counselor_insert);
});
```

## UpdateCounselorOffice
You can execute the `UpdateCounselorOffice` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateCounselorOffice(vars: UpdateCounselorOfficeVariables): MutationPromise<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;

interface UpdateCounselorOfficeRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateCounselorOfficeVariables): MutationRef<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;
}
export const updateCounselorOfficeRef: UpdateCounselorOfficeRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateCounselorOffice(dc: DataConnect, vars: UpdateCounselorOfficeVariables): MutationPromise<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;

interface UpdateCounselorOfficeRef {
  ...
  (dc: DataConnect, vars: UpdateCounselorOfficeVariables): MutationRef<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;
}
export const updateCounselorOfficeRef: UpdateCounselorOfficeRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateCounselorOfficeRef:
```typescript
const name = updateCounselorOfficeRef.operationName;
console.log(name);
```

### Variables
The `UpdateCounselorOffice` mutation requires an argument of type `UpdateCounselorOfficeVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateCounselorOfficeVariables {
  id: UUIDString;
  location: string;
}
```
### Return Type
Recall that executing the `UpdateCounselorOffice` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateCounselorOfficeData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateCounselorOfficeData {
  counselor_update?: Counselor_Key | null;
}
```
### Using `UpdateCounselorOffice`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateCounselorOffice, UpdateCounselorOfficeVariables } from '@dataconnect/generated';

// The `UpdateCounselorOffice` mutation requires an argument of type `UpdateCounselorOfficeVariables`:
const updateCounselorOfficeVars: UpdateCounselorOfficeVariables = {
  id: ..., 
  location: ..., 
};

// Call the `updateCounselorOffice()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateCounselorOffice(updateCounselorOfficeVars);
// Variables can be defined inline as well.
const { data } = await updateCounselorOffice({ id: ..., location: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateCounselorOffice(dataConnect, updateCounselorOfficeVars);

console.log(data.counselor_update);

// Or, you can use the `Promise` API.
updateCounselorOffice(updateCounselorOfficeVars).then((response) => {
  const data = response.data;
  console.log(data.counselor_update);
});
```

### Using `UpdateCounselorOffice`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateCounselorOfficeRef, UpdateCounselorOfficeVariables } from '@dataconnect/generated';

// The `UpdateCounselorOffice` mutation requires an argument of type `UpdateCounselorOfficeVariables`:
const updateCounselorOfficeVars: UpdateCounselorOfficeVariables = {
  id: ..., 
  location: ..., 
};

// Call the `updateCounselorOfficeRef()` function to get a reference to the mutation.
const ref = updateCounselorOfficeRef(updateCounselorOfficeVars);
// Variables can be defined inline as well.
const ref = updateCounselorOfficeRef({ id: ..., location: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateCounselorOfficeRef(dataConnect, updateCounselorOfficeVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.counselor_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.counselor_update);
});
```

## DeleteCounselor
You can execute the `DeleteCounselor` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteCounselor(vars: DeleteCounselorVariables): MutationPromise<DeleteCounselorData, DeleteCounselorVariables>;

interface DeleteCounselorRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteCounselorVariables): MutationRef<DeleteCounselorData, DeleteCounselorVariables>;
}
export const deleteCounselorRef: DeleteCounselorRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteCounselor(dc: DataConnect, vars: DeleteCounselorVariables): MutationPromise<DeleteCounselorData, DeleteCounselorVariables>;

interface DeleteCounselorRef {
  ...
  (dc: DataConnect, vars: DeleteCounselorVariables): MutationRef<DeleteCounselorData, DeleteCounselorVariables>;
}
export const deleteCounselorRef: DeleteCounselorRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteCounselorRef:
```typescript
const name = deleteCounselorRef.operationName;
console.log(name);
```

### Variables
The `DeleteCounselor` mutation requires an argument of type `DeleteCounselorVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteCounselorVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteCounselor` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteCounselorData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteCounselorData {
  counselor_delete?: Counselor_Key | null;
}
```
### Using `DeleteCounselor`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteCounselor, DeleteCounselorVariables } from '@dataconnect/generated';

// The `DeleteCounselor` mutation requires an argument of type `DeleteCounselorVariables`:
const deleteCounselorVars: DeleteCounselorVariables = {
  id: ..., 
};

// Call the `deleteCounselor()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteCounselor(deleteCounselorVars);
// Variables can be defined inline as well.
const { data } = await deleteCounselor({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteCounselor(dataConnect, deleteCounselorVars);

console.log(data.counselor_delete);

// Or, you can use the `Promise` API.
deleteCounselor(deleteCounselorVars).then((response) => {
  const data = response.data;
  console.log(data.counselor_delete);
});
```

### Using `DeleteCounselor`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteCounselorRef, DeleteCounselorVariables } from '@dataconnect/generated';

// The `DeleteCounselor` mutation requires an argument of type `DeleteCounselorVariables`:
const deleteCounselorVars: DeleteCounselorVariables = {
  id: ..., 
};

// Call the `deleteCounselorRef()` function to get a reference to the mutation.
const ref = deleteCounselorRef(deleteCounselorVars);
// Variables can be defined inline as well.
const ref = deleteCounselorRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteCounselorRef(dataConnect, deleteCounselorVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.counselor_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.counselor_delete);
});
```

## CreateWellnessEntry
You can execute the `CreateWellnessEntry` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createWellnessEntry(vars: CreateWellnessEntryVariables): MutationPromise<CreateWellnessEntryData, CreateWellnessEntryVariables>;

interface CreateWellnessEntryRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateWellnessEntryVariables): MutationRef<CreateWellnessEntryData, CreateWellnessEntryVariables>;
}
export const createWellnessEntryRef: CreateWellnessEntryRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createWellnessEntry(dc: DataConnect, vars: CreateWellnessEntryVariables): MutationPromise<CreateWellnessEntryData, CreateWellnessEntryVariables>;

interface CreateWellnessEntryRef {
  ...
  (dc: DataConnect, vars: CreateWellnessEntryVariables): MutationRef<CreateWellnessEntryData, CreateWellnessEntryVariables>;
}
export const createWellnessEntryRef: CreateWellnessEntryRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createWellnessEntryRef:
```typescript
const name = createWellnessEntryRef.operationName;
console.log(name);
```

### Variables
The `CreateWellnessEntry` mutation requires an argument of type `CreateWellnessEntryVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateWellnessEntryVariables {
  studentId: UUIDString;
  mood: number;
  stress: number;
}
```
### Return Type
Recall that executing the `CreateWellnessEntry` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateWellnessEntryData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateWellnessEntryData {
  wellnessEntry_insert: WellnessEntry_Key;
}
```
### Using `CreateWellnessEntry`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createWellnessEntry, CreateWellnessEntryVariables } from '@dataconnect/generated';

// The `CreateWellnessEntry` mutation requires an argument of type `CreateWellnessEntryVariables`:
const createWellnessEntryVars: CreateWellnessEntryVariables = {
  studentId: ..., 
  mood: ..., 
  stress: ..., 
};

// Call the `createWellnessEntry()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createWellnessEntry(createWellnessEntryVars);
// Variables can be defined inline as well.
const { data } = await createWellnessEntry({ studentId: ..., mood: ..., stress: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createWellnessEntry(dataConnect, createWellnessEntryVars);

console.log(data.wellnessEntry_insert);

// Or, you can use the `Promise` API.
createWellnessEntry(createWellnessEntryVars).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntry_insert);
});
```

### Using `CreateWellnessEntry`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createWellnessEntryRef, CreateWellnessEntryVariables } from '@dataconnect/generated';

// The `CreateWellnessEntry` mutation requires an argument of type `CreateWellnessEntryVariables`:
const createWellnessEntryVars: CreateWellnessEntryVariables = {
  studentId: ..., 
  mood: ..., 
  stress: ..., 
};

// Call the `createWellnessEntryRef()` function to get a reference to the mutation.
const ref = createWellnessEntryRef(createWellnessEntryVars);
// Variables can be defined inline as well.
const ref = createWellnessEntryRef({ studentId: ..., mood: ..., stress: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createWellnessEntryRef(dataConnect, createWellnessEntryVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.wellnessEntry_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntry_insert);
});
```

## UpdateWellnessNotes
You can execute the `UpdateWellnessNotes` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateWellnessNotes(vars: UpdateWellnessNotesVariables): MutationPromise<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;

interface UpdateWellnessNotesRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateWellnessNotesVariables): MutationRef<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;
}
export const updateWellnessNotesRef: UpdateWellnessNotesRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateWellnessNotes(dc: DataConnect, vars: UpdateWellnessNotesVariables): MutationPromise<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;

interface UpdateWellnessNotesRef {
  ...
  (dc: DataConnect, vars: UpdateWellnessNotesVariables): MutationRef<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;
}
export const updateWellnessNotesRef: UpdateWellnessNotesRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateWellnessNotesRef:
```typescript
const name = updateWellnessNotesRef.operationName;
console.log(name);
```

### Variables
The `UpdateWellnessNotes` mutation requires an argument of type `UpdateWellnessNotesVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateWellnessNotesVariables {
  id: UUIDString;
  notes: string;
}
```
### Return Type
Recall that executing the `UpdateWellnessNotes` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateWellnessNotesData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateWellnessNotesData {
  wellnessEntry_update?: WellnessEntry_Key | null;
}
```
### Using `UpdateWellnessNotes`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateWellnessNotes, UpdateWellnessNotesVariables } from '@dataconnect/generated';

// The `UpdateWellnessNotes` mutation requires an argument of type `UpdateWellnessNotesVariables`:
const updateWellnessNotesVars: UpdateWellnessNotesVariables = {
  id: ..., 
  notes: ..., 
};

// Call the `updateWellnessNotes()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateWellnessNotes(updateWellnessNotesVars);
// Variables can be defined inline as well.
const { data } = await updateWellnessNotes({ id: ..., notes: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateWellnessNotes(dataConnect, updateWellnessNotesVars);

console.log(data.wellnessEntry_update);

// Or, you can use the `Promise` API.
updateWellnessNotes(updateWellnessNotesVars).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntry_update);
});
```

### Using `UpdateWellnessNotes`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateWellnessNotesRef, UpdateWellnessNotesVariables } from '@dataconnect/generated';

// The `UpdateWellnessNotes` mutation requires an argument of type `UpdateWellnessNotesVariables`:
const updateWellnessNotesVars: UpdateWellnessNotesVariables = {
  id: ..., 
  notes: ..., 
};

// Call the `updateWellnessNotesRef()` function to get a reference to the mutation.
const ref = updateWellnessNotesRef(updateWellnessNotesVars);
// Variables can be defined inline as well.
const ref = updateWellnessNotesRef({ id: ..., notes: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateWellnessNotesRef(dataConnect, updateWellnessNotesVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.wellnessEntry_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntry_update);
});
```

## DeleteWellnessEntry
You can execute the `DeleteWellnessEntry` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteWellnessEntry(vars: DeleteWellnessEntryVariables): MutationPromise<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;

interface DeleteWellnessEntryRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteWellnessEntryVariables): MutationRef<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;
}
export const deleteWellnessEntryRef: DeleteWellnessEntryRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteWellnessEntry(dc: DataConnect, vars: DeleteWellnessEntryVariables): MutationPromise<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;

interface DeleteWellnessEntryRef {
  ...
  (dc: DataConnect, vars: DeleteWellnessEntryVariables): MutationRef<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;
}
export const deleteWellnessEntryRef: DeleteWellnessEntryRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteWellnessEntryRef:
```typescript
const name = deleteWellnessEntryRef.operationName;
console.log(name);
```

### Variables
The `DeleteWellnessEntry` mutation requires an argument of type `DeleteWellnessEntryVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteWellnessEntryVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteWellnessEntry` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteWellnessEntryData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteWellnessEntryData {
  wellnessEntry_delete?: WellnessEntry_Key | null;
}
```
### Using `DeleteWellnessEntry`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteWellnessEntry, DeleteWellnessEntryVariables } from '@dataconnect/generated';

// The `DeleteWellnessEntry` mutation requires an argument of type `DeleteWellnessEntryVariables`:
const deleteWellnessEntryVars: DeleteWellnessEntryVariables = {
  id: ..., 
};

// Call the `deleteWellnessEntry()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteWellnessEntry(deleteWellnessEntryVars);
// Variables can be defined inline as well.
const { data } = await deleteWellnessEntry({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteWellnessEntry(dataConnect, deleteWellnessEntryVars);

console.log(data.wellnessEntry_delete);

// Or, you can use the `Promise` API.
deleteWellnessEntry(deleteWellnessEntryVars).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntry_delete);
});
```

### Using `DeleteWellnessEntry`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteWellnessEntryRef, DeleteWellnessEntryVariables } from '@dataconnect/generated';

// The `DeleteWellnessEntry` mutation requires an argument of type `DeleteWellnessEntryVariables`:
const deleteWellnessEntryVars: DeleteWellnessEntryVariables = {
  id: ..., 
};

// Call the `deleteWellnessEntryRef()` function to get a reference to the mutation.
const ref = deleteWellnessEntryRef(deleteWellnessEntryVars);
// Variables can be defined inline as well.
const ref = deleteWellnessEntryRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteWellnessEntryRef(dataConnect, deleteWellnessEntryVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.wellnessEntry_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessEntry_delete);
});
```

## CreateAlert
You can execute the `CreateAlert` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createAlert(vars: CreateAlertVariables): MutationPromise<CreateAlertData, CreateAlertVariables>;

interface CreateAlertRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateAlertVariables): MutationRef<CreateAlertData, CreateAlertVariables>;
}
export const createAlertRef: CreateAlertRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createAlert(dc: DataConnect, vars: CreateAlertVariables): MutationPromise<CreateAlertData, CreateAlertVariables>;

interface CreateAlertRef {
  ...
  (dc: DataConnect, vars: CreateAlertVariables): MutationRef<CreateAlertData, CreateAlertVariables>;
}
export const createAlertRef: CreateAlertRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createAlertRef:
```typescript
const name = createAlertRef.operationName;
console.log(name);
```

### Variables
The `CreateAlert` mutation requires an argument of type `CreateAlertVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateAlertVariables {
  studentId: UUIDString;
  severity: string;
}
```
### Return Type
Recall that executing the `CreateAlert` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateAlertData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateAlertData {
  alert_insert: Alert_Key;
}
```
### Using `CreateAlert`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createAlert, CreateAlertVariables } from '@dataconnect/generated';

// The `CreateAlert` mutation requires an argument of type `CreateAlertVariables`:
const createAlertVars: CreateAlertVariables = {
  studentId: ..., 
  severity: ..., 
};

// Call the `createAlert()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createAlert(createAlertVars);
// Variables can be defined inline as well.
const { data } = await createAlert({ studentId: ..., severity: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createAlert(dataConnect, createAlertVars);

console.log(data.alert_insert);

// Or, you can use the `Promise` API.
createAlert(createAlertVars).then((response) => {
  const data = response.data;
  console.log(data.alert_insert);
});
```

### Using `CreateAlert`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createAlertRef, CreateAlertVariables } from '@dataconnect/generated';

// The `CreateAlert` mutation requires an argument of type `CreateAlertVariables`:
const createAlertVars: CreateAlertVariables = {
  studentId: ..., 
  severity: ..., 
};

// Call the `createAlertRef()` function to get a reference to the mutation.
const ref = createAlertRef(createAlertVars);
// Variables can be defined inline as well.
const ref = createAlertRef({ studentId: ..., severity: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createAlertRef(dataConnect, createAlertVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.alert_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.alert_insert);
});
```

## ResolveAlert
You can execute the `ResolveAlert` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
resolveAlert(vars: ResolveAlertVariables): MutationPromise<ResolveAlertData, ResolveAlertVariables>;

interface ResolveAlertRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: ResolveAlertVariables): MutationRef<ResolveAlertData, ResolveAlertVariables>;
}
export const resolveAlertRef: ResolveAlertRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
resolveAlert(dc: DataConnect, vars: ResolveAlertVariables): MutationPromise<ResolveAlertData, ResolveAlertVariables>;

interface ResolveAlertRef {
  ...
  (dc: DataConnect, vars: ResolveAlertVariables): MutationRef<ResolveAlertData, ResolveAlertVariables>;
}
export const resolveAlertRef: ResolveAlertRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the resolveAlertRef:
```typescript
const name = resolveAlertRef.operationName;
console.log(name);
```

### Variables
The `ResolveAlert` mutation requires an argument of type `ResolveAlertVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ResolveAlertVariables {
  id: UUIDString;
  notes: string;
}
```
### Return Type
Recall that executing the `ResolveAlert` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ResolveAlertData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ResolveAlertData {
  alert_update?: Alert_Key | null;
}
```
### Using `ResolveAlert`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, resolveAlert, ResolveAlertVariables } from '@dataconnect/generated';

// The `ResolveAlert` mutation requires an argument of type `ResolveAlertVariables`:
const resolveAlertVars: ResolveAlertVariables = {
  id: ..., 
  notes: ..., 
};

// Call the `resolveAlert()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await resolveAlert(resolveAlertVars);
// Variables can be defined inline as well.
const { data } = await resolveAlert({ id: ..., notes: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await resolveAlert(dataConnect, resolveAlertVars);

console.log(data.alert_update);

// Or, you can use the `Promise` API.
resolveAlert(resolveAlertVars).then((response) => {
  const data = response.data;
  console.log(data.alert_update);
});
```

### Using `ResolveAlert`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, resolveAlertRef, ResolveAlertVariables } from '@dataconnect/generated';

// The `ResolveAlert` mutation requires an argument of type `ResolveAlertVariables`:
const resolveAlertVars: ResolveAlertVariables = {
  id: ..., 
  notes: ..., 
};

// Call the `resolveAlertRef()` function to get a reference to the mutation.
const ref = resolveAlertRef(resolveAlertVars);
// Variables can be defined inline as well.
const ref = resolveAlertRef({ id: ..., notes: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = resolveAlertRef(dataConnect, resolveAlertVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.alert_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.alert_update);
});
```

## DeleteAlert
You can execute the `DeleteAlert` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteAlert(vars: DeleteAlertVariables): MutationPromise<DeleteAlertData, DeleteAlertVariables>;

interface DeleteAlertRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteAlertVariables): MutationRef<DeleteAlertData, DeleteAlertVariables>;
}
export const deleteAlertRef: DeleteAlertRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteAlert(dc: DataConnect, vars: DeleteAlertVariables): MutationPromise<DeleteAlertData, DeleteAlertVariables>;

interface DeleteAlertRef {
  ...
  (dc: DataConnect, vars: DeleteAlertVariables): MutationRef<DeleteAlertData, DeleteAlertVariables>;
}
export const deleteAlertRef: DeleteAlertRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteAlertRef:
```typescript
const name = deleteAlertRef.operationName;
console.log(name);
```

### Variables
The `DeleteAlert` mutation requires an argument of type `DeleteAlertVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteAlertVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteAlert` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteAlertData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteAlertData {
  alert_delete?: Alert_Key | null;
}
```
### Using `DeleteAlert`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteAlert, DeleteAlertVariables } from '@dataconnect/generated';

// The `DeleteAlert` mutation requires an argument of type `DeleteAlertVariables`:
const deleteAlertVars: DeleteAlertVariables = {
  id: ..., 
};

// Call the `deleteAlert()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteAlert(deleteAlertVars);
// Variables can be defined inline as well.
const { data } = await deleteAlert({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteAlert(dataConnect, deleteAlertVars);

console.log(data.alert_delete);

// Or, you can use the `Promise` API.
deleteAlert(deleteAlertVars).then((response) => {
  const data = response.data;
  console.log(data.alert_delete);
});
```

### Using `DeleteAlert`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteAlertRef, DeleteAlertVariables } from '@dataconnect/generated';

// The `DeleteAlert` mutation requires an argument of type `DeleteAlertVariables`:
const deleteAlertVars: DeleteAlertVariables = {
  id: ..., 
};

// Call the `deleteAlertRef()` function to get a reference to the mutation.
const ref = deleteAlertRef(deleteAlertVars);
// Variables can be defined inline as well.
const ref = deleteAlertRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteAlertRef(dataConnect, deleteAlertVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.alert_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.alert_delete);
});
```

## CreateWellnessTip
You can execute the `CreateWellnessTip` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createWellnessTip(vars: CreateWellnessTipVariables): MutationPromise<CreateWellnessTipData, CreateWellnessTipVariables>;

interface CreateWellnessTipRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateWellnessTipVariables): MutationRef<CreateWellnessTipData, CreateWellnessTipVariables>;
}
export const createWellnessTipRef: CreateWellnessTipRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createWellnessTip(dc: DataConnect, vars: CreateWellnessTipVariables): MutationPromise<CreateWellnessTipData, CreateWellnessTipVariables>;

interface CreateWellnessTipRef {
  ...
  (dc: DataConnect, vars: CreateWellnessTipVariables): MutationRef<CreateWellnessTipData, CreateWellnessTipVariables>;
}
export const createWellnessTipRef: CreateWellnessTipRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createWellnessTipRef:
```typescript
const name = createWellnessTipRef.operationName;
console.log(name);
```

### Variables
The `CreateWellnessTip` mutation requires an argument of type `CreateWellnessTipVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateWellnessTipVariables {
  title: string;
  content: string;
  category: string;
}
```
### Return Type
Recall that executing the `CreateWellnessTip` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateWellnessTipData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateWellnessTipData {
  wellnessTip_insert: WellnessTip_Key;
}
```
### Using `CreateWellnessTip`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createWellnessTip, CreateWellnessTipVariables } from '@dataconnect/generated';

// The `CreateWellnessTip` mutation requires an argument of type `CreateWellnessTipVariables`:
const createWellnessTipVars: CreateWellnessTipVariables = {
  title: ..., 
  content: ..., 
  category: ..., 
};

// Call the `createWellnessTip()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createWellnessTip(createWellnessTipVars);
// Variables can be defined inline as well.
const { data } = await createWellnessTip({ title: ..., content: ..., category: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createWellnessTip(dataConnect, createWellnessTipVars);

console.log(data.wellnessTip_insert);

// Or, you can use the `Promise` API.
createWellnessTip(createWellnessTipVars).then((response) => {
  const data = response.data;
  console.log(data.wellnessTip_insert);
});
```

### Using `CreateWellnessTip`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createWellnessTipRef, CreateWellnessTipVariables } from '@dataconnect/generated';

// The `CreateWellnessTip` mutation requires an argument of type `CreateWellnessTipVariables`:
const createWellnessTipVars: CreateWellnessTipVariables = {
  title: ..., 
  content: ..., 
  category: ..., 
};

// Call the `createWellnessTipRef()` function to get a reference to the mutation.
const ref = createWellnessTipRef(createWellnessTipVars);
// Variables can be defined inline as well.
const ref = createWellnessTipRef({ title: ..., content: ..., category: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createWellnessTipRef(dataConnect, createWellnessTipVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.wellnessTip_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessTip_insert);
});
```

## UpdateWellnessTip
You can execute the `UpdateWellnessTip` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateWellnessTip(vars: UpdateWellnessTipVariables): MutationPromise<UpdateWellnessTipData, UpdateWellnessTipVariables>;

interface UpdateWellnessTipRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateWellnessTipVariables): MutationRef<UpdateWellnessTipData, UpdateWellnessTipVariables>;
}
export const updateWellnessTipRef: UpdateWellnessTipRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateWellnessTip(dc: DataConnect, vars: UpdateWellnessTipVariables): MutationPromise<UpdateWellnessTipData, UpdateWellnessTipVariables>;

interface UpdateWellnessTipRef {
  ...
  (dc: DataConnect, vars: UpdateWellnessTipVariables): MutationRef<UpdateWellnessTipData, UpdateWellnessTipVariables>;
}
export const updateWellnessTipRef: UpdateWellnessTipRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateWellnessTipRef:
```typescript
const name = updateWellnessTipRef.operationName;
console.log(name);
```

### Variables
The `UpdateWellnessTip` mutation requires an argument of type `UpdateWellnessTipVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateWellnessTipVariables {
  id: UUIDString;
  link: string;
}
```
### Return Type
Recall that executing the `UpdateWellnessTip` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateWellnessTipData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateWellnessTipData {
  wellnessTip_update?: WellnessTip_Key | null;
}
```
### Using `UpdateWellnessTip`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateWellnessTip, UpdateWellnessTipVariables } from '@dataconnect/generated';

// The `UpdateWellnessTip` mutation requires an argument of type `UpdateWellnessTipVariables`:
const updateWellnessTipVars: UpdateWellnessTipVariables = {
  id: ..., 
  link: ..., 
};

// Call the `updateWellnessTip()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateWellnessTip(updateWellnessTipVars);
// Variables can be defined inline as well.
const { data } = await updateWellnessTip({ id: ..., link: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateWellnessTip(dataConnect, updateWellnessTipVars);

console.log(data.wellnessTip_update);

// Or, you can use the `Promise` API.
updateWellnessTip(updateWellnessTipVars).then((response) => {
  const data = response.data;
  console.log(data.wellnessTip_update);
});
```

### Using `UpdateWellnessTip`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateWellnessTipRef, UpdateWellnessTipVariables } from '@dataconnect/generated';

// The `UpdateWellnessTip` mutation requires an argument of type `UpdateWellnessTipVariables`:
const updateWellnessTipVars: UpdateWellnessTipVariables = {
  id: ..., 
  link: ..., 
};

// Call the `updateWellnessTipRef()` function to get a reference to the mutation.
const ref = updateWellnessTipRef(updateWellnessTipVars);
// Variables can be defined inline as well.
const ref = updateWellnessTipRef({ id: ..., link: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateWellnessTipRef(dataConnect, updateWellnessTipVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.wellnessTip_update);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessTip_update);
});
```

## DeleteWellnessTip
You can execute the `DeleteWellnessTip` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
deleteWellnessTip(vars: DeleteWellnessTipVariables): MutationPromise<DeleteWellnessTipData, DeleteWellnessTipVariables>;

interface DeleteWellnessTipRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteWellnessTipVariables): MutationRef<DeleteWellnessTipData, DeleteWellnessTipVariables>;
}
export const deleteWellnessTipRef: DeleteWellnessTipRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
deleteWellnessTip(dc: DataConnect, vars: DeleteWellnessTipVariables): MutationPromise<DeleteWellnessTipData, DeleteWellnessTipVariables>;

interface DeleteWellnessTipRef {
  ...
  (dc: DataConnect, vars: DeleteWellnessTipVariables): MutationRef<DeleteWellnessTipData, DeleteWellnessTipVariables>;
}
export const deleteWellnessTipRef: DeleteWellnessTipRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the deleteWellnessTipRef:
```typescript
const name = deleteWellnessTipRef.operationName;
console.log(name);
```

### Variables
The `DeleteWellnessTip` mutation requires an argument of type `DeleteWellnessTipVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface DeleteWellnessTipVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `DeleteWellnessTip` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `DeleteWellnessTipData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface DeleteWellnessTipData {
  wellnessTip_delete?: WellnessTip_Key | null;
}
```
### Using `DeleteWellnessTip`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, deleteWellnessTip, DeleteWellnessTipVariables } from '@dataconnect/generated';

// The `DeleteWellnessTip` mutation requires an argument of type `DeleteWellnessTipVariables`:
const deleteWellnessTipVars: DeleteWellnessTipVariables = {
  id: ..., 
};

// Call the `deleteWellnessTip()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await deleteWellnessTip(deleteWellnessTipVars);
// Variables can be defined inline as well.
const { data } = await deleteWellnessTip({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await deleteWellnessTip(dataConnect, deleteWellnessTipVars);

console.log(data.wellnessTip_delete);

// Or, you can use the `Promise` API.
deleteWellnessTip(deleteWellnessTipVars).then((response) => {
  const data = response.data;
  console.log(data.wellnessTip_delete);
});
```

### Using `DeleteWellnessTip`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, deleteWellnessTipRef, DeleteWellnessTipVariables } from '@dataconnect/generated';

// The `DeleteWellnessTip` mutation requires an argument of type `DeleteWellnessTipVariables`:
const deleteWellnessTipVars: DeleteWellnessTipVariables = {
  id: ..., 
};

// Call the `deleteWellnessTipRef()` function to get a reference to the mutation.
const ref = deleteWellnessTipRef(deleteWellnessTipVars);
// Variables can be defined inline as well.
const ref = deleteWellnessTipRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = deleteWellnessTipRef(dataConnect, deleteWellnessTipVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.wellnessTip_delete);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.wellnessTip_delete);
});
```

