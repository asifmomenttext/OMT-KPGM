/**
 * Persist settings dropdowns (contract, team) per company so selections survive
 * refresh and are shared across Company / Team settings pages (obligation management,
 * obligation mapping, team obligation user, etc.).
 */

const contractKey = (companyId) => {
  const id =
    companyId != null && companyId !== ""
      ? parseInt(String(companyId), 10)
      : NaN;
  if (Number.isNaN(id)) return null;
  return `omt_settings_contract_${id}`;
};

export function readStoredContractForCompany(companyId) {
  const key = contractKey(companyId);
  if (!key) return null;
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    if (o && typeof o === "object" && o.id != null) {
      return {
        id: parseInt(String(o.id), 10),
        label: typeof o.label === "string" ? o.label : "",
      };
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function writeStoredContractForCompany(companyId, selection) {
  const key = contractKey(companyId);
  if (!key) return;
  if (!selection) {
    localStorage.removeItem(key);
    return;
  }
  const id = selection.key ?? selection.value ?? selection.id;
  if (id == null) {
    localStorage.removeItem(key);
    return;
  }
  localStorage.setItem(
    key,
    JSON.stringify({
      id: typeof id === "string" ? parseInt(id, 10) : id,
      label: selection.label != null ? String(selection.label) : "",
    })
  );
}

/**
 * Pick contract for Ant Design Select: prefer valid in-memory selection, else
 * last stored for this company, else first in list.
 */
export function resolveContractSelection(contractList, companyId, previousSelection) {
  if (!Array.isArray(contractList) || contractList.length === 0) return null;

  const cid =
    companyId != null && companyId !== ""
      ? parseInt(String(companyId), 10)
      : NaN;

  const pickById = (id) => {
    if (id == null) return null;
    const found = contractList.find(
      (c) => c.id === id || String(c.id) === String(id)
    );
    if (!found) return null;
    return {
      key: found.id,
      value: found.id,
      label: found.contract_name ?? found.c_title ?? "",
    };
  };

  const prevId = previousSelection?.key ?? previousSelection?.value;
  if (prevId != null) {
    const fromPrev = pickById(prevId);
    if (fromPrev) return fromPrev;
  }

  if (!Number.isNaN(cid)) {
    const stored = readStoredContractForCompany(cid);
    if (stored) {
      const fromStored = pickById(stored.id);
      if (fromStored) return fromStored;
    }
  }

  const first = contractList[0];
  return {
    key: first.id,
    value: first.id,
    label: first.contract_name ?? first.c_title ?? "",
  };
}

/** Keep global team header in sync when user picks a team on mapping / settings pages */
export function persistTeamSelectionFromHierarchy(hierarchyData, teamUuid) {
  if (!teamUuid || !Array.isArray(hierarchyData)) return;
  const selectedItem = hierarchyData.find((el) => el.uuid === teamUuid);
  if (!selectedItem) return;
  const teamIdDiv =
    selectedItem.division ??
    selectedItem.div_data?.id ??
    selectedItem.header ??
    null;
  if (teamIdDiv == null) return;
  localStorage.setItem("team_selected_id", String(teamIdDiv));
  localStorage.setItem(
    "team_selected_name",
    selectedItem.title ?? selectedItem.label ?? ""
  );
}
