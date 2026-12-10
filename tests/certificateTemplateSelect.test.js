import test from "node:test";
import assert from "node:assert/strict";
import { CertificateLevel } from "../src/config/constants.js";
import {
  getCertificatePeriod,
  getTemplateVariant,
  resolveTemplateKey,
} from "../src/utils/certificateTemplateSelect.js";

test("resolves exact subject names and normalized subject descriptions", () => {
  const subjects = [
    ["STEM", "STEM"],
    ["Công dân số", "CDS"],
    ["Kỹ năng sống", "KNS"],
    ["DI-ICHI", "DI-ICHI"],
    ["AI", "AI"],
    ["  GIÁO DỤC CÔNG DÂN SỐ  ", "CDS"],
    ["Giáo dục ky nang song", "KNS"],
    ["Giáo dục Stem", "STEM"],
    ["Chương trình diichi", "DI-ICHI"],
    ["Lớp di-ichi", "DI-ICHI"],
    ["Trí tuệ nhân tạo", "AI"],
    ["Giáo dục Trí tuệ nhân tạo (AI)", "AI"],
    ["Ứng dụng ai cơ bản", "AI"],
    ["Giáo dục TRI TUE NHAN TAO", "AI"],
    ["STEM và AI", "AI"],
    ["Tiếng Anh", "CDS"],
    ["Kỹ năng sống nâng cao", "KNS"],
    ["Kỹ năng sống với chatbot OpenAI", "KNS"],
    ["constructor", "CDS"],
    [undefined, "CDS"],
  ];

  for (const [subject, expected] of subjects) {
    assert.equal(resolveTemplateKey(subject), expected, subject);
  }
});

test("selects the school year and term at the January and September boundaries", () => {
  const dates = [
    ["2026-12-10", 2026, "HK1"],
    ["2027-01-15", 2026, "HK1"],
    ["2027-02-01", 2026, "CA_NAM"],
    ["2027-03-01", 2026, "CA_NAM"],
    ["2026-09-01", 2026, "HK1"],
    ["2026-08-31", 2025, "CA_NAM"],
    ["2026-09-01T00:15:00+14:00", 2026, "HK1"],
    ["2027-01-31T23:45:00-11:00", 2026, "HK1"],
    ["December 10, 2026", 2026, "HK1"],
  ];

  for (const [date, schoolYearStart, term] of dates) {
    assert.deepEqual(getCertificatePeriod(date), { schoolYearStart, term }, date);
  }
});

test("honors recognized term overrides and infers unknown terms from the date", () => {
  for (const term of ["CA_NAM", "CẢ NĂM", "ca-nam", " cả năm "]) {
    assert.deepEqual(getCertificatePeriod("2026-12-10", term), {
      schoolYearStart: 2026,
      term: "CA_NAM",
    });
  }
  assert.deepEqual(getCertificatePeriod("2026-08-31", "hk1"), {
    schoolYearStart: 2025,
    term: "HK1",
  });
  assert.deepEqual(getCertificatePeriod("2026-12-10", "HK2"), {
    schoolYearStart: 2026,
    term: "HK1",
  });
});

test("returns null for missing dates and invalid calendar dates", () => {
  for (const date of [undefined, null, "", "không hợp lệ", "2026-13-01", "2027-02-29"]) {
    assert.equal(getCertificatePeriod(date, "HK1"), null, date);
  }
});

test("selects certificate variants by subject and exact completion level", () => {
  const levels = [
    [CertificateLevel.COMPLETION, "normal", "normal"],
    [CertificateLevel.GOOD_COMPLETION, "good", "excellent"],
    [CertificateLevel.EXCELLENT, "excellent", "excellent"],
    [CertificateLevel.PASSED, "normal", "normal"],
    [undefined, "normal", "normal"],
  ];

  for (const [level, aiVariant, otherVariant] of levels) {
    assert.equal(getTemplateVariant("AI", level), aiVariant, level);
    for (const subject of ["CDS", "KNS", "STEM", "DI-ICHI"]) {
      assert.equal(getTemplateVariant(subject, level), otherVariant, subject);
    }
  }
});
