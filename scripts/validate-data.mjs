import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import assert from "node:assert/strict";

import {
  getCourseSequence,
  getAllCourseSequences,
  listAvailableConfigurations,
} from "../src/data/sequenceService.js";
import { validateAllAcademicData } from "../src/data/validateAcademicData.js";
import { LEGACY_CSE_DATA } from "../src/data/legacyCseGridData.js";

function extractReferenceSequences(htmlRelativePath, globalName) {
  const fullPath = path.resolve(process.cwd(), htmlRelativePath);
  const html = fs.readFileSync(fullPath, "utf-8");

  const startIdx = html.lastIndexOf("<script>");
  const endIdx = html.lastIndexOf("</script>");
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    throw new Error(`Could not locate <script> block in ${htmlRelativePath}`);
  }
  const scriptCode = html.slice(startIdx + "<script>".length, endIdx);

  // Extract only up to the end of CS_SEQUENCES / CSE_SEQUENCES declaration
  // by executing inside an isolated VM with harmless DOM stubs.
  const noopEl = () => ({
    classList: { toggle: () => {}, add: () => {}, remove: () => {} },
    addEventListener: () => {},
    appendChild: () => {},
    querySelectorAll: () => [],
    innerHTML: "",
    textContent: "",
    value: "",
    dataset: {},
  });

  const sandbox = {
    document: {
      getElementById: noopEl,
      createElement: noopEl,
      documentElement: { classList: { toggle: () => {} }, outerHTML: "" },
      body: { addEventListener: () => {}, appendChild: () => {}, removeChild: () => {} },
    },
    URL: { createObjectURL: () => "", revokeObjectURL: () => {} },
    Blob: class {},
    setTimeout: () => 0,
    clearTimeout: () => {},
  };

  vm.createContext(sandbox);
  vm.runInContext(`${scriptCode}\nthis.__EXPORT__ = ${globalName};`, sandbox);
  return sandbox.__EXPORT__;
}

function compareWithReference(major, refList) {
  assert.equal(refList.length, 6, `${major} reference must contain 6 combinations`);

  const diffs = [];
  refList.forEach((refSeq) => {
    const appSeq = getCourseSequence(major, refSeq.id);

    if (appSeq.id !== refSeq.id) {
      diffs.push(`${appSeq.key}: id mismatch (${appSeq.id} vs ${refSeq.id})`);
    }
    if (appSeq.label !== refSeq.label) {
      diffs.push(`${appSeq.key}: label mismatch (${appSeq.label} vs ${refSeq.label})`);
    }
    if (appSeq.semesters.length !== refSeq.semesters.length) {
      diffs.push(
        `${appSeq.key}: semester count mismatch (${appSeq.semesters.length} vs ${refSeq.semesters.length})`,
      );
      return;
    }

    refSeq.semesters.forEach((refSem, sIdx) => {
      const appSem = appSeq.semesters[sIdx];
      if (appSem.sem !== refSem.sem) {
        diffs.push(`${appSeq.key} sem[${sIdx}]: label "${appSem.sem}" != "${refSem.sem}"`);
      }
      if (Boolean(appSem.isRS) !== Boolean(refSem.isRS)) {
        diffs.push(`${appSeq.key} sem[${sIdx}]: isRS mismatch`);
      }
      if (appSem.courses.length !== refSem.courses.length) {
        diffs.push(
          `${appSeq.key} sem "${refSem.sem}": course count ${appSem.courses.length} != ${refSem.courses.length}`,
        );
        return;
      }

      refSem.courses.forEach((refCourse, cIdx) => {
        const appCourse = appSem.courses[cIdx];
        const fields = ["id", "code", "cat", "hp", "sp", "hpLabel", "spLabel", "hidePrereqText"];
        for (const field of fields) {
          const aVal = appCourse[field];
          let rVal = refCourse[field];
          // Approved correction: CSE260 has no prerequisites (overriding reference HTML hp: ["CSE251"])
          if (major === "CSE" && refCourse.id === "CSE260" && field === "hp") {
            rVal = [];
          }
          const normA = aVal === undefined ? undefined : aVal;
          const normR = rVal === undefined ? undefined : rVal;
          if (JSON.stringify(normA) !== JSON.stringify(normR)) {
            diffs.push(
              `${appSeq.key} sem "${refSem.sem}" course "${refCourse.id}" field "${field}": ${JSON.stringify(normA)} != ${JSON.stringify(normR)}`,
            );
          }
        }
      });
    });
  });

  return diffs;
}

function main() {
  console.log("=== BRACU CS, CSE & EEE Academic Data Validation ===\n");

  const configs = listAvailableConfigurations();
  assert.equal(configs.length, 13, "Expected 13 major+placement configurations (6 CS + 6 CSE + 1 EEE)");

  const allSeqs = getAllCourseSequences();
  assert.equal(allSeqs.length, 13, "getAllCourseSequences() must return 13 sequences");

  // Validate structural rules across all 13 sequences
  const report = validateAllAcademicData();
  for (const res of report.results) {
    const status = res.valid ? "PASS" : "FAIL";
    console.log(
      `[${status}] ${res.key.padEnd(20)} | sems=${res.semestersCount} | nodes=${res.totalNodes} | cats=${JSON.stringify(res.byCategory)}`,
    );
    if (!res.valid) {
      res.errors.forEach((err) => console.error(`   ERROR: ${err}`));
    }
  }

  assert.ok(report.allValid, "Structural validation failed for one or more configurations.");

  // Verify 100% parity with reference HTML files for CS and CSE (EEE has no legacy HTML reference)
  const csRef = extractReferenceSequences(
    "public/assets/aistudio/bracu_cs_course_sequence_explorer_2719b5d5.html",
    "CS_SEQUENCES",
  );
  const cseRef = extractReferenceSequences(
    "public/assets/aistudio/bracu_cse_course_sequence_explorer_c3e92a5d.html",
    "CSE_SEQUENCES",
  );

  const csDiffs = compareWithReference("CS", csRef);
  const cseDiffs = compareWithReference("CSE", cseRef);

  console.log(`\nReference parity CS:  ${csDiffs.length === 0 ? "PASS (0 diffs)" : `FAIL (${csDiffs.length} diffs)`}`);
  csDiffs.forEach((d) => console.error("  CS DIFF:", d));
  console.log(`Reference parity CSE: ${cseDiffs.length === 0 ? "PASS (0 diffs)" : `FAIL (${cseDiffs.length} diffs)`}`);
  cseDiffs.forEach((d) => console.error("  CSE DIFF:", d));

  assert.equal(csDiffs.length, 0, "CS sequences diverged from CS reference HTML");
  assert.equal(cseDiffs.length, 0, "CSE sequences diverged from CSE reference HTML");

  allSeqs.forEach((seq) => {
    if (seq.major === "CS" || seq.major === "CSE") {
      const cse400 = seq.courseMap.CSE400;
      assert.ok(cse400, `${seq.key} must contain CSE400`);
      assert.equal(cse400.credits, 4, `${seq.key} CSE400 must have 4 credits`);
      assert.equal(cse400.creditVerified, true, `${seq.key} CSE400 must be creditVerified: true`);
      assert.equal(cse400.creditSource, "confirmed_by_project_owner");
    } else if (seq.major === "EEE") {
      assert.equal(seq.semesters.length, 12, `${seq.key} must have 12 semesters`);
      assert.equal(seq.stats.totalNodes, 46, `${seq.key} must have 46 nodes`);
      assert.equal(seq.hasPrerequisites, false, `${seq.key} must have zero prerequisite edges`);
      assert.equal(seq.semesters[2].sem, "3 (RS)", `${seq.key} Sem 3 must be RS`);
      assert.equal(seq.semesters[2].isRS, true, `${seq.key} Sem 3 must have isRS=true`);
      assert.equal(seq.semesters[1].isRS, false, `${seq.key} Sem 2 must not be RS`);

      const unverifiedCount = Object.values(seq.courseMap).filter(
        (c) => c.credits === null && c.creditVerified === false,
      ).length;
      assert.equal(unverifiedCount, 46, `${seq.key} all 46 courses must have unverified null credits`);
      console.log(`\nEEE+STANDARD (${seq.programMeta.curriculum}) validation: PASS (46 nodes, 12 semesters, 0 prerequisites, unverified credits per source)`);
    }
  });

  // Verify policy compliance on legacy blueprint dataset (CSE+ENG091_MAT092)
  const legacyById = Object.fromEntries(LEGACY_CSE_DATA.map((c) => [c.id, c]));
  assert.equal(LEGACY_CSE_DATA.length, 50, "Legacy CSE blueprint dataset should have 50 nodes matching CSE+ENG091_MAT092");
  assert.equal(legacyById.CSE360, undefined, "CSE360 must NOT exist in CSE+ENG091_MAT092");
  assert.ok(legacyById.CSE490, "CSE490 must exist in CSE+ENG091_MAT092");
  assert.deepEqual(legacyById.CSE341.hp, ["CSE321", "CSE340"]);
  assert.deepEqual(legacyById.CSE341.sp, []);
  assert.deepEqual(legacyById.CSE420.hp, ["CSE221", "CSE331", "CSE341"]);
  assert.deepEqual(legacyById.CSE461.hp, ["CSE341"]);
  assert.equal(legacyById.PRE_THESIS_1.credit, null, "Pre-Thesis I must not have assumed numeric credits");
  assert.equal(legacyById.PRE_THESIS_2.credit, null, "Pre-Thesis II must not have assumed numeric credits");
  assert.equal(legacyById.CSE400.credit, 4, "CSE400 must have 4 credits");
  assert.equal(legacyById.CSE400.creditVerified, true, "CSE400 must be verified");
  assert.equal(legacyById.CSE400.creditSource, "confirmed_by_project_owner");
  LEGACY_CSE_DATA.forEach((c) => {
    if (c.credit === 3) {
      assert.equal(c.creditVerified, false, `${c.id} legacy 3-credit fallback must be marked unverified`);
      assert.equal(c.creditSource, "legacy_repo_unverified");
    }
  });
  console.log(`\nLegacy grid dataset policy compliance: PASS (${LEGACY_CSE_DATA.length} nodes aligned with CSE+ENG091_MAT092)`);

  console.log(`\nDocumented academic conflicts registry: ${report.knownConflicts.length}`);
  report.knownConflicts.forEach((c) => {
    assert.ok(c.id && c.affected && c.description && c.resolutionPolicy && c.sourceOfTruth && c.status);
    assert.equal(typeof c.requiresManualVerification, "boolean");
    console.log(
      `  - [${c.status.toUpperCase()}] ${c.id} (${c.affected}) | manualVerification=${c.requiresManualVerification}`,
    );
  });

  console.log("\nALL VALIDATION CHECKS PASSED.");
}

main();
