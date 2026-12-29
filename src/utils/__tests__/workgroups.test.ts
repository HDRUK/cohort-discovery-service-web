import { formatWorkgroupName } from "../workgroups";

describe("formatWorkgroupName", () => {
  it("turns a raw uppercase name into title case", () => {
    expect(formatWorkgroupName("DEFAULT")).toBe("Default");
  });

  it("keeps known acronyms uppercase instead of showing Uk or Nhs", () => {
    expect(formatWorkgroupName("UK-RESEARCH")).toBe("UK Research");
    expect(formatWorkgroupName("NHS-SDE")).toBe("NHS SDE");
  });

  it("keeps the hyphen when a word is joined onto an acronym", () => {
    expect(formatWorkgroupName("NON-UK-RESEARCH")).toBe("Non-UK Research");
  });

  it("replaces hyphens between ordinary words with spaces", () => {
    expect(formatWorkgroupName("CLINICAL-TRIALS-TEAM")).toBe(
      "Clinical Trials Team",
    );
  });

  it("normalises mixed-case words", () => {
    expect(formatWorkgroupName("rEsEaRcH-tEaM")).toBe("Research Team");
  });

  it("returns an empty string for an empty name rather than throwing", () => {
    expect(formatWorkgroupName("")).toBe("");
  });
});
