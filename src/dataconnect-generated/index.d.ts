import { ConnectorConfig, DataConnect, QueryRef, QueryPromise, ExecuteQueryOptions, MutationRef, MutationPromise, DataConnectSettings } from 'firebase/data-connect';

export const connectorConfig: ConnectorConfig;
export const dataConnectSettings: DataConnectSettings;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;




export interface Alert_Key {
  id: UUIDString;
  __typename?: 'Alert_Key';
}

export interface Counselor_Key {
  id: UUIDString;
  __typename?: 'Counselor_Key';
}

export interface CreateAlertData {
  alert_insert: Alert_Key;
}

export interface CreateAlertVariables {
  studentId: UUIDString;
  severity: string;
}

export interface CreateCounselorData {
  counselor_insert: Counselor_Key;
}

export interface CreateCounselorVariables {
  name: string;
  email: string;
}

export interface CreateSchoolDataData {
  school_insert: School_Key;
}

export interface CreateSchoolDataVariables {
  name: string;
  district: string;
}

export interface CreateStudentDataData {
  student_insert: Student_Key;
}

export interface CreateStudentDataVariables {
  name: string;
  email: string;
  gradeLevel: number;
}

export interface CreateWellnessEntryData {
  wellnessEntry_insert: WellnessEntry_Key;
}

export interface CreateWellnessEntryVariables {
  studentId: UUIDString;
  mood: number;
  stress: number;
}

export interface CreateWellnessTipData {
  wellnessTip_insert: WellnessTip_Key;
}

export interface CreateWellnessTipVariables {
  title: string;
  content: string;
  category: string;
}

export interface DeleteAlertData {
  alert_delete?: Alert_Key | null;
}

export interface DeleteAlertVariables {
  id: UUIDString;
}

export interface DeleteCounselorData {
  counselor_delete?: Counselor_Key | null;
}

export interface DeleteCounselorVariables {
  id: UUIDString;
}

export interface DeleteSchoolData {
  school_delete?: School_Key | null;
}

export interface DeleteSchoolVariables {
  id: UUIDString;
}

export interface DeleteStudentData {
  student_delete?: Student_Key | null;
}

export interface DeleteStudentVariables {
  id: UUIDString;
}

export interface DeleteWellnessEntryData {
  wellnessEntry_delete?: WellnessEntry_Key | null;
}

export interface DeleteWellnessEntryVariables {
  id: UUIDString;
}

export interface DeleteWellnessTipData {
  wellnessTip_delete?: WellnessTip_Key | null;
}

export interface DeleteWellnessTipVariables {
  id: UUIDString;
}

export interface GetAlertData {
  alert?: {
    severityLevel: string;
    resolvedStatus?: boolean | null;
    counselorNotes?: string | null;
  };
}

export interface GetAlertVariables {
  id: UUIDString;
}

export interface GetCounselorData {
  counselor?: {
    name: string;
    email: string;
    officeLocation?: string | null;
  };
}

export interface GetCounselorVariables {
  id: UUIDString;
}

export interface GetSchoolData {
  school?: {
    name: string;
    districtName: string;
    address?: string | null;
  };
}

export interface GetSchoolVariables {
  id: UUIDString;
}

export interface GetStudentData {
  student?: {
    name: string;
    email: string;
    gradeLevel: number;
  };
}

export interface GetStudentVariables {
  id: UUIDString;
}

export interface GetWellnessEntryData {
  wellnessEntry?: {
    moodScore: number;
    stressLevel: number;
    notes?: string | null;
  };
}

export interface GetWellnessEntryVariables {
  id: UUIDString;
}

export interface GetWellnessTipData {
  wellnessTip?: {
    title: string;
    content: string;
    category: string;
  };
}

export interface GetWellnessTipVariables {
  id: UUIDString;
}

export interface ListAlertsData {
  alerts: ({
    severityLevel: string;
    triggerDate: TimestampString;
  })[];
}

export interface ListCounselorsData {
  counselors: ({
    name: string;
    email: string;
  })[];
}

export interface ListSchoolsData {
  schools: ({
    name: string;
    districtName: string;
  })[];
}

export interface ListStudentsData {
  students: ({
    name: string;
    email: string;
    gradeLevel: number;
  })[];
}

export interface ListWellnessEntriesData {
  wellnessEntries: ({
    timestamp: TimestampString;
    moodScore: number;
    stressLevel: number;
  })[];
}

export interface ListWellnessTipsData {
  wellnessTips: ({
    title: string;
    category: string;
  })[];
}

export interface ResolveAlertData {
  alert_update?: Alert_Key | null;
}

export interface ResolveAlertVariables {
  id: UUIDString;
  notes: string;
}

export interface School_Key {
  id: UUIDString;
  __typename?: 'School_Key';
}

export interface Student_Key {
  id: UUIDString;
  __typename?: 'Student_Key';
}

export interface UpdateCounselorOfficeData {
  counselor_update?: Counselor_Key | null;
}

export interface UpdateCounselorOfficeVariables {
  id: UUIDString;
  location: string;
}

export interface UpdateSchoolAddressData {
  school_update?: School_Key | null;
}

export interface UpdateSchoolAddressVariables {
  id: UUIDString;
  address: string;
}

export interface UpdateStudentGradeData {
  student_update?: Student_Key | null;
}

export interface UpdateStudentGradeVariables {
  id: UUIDString;
  newGrade: number;
}

export interface UpdateWellnessNotesData {
  wellnessEntry_update?: WellnessEntry_Key | null;
}

export interface UpdateWellnessNotesVariables {
  id: UUIDString;
  notes: string;
}

export interface UpdateWellnessTipData {
  wellnessTip_update?: WellnessTip_Key | null;
}

export interface UpdateWellnessTipVariables {
  id: UUIDString;
  link: string;
}

export interface WellnessEntry_Key {
  id: UUIDString;
  __typename?: 'WellnessEntry_Key';
}

export interface WellnessTip_Key {
  id: UUIDString;
  __typename?: 'WellnessTip_Key';
}

interface CreateStudentDataRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateStudentDataVariables): MutationRef<CreateStudentDataData, CreateStudentDataVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateStudentDataVariables): MutationRef<CreateStudentDataData, CreateStudentDataVariables>;
  operationName: string;
}
export const createStudentDataRef: CreateStudentDataRef;

export function createStudentData(vars: CreateStudentDataVariables): MutationPromise<CreateStudentDataData, CreateStudentDataVariables>;
export function createStudentData(dc: DataConnect, vars: CreateStudentDataVariables): MutationPromise<CreateStudentDataData, CreateStudentDataVariables>;

interface UpdateStudentGradeRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateStudentGradeVariables): MutationRef<UpdateStudentGradeData, UpdateStudentGradeVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateStudentGradeVariables): MutationRef<UpdateStudentGradeData, UpdateStudentGradeVariables>;
  operationName: string;
}
export const updateStudentGradeRef: UpdateStudentGradeRef;

export function updateStudentGrade(vars: UpdateStudentGradeVariables): MutationPromise<UpdateStudentGradeData, UpdateStudentGradeVariables>;
export function updateStudentGrade(dc: DataConnect, vars: UpdateStudentGradeVariables): MutationPromise<UpdateStudentGradeData, UpdateStudentGradeVariables>;

interface DeleteStudentRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteStudentVariables): MutationRef<DeleteStudentData, DeleteStudentVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteStudentVariables): MutationRef<DeleteStudentData, DeleteStudentVariables>;
  operationName: string;
}
export const deleteStudentRef: DeleteStudentRef;

export function deleteStudent(vars: DeleteStudentVariables): MutationPromise<DeleteStudentData, DeleteStudentVariables>;
export function deleteStudent(dc: DataConnect, vars: DeleteStudentVariables): MutationPromise<DeleteStudentData, DeleteStudentVariables>;

interface GetStudentRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetStudentVariables): QueryRef<GetStudentData, GetStudentVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetStudentVariables): QueryRef<GetStudentData, GetStudentVariables>;
  operationName: string;
}
export const getStudentRef: GetStudentRef;

export function getStudent(vars: GetStudentVariables, options?: ExecuteQueryOptions): QueryPromise<GetStudentData, GetStudentVariables>;
export function getStudent(dc: DataConnect, vars: GetStudentVariables, options?: ExecuteQueryOptions): QueryPromise<GetStudentData, GetStudentVariables>;

interface ListStudentsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListStudentsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListStudentsData, undefined>;
  operationName: string;
}
export const listStudentsRef: ListStudentsRef;

export function listStudents(options?: ExecuteQueryOptions): QueryPromise<ListStudentsData, undefined>;
export function listStudents(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListStudentsData, undefined>;

interface CreateSchoolDataRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateSchoolDataVariables): MutationRef<CreateSchoolDataData, CreateSchoolDataVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateSchoolDataVariables): MutationRef<CreateSchoolDataData, CreateSchoolDataVariables>;
  operationName: string;
}
export const createSchoolDataRef: CreateSchoolDataRef;

export function createSchoolData(vars: CreateSchoolDataVariables): MutationPromise<CreateSchoolDataData, CreateSchoolDataVariables>;
export function createSchoolData(dc: DataConnect, vars: CreateSchoolDataVariables): MutationPromise<CreateSchoolDataData, CreateSchoolDataVariables>;

interface UpdateSchoolAddressRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateSchoolAddressVariables): MutationRef<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateSchoolAddressVariables): MutationRef<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;
  operationName: string;
}
export const updateSchoolAddressRef: UpdateSchoolAddressRef;

export function updateSchoolAddress(vars: UpdateSchoolAddressVariables): MutationPromise<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;
export function updateSchoolAddress(dc: DataConnect, vars: UpdateSchoolAddressVariables): MutationPromise<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;

interface DeleteSchoolRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteSchoolVariables): MutationRef<DeleteSchoolData, DeleteSchoolVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteSchoolVariables): MutationRef<DeleteSchoolData, DeleteSchoolVariables>;
  operationName: string;
}
export const deleteSchoolRef: DeleteSchoolRef;

export function deleteSchool(vars: DeleteSchoolVariables): MutationPromise<DeleteSchoolData, DeleteSchoolVariables>;
export function deleteSchool(dc: DataConnect, vars: DeleteSchoolVariables): MutationPromise<DeleteSchoolData, DeleteSchoolVariables>;

interface GetSchoolRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetSchoolVariables): QueryRef<GetSchoolData, GetSchoolVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetSchoolVariables): QueryRef<GetSchoolData, GetSchoolVariables>;
  operationName: string;
}
export const getSchoolRef: GetSchoolRef;

export function getSchool(vars: GetSchoolVariables, options?: ExecuteQueryOptions): QueryPromise<GetSchoolData, GetSchoolVariables>;
export function getSchool(dc: DataConnect, vars: GetSchoolVariables, options?: ExecuteQueryOptions): QueryPromise<GetSchoolData, GetSchoolVariables>;

interface ListSchoolsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListSchoolsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListSchoolsData, undefined>;
  operationName: string;
}
export const listSchoolsRef: ListSchoolsRef;

export function listSchools(options?: ExecuteQueryOptions): QueryPromise<ListSchoolsData, undefined>;
export function listSchools(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListSchoolsData, undefined>;

interface CreateCounselorRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateCounselorVariables): MutationRef<CreateCounselorData, CreateCounselorVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateCounselorVariables): MutationRef<CreateCounselorData, CreateCounselorVariables>;
  operationName: string;
}
export const createCounselorRef: CreateCounselorRef;

export function createCounselor(vars: CreateCounselorVariables): MutationPromise<CreateCounselorData, CreateCounselorVariables>;
export function createCounselor(dc: DataConnect, vars: CreateCounselorVariables): MutationPromise<CreateCounselorData, CreateCounselorVariables>;

interface UpdateCounselorOfficeRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateCounselorOfficeVariables): MutationRef<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateCounselorOfficeVariables): MutationRef<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;
  operationName: string;
}
export const updateCounselorOfficeRef: UpdateCounselorOfficeRef;

export function updateCounselorOffice(vars: UpdateCounselorOfficeVariables): MutationPromise<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;
export function updateCounselorOffice(dc: DataConnect, vars: UpdateCounselorOfficeVariables): MutationPromise<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;

interface DeleteCounselorRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteCounselorVariables): MutationRef<DeleteCounselorData, DeleteCounselorVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteCounselorVariables): MutationRef<DeleteCounselorData, DeleteCounselorVariables>;
  operationName: string;
}
export const deleteCounselorRef: DeleteCounselorRef;

export function deleteCounselor(vars: DeleteCounselorVariables): MutationPromise<DeleteCounselorData, DeleteCounselorVariables>;
export function deleteCounselor(dc: DataConnect, vars: DeleteCounselorVariables): MutationPromise<DeleteCounselorData, DeleteCounselorVariables>;

interface GetCounselorRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetCounselorVariables): QueryRef<GetCounselorData, GetCounselorVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetCounselorVariables): QueryRef<GetCounselorData, GetCounselorVariables>;
  operationName: string;
}
export const getCounselorRef: GetCounselorRef;

export function getCounselor(vars: GetCounselorVariables, options?: ExecuteQueryOptions): QueryPromise<GetCounselorData, GetCounselorVariables>;
export function getCounselor(dc: DataConnect, vars: GetCounselorVariables, options?: ExecuteQueryOptions): QueryPromise<GetCounselorData, GetCounselorVariables>;

interface ListCounselorsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListCounselorsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListCounselorsData, undefined>;
  operationName: string;
}
export const listCounselorsRef: ListCounselorsRef;

export function listCounselors(options?: ExecuteQueryOptions): QueryPromise<ListCounselorsData, undefined>;
export function listCounselors(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListCounselorsData, undefined>;

interface CreateWellnessEntryRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateWellnessEntryVariables): MutationRef<CreateWellnessEntryData, CreateWellnessEntryVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateWellnessEntryVariables): MutationRef<CreateWellnessEntryData, CreateWellnessEntryVariables>;
  operationName: string;
}
export const createWellnessEntryRef: CreateWellnessEntryRef;

export function createWellnessEntry(vars: CreateWellnessEntryVariables): MutationPromise<CreateWellnessEntryData, CreateWellnessEntryVariables>;
export function createWellnessEntry(dc: DataConnect, vars: CreateWellnessEntryVariables): MutationPromise<CreateWellnessEntryData, CreateWellnessEntryVariables>;

interface UpdateWellnessNotesRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateWellnessNotesVariables): MutationRef<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateWellnessNotesVariables): MutationRef<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;
  operationName: string;
}
export const updateWellnessNotesRef: UpdateWellnessNotesRef;

export function updateWellnessNotes(vars: UpdateWellnessNotesVariables): MutationPromise<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;
export function updateWellnessNotes(dc: DataConnect, vars: UpdateWellnessNotesVariables): MutationPromise<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;

interface DeleteWellnessEntryRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteWellnessEntryVariables): MutationRef<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteWellnessEntryVariables): MutationRef<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;
  operationName: string;
}
export const deleteWellnessEntryRef: DeleteWellnessEntryRef;

export function deleteWellnessEntry(vars: DeleteWellnessEntryVariables): MutationPromise<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;
export function deleteWellnessEntry(dc: DataConnect, vars: DeleteWellnessEntryVariables): MutationPromise<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;

interface GetWellnessEntryRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetWellnessEntryVariables): QueryRef<GetWellnessEntryData, GetWellnessEntryVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetWellnessEntryVariables): QueryRef<GetWellnessEntryData, GetWellnessEntryVariables>;
  operationName: string;
}
export const getWellnessEntryRef: GetWellnessEntryRef;

export function getWellnessEntry(vars: GetWellnessEntryVariables, options?: ExecuteQueryOptions): QueryPromise<GetWellnessEntryData, GetWellnessEntryVariables>;
export function getWellnessEntry(dc: DataConnect, vars: GetWellnessEntryVariables, options?: ExecuteQueryOptions): QueryPromise<GetWellnessEntryData, GetWellnessEntryVariables>;

interface ListWellnessEntriesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListWellnessEntriesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListWellnessEntriesData, undefined>;
  operationName: string;
}
export const listWellnessEntriesRef: ListWellnessEntriesRef;

export function listWellnessEntries(options?: ExecuteQueryOptions): QueryPromise<ListWellnessEntriesData, undefined>;
export function listWellnessEntries(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListWellnessEntriesData, undefined>;

interface CreateAlertRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateAlertVariables): MutationRef<CreateAlertData, CreateAlertVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateAlertVariables): MutationRef<CreateAlertData, CreateAlertVariables>;
  operationName: string;
}
export const createAlertRef: CreateAlertRef;

export function createAlert(vars: CreateAlertVariables): MutationPromise<CreateAlertData, CreateAlertVariables>;
export function createAlert(dc: DataConnect, vars: CreateAlertVariables): MutationPromise<CreateAlertData, CreateAlertVariables>;

interface ResolveAlertRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: ResolveAlertVariables): MutationRef<ResolveAlertData, ResolveAlertVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: ResolveAlertVariables): MutationRef<ResolveAlertData, ResolveAlertVariables>;
  operationName: string;
}
export const resolveAlertRef: ResolveAlertRef;

export function resolveAlert(vars: ResolveAlertVariables): MutationPromise<ResolveAlertData, ResolveAlertVariables>;
export function resolveAlert(dc: DataConnect, vars: ResolveAlertVariables): MutationPromise<ResolveAlertData, ResolveAlertVariables>;

interface DeleteAlertRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteAlertVariables): MutationRef<DeleteAlertData, DeleteAlertVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteAlertVariables): MutationRef<DeleteAlertData, DeleteAlertVariables>;
  operationName: string;
}
export const deleteAlertRef: DeleteAlertRef;

export function deleteAlert(vars: DeleteAlertVariables): MutationPromise<DeleteAlertData, DeleteAlertVariables>;
export function deleteAlert(dc: DataConnect, vars: DeleteAlertVariables): MutationPromise<DeleteAlertData, DeleteAlertVariables>;

interface GetAlertRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetAlertVariables): QueryRef<GetAlertData, GetAlertVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetAlertVariables): QueryRef<GetAlertData, GetAlertVariables>;
  operationName: string;
}
export const getAlertRef: GetAlertRef;

export function getAlert(vars: GetAlertVariables, options?: ExecuteQueryOptions): QueryPromise<GetAlertData, GetAlertVariables>;
export function getAlert(dc: DataConnect, vars: GetAlertVariables, options?: ExecuteQueryOptions): QueryPromise<GetAlertData, GetAlertVariables>;

interface ListAlertsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListAlertsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListAlertsData, undefined>;
  operationName: string;
}
export const listAlertsRef: ListAlertsRef;

export function listAlerts(options?: ExecuteQueryOptions): QueryPromise<ListAlertsData, undefined>;
export function listAlerts(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListAlertsData, undefined>;

interface CreateWellnessTipRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateWellnessTipVariables): MutationRef<CreateWellnessTipData, CreateWellnessTipVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateWellnessTipVariables): MutationRef<CreateWellnessTipData, CreateWellnessTipVariables>;
  operationName: string;
}
export const createWellnessTipRef: CreateWellnessTipRef;

export function createWellnessTip(vars: CreateWellnessTipVariables): MutationPromise<CreateWellnessTipData, CreateWellnessTipVariables>;
export function createWellnessTip(dc: DataConnect, vars: CreateWellnessTipVariables): MutationPromise<CreateWellnessTipData, CreateWellnessTipVariables>;

interface UpdateWellnessTipRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateWellnessTipVariables): MutationRef<UpdateWellnessTipData, UpdateWellnessTipVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateWellnessTipVariables): MutationRef<UpdateWellnessTipData, UpdateWellnessTipVariables>;
  operationName: string;
}
export const updateWellnessTipRef: UpdateWellnessTipRef;

export function updateWellnessTip(vars: UpdateWellnessTipVariables): MutationPromise<UpdateWellnessTipData, UpdateWellnessTipVariables>;
export function updateWellnessTip(dc: DataConnect, vars: UpdateWellnessTipVariables): MutationPromise<UpdateWellnessTipData, UpdateWellnessTipVariables>;

interface DeleteWellnessTipRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: DeleteWellnessTipVariables): MutationRef<DeleteWellnessTipData, DeleteWellnessTipVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: DeleteWellnessTipVariables): MutationRef<DeleteWellnessTipData, DeleteWellnessTipVariables>;
  operationName: string;
}
export const deleteWellnessTipRef: DeleteWellnessTipRef;

export function deleteWellnessTip(vars: DeleteWellnessTipVariables): MutationPromise<DeleteWellnessTipData, DeleteWellnessTipVariables>;
export function deleteWellnessTip(dc: DataConnect, vars: DeleteWellnessTipVariables): MutationPromise<DeleteWellnessTipData, DeleteWellnessTipVariables>;

interface GetWellnessTipRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetWellnessTipVariables): QueryRef<GetWellnessTipData, GetWellnessTipVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetWellnessTipVariables): QueryRef<GetWellnessTipData, GetWellnessTipVariables>;
  operationName: string;
}
export const getWellnessTipRef: GetWellnessTipRef;

export function getWellnessTip(vars: GetWellnessTipVariables, options?: ExecuteQueryOptions): QueryPromise<GetWellnessTipData, GetWellnessTipVariables>;
export function getWellnessTip(dc: DataConnect, vars: GetWellnessTipVariables, options?: ExecuteQueryOptions): QueryPromise<GetWellnessTipData, GetWellnessTipVariables>;

interface ListWellnessTipsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListWellnessTipsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListWellnessTipsData, undefined>;
  operationName: string;
}
export const listWellnessTipsRef: ListWellnessTipsRef;

export function listWellnessTips(options?: ExecuteQueryOptions): QueryPromise<ListWellnessTipsData, undefined>;
export function listWellnessTips(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListWellnessTipsData, undefined>;

