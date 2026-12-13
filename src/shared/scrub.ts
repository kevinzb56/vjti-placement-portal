/* Removes personal details from a pasted notice. Runs in the browser or in Node, with no
   network calls, so text is clean before it is saved or sent anywhere.

   Emails, phone numbers and ID numbers have fixed shapes and are caught reliably. Names do not,
   so they are only caught where the text gives them away: a label, a title, a sign-off, a
   student list, or a row that also has an ID. A person must still read the result. */

const EMAIL = /[\p{L}\p{N}._%+-]+\s*(?:@|\[at\]|\(at\))\s*[\p{L}\p{N}-]+(?:(?:\.|\s*(?:\[dot\]|\(dot\))\s*)[\p{L}\p{N}-]+)+/giu;
// Indian mobiles (with or without +91) and any other number written with a leading +.
const PHONE = /(?<![\d₹$.,])(?:(?:\+?91|0)[\s-]?)?[6-9](?:[\s-]?\d){9}(?!\d|[,.]\d)|\+\d{1,3}(?:[\s()-]*\d){7,12}/g;
// Two round figures with a dash or space between them are a pay range, not a phone number.
const AMOUNTS = /^\d{3}00[\s-]+\d{3}00$/;
// Roll numbers such as 21CS1045, and long digit runs that are not money (money has ₹ or commas).
const ID = /\b\d{2}[A-Za-z]{2,5}\d{3,6}\b|(?<![\d₹$.,])(?<!(?:Rs|INR)\.?\s?)\b\d{8,12}\b(?![,.]\d)/g;
const ID_LABEL = /\b(reg(?:istration|n|d)?|roll|enrol(?:l)?ment|prn|student\s*id)\.?\s*(?:no\.?|number|#)?\s*[:#=-]\s*[A-Za-z0-9/-]*\d[A-Za-z0-9/-]*/gi;

// A capitalised word or an initial, in normal or all-capital writing.
const WORD = String.raw`(?:\p{Lu}[\p{Ll}'’]+|\p{Lu}{2,}|\p{Lu}\.?)`;
const PERSON = String.raw`${WORD}(?:[ \t]+${WORD}){0,3}`;
const NAME_LABEL = new RegExp(String.raw`^([ \t]*(?:[-*•][ \t]*)?(?:(?:student|candidate|applicant|hr|spoc|coordinator|contact person|point of contact|contact|tpo)(?:'s)?(?:[ \t]+name)?|name(?:[ \t]+of[ \t]+(?:the[ \t]+)?(?:student|candidate))?)[ \t]*[:=-][ \t]*)(?!(?:us|the|our)\b)${PERSON}`, 'gimu');
const TITLE = new RegExp(String.raw`\b(Mr|Mrs|Ms|Miss|Mx|Dr|Prof)\.?[ \t]+${PERSON}`, 'gu');
// "Dr. Reddy's Laboratories" is a company, not a person.
const A_FIRM = /['’]s\b|\b(?:Lab|Labs|Laboratories|Ltd|Limited|Pvt|Industries|Technologies)\b/;
const DEAR = new RegExp(String.raw`\b(Dear|Hi|Hello)[ \t]+(?!(?:All|Students?|Candidates?|Applicants?|Sir|Madam|Team|Everyone|Final|Batch)\b)${PERSON}`, 'gu');

// A name written just before a number or address that has been removed: "Asha Demo - [phone]".
const NAME_BESIDE = new RegExp(String.raw`^([ \t]*(?:(?:\d{1,3}[.)]|[-*•])[ \t]*)?)(${WORD}(?:[ \t]+${WORD}){1,3})(?=[ \t]*[,|:(–-]?[ \t]*\[(?:phone|email)\])`, 'gmu');

// "call Asha Demo on ...": two or more capitalised words straight after a word that asks you to get in touch.
const AFTER_ASK = new RegExp(String.raw`\b([Cc]all|[Cc]ontact|[Rr]each(?: out to)?|[Ww]rite to|[Mm]ail|[Ee]mail|[Pp]ing)([ \t]+)(${WORD}(?:[ \t]+${WORD}){1,3})`, 'gu');

const SIGN_OFF = /^[ \t]*(?:(?:thanks?|thank you)(?:[ \t]*(?:and|&)[ \t]*regards)?|(?:best|kind|warm)?[ \t]*regards|sincerely|best wishes|cheers)[ \t]*[,.!-]*[ \t]*$/i;
const LIST_HEADING = /\b(?:shortlist(?:ed)?|selected|qualified|following|list of)\b[^\n]*\b(?:students?|candidates?|names?)\b|^[ \t]*(?:shortlisted|selected)[ \t]*[:-]/i;
// Words that mean a short capitalised line is not a person.
const NOT_A_NAME = /\b(?:engineer|developer|analyst|intern(?:ship)?|trainee|manager|consultant|associate|branch(?:es)?|cgpa|ctc|stipend|salary|package|location|role|date|deadline|last|venue|time|eligibility|criteria|process|round|test|interview|assessment|online|apply|register|link|details|note|office|placement|college|institute|university|team|company|limited|ltd|pvt|technologies|solutions|services|systems|bank|india|mumbai|pune|bangalore|bengaluru|hyderabad|chennai|delhi|gurgaon|noida|computer|science|call|contact|help|helpline|queries|query|support|phone|mobile|email|mail|write|reach|please|hr|us|for|information|technology|electronics|electrical|mechanical|production|civil|textile|all)\b/i;
const NAME_ROW = new RegExp(String.raw`^[ \t]*(?:(?:\d{1,3}[.)]|[-*•])[ \t]*)?${WORD}(?:[ \t]+${WORD}){1,3}(?:[ \t]*(?:[-–|,(][ \t]*)?(?:CS|IT|EXTC|ETRX|EE|ME|PROD|CIVIL|TEXTILE|Computer|Mechanical|Electrical|Civil|Production|Electronics|Textile)\)?)?[ \t]*$`, 'u');

export function scrub(text: string): { clean: string; removed: number } {
  let removed = 0;
  const swap = (value: string, pattern: RegExp, to: string) => value.replace(pattern, (...found) => {
    removed++;
    return to.replace('$1', String(found[1]));
  });
  const isName = (line: string) => NAME_ROW.test(line) && !NOT_A_NAME.test(line);

  let inList = false, listed = false, afterSignOff = 0;
  const lines = text.replace(/\r\n?/g, '\n').split('\n').map((line) => {
    // A row that identifies one student holds their name and marks too, so the whole row goes.
    // Phone numbers are taken out first, so a contact line is not mistaken for a student row.
    const rest = line.replace(EMAIL, '').replace(PHONE, '');
    const hasId = rest.search(ID) >= 0 || rest.search(ID_LABEL) >= 0;
    const isRow = hasId && /\p{L}{2,}[ \t]*[,|\t ][ \t]*\p{L}{2,}/u.test(line.replace(ID_LABEL, '').replace(EMAIL, ''));
    if (isRow) { removed++; return '[student row removed]'; }

    if (LIST_HEADING.test(line)) {
      inList = true; listed = false;
      // Names written on the heading line itself, after the colon.
      return line.replace(/([:-][ \t]*)(.+)$/, (all, sep: string, rest: string) => {
        const names = rest.split(/[,;]| and /).map((n) => n.trim()).filter(Boolean);
        if (!names.length || !names.every(isName)) return all;
        removed += names.length;
        return `${sep}[names removed]`;
      });
    }
    if (inList) {
      if (isName(line)) { listed = true; removed++; return '[name]'; }
      if (listed || line.trim().length > 60) inList = false;
    }

    if (SIGN_OFF.test(line)) { afterSignOff = 3; return line; }
    if (afterSignOff && line.trim()) {
      afterSignOff--;
      if (isName(line) || (afterSignOff === 2 && new RegExp(`^[ \\t]*${PERSON}[ \\t]*$`, 'u').test(line) && !NOT_A_NAME.test(line))) { removed++; return '[name]'; }
    }
    return line;
  });

  let clean = lines.join('\n');
  clean = swap(clean, EMAIL, '[email]');
  clean = swap(clean, ID_LABEL, '$1: [id]');
  clean = clean.replace(PHONE, (found) => AMOUNTS.test(found) ? found : (removed++, '[phone]'));
  clean = swap(clean, ID, '[id]');
  clean = swap(clean, NAME_LABEL, '$1[name]');
  clean = clean.replace(NAME_BESIDE, (found, lead: string, name: string) => NOT_A_NAME.test(name) ? found : (removed++, `${lead}[name]`));
  clean = clean.replace(TITLE, (found, title: string) => A_FIRM.test(found) ? found : (removed++, `${title}. [name]`));
  clean = swap(clean, DEAR, '$1 [name]');
  clean = clean.replace(AFTER_ASK, (found, ask: string, gap: string, name: string) => NOT_A_NAME.test(name) ? found : (removed++, `${ask}${gap}[name]`));
  return { clean, removed };
}
