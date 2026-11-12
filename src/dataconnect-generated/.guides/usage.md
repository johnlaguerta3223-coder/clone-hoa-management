# Basic Usage

Always prioritize using a supported framework over using the generated SDK
directly. Supported frameworks simplify the developer experience and help ensure
best practices are followed.




### React
For each operation, there is a wrapper hook that can be used to call the operation.

Here are all of the hooks that get generated:
```ts
import { useCreateStudentData, useUpdateStudentGrade, useDeleteStudent, useGetStudent, useListStudents, useCreateSchoolData, useUpdateSchoolAddress, useDeleteSchool, useGetSchool, useListSchools } from '@dataconnect/generated/react';
// The types of these hooks are available in react/index.d.ts

const { data, isPending, isSuccess, isError, error } = useCreateStudentData(createStudentDataVars);

const { data, isPending, isSuccess, isError, error } = useUpdateStudentGrade(updateStudentGradeVars);

const { data, isPending, isSuccess, isError, error } = useDeleteStudent(deleteStudentVars);

const { data, isPending, isSuccess, isError, error } = useGetStudent(getStudentVars);

const { data, isPending, isSuccess, isError, error } = useListStudents();

const { data, isPending, isSuccess, isError, error } = useCreateSchoolData(createSchoolDataVars);

const { data, isPending, isSuccess, isError, error } = useUpdateSchoolAddress(updateSchoolAddressVars);

const { data, isPending, isSuccess, isError, error } = useDeleteSchool(deleteSchoolVars);

const { data, isPending, isSuccess, isError, error } = useGetSchool(getSchoolVars);

const { data, isPending, isSuccess, isError, error } = useListSchools();

```

Here's an example from a different generated SDK:

```ts
import { useListAllMovies } from '@dataconnect/generated/react';

function MyComponent() {
  const { isLoading, data, error } = useListAllMovies();
  if(isLoading) {
    return <div>Loading...</div>
  }
  if(error) {
    return <div> An Error Occurred: {error} </div>
  }
}

// App.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MyComponent from './my-component';

function App() {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>
    <MyComponent />
  </QueryClientProvider>
}
```



## Advanced Usage
If a user is not using a supported framework, they can use the generated SDK directly.

Here's an example of how to use it with the first 5 operations:

```js
import { createStudentData, updateStudentGrade, deleteStudent, getStudent, listStudents, createSchoolData, updateSchoolAddress, deleteSchool, getSchool, listSchools } from '@dataconnect/generated';


// Operation CreateStudentData:  For variables, look at type CreateStudentDataVars in ../index.d.ts
const { data } = await CreateStudentData(dataConnect, createStudentDataVars);

// Operation UpdateStudentGrade:  For variables, look at type UpdateStudentGradeVars in ../index.d.ts
const { data } = await UpdateStudentGrade(dataConnect, updateStudentGradeVars);

// Operation DeleteStudent:  For variables, look at type DeleteStudentVars in ../index.d.ts
const { data } = await DeleteStudent(dataConnect, deleteStudentVars);

// Operation GetStudent:  For variables, look at type GetStudentVars in ../index.d.ts
const { data } = await GetStudent(dataConnect, getStudentVars);

// Operation ListStudents: 
const { data } = await ListStudents(dataConnect);

// Operation CreateSchoolData:  For variables, look at type CreateSchoolDataVars in ../index.d.ts
const { data } = await CreateSchoolData(dataConnect, createSchoolDataVars);

// Operation UpdateSchoolAddress:  For variables, look at type UpdateSchoolAddressVars in ../index.d.ts
const { data } = await UpdateSchoolAddress(dataConnect, updateSchoolAddressVars);

// Operation DeleteSchool:  For variables, look at type DeleteSchoolVars in ../index.d.ts
const { data } = await DeleteSchool(dataConnect, deleteSchoolVars);

// Operation GetSchool:  For variables, look at type GetSchoolVars in ../index.d.ts
const { data } = await GetSchool(dataConnect, getSchoolVars);

// Operation ListSchools: 
const { data } = await ListSchools(dataConnect);


```