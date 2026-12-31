/**
 * Access Control - CHỈ dùng IAM permission, không dùng role
 */
import { isAdminKeKhaiUser } from '@/utils/adminKeKhai';
import {
  hasAnyPermission as hasAnyPerm,
  hasPermission,
  PERM,
} from '@/utils/permission';

export type UserRole =
  | 'NCV'
  | 'CNDT'
  | 'TRUONG_DON_VI'
  | 'PHONG_KH'
  | 'QUANLY_KH_CNTT_HTQT'
  | 'HOI_DONG'
  | 'LANH_DAO'
  | 'ADMIN'
  | 'SUPER_ADMIN';

export interface AccessInitialState {
  currentUser?: {
    name: string;
    role?: UserRole;
    roleLabel?: string;
    avatar?: string;
    permissions?: string[];
    roles?: Array<{ code?: string }>;
    coNhiemVuTheoDoi?: boolean;
  };
  permissions?: string[];
  loading?: boolean;
}

export default function access(initialState: AccessInitialState | undefined) {
  const permissions =
    initialState?.permissions ?? initialState?.currentUser?.permissions ?? [];
  const hasWildcard = permissions.includes('*');
  const currentUser = initialState?.currentUser;
  const isAdminSystemAccount = isAdminKeKhaiUser(currentUser);
  /** NCV/CNDT/… — không áp dụng cho tài khoản ADMIN/SUPER_ADMIN vận hành hệ thống. */
  const canUsePersonalWorkspace = !!currentUser && !isAdminSystemAccount;

  const has = (code: string) => hasPermission(permissions, code) || hasWildcard;
  const hasAny = (codes: string[]) =>
    hasAnyPerm(permissions, codes) || hasWildcard;

  /** Khớp PermissionService.laBghXemDeXuat ở API: loại PKH và Trưởng đơn vị được gán kèm project.approve. */
  const laBghXemDeXuat =
    hasWildcard ||
    (has(PERM.project.approve) &&
      !hasAny([
        PERM.project.review,
        PERM.project.selection_manage,
        PERM.project.unit_review,
      ]));

  const hasAdminPermission = hasAny([
    PERM.department.view,
    PERM.field.view,
    PERM.specialization.view,
    PERM.country.view,
    PERM.university.view,
    PERM.project_process_type.view,
    PERM.contract_template.view,
    PERM.user.view,
    PERM.role.view,
    PERM.permission.view,
    PERM.personal_profile.view,
  ]);

  return {
    isLogin: !!initialState?.currentUser,
    isAdminSystemAccount,
    canUsePersonalWorkspace,
    /** Super Admin: có wildcard '*' (chỉ role SUPER_ADMIN). */
    isSuperAdmin: hasWildcard,

    hasPermission: (code: string) => has(code),
    hasAnyPermission: (codes: string[]) => hasAny(codes),

    canViewAdmin: hasAdminPermission || hasWildcard,
    /** Menu "Danh mục hệ thống" — hiện khi có bất kỳ quyền xem danh mục con nào. */
    canViewCatalog: hasAny([
      PERM.department.view,
      PERM.field.view,
      PERM.specialization.view,
      PERM.country.view,
      PERM.university.view,
      PERM.project_process_type.view,
      PERM.staff_position.view,
    ]),
    canViewDepartments: has(PERM.department.view),
    canCreateDepartment: has(PERM.department.create),
    canEditDepartment: has(PERM.department.update),
    canViewFields: has(PERM.field.view),
    canCreateField: has(PERM.field.create),
    canEditField: has(PERM.field.update),
    canViewSpecializations: has(PERM.specialization.view),
    canCreateSpecialization: has(PERM.specialization.create),
    canEditSpecialization: has(PERM.specialization.update),
    canViewCountries: has(PERM.country.view),
    canCreateCountry: has(PERM.country.create),
    canEditCountry: has(PERM.country.update),
    canViewUniversities: has(PERM.university.view),
    canCreateUniversity: has(PERM.university.create),
    canEditUniversity: has(PERM.university.update),
    canViewProjectProcessTypes: has(PERM.project_process_type.view),
    canCreateProjectProcessType: has(PERM.project_process_type.create),
    canEditProjectProcessType: has(PERM.project_process_type.update),
    canViewStaffPositions: has(PERM.staff_position.view),
    canCreateStaffPosition: has(PERM.staff_position.create),
    canEditStaffPosition: has(PERM.staff_position.update),
    canViewContractTemplates: has(PERM.contract_template.view),
    canCreateContractTemplate: has(PERM.contract_template.create),
    canEditContractTemplate: has(PERM.contract_template.update),
    canDeleteContractTemplate: has(PERM.contract_template.delete),
    /** Profile trường / Bên A — SUPER_ADMIN hoặc gán org_profile.* */
    canViewSchoolProfile:
      has(PERM.org_profile.view) || has(PERM.org_profile.update),
    canManageBackup: has('system_config.update'),
    canEditSchoolProfile:
      has(PERM.org_profile.update) || has(PERM.contract_template.update),
    canViewUsers: has(PERM.user.view),
    canCreateUser: has(PERM.user.create),
    canEditUser: has(PERM.user.update),
    canAssignUserRole: has(PERM.user.assign_role),
    canResetUserPassword: has(PERM.user.reset_password),
    canViewRoles: has(PERM.role.view),
    canCreateRole: has(PERM.role.create),
    canEditRole: has(PERM.role.update),
    canAssignRolePermission: has(PERM.role.assign_permission),
    canViewPermissions: has(PERM.permission.view),
    canViewPersonalProfiles: has(PERM.personal_profile.view),
    canCreatePersonalProfile: has(PERM.personal_profile.create),
    canEditPersonalProfile: has(PERM.personal_profile.update),
    canChangePersonalProfileStatus: has(PERM.personal_profile.change_status),
    /** Danh sách nhân sự master (staffs) */
    canViewStaffDirectory: hasAny([
      PERM.department.view,
      PERM.personal_profile.view,
    ]),

    canViewHome: true,
    canViewProfile: hasAny([
      PERM.profile.view_own,
      PERM.profile.view_department,
      PERM.profile.view_all,
    ]),
    // Menu cha "Hồ sơ": hiện cho user thường (mục cá nhân) lẫn admin (mục quản lý)
    canViewProfileMenu:
      canUsePersonalWorkspace ||
      has(PERM.profile.view_all) ||
      has(PERM.profile.view_department) ||
      has(PERM.personal_profile.view) ||
      has(PERM.department.view),
    canViewProfileSelf:
      canUsePersonalWorkspace &&
      hasAny([
        PERM.profile.view_own,
        PERM.profile.view_department,
        PERM.profile.view_all,
      ]),
    canEditProfileSelf: canUsePersonalWorkspace && has(PERM.profile.update_own),
    /** Danh sách hồ sơ: API tự lọc theo đơn vị nếu chỉ có view_department */
    canViewProfileAll: hasAny([
      PERM.profile.view_all,
      PERM.profile.view_department,
    ]),
    canVerifyProfile: has(PERM.profile.verify),
    canExportProfile: has(PERM.profile.export),
    canViewIdeaBank: has(PERM.idea.view),
    /** Menu cha Ý tưởng: hiện khi mở được ít nhất một mục con (hội đồng chấm điểm không có idea.view) */
    canViewIdeaMenu: hasAny([
      PERM.idea.view,
      PERM.idea.review,
      PERM.idea.approve,
      PERM.council.view,
      PERM.council.score,
    ]),
    canViewMyIdeas: canUsePersonalWorkspace && has(PERM.idea.create),
    canManageIdeaBank: has(PERM.idea.manage),
    /** Trang Sơ loại & đặt hàng: người sơ loại và người phê duyệt đặt hàng (BGH) */
    canOpenIdeaReview: hasAny([PERM.idea.review, PERM.idea.approve]),
    canReviewIdea: has(PERM.idea.review),
    canApproveIdea: has(PERM.idea.approve),
    canScoreIdea: has(PERM.council.score),
    // Menu Hội đồng chấm điểm: ai có council.view hoặc council.score (từ IAM) đều vào được
    canAccessCouncil: hasAny([PERM.council.view, PERM.council.score]),
    canViewCouncil: has(PERM.council.view),
    canCreateCouncil: has(PERM.council.create),
    canUpdateCouncil: has(PERM.council.update),
    canProposeOrder: has(PERM.council.propose_order),
    canApproveOrder: has(PERM.council.approve_order),
    // Phòng KH, Trưởng đơn vị cũng có idea.approve nhưng kèm idea.review, nên không phải lãnh đạo
    canViewLeaderHome:
      hasWildcard || (has(PERM.idea.approve) && !has(PERM.idea.review)),
    canViewProjectRegister:
      hasAny([
        PERM.project.create,
        PERM.project.submit,
        PERM.project.unit_review,
      ]) ||
      has(PERM.project.review) ||
      laBghXemDeXuat,
    /** GV soạn thuyết minh: workspace cá nhân + quyền tạo/nộp/xem đề tài */
    canViewMyProjects:
      canUsePersonalWorkspace &&
      hasAny([PERM.project.view, PERM.project.create, PERM.project.submit]),
    canCreateProjectProposal: hasAny([
      PERM.project.create,
      PERM.project.submit,
    ]),
    /** Soạn / nộp thuyết minh chi tiết (US-04-01) */
    canWriteProjectOutline:
      canUsePersonalWorkspace && has(PERM.project.outline_manage),
    /**
     * Khớp GET /api/project-outlines: có quyền đề tài / PKH, hoặc là thành viên,
     * hội đồng của ít nhất một nhiệm vụ (app.tsx hỏi API lúc nạp user).
     */
    canViewMyOutlines:
      canUsePersonalWorkspace &&
      (!!currentUser?.coNhiemVuTheoDoi ||
        hasAny([
          PERM.project.outline_manage,
          PERM.project.create,
          PERM.project.submit,
          PERM.project.update,
          PERM.project.view,
          PERM.project.review,
          PERM.project.selection_manage,
          PERM.project.blind_review_assign,
          PERM.project.defense_manage,
          PERM.project.outline_revision_extend,
        ])),
    /** Link thuyết minh: người theo dõi xem được, API chặn nếu không có quyền */
    canOpenOutlineForm: !!currentUser,
    canUnitReviewProjectProposal: has(PERM.project.unit_review),
    /** Hàng chờ hồ sơ đăng ký: trưởng đơn vị xử lý, PKH xem đơn đã chuyển */
    canOpenRegistrationQueue:
      has(PERM.project.unit_review) || has(PERM.project.review),
    /** Menu Xét duyệt đăng ký: đơn đơn vị đã xác nhận, chờ PKH */
    canReviewRegistration: has(PERM.project.review),
    /** Dashboard Phòng KH / xem rộng đề xuất — không còn màn PKH review riêng */
    canReviewProjectProposal:
      has(PERM.project.review) || has(PERM.project.selection_manage),
    /** PKH tổ chức bảo vệ (US-04-04) */
    canManageOutlineDefense:
      has(PERM.project.defense_manage) ||
      has(PERM.project.review) ||
      has(PERM.project.selection_manage),
    /** Danh sách phiên thẩm định: thêm BGH (duyệt QĐ) và TC-HC (phát hành QĐ), chỉ xem */
    canViewOutlineDefenses: hasAny([
      PERM.project.defense_manage,
      PERM.project.review,
      PERM.project.selection_manage,
      PERM.project.outline_approve,
      PERM.project.contract_publish,
      'system_config.update',
    ]),
    /** PKH gia hạn chỉnh sửa TM sau thẩm định */
    canExtendOutlineRevision:
      has(PERM.project.outline_revision_extend) ||
      has(PERM.project.adjustment_extend) ||
      has(PERM.project.review) ||
      has(PERM.project.selection_manage),
    /** BGH phê duyệt thuyết minh cuối */
    canApproveOutlineRevisionBgh: has(PERM.project.outline_approve),
    /**
     * Menu / trang «TM nhiệm vụ chờ phê duyệt».
     * Chỉ BGH + Phòng Khoa học. Không cấp cho TC-HC (project.contract_publish).
     */
    canViewOutlineApprovals:
      has(PERM.project.outline_approve) ||
      has(PERM.project.review) ||
      has(PERM.project.selection_manage) ||
      has(PERM.project.defense_manage),
    /** @deprecated US-04-06 đã bỏ */
    canProposeOutlineBudget: false,
    /** Phòng Tài chính — xác nhận thanh toán tạm ứng / quyết toán */
    canConfirmOutlineBudget:
      has(PERM.project.budget_confirm) || has(PERM.finance.view),
    /**
     * Inbox tạm ứng — quyền mở trang (API dùng chung).
     * Menu tách theo nơi làm việc:
     * - Đề tài: PKH (canViewPaymentInboxPkh)
     * - Tài chính: KH-TC (canViewPaymentInboxTc)
     */
    canViewPaymentInbox:
      has(PERM.project.contract_manage) ||
      has(PERM.project.budget_confirm) ||
      has(PERM.finance.view) ||
      has(PERM.finance.approve),
    /** Menu Đề tài → Danh sách yêu cầu tạm ứng (chờ PKH duyệt) */
    canViewPaymentInboxPkh: has(PERM.project.contract_manage),
    /** Menu Tài chính → Danh sách yêu cầu tạm ứng (chờ KH-TC thanh toán) */
    canViewPaymentInboxTc:
      has(PERM.project.budget_confirm) ||
      has(PERM.finance.view) ||
      has(PERM.finance.approve),
    /**
     * Menu Tài chính → Nhiệm vụ chờ quyết toán — chỉ KH-TC (QT_CHO_TC).
     * PKH xử lý QT_CHO_PKH ngay trên tab Quyết toán trong Hợp đồng / Nghiệm thu.
     */
    canViewSettlementInbox:
      has(PERM.project.budget_confirm) ||
      has(PERM.finance.view) ||
      has(PERM.finance.approve),
    canApproveOutlineBudget: false,
    canViewOutlineBudgetFlow: false,
    canBudgetConfirm: has(PERM.project.budget_confirm),
    /** Đồng ý / từ chối thanh toán tạm ứng — khớp API; finance.view chỉ để xem */
    canApprovePayment:
      has(PERM.project.budget_confirm) || has(PERM.finance.approve),
    /**
     * Menu Hợp đồng / Nghiệm thu.
     * - PKH/BGH/KH-TC: xem toàn trường
     * - NCV (project.view): xem HĐ mình là chủ nhiệm hoặc thành viên (API lọc)
     */
    canViewProjectContracts:
      has(PERM.project.contract_manage) ||
      has(PERM.project.budget_propose) ||
      has(PERM.project.review) ||
      has(PERM.project.selection_manage) ||
      has(PERM.project.outline_approve) ||
      has(PERM.project.approve) ||
      has(PERM.project.contract_publish) ||
      has(PERM.project.budget_confirm) ||
      has(PERM.finance.view) ||
      has(PERM.finance.approve) ||
      has(PERM.project.view),
    canManageProjectContracts:
      has(PERM.project.contract_manage) ||
      has(PERM.project.budget_propose) ||
      has(PERM.project.review) ||
      has(PERM.project.selection_manage),
    /** Đúng quyền PKH module 5–6 */
    canContractManage: has(PERM.project.contract_manage),
    /** TC-HC phát hành hợp đồng / thanh lý */
    canPublishContract: has(PERM.project.contract_publish),
    /** BGH ký hợp đồng / thanh lý / điều chỉnh — đúng project.outline_approve */
    canBghSign: has(PERM.project.outline_approve),
    /** CSVC xử lý đề nghị mua sắm */
    canHandleProcurement: has(PERM.project.procurement_handle),
    /** Menu Danh sách yêu cầu mua sắm — PKH (MS_CHO_PKH) và CSVC (MS_CHO_CSVC) */
    canViewProcurementInbox:
      has(PERM.project.contract_manage) || has(PERM.project.procurement_handle),
    /** Xác nhận gia hạn lần 2 trở đi */
    canLeadConfirmContract: has(PERM.project.contract_lead_confirm),
    /** Màn triển khai ẩn menu: CNNV, hội đồng, PKH, TC, CSVC đều mở được từ link */
    canOpenModule56: !!initialState?.currentUser,
    /** BGH chỉ xem đề xuất; PKH thẩm tra (ma trận phân quyền STT 14) */
    canBghXemDeXuat: laBghXemDeXuat,
    canApproveProjectProposal:
      has(PERM.project.approve) || has(PERM.project.selection_approve),
    canExtendProposalAdjustment:
      has(PERM.project.adjustment_extend) ||
      has(PERM.project.review) ||
      has(PERM.project.selection_manage),
    canViewProjectManage: has(PERM.project.view),
    canViewAcceptance: has(PERM.project.acceptance),
    /** TC/thanh lý — tổng quan kinh phí (IAM) */
    canViewFinance: has(PERM.finance.view) || has(PERM.project.budget_confirm),
    /**
     * Tài chính nhiệm vụ (BM.07) — người soạn được thuyết minh mới có thể là chủ nhiệm;
     * API vẫn lọc theo owner nhiệm vụ.
     */
    canViewTaskFinance:
      canUsePersonalWorkspace && has(PERM.project.outline_manage),
    /**
     * Nhóm menu Tài chính — CNNV (BM.07) hoặc KH-TC inbox tạm ứng/quyết toán.
     * PKH chỉ cần contract_manage nếu cũng xử lý quyết toán (settlement inbox).
     */
    canViewFinanceSection:
      (canUsePersonalWorkspace && has(PERM.project.outline_manage)) ||
      has(PERM.project.contract_manage) ||
      has(PERM.project.budget_confirm) ||
      has(PERM.finance.view) ||
      has(PERM.finance.approve),
    canViewReports: hasAny([
      PERM.report.view,
      PERM.report.view_department,
      PERM.report.view_all,
      PERM.report.export,
      PERM.dashboard.view_department,
      PERM.dashboard.view_all,
    ]),

    /** Thông báo tuyển chọn đề tài */
    canViewCfp: has(PERM.cfp.view),
    canCreateCfp: has(PERM.cfp.create),
    canUpdateCfp: has(PERM.cfp.update),
    canSubmitCfp: has(PERM.cfp.submit),
    canApproveCfp: has(PERM.cfp.approve),
    canPublishCfp: has(PERM.cfp.publish),
    canExtendCfp: has(PERM.cfp.extend),
    canCloseCfp: has(PERM.cfp.close),
    /** Menu Đề tài: hiện nếu có quyền đề tài / CFP / PKH review */
    canViewProjectsSection:
      has(PERM.project.view) ||
      has(PERM.project.create) ||
      has(PERM.project.submit) ||
      has(PERM.cfp.view) ||
      has(PERM.project.review) ||
      has(PERM.project.unit_review) ||
      has(PERM.project.approve) ||
      hasWildcard ||
      canUsePersonalWorkspace,

    /** Menu Kết quả nghiên cứu khoa học — admin vận hành hoặc user có quyền publication.view */
    canViewResearchOutputs: isAdminSystemAccount || has(PERM.publication.view),
    canCreateResearchOutput:
      isAdminSystemAccount || has(PERM.publication.create),
    canUpdateResearchOutput:
      isAdminSystemAccount || has(PERM.publication.update),
    canDeleteResearchOutput:
      isAdminSystemAccount || has(PERM.publication.delete),
    canReviewResearchOutput:
      isAdminSystemAccount || has(PERM.publication.review),
    canApproveResearchOutput:
      isAdminSystemAccount || has(PERM.publication.approve),
  };
}
