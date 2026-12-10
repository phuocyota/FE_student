import { CertificateLevel, CertificateSubject, TemplateType } from "../config/constants.js";

export const SUBJECT_TO_TEMPLATE = {
  [CertificateSubject.CDS]: TemplateType.CDS,
  [CertificateSubject.KNS]: TemplateType.KNS,
  [CertificateSubject.STEM]: TemplateType.STEM,
  [CertificateSubject.DIICHI]: TemplateType.DIICHI,
  [CertificateSubject.AI]: TemplateType.AI,
};

const normalizeText = (value) => (typeof value === "string" ? value.trim() : "")
  .toLowerCase()
  .normalize("NFD")
  .replace(/\p{M}/gu, "")
  .replace(/đ/g, "d");

export const resolveTemplateKey = (subject) => {
  if (typeof subject === "string") {
    const exact = subject.trim();
    if (Object.hasOwn(SUBJECT_TO_TEMPLATE, exact)) return SUBJECT_TO_TEMPLATE[exact];
  }

  const name = normalizeText(subject);
  if (name.includes("tri tue nhan tao") || /\bai\b/.test(name)) return TemplateType.AI;
  if (name.includes("cong dan so")) return TemplateType.CDS;
  if (name.includes("ky nang song")) return TemplateType.KNS;
  if (name.includes("stem")) return TemplateType.STEM;
  if (/di-?ichi/.test(name)) return TemplateType.DIICHI;
  return TemplateType.CDS;
};

export const getCertificatePeriod = (dateStr, explicitTerm) => {
  if (typeof dateStr !== "string") return null;

  const value = dateStr.trim();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const isoDate = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(value);
  const year = isoDate ? Number(isoDate[1]) : date.getFullYear();
  const month = isoDate ? Number(isoDate[2]) : date.getMonth() + 1;

  // Date có thể tự chuyển ngày không hợp lệ sang tháng kế tiếp.
  if (isoDate?.[3] && new Date(`${isoDate[0]}T00:00:00Z`).getUTCDate() !== Number(isoDate[3])) {
    return null;
  }

  const schoolYearStart = month >= 9 ? year : year - 1;
  const override = normalizeText(explicitTerm).replace(/[\s_-]+/g, "_");
  const inferredTerm = month >= 9 || month === 1 ? "HK1" : "CA_NAM";
  const term = ["hk1", "ca_nam"].includes(override) ? override.toUpperCase() : inferredTerm;

  return { schoolYearStart, term };
};

export const getTemplateVariant = (templateKey, level) => {
  if (level === CertificateLevel.EXCELLENT) return "excellent";
  if (level === CertificateLevel.GOOD_COMPLETION) {
    return templateKey === TemplateType.AI ? "good" : "excellent";
  }
  return "normal";
};
