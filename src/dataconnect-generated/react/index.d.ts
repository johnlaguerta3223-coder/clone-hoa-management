import { CreateStudentDataData, CreateStudentDataVariables, UpdateStudentGradeData, UpdateStudentGradeVariables, DeleteStudentData, DeleteStudentVariables, GetStudentData, GetStudentVariables, ListStudentsData, CreateSchoolDataData, CreateSchoolDataVariables, UpdateSchoolAddressData, UpdateSchoolAddressVariables, DeleteSchoolData, DeleteSchoolVariables, GetSchoolData, GetSchoolVariables, ListSchoolsData, CreateCounselorData, CreateCounselorVariables, UpdateCounselorOfficeData, UpdateCounselorOfficeVariables, DeleteCounselorData, DeleteCounselorVariables, GetCounselorData, GetCounselorVariables, ListCounselorsData, CreateWellnessEntryData, CreateWellnessEntryVariables, UpdateWellnessNotesData, UpdateWellnessNotesVariables, DeleteWellnessEntryData, DeleteWellnessEntryVariables, GetWellnessEntryData, GetWellnessEntryVariables, ListWellnessEntriesData, CreateAlertData, CreateAlertVariables, ResolveAlertData, ResolveAlertVariables, DeleteAlertData, DeleteAlertVariables, GetAlertData, GetAlertVariables, ListAlertsData, CreateWellnessTipData, CreateWellnessTipVariables, UpdateWellnessTipData, UpdateWellnessTipVariables, DeleteWellnessTipData, DeleteWellnessTipVariables, GetWellnessTipData, GetWellnessTipVariables, ListWellnessTipsData } from '../';
import { UseDataConnectQueryResult, useDataConnectQueryOptions, UseDataConnectMutationResult, useDataConnectMutationOptions} from '@tanstack-query-firebase/react/data-connect';
import { UseQueryResult, UseMutationResult} from '@tanstack/react-query';
import { DataConnect } from 'firebase/data-connect';
import { FirebaseError } from 'firebase/app';


export function useCreateStudentData(options?: useDataConnectMutationOptions<CreateStudentDataData, FirebaseError, CreateStudentDataVariables>): UseDataConnectMutationResult<CreateStudentDataData, CreateStudentDataVariables>;
export function useCreateStudentData(dc: DataConnect, options?: useDataConnectMutationOptions<CreateStudentDataData, FirebaseError, CreateStudentDataVariables>): UseDataConnectMutationResult<CreateStudentDataData, CreateStudentDataVariables>;

export function useUpdateStudentGrade(options?: useDataConnectMutationOptions<UpdateStudentGradeData, FirebaseError, UpdateStudentGradeVariables>): UseDataConnectMutationResult<UpdateStudentGradeData, UpdateStudentGradeVariables>;
export function useUpdateStudentGrade(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateStudentGradeData, FirebaseError, UpdateStudentGradeVariables>): UseDataConnectMutationResult<UpdateStudentGradeData, UpdateStudentGradeVariables>;

export function useDeleteStudent(options?: useDataConnectMutationOptions<DeleteStudentData, FirebaseError, DeleteStudentVariables>): UseDataConnectMutationResult<DeleteStudentData, DeleteStudentVariables>;
export function useDeleteStudent(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteStudentData, FirebaseError, DeleteStudentVariables>): UseDataConnectMutationResult<DeleteStudentData, DeleteStudentVariables>;

export function useGetStudent(vars: GetStudentVariables, options?: useDataConnectQueryOptions<GetStudentData>): UseDataConnectQueryResult<GetStudentData, GetStudentVariables>;
export function useGetStudent(dc: DataConnect, vars: GetStudentVariables, options?: useDataConnectQueryOptions<GetStudentData>): UseDataConnectQueryResult<GetStudentData, GetStudentVariables>;

export function useListStudents(options?: useDataConnectQueryOptions<ListStudentsData>): UseDataConnectQueryResult<ListStudentsData, undefined>;
export function useListStudents(dc: DataConnect, options?: useDataConnectQueryOptions<ListStudentsData>): UseDataConnectQueryResult<ListStudentsData, undefined>;

export function useCreateSchoolData(options?: useDataConnectMutationOptions<CreateSchoolDataData, FirebaseError, CreateSchoolDataVariables>): UseDataConnectMutationResult<CreateSchoolDataData, CreateSchoolDataVariables>;
export function useCreateSchoolData(dc: DataConnect, options?: useDataConnectMutationOptions<CreateSchoolDataData, FirebaseError, CreateSchoolDataVariables>): UseDataConnectMutationResult<CreateSchoolDataData, CreateSchoolDataVariables>;

export function useUpdateSchoolAddress(options?: useDataConnectMutationOptions<UpdateSchoolAddressData, FirebaseError, UpdateSchoolAddressVariables>): UseDataConnectMutationResult<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;
export function useUpdateSchoolAddress(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateSchoolAddressData, FirebaseError, UpdateSchoolAddressVariables>): UseDataConnectMutationResult<UpdateSchoolAddressData, UpdateSchoolAddressVariables>;

export function useDeleteSchool(options?: useDataConnectMutationOptions<DeleteSchoolData, FirebaseError, DeleteSchoolVariables>): UseDataConnectMutationResult<DeleteSchoolData, DeleteSchoolVariables>;
export function useDeleteSchool(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteSchoolData, FirebaseError, DeleteSchoolVariables>): UseDataConnectMutationResult<DeleteSchoolData, DeleteSchoolVariables>;

export function useGetSchool(vars: GetSchoolVariables, options?: useDataConnectQueryOptions<GetSchoolData>): UseDataConnectQueryResult<GetSchoolData, GetSchoolVariables>;
export function useGetSchool(dc: DataConnect, vars: GetSchoolVariables, options?: useDataConnectQueryOptions<GetSchoolData>): UseDataConnectQueryResult<GetSchoolData, GetSchoolVariables>;

export function useListSchools(options?: useDataConnectQueryOptions<ListSchoolsData>): UseDataConnectQueryResult<ListSchoolsData, undefined>;
export function useListSchools(dc: DataConnect, options?: useDataConnectQueryOptions<ListSchoolsData>): UseDataConnectQueryResult<ListSchoolsData, undefined>;

export function useCreateCounselor(options?: useDataConnectMutationOptions<CreateCounselorData, FirebaseError, CreateCounselorVariables>): UseDataConnectMutationResult<CreateCounselorData, CreateCounselorVariables>;
export function useCreateCounselor(dc: DataConnect, options?: useDataConnectMutationOptions<CreateCounselorData, FirebaseError, CreateCounselorVariables>): UseDataConnectMutationResult<CreateCounselorData, CreateCounselorVariables>;

export function useUpdateCounselorOffice(options?: useDataConnectMutationOptions<UpdateCounselorOfficeData, FirebaseError, UpdateCounselorOfficeVariables>): UseDataConnectMutationResult<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;
export function useUpdateCounselorOffice(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateCounselorOfficeData, FirebaseError, UpdateCounselorOfficeVariables>): UseDataConnectMutationResult<UpdateCounselorOfficeData, UpdateCounselorOfficeVariables>;

export function useDeleteCounselor(options?: useDataConnectMutationOptions<DeleteCounselorData, FirebaseError, DeleteCounselorVariables>): UseDataConnectMutationResult<DeleteCounselorData, DeleteCounselorVariables>;
export function useDeleteCounselor(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteCounselorData, FirebaseError, DeleteCounselorVariables>): UseDataConnectMutationResult<DeleteCounselorData, DeleteCounselorVariables>;

export function useGetCounselor(vars: GetCounselorVariables, options?: useDataConnectQueryOptions<GetCounselorData>): UseDataConnectQueryResult<GetCounselorData, GetCounselorVariables>;
export function useGetCounselor(dc: DataConnect, vars: GetCounselorVariables, options?: useDataConnectQueryOptions<GetCounselorData>): UseDataConnectQueryResult<GetCounselorData, GetCounselorVariables>;

export function useListCounselors(options?: useDataConnectQueryOptions<ListCounselorsData>): UseDataConnectQueryResult<ListCounselorsData, undefined>;
export function useListCounselors(dc: DataConnect, options?: useDataConnectQueryOptions<ListCounselorsData>): UseDataConnectQueryResult<ListCounselorsData, undefined>;

export function useCreateWellnessEntry(options?: useDataConnectMutationOptions<CreateWellnessEntryData, FirebaseError, CreateWellnessEntryVariables>): UseDataConnectMutationResult<CreateWellnessEntryData, CreateWellnessEntryVariables>;
export function useCreateWellnessEntry(dc: DataConnect, options?: useDataConnectMutationOptions<CreateWellnessEntryData, FirebaseError, CreateWellnessEntryVariables>): UseDataConnectMutationResult<CreateWellnessEntryData, CreateWellnessEntryVariables>;

export function useUpdateWellnessNotes(options?: useDataConnectMutationOptions<UpdateWellnessNotesData, FirebaseError, UpdateWellnessNotesVariables>): UseDataConnectMutationResult<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;
export function useUpdateWellnessNotes(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateWellnessNotesData, FirebaseError, UpdateWellnessNotesVariables>): UseDataConnectMutationResult<UpdateWellnessNotesData, UpdateWellnessNotesVariables>;

export function useDeleteWellnessEntry(options?: useDataConnectMutationOptions<DeleteWellnessEntryData, FirebaseError, DeleteWellnessEntryVariables>): UseDataConnectMutationResult<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;
export function useDeleteWellnessEntry(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteWellnessEntryData, FirebaseError, DeleteWellnessEntryVariables>): UseDataConnectMutationResult<DeleteWellnessEntryData, DeleteWellnessEntryVariables>;

export function useGetWellnessEntry(vars: GetWellnessEntryVariables, options?: useDataConnectQueryOptions<GetWellnessEntryData>): UseDataConnectQueryResult<GetWellnessEntryData, GetWellnessEntryVariables>;
export function useGetWellnessEntry(dc: DataConnect, vars: GetWellnessEntryVariables, options?: useDataConnectQueryOptions<GetWellnessEntryData>): UseDataConnectQueryResult<GetWellnessEntryData, GetWellnessEntryVariables>;

export function useListWellnessEntries(options?: useDataConnectQueryOptions<ListWellnessEntriesData>): UseDataConnectQueryResult<ListWellnessEntriesData, undefined>;
export function useListWellnessEntries(dc: DataConnect, options?: useDataConnectQueryOptions<ListWellnessEntriesData>): UseDataConnectQueryResult<ListWellnessEntriesData, undefined>;

export function useCreateAlert(options?: useDataConnectMutationOptions<CreateAlertData, FirebaseError, CreateAlertVariables>): UseDataConnectMutationResult<CreateAlertData, CreateAlertVariables>;
export function useCreateAlert(dc: DataConnect, options?: useDataConnectMutationOptions<CreateAlertData, FirebaseError, CreateAlertVariables>): UseDataConnectMutationResult<CreateAlertData, CreateAlertVariables>;

export function useResolveAlert(options?: useDataConnectMutationOptions<ResolveAlertData, FirebaseError, ResolveAlertVariables>): UseDataConnectMutationResult<ResolveAlertData, ResolveAlertVariables>;
export function useResolveAlert(dc: DataConnect, options?: useDataConnectMutationOptions<ResolveAlertData, FirebaseError, ResolveAlertVariables>): UseDataConnectMutationResult<ResolveAlertData, ResolveAlertVariables>;

export function useDeleteAlert(options?: useDataConnectMutationOptions<DeleteAlertData, FirebaseError, DeleteAlertVariables>): UseDataConnectMutationResult<DeleteAlertData, DeleteAlertVariables>;
export function useDeleteAlert(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteAlertData, FirebaseError, DeleteAlertVariables>): UseDataConnectMutationResult<DeleteAlertData, DeleteAlertVariables>;

export function useGetAlert(vars: GetAlertVariables, options?: useDataConnectQueryOptions<GetAlertData>): UseDataConnectQueryResult<GetAlertData, GetAlertVariables>;
export function useGetAlert(dc: DataConnect, vars: GetAlertVariables, options?: useDataConnectQueryOptions<GetAlertData>): UseDataConnectQueryResult<GetAlertData, GetAlertVariables>;

export function useListAlerts(options?: useDataConnectQueryOptions<ListAlertsData>): UseDataConnectQueryResult<ListAlertsData, undefined>;
export function useListAlerts(dc: DataConnect, options?: useDataConnectQueryOptions<ListAlertsData>): UseDataConnectQueryResult<ListAlertsData, undefined>;

export function useCreateWellnessTip(options?: useDataConnectMutationOptions<CreateWellnessTipData, FirebaseError, CreateWellnessTipVariables>): UseDataConnectMutationResult<CreateWellnessTipData, CreateWellnessTipVariables>;
export function useCreateWellnessTip(dc: DataConnect, options?: useDataConnectMutationOptions<CreateWellnessTipData, FirebaseError, CreateWellnessTipVariables>): UseDataConnectMutationResult<CreateWellnessTipData, CreateWellnessTipVariables>;

export function useUpdateWellnessTip(options?: useDataConnectMutationOptions<UpdateWellnessTipData, FirebaseError, UpdateWellnessTipVariables>): UseDataConnectMutationResult<UpdateWellnessTipData, UpdateWellnessTipVariables>;
export function useUpdateWellnessTip(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateWellnessTipData, FirebaseError, UpdateWellnessTipVariables>): UseDataConnectMutationResult<UpdateWellnessTipData, UpdateWellnessTipVariables>;

export function useDeleteWellnessTip(options?: useDataConnectMutationOptions<DeleteWellnessTipData, FirebaseError, DeleteWellnessTipVariables>): UseDataConnectMutationResult<DeleteWellnessTipData, DeleteWellnessTipVariables>;
export function useDeleteWellnessTip(dc: DataConnect, options?: useDataConnectMutationOptions<DeleteWellnessTipData, FirebaseError, DeleteWellnessTipVariables>): UseDataConnectMutationResult<DeleteWellnessTipData, DeleteWellnessTipVariables>;

export function useGetWellnessTip(vars: GetWellnessTipVariables, options?: useDataConnectQueryOptions<GetWellnessTipData>): UseDataConnectQueryResult<GetWellnessTipData, GetWellnessTipVariables>;
export function useGetWellnessTip(dc: DataConnect, vars: GetWellnessTipVariables, options?: useDataConnectQueryOptions<GetWellnessTipData>): UseDataConnectQueryResult<GetWellnessTipData, GetWellnessTipVariables>;

export function useListWellnessTips(options?: useDataConnectQueryOptions<ListWellnessTipsData>): UseDataConnectQueryResult<ListWellnessTipsData, undefined>;
export function useListWellnessTips(dc: DataConnect, options?: useDataConnectQueryOptions<ListWellnessTipsData>): UseDataConnectQueryResult<ListWellnessTipsData, undefined>;
