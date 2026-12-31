/**
 * Home/Dashboard API Service
 */
import { API_BASE_URL, get, getToken, put, type ApiResponse } from '../request';

// Types
export interface HomeSummaryCard {
  key: string;
  title: string;
  value: number;
  unit?: string;
  icon?: string;
  color?: string;
}

export type TaskPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface HomeTaskItem {
  id: string;
  type: string;
  title: string;
  description?: string;
  relatedModule: 'IDEA' | 'PROJECT' | 'CV' | 'FINANCE';
  dueDate?: string;
  status: 'PENDING' | 'DONE';
  priority: TaskPriority;
  link?: string;
}

export type HomeNotificationType =
  | 'INFO'
  | 'WARNING'
  | 'DEADLINE'
  | 'SYSTEM'
  | 'SUCCESS'
  | 'ERROR';
export type HomeNotificationPriority = 'URGENT' | 'NORMAL';

export interface HomeNotification {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  read: boolean;
  type?: HomeNotificationType;
  priority?: HomeNotificationPriority;
  link?: string;
}

export interface HomeProjectShort {
  id: string;
  code: string;
  title: string;
  level: string;
  status: string;
  role: 'CHU_NHIEM' | 'THANH_VIEN';
  startDate?: string;
  endDate?: string;
  /** Kỳ báo cáo tiến độ đang trễ và trang xử lý — chỉ có ở danh sách đề tài chậm */
  periodTitle?: string;
  link?: string;
}

export interface HomeIdeaShort {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  score?: number;
}

export interface WorkflowStep {
  key: string;
  title: string;
  description: string;
  count: number;
  status: 'wait' | 'process' | 'finish';
  link?: string;
}

export type ExecutiveRankBy = 'isiScopus' | 'publications' | 'projects';

export interface ExecutiveUnitRow {
  departmentId: number | null;
  unit: string;
  isi: number;
  scopus: number;
  isiScopus: number;
  isiScopusPrev: number;
  publications: number;
  publicationsPrev: number;
  projects: number;
  planned: number;
  disbursementRate: number | null;
}

export interface ExecutiveTrendPoint {
  period: string;
  isi: number;
  scopus: number;
  previous: number | null;
}

export interface ExecutiveDashboardData {
  generatedAt: string;
  year: number | null;
  departmentId: number | null;
  departmentName: string | null;
  rankBy: ExecutiveRankBy;
  yearOptions: number[];
  departments: Array<{ id: number; name: string }>;
  isiScopus: number;
  isiScopusPrev: number | null;
  trend: ExecutiveTrendPoint[];
  /** Tháng cả trường chưa nhập kết quả nào */
  emptyMonths: number[];
  lastEntryAt: string | null;
  planned: number;
  disbursed: number;
  disbursementRate: number | null;
  budgetLines: Array<{
    code: string;
    label: string;
    planned: number;
    disbursed: number;
    rate: number | null;
  }>;
  ranking: Array<ExecutiveUnitRow & { rank: number }>;
  unassigned: ExecutiveUnitRow;
  total: ExecutiveUnitRow;
  summary: {
    publications: number;
    publicationsPrev: number | null;
    q1: number;
    topQuartile: number;
    projects: number;
    projectsPrev: number | null;
  };
  /** Hồ sơ khoa học có kết quả NCKH trên tổng số hồ sơ, theo bộ lọc */
  people: { authors: number; profiles: number };
  /** Số nhiệm vụ đã mở kinh phí, theo bộ lọc */
  fundedProjects: number;
  /** Việc đang chờ xử lý của toàn trường, không theo bộ lọc */
  pending: {
    proposals: number;
    ideas: number;
    profiles: number;
    publications: number;
  };
}

export interface ExecutiveDashboardParams {
  year?: number;
  departmentId?: number;
  rankBy?: ExecutiveRankBy;
}

export interface ReportScheduleInput {
  enabled: boolean;
  frequency: 'WEEKLY' | 'MONTHLY' | 'QUARTERLY';
  formats: Array<'EXCEL' | 'PDF'>;
  recipients: string[];
}

export interface ReportSchedule extends ReportScheduleInput {
  nextRunAt: string | null;
  lastResult: { at: string; sent: number; notSent: number } | null;
}

export interface OverviewKpis {
  totalLecturers: number;
  totalStudents: number;
  verifiedProfiles: number;
  researchProjects: number;
  studentResearchProjects: number;
  startupProjects: number;
  activeUnits: number;
  activeFields: number;
}

export interface OverviewTrendPoint {
  year: number;
  researchProject: number;
  studentResearch: number;
  startup: number;
}

export interface OverviewUnitStat {
  unit: string;
  researchProject: number;
  studentResearch: number;
  startup: number;
  total: number;
}

export interface OverviewFieldStat {
  field: string;
  researchProject: number;
  studentResearch: number;
  startup: number;
  total: number;
}

/** Thống kê KQNC theo loại gốc (I, II, III, …). */
export interface OverviewRootOutputTypeStat {
  code: string;
  name: string;
  count: number;
}

export interface OverviewAlert {
  key: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  description: string;
}

export interface HomeOverviewData {
  filters: {
    year: number | null;
    departmentId: number | null;
    field: string | null;
    yearOptions: number[];
    departments: Array<{ id: number; name: string }>;
    fields: string[];
  };
  kpis: OverviewKpis;
  trend: OverviewTrendPoint[];
  unitStats: OverviewUnitStat[];
  fieldStats: OverviewFieldStat[];
  topUnits: OverviewUnitStat[];
  topFields: OverviewFieldStat[];
  publicationsByRootType: OverviewRootOutputTypeStat[];
  alerts: OverviewAlert[];
}

// API Functions

export interface HomeFilterParams {
  year?: number;
  academicYear?: string;
  department?: string;
}

/**
 * Lấy KPI summary theo role
 */
export async function fetchHomeSummary(
  params?: HomeFilterParams,
): Promise<ApiResponse<HomeSummaryCard[]>> {
  return get<ApiResponse<HomeSummaryCard[]>>('/api/home/summary', params);
}

/**
 * Lấy danh sách công việc theo role
 */
export async function fetchHomeTasks(): Promise<ApiResponse<HomeTaskItem[]>> {
  return get<ApiResponse<HomeTaskItem[]>>('/api/home/tasks');
}

/**
 * Lấy thông báo gần nhất (5 items)
 */
export async function fetchHomeNotifications(): Promise<
  ApiResponse<HomeNotification[]> & { unreadCount: number }
> {
  return get<ApiResponse<HomeNotification[]> & { unreadCount: number }>(
    '/api/home/notifications',
  );
}

/**
 * Lấy danh sách đề tài của user (NCV/CNDT)
 */
export async function fetchHomeProjects(): Promise<
  ApiResponse<HomeProjectShort[]>
> {
  return get<ApiResponse<HomeProjectShort[]>>('/api/home/my-projects');
}

/**
 * Lấy danh sách ý tưởng của user (NCV)
 */
export async function fetchHomeIdeas(): Promise<ApiResponse<HomeIdeaShort[]>> {
  return get<ApiResponse<HomeIdeaShort[]>>('/api/home/my-ideas');
}

/**
 * Lấy workflow steps (PHONG_KH)
 */
export async function fetchWorkflowSteps(): Promise<
  ApiResponse<WorkflowStep[]>
> {
  return get<ApiResponse<WorkflowStep[]>>('/api/home/workflow-steps');
}

/**
 * Lấy đề xuất chờ duyệt (PHONG_KH)
 */
export async function fetchPendingProposals(): Promise<
  ApiResponse<HomeProjectShort[]>
> {
  return get<ApiResponse<HomeProjectShort[]>>('/api/home/pending-proposals');
}

/**
 * Lấy đề tài chậm tiến độ (PHONG_KH)
 */
export async function fetchDelayedProjects(): Promise<
  ApiResponse<HomeProjectShort[]>
> {
  return get<ApiResponse<HomeProjectShort[]>>('/api/home/delayed-projects');
}

/**
 * Dashboard điều hành: bài ISI/Scopus, giải ngân, xếp hạng đơn vị
 */
export async function fetchExecutiveDashboard(
  params?: ExecutiveDashboardParams,
): Promise<ApiResponse<ExecutiveDashboardData>> {
  return get<ApiResponse<ExecutiveDashboardData>>(
    '/api/home/executive',
    params,
  );
}

/** Tải báo cáo dashboard theo bộ lọc đang chọn */
export async function exportExecutiveDashboard(
  format: 'excel' | 'pdf',
  params: ExecutiveDashboardParams,
): Promise<Blob> {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v) q.set(k, String(v));
  });
  const token = getToken();
  const res = await fetch(
    `${API_BASE_URL}/api/home/executive/export-${format}?${q.toString()}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || 'Xuất báo cáo thất bại');
  }
  return res.blob();
}

/** Lịch tự gửi báo cáo dashboard qua email */
export async function fetchReportSchedule(): Promise<
  ApiResponse<ReportSchedule | null>
> {
  return get<ApiResponse<ReportSchedule | null>>(
    '/api/home/executive/schedule',
  );
}

export async function saveReportSchedule(
  data: ReportScheduleInput,
): Promise<ApiResponse<ReportSchedule>> {
  return put<ApiResponse<ReportSchedule>>('/api/home/executive/schedule', data);
}

/**
 * Dashboard tổng quát theo dữ liệu thực tế (giảng viên, sinh viên, đề tài, startup)
 */
export async function fetchHomeOverview(params?: {
  year?: number;
  departmentId?: number;
  field?: string;
}): Promise<ApiResponse<HomeOverviewData>> {
  return get<ApiResponse<HomeOverviewData>>('/api/home/overview', params);
}
