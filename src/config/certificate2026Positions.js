// Tọa độ hiển thị dùng chung cho mẫu học kì 1 và cả năm 2026–2027.
const CDS_01 = {
  name: { top: 272, left: 350, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 323, left: 288, fontSize: 20, color: "#000" },
  school: { top: 323, left: 506, fontSize: 20, color: "#000" },
  day: { top: 458, left: 565, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 458, left: 648, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 458, left: 728, fontSize: 19, color: "#000", fontStyle: "italic" }
};

const CDS_02 = {
  name: { top: 252, left: 352, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 303, left: 283, fontSize: 20, color: "#000" },
  school: { top: 303, left: 501, fontSize: 20, color: "#000" },
  day: { top: 438, left: 562, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 438, left: 644, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 438, left: 724, fontSize: 19, color: "#000", fontStyle: "italic" }
};

const KNS_01 = {
  name: { top: 331, left: 418, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 379, left: 358, fontSize: 24, color: "#000" },
  school: { top: 379, left: 574, fontSize: 24, color: "#000" },
  day: { top: 507, left: 706, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 507, left: 790, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 507, left: 870, fontSize: 19, color: "#000", fontStyle: "italic" }
};

const KNS_02 = {
  name: { top: 331, left: 418, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 379, left: 358, fontSize: 24, color: "#000" },
  school: { top: 379, left: 613, fontSize: 24, color: "#000" },
  day: { top: 507, left: 712, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 507, left: 796, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 507, left: 878, fontSize: 19, color: "#000", fontStyle: "italic" }
};

const STEM_01 = {
  name: { top: 313, left: 366, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 363, left: 305, fontSize: 20, color: "#000" },
  school: { top: 363, left: 540, fontSize: 20, color: "#000" },
  day: { top: 506, left: 512, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 506, left: 596, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 506, left: 674, fontSize: 19, color: "#000", fontStyle: "italic" }
};

const STEM_02 = {
  name: { top: 312, left: 352, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 362, left: 287, fontSize: 20, color: "#000" },
  school: { top: 362, left: 507, fontSize: 20, color: "#000" },
  day: { top: 506, left: 531, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 506, left: 614, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 506, left: 692, fontSize: 19, color: "#000", fontStyle: "italic" }
};

const AI_01 = {
  name: { top: 285, left: 390, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 336, left: 330, fontSize: 20, color: "#000" },
  school: { top: 336, left: 562, fontSize: 20, color: "#000" },
  day: { top: 477, left: 550, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 477, left: 638, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 477, left: 716, fontSize: 19, color: "#000", fontStyle: "italic" }
};

const AI_02 = {
  name: { top: 285, left: 432, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 335, left: 372, fontSize: 20, color: "#000" },
  school: { top: 335, left: 605, fontSize: 20, color: "#000" },
  day: { top: 479, left: 552, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 479, left: 640, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 479, left: 722, fontSize: 19, color: "#000", fontStyle: "italic" }
};

const AI_03 = {
  name: { top: 255, left: 432, fontSize: 27, color: "#000", fontWeight: "600" },
  className: { top: 305, left: 372, fontSize: 20, color: "#000" },
  school: { top: 305, left: 605, fontSize: 20, color: "#000" },
  day: { top: 458, left: 552, fontSize: 19, color: "#000", fontStyle: "italic" },
  month: { top: 458, left: 640, fontSize: 19, color: "#000", fontStyle: "italic" },
  year: { top: 458, left: 720, fontSize: 19, color: "#000", fontStyle: "italic" }
};

export const CERTIFICATE_2026_POSITIONS = {
  CDS: { normal: CDS_01, excellent: CDS_02 },
  KNS: { normal: KNS_01, excellent: KNS_02 },
  STEM: { normal: STEM_01, excellent: STEM_02 },
  AI: { normal: AI_01, good: AI_02, excellent: AI_03 }
};
