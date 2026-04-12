/**
 * CONTRACT-ADMIN matches COMPANY-ADMIN for most screens; exceptions (COMPANY-ADMIN only): Team, Contract, and CXO management.
 */
export const COMPANY_ADMIN_EQUIVALENT_ROLES = ["COMPANY-ADMIN", "CONTRACT-ADMIN"];

/** Match API variants: "CONTRACT-ADMIN", "CONTRACT ADMIN", "company_admin", etc. */
export const normalizeRoleString = (role) => {
  if (role == null || role === "") return "";
  return String(role).toUpperCase().replace(/[-_]/g, " ").replace(/\s+/g, " ").trim();
};

/** True only for contract-admin role (not company-admin). Used to hide Team/Contract/CXO management routes & nav. */
export const isContractAdminEquivalent = (role) =>
  normalizeRoleString(role) === "CONTRACT ADMIN";

/** Session role from localStorage / auth (handles SUPER-USER, SUPER USER, etc.). */
export const isSuperUser = (role) => normalizeRoleString(role) === "SUPER USER";

export const isCompanyAdminEquivalent = (role) => {
  const n = normalizeRoleString(role);
  return n === "COMPANY ADMIN" || n === "CONTRACT ADMIN";
};

/** Delegation menu/routes hidden for contract-admin and custom-user sessions. */
export const isDelegationBlockedForRole = (role) => {
  const n = normalizeRoleString(role);
  return n === "CONTRACT ADMIN" || n === "CUSTOM USER";
};

/** For filters: SUPER-USER or any company-admin-equivalent role on a company row */
export const isSuperUserOrCompanyAdminEquivalent = (role) => {
  const n = normalizeRoleString(role);
  return n === "SUPER USER" || n === "COMPANY ADMIN" || n === "CONTRACT ADMIN";
};

/**
 * Rows from org/list-company often omit `role`; use the logged-in session role for admin checks
 * so COMPANY-ADMIN / CONTRACT-ADMIN still see the company dropdown on management screens.
 */
export const resolveCompanyListRowRole = (row, sessionRole) => {
  if (row?.role != null && String(row.role).trim() !== "") return row.role;
  return sessionRole;
};

export const isCompanyListRowAllowedForSession = (row, sessionRole) =>
  isSuperUserOrCompanyAdminEquivalent(resolveCompanyListRowRole(row, sessionRole));

const companyRowToOption = (e) => ({
  key: e.id,
  value: e.id,
  label: e.name || e.company_name || `Company ${e.id}`,
});

/**
 * Company options for admin/settings screens. Prefer role-filtered active companies; if that is empty,
 * fall back to all active rows from list-company (API is already scoped). If no active rows, use full list.
 */
export function getSettingsCompanySelectOptions(companyList, sessionRole) {
  if (!Array.isArray(companyList) || companyList.length === 0) return [];
  const active = companyList.filter((e) => e && e.status);
  const pool = active.length > 0 ? active : companyList.filter(Boolean);
  const roleFiltered = pool.filter((e) => isCompanyListRowAllowedForSession(e, sessionRole));
  const rows = roleFiltered.length > 0 ? roleFiltered : pool;
  return rows.map(companyRowToOption);
}

/** Sync localStorage + listCompany state from dropdown options (same pattern across settings pages). */
export function applySettingsCompanySelection(result, setListCompany) {
  if (!Array.isArray(result) || result.length === 0) {
    setListCompany({});
    return;
  }
  const stored = localStorage.getItem("company_selected");
  if (stored == null || stored === "") {
    localStorage.setItem("company_selected", String(result[0].key));
    localStorage.setItem("company_selected_name", result[0].label);
    setListCompany({ key: result[0].key, label: result[0].label, value: result[0].key });
    return;
  }
  const selected = parseInt(stored, 10);
  const found = result.find(
    (r) => parseInt(String(r.value), 10) === selected || String(r.key) === String(stored)
  );
  if (found) {
    setListCompany({ key: found.key, label: found.label, value: found.key });
  } else {
    localStorage.setItem("company_selected", String(result[0].key));
    localStorage.setItem("company_selected_name", result[0].label);
    setListCompany({ key: result[0].key, label: result[0].label, value: result[0].key });
  }
}
