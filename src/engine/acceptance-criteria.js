export function hasAcceptanceCriteria(description = '') {
  const text = String(description).replace(/\s+/g, ' ').trim();

  if (!text) return false;

  const givenWhenThen =
    /\bgiven\s+.{3,}?\s+when\s+.{3,}?\s+then\s+.{3,}/i;

  if (givenWhenThen.test(text)) return true;

  const heading = /\bacceptance criteria\s*:/i.exec(text);

  if (!heading) return false;

  const section = text.slice(heading.index + heading[0].length).trim();

  if (!section) return false;

  const sentences = section
    .split(/(?<=[.!?])\s+/)
    .map(sentence => sentence.trim())
    .filter(Boolean);

  const placeholders = /^(?:tbd|todo|n\/a|na|none|not applicable|not yet defined|to be determined|pending|no acceptance criteria have been agreed yet)[.! ]*$/i;

  const criterionSignal =
    /\b(?:must|shall|should|will|can|cannot|must not|shall not|should not|is required to|are required to|is able to|are able to)\b/i;

  return sentences.some(sentence =>
    !placeholders.test(sentence) && criterionSignal.test(sentence)
  );
}
