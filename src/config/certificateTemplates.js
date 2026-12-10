// 🎓 Certificate Templates Configuration
// Định nghĩa tọa độ (positions) cho từng mẫu certificate

import { TemplateType } from "./constants";
import { CERTIFICATE_2026_POSITIONS } from "./certificate2026Positions";
import { getPrintPositions } from "./certificatePrintTemplates";
import {
  getCertificatePeriod,
  getTemplateVariant,
  resolveTemplateKey,
} from "../utils/certificateTemplateSelect";
import CDS_BLUE from "../assets/certificates/GCN-GD-CDS-01.png";
import CDS_RED from "../assets/certificates/GCN-GD-CDS-02.png";

import KNS_BLUE from "../assets/certificates/GCN-GD-KNS-01.png";
import KNS_RED from "../assets/certificates/GCN-GD-KNS-02.png";

import STEM_BLUE from "../assets/certificates/GCV-GD-STEM-01.png";
import STEM_RED from "../assets/certificates/GCV-GD-STEM-02.png";

import DIICHI_BLUE from "../assets/certificates/GCN-DIICHI-01.png";
import DIICHI_RED from "../assets/certificates/GCN-DIICHI-02.png";

import HK1_CDS_01 from "../assets/certificates/2026-2027/HK1/CDS-01.png";
import HK1_CDS_02 from "../assets/certificates/2026-2027/HK1/CDS-02.png";
import HK1_KNS_01 from "../assets/certificates/2026-2027/HK1/KNS-01.png";
import HK1_KNS_02 from "../assets/certificates/2026-2027/HK1/KNS-02.png";
import HK1_STEM_01 from "../assets/certificates/2026-2027/HK1/STEM-01.png";
import HK1_STEM_02 from "../assets/certificates/2026-2027/HK1/STEM-02.png";
import HK1_AI_01 from "../assets/certificates/2026-2027/HK1/AI-01.png";
import HK1_AI_02 from "../assets/certificates/2026-2027/HK1/AI-02.png";
import HK1_AI_03 from "../assets/certificates/2026-2027/HK1/AI-03.png";

import CA_NAM_CDS_01 from "../assets/certificates/2026-2027/CA-NAM/CDS-01.png";
import CA_NAM_CDS_02 from "../assets/certificates/2026-2027/CA-NAM/CDS-02.png";
import CA_NAM_KNS_01 from "../assets/certificates/2026-2027/CA-NAM/KNS-01.png";
import CA_NAM_KNS_02 from "../assets/certificates/2026-2027/CA-NAM/KNS-02.png";
import CA_NAM_STEM_01 from "../assets/certificates/2026-2027/CA-NAM/STEM-01.png";
import CA_NAM_STEM_02 from "../assets/certificates/2026-2027/CA-NAM/STEM-02.png";
import CA_NAM_AI_01 from "../assets/certificates/2026-2027/CA-NAM/AI-01.png";
import CA_NAM_AI_02 from "../assets/certificates/2026-2027/CA-NAM/AI-02.png";
import CA_NAM_AI_03 from "../assets/certificates/2026-2027/CA-NAM/AI-03.png";

export { SUBJECT_TO_TEMPLATE } from "../utils/certificateTemplateSelect";

const CDS_BLUE_POSITIONS = {
  name: { top: 283, left: 393, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 336, left: 331, fontSize: 20, color: "#000" },
  school: { top: 336, left: 562, fontSize: 20, color: "#000" },
  day: { top: 475, left: 554, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 475, left: 643, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 475, left: 715, fontSize: 19, color: "#000", fontStyle: "italic" },
  yearStart: { top: 420, left: 579, fontSize: 24, color: "#000", fontStyle: "italic" },
  yearEnd: { top: 420, left: 648, fontSize: 24, color: "#000", fontStyle: "italic" }
};

const CDS_RED_POSITIONS = {
  name: { top: 292, left: 393, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 346, left: 331, fontSize: 20, color: "#000" },
  school: { top: 346, left: 533, fontSize: 20, color: "#000" },
  day: { top: 475, left: 558, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 475, left: 645, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 475, left: 725, fontSize: 19, color: "#000", fontStyle: "italic" },
  yearStart: { top: 430, left: 565, fontSize: 24, color: "#000", fontStyle: "italic" },
  yearEnd: { top: 430, left: 648, fontSize: 24, color: "#000", fontStyle: "italic" }
};

const KNS_BLUE_POSITIONS = {
  name: { top: 328, left: 416, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 378, left: 353, fontSize: 24, color: "#000" },
  school: { top: 378, left: 584, fontSize: 24, color: "#000" },
  day: { top: 504, left: 707, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 504, left: 792, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 504, left: 871, fontSize: 19, color: "#000", fontStyle: "italic" },
  yearStart: { top: 472, left: 604, fontSize: 21, color: "#000", fontStyle: "italic" },
  yearEnd: { top: 472, left: 684, fontSize: 21, color: "#000", fontStyle: "italic" }
};

const KNS_RED_POSITIONS = {
  name: { top: 328, left: 416, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 378, left: 353, fontSize: 24, color: "#000" },
  school: { top: 378, left: 614, fontSize: 24, color: "#000" },
  day: { top: 504, left: 709, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 504, left: 797, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 504, left: 871, fontSize: 19, color: "#000", fontStyle: "italic" },
  yearStart: { top: 462, left: 604, fontSize: 21, color: "#000", fontStyle: "italic" },
  yearEnd: { top: 462, left: 684, fontSize: 21, color: "#000", fontStyle: "italic" }
};

const STEM_BLUE_POSITIONS = {
  name: { top: 313, left: 371, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 365, left: 295, fontSize: 20, color: "#000" },
  school: { top: 365, left: 543, fontSize: 20, color: "#000" },
  day: { top: 504, left: 508, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 504, left: 598, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 504, left: 672, fontSize: 19, color: "#000", fontStyle: "italic" },
  yearStart: { top: 454, left: 533, fontSize: 21, color: "#000", fontStyle: "italic" },
  yearEnd: { top: 454, left: 607, fontSize: 21, color: "#000", fontStyle: "italic" }
};

const STEM_RED_POSITIONS = {
  name: { top: 313, left: 357, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 365, left: 281, fontSize: 20, color: "#000" },
  school: { top: 365, left: 503, fontSize: 20, color: "#000" },
  day: { top: 504, left: 528, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 504, left: 614, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 504, left: 694, fontSize: 19, color: "#000", fontStyle: "italic" },
  yearStart: { top: 454, left: 538, fontSize: 21, color: "#000", fontStyle: "italic" },
  yearEnd: { top: 454, left: 612, fontSize: 21, color: "#000", fontStyle: "italic" }
};

const DIICHI_01_POSITIONS = {
  name: { top: 315, left: 353, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 468, left: 331, fontSize: 20, color: "#000" },
  school: { top: 468, left: 551, fontSize: 20, color: "#000" },
  day: { top: 550, left: 679, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 550, left: 750, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 550, left: 826, fontSize: 19, color: "#000", fontStyle: "italic" },
  yearStart: { top: 502, left: 553, fontSize: 23, color: "#000", fontStyle: "italic" },
  yearEnd: { top: 502, left: 683, fontSize: 23, color: "#000", fontStyle: "italic" }
};

const DIICHI_02_POSITIONS = {
  name: { top: 314, left: 365, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 480, left: 331, fontSize: 20, color: "#000" },
  school: { top: 480, left: 536, fontSize: 20, color: "#000" },
  day: { top: 550, left: 699, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 550, left: 766, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 550, left: 840, fontSize: 19, color: "#000", fontStyle: "italic" },
  yearStart: { top: 502, left: 584, fontSize: 23, color: "#000", fontStyle: "italic" },
  yearEnd: { top: 502, left: 712, fontSize: 23, color: "#000", fontStyle: "italic" }
};

const clonePositions = (positions) => Object.fromEntries(
  Object.entries(positions).map(([key, value]) => [key, { ...value }])
);

export const CERTIFICATE_TEMPLATES = {
  // ==================== CDS ====================
  CDS: {
    normal: CDS_BLUE,
    excellent: CDS_RED,
    positions: {
      normal: CDS_BLUE_POSITIONS,
      excellent: CDS_RED_POSITIONS
    }
  },

  // ==================== KNS ====================
  KNS: {
    normal: KNS_BLUE,
    excellent: KNS_RED,
    positions: {
      normal: KNS_BLUE_POSITIONS,
      excellent: KNS_RED_POSITIONS
    }
  },

  // ==================== STEM ====================
  STEM: {
    normal: STEM_BLUE,
    excellent: STEM_RED,
    positions: {
      normal: STEM_BLUE_POSITIONS,
      excellent: STEM_RED_POSITIONS
    }
  },

  // ==================== DI-ICHI ====================
  "DI-ICHI": {
    normal: DIICHI_BLUE,
    excellent: DIICHI_RED,
    positions: {
      normal: DIICHI_01_POSITIONS,
      excellent: DIICHI_02_POSITIONS
    }
  }
};

export const CERTIFICATE_TEMPLATES_BY_YEAR = {
  2026: {
    HK1: {
      CDS: { normal: HK1_CDS_01, excellent: HK1_CDS_02, positions: CERTIFICATE_2026_POSITIONS.CDS },
      KNS: { normal: HK1_KNS_01, excellent: HK1_KNS_02, positions: CERTIFICATE_2026_POSITIONS.KNS },
      STEM: { normal: HK1_STEM_01, excellent: HK1_STEM_02, positions: CERTIFICATE_2026_POSITIONS.STEM },
      AI: { normal: HK1_AI_01, good: HK1_AI_02, excellent: HK1_AI_03, positions: CERTIFICATE_2026_POSITIONS.AI }
    },
    CA_NAM: {
      CDS: { normal: CA_NAM_CDS_01, excellent: CA_NAM_CDS_02, positions: CERTIFICATE_2026_POSITIONS.CDS },
      KNS: { normal: CA_NAM_KNS_01, excellent: CA_NAM_KNS_02, positions: CERTIFICATE_2026_POSITIONS.KNS },
      STEM: { normal: CA_NAM_STEM_01, excellent: CA_NAM_STEM_02, positions: CERTIFICATE_2026_POSITIONS.STEM },
      AI: { normal: CA_NAM_AI_01, good: CA_NAM_AI_02, excellent: CA_NAM_AI_03, positions: CERTIFICATE_2026_POSITIONS.AI }
    }
  }
};

export const getTemplateConfig = (subject, level, options = {}) => {
  const templateKey = resolveTemplateKey(subject);
  const period = getCertificatePeriod(options.date, options.term);
  const term = period?.term ?? "HK1";
  let schoolYearStart = period?.schoolYearStart;
  let yearTemplate = CERTIFICATE_TEMPLATES_BY_YEAR[schoolYearStart]?.[term]?.[templateKey];

  if (!yearTemplate && templateKey === TemplateType.AI) {
    schoolYearStart = 2026;
    yearTemplate = CERTIFICATE_TEMPLATES_BY_YEAR[schoolYearStart][term][templateKey];
  }

  const template = yearTemplate ?? CERTIFICATE_TEMPLATES[templateKey];
  const variant = getTemplateVariant(templateKey, level);
  const printPositions = options.positionMode === "print"
    ? getPrintPositions(templateKey, variant, { schoolYearStart: yearTemplate ? schoolYearStart : undefined })
    : null;

  return {
    bgImage: template[variant],
    fieldPositions: printPositions ?? clonePositions(template.positions[variant])
  };
};
