// Shows [placeholder] text when an optional field is empty.
const blank = (value, hint) => (value && value.trim() ? value.trim() : `[${hint}]`);

// Fields shared by several letters.
const F = {
  name: { name: "name", label: "Your full name", required: true },
  address: { name: "address", label: "Your address", required: true },
  contact: { name: "contact", label: "Your phone number or email", required: true },
  unionCouncil: { name: "unionCouncil", label: "Your Union Council (name or area)", required: true },
};

// Fields for both workplace harassment letters.
const harassmentFields = [
  F.name,
  { name: "designation", label: "Your job title", required: true },
  { name: "organization", label: "Organization name", required: true },
  { name: "accused", label: "Name of the person you are complaining about", required: true },
  { name: "accusedRole", label: "Their job title", required: true },
  { name: "dates", label: "Date(s) it happened", required: true, placeholder: "e.g. 1 December 2026" },
  { name: "story", label: "What happened, in your own words (true facts only)", required: true, long: true },
  { name: "evidence", label: "Evidence you have, like screenshots or witnesses (optional)", long: true, files: true },
  { name: "counselling", label: "I also want to ask for counselling or medical support", type: "checkbox" },
  F.contact,
];

// The kinds of online harassment and the law each one points to.
const ONLINE_KINDS = {
  intimate: {
    text: "Private or intimate pictures or videos shared, or threats to share them (blackmail)",
    law: "Section 21 of the Prevention of Electronic Crimes Act, 2016 (offences against the modesty of a natural person)",
  },
  false: {
    text: "False information spread online to harm my reputation or privacy",
    law: "section 20 of the Prevention of Electronic Crimes Act, 2016 (offences against the dignity of a natural person)",
  },
  stalking: {
    text: "Repeated unwanted contact, or being followed or watched online",
    law: "section 24 of the Prevention of Electronic Crimes Act, 2016 (cyber stalking)",
  },
  bullying: {
    text: "Abusive or threatening messages, or bullying on social media",
    law: "Section 24A of the Prevention of Electronic Crimes Act, 2016 (cyberbullying)",
  },
};

export const LETTER_TYPES = {
  harassment: {
    label: "Workplace harassment complaint",
    desc: "To your organization's Inquiry Committee",
    fields: harassmentFields,
    build: (d, today) => {
      const asks = [
        "Please acknowledge receipt of this complaint in writing and start the inquiry as required by Section 4(1) of the Act.",
        "Please keep my complaint and all statements confidential (Section 4(3)(a)).",
        "Please ensure that no adverse action is taken against me or my witnesses, and that no hostile environment is created for me (Section 4(3)(d) and (e)).",
        "Please make temporary arrangements so that I do not have to deal with the accused for official purposes during the inquiry (Code of Conduct in the Schedule, clause (x)).",
      ];
      if (d.counselling) {
        asks.push(
          "Please arrange psycho-social counselling or medical support, and additional medical leave if I need it (Section 4(7))."
        );
      }
      return `Date: ${today}

To,
The Chairperson and Members,
Inquiry Committee,
${d.organization}

Subject: Written complaint of harassment under the Protection Against Harassment of Women at the Workplace Act, 2010

Respected Chairperson and Members,

I, ${d.name}, ${d.designation} at ${d.organization}, submit this written complaint under the Protection Against Harassment of Women at the Workplace Act, 2010 ("the Act").

1. Person complained against: ${d.accused}, ${d.accusedRole}.
2. Date(s): ${d.dates}.
3. What happened, in my own words:
${d.story}
4. Evidence: ${blank(d.evidence, "list any screenshots, messages, witnesses or documents you have")}

I request the Inquiry Committee to:
${asks.map((a, i) => `${i + 1}. ${a}`).join("\n")}

I understand that I may also bring this complaint to the Ombudsperson under Section 8(1) of the Act.

Yours sincerely,

${d.name}
${d.designation}
Contact: ${d.contact}
`;
    },
  },

  ombudsperson: {
    label: "Harassment complaint to the Ombudsperson",
    desc: "Go straight to the Ombudsperson, skipping your organization",
    email: "complaints@fospah.gov.pk",
    emailNote: "This is the Federal Ombudsperson's complaint email (checked on fospah.gov.pk). If your organization falls under a provincial Ombudsperson, change the To address before sending.",
    fields: harassmentFields.filter((f) => f.name !== "counselling"),
    build: (d, today) => `Date: ${today}

To,
The Ombudsperson for Protection Against Harassment of Women at the Workplace
[Federal or provincial office: confirm which office handles your organization]

Subject: Complaint of harassment under Section 8 of the Protection Against Harassment of Women at the Workplace Act, 2010

Respected Ombudsperson,

I, ${d.name}, ${d.designation} at ${d.organization}, bring this complaint directly to you under Section 8(1) of the Protection Against Harassment of Women at the Workplace Act, 2010 ("the Act").

1. Person complained against: ${d.accused}, ${d.accusedRole}.
2. Date(s): ${d.dates}.
3. What happened, in my own words:
${d.story}
4. Evidence: ${blank(d.evidence, "list any screenshots, messages, witnesses or documents you have")}

I request you to:
1. Register this complaint and issue a written show cause notice to the accused, as required by Section 8(2) of the Act.
2. Decide this complaint within the time given in Section 8(6) of the Act.
3. If the complaint is proved, impose on the accused the penalties the Act allows (Section 10(2)).

Yours sincerely,

${d.name}
${d.designation}
Contact: ${d.contact}
`,
  },

  talaq: {
    label: "Talaq notice enquiry",
    desc: "Ask the Union Council Chairman if a talaq notice was received",
    fields: [
      F.name,
      { name: "husband", label: "Your husband's full name", required: true },
      { name: "marriageDate", label: "Date of marriage (optional)" },
      F.address,
      F.unionCouncil,
      { name: "story", label: "What happened, in your own words (true facts only)", required: true, long: true },
      F.contact,
    ],
    build: (d, today) => `Date: ${today}

To,
The Chairman,
${d.unionCouncil}

Subject: Request for written confirmation about a talaq notice (Section 7, Muslim Family Laws Ordinance, 1961)

Respected Chairman,

I, ${d.name}, wife of ${d.husband}, residing at ${d.address}, write to you about my marriage to ${d.husband}${d.marriageDate ? " (married on " + d.marriageDate + ")" : ""}.

My situation, in my own words:
${d.story}

Under Section 7 of the Muslim Family Laws Ordinance, 1961, a husband who pronounces talaq must give written notice to the Chairman and supply a copy to his wife. I therefore request you to:
1. Confirm to me in writing whether any notice of talaq has been received in your office regarding my marriage to ${d.husband}.
2. If a notice has been received, give me a copy of it and tell me the date on which it was received (Section 7(1) and 7(3)).
3. Inform me whether an Arbitration Council has been constituted for reconciliation, and when I should appear before it (Section 7(4)).

Yours sincerely,

${d.name}
Contact: ${d.contact}
`,
  },

  maintenance: {
    label: "Maintenance (kharcha) application",
    desc: "If your husband is not supporting you",
    fields: [
      F.name,
      { name: "husband", label: "Your husband's full name", required: true },
      F.address,
      F.unionCouncil,
      { name: "since", label: "Since when has he not supported you?", required: true, placeholder: "e.g. since March 2026" },
      { name: "story", label: "Details, in your own words (true facts only)", required: true, long: true },
      F.contact,
    ],
    build: (d, today) => `Date: ${today}

To,
The Chairman,
${d.unionCouncil}

Subject: Application for maintenance under Section 9 of the Muslim Family Laws Ordinance, 1961

Respected Chairman,

I, ${d.name}, wife of ${d.husband}, residing at ${d.address}, apply to you for maintenance under Section 9 of the Muslim Family Laws Ordinance, 1961.

1. My husband has not maintained me adequately: ${d.since}.
2. Details, in my own words:
${d.story}

I request you to:
1. Constitute an Arbitration Council to determine the matter of my maintenance.
2. Ask the Arbitration Council to issue a certificate stating the amount of maintenance my husband must pay.
3. Inform me in writing of the date on which I should appear.

Yours sincerely,

${d.name}
Contact: ${d.contact}
`,
  },

  marriageRecord: {
    label: "Copy of my marriage record",
    desc: "Ask your Union Council for a copy of your Nikahnama entry",
    fields: [
      F.name,
      { name: "husband", label: "Your husband's full name", required: true },
      { name: "marriageDate", label: "Date of marriage (approximate is fine)", required: true },
      { name: "marriagePlace", label: "Place of marriage (optional)" },
      F.address,
      F.unionCouncil,
      F.contact,
    ],
    build: (d, today) => `Date: ${today}

To,
The Chairman,
${d.unionCouncil}

Subject: Request for a copy of my marriage registration record

Respected Chairman,

I, ${d.name}, wife of ${d.husband}, residing at ${d.address}, request a copy of the entry about my marriage in the record kept by your Union Council.

Marriage details:
- Date of marriage: ${d.marriageDate}
- Place of marriage: ${blank(d.marriagePlace, "place of marriage, if you know it")}

Under Section 5 of the Muslim Family Laws Ordinance, 1961, marriages are registered with the Union Council, and under Section 5(6) any person may, on payment of the prescribed fee, obtain a copy of an entry in that record.. I am ready to pay the prescribed fee. Please tell me the fee and the date on which I may collect the copy. If my marriage is not found in your register, please tell me so in writing.

Yours sincerely,

${d.name}
Contact: ${d.contact}
`,
  },

  secondMarriage: {
    label: "Second marriage without permission",
    desc: "Write to the Chairman if your husband remarried without permission",
    fields: [
      F.name,
      { name: "husband", label: "Your husband's full name", required: true },
      F.address,
      F.unionCouncil,
      { name: "learned", label: "When did you learn about the second marriage?", required: true },
      { name: "story", label: "What you know, in your own words (true facts only)", required: true, long: true },
      { name: "noConsent", label: "I did not give my consent to this second marriage", type: "checkbox" },
      F.contact,
    ],
    build: (d, today) => `Date: ${today}

To,
The Chairman,
${d.unionCouncil}

Subject: Information about my husband's second marriage (Section 6, Muslim Family Laws Ordinance, 1961)

Respected Chairman,

I, ${d.name}, wife of ${d.husband}, residing at ${d.address}, write to you about my husband's second marriage.

1. I learned about it: ${d.learned}.
2. What I know, in my own words:
${d.story}
${d.noConsent ? "3. I state that I did not give my consent to this second marriage.\n" : ""}
Under Section 6 of the Muslim Family Laws Ordinance, 1961, a man may not contract another marriage during an existing marriage without the previous written permission of the Arbitration Council, and such a marriage cannot be registered without that permission. I therefore request you to:
1. Tell me in writing whether any application for permission to remarry has been received regarding my husband (Section 6(2)).
2. Tell me whether an Arbitration Council has been constituted and whether any permission has been granted (Section 6(1) and 6(3)).
3. Make sure that the marriage is not registered without the Arbitration Council's permission (Section 6(1)).
4. Inform me of the date on which I should appear, if the Arbitration Council meets.

I reserve all my legal rights, including my rights under Section 6(5).

Yours sincerely,

${d.name}
Contact: ${d.contact}
`,
  },

  online: {
    label: "Online harassment or blackmail",
    desc: "For photos, fake posts, stalking or abusive messages online",
    fields: [
      F.name,
      F.address,
      {
        name: "kind",
        label: "What is happening?",
        type: "select",
        required: true,
        options: Object.entries(ONLINE_KINDS).map(([value, k]) => ({ value, text: k.text })),
      },
      { name: "platform", label: "Platform or app (WhatsApp, Instagram, Facebook...)", required: true },
      { name: "accused", label: "Name or username of the person (if you know)" },
      { name: "dates", label: "Date(s) it happened", required: true },
      { name: "story", label: "What happened, in your own words (true facts only)", required: true, long: true },
      { name: "evidence", label: "Evidence you have, like screenshots (optional)", long: true, files: true },
      { name: "removal", label: "I also want the harmful content removed or blocked", type: "checkbox" },
      F.contact,
    ],
    build: (d, today) => {
      const kind = ONLINE_KINDS[d.kind];
      return `Date: ${today}

To,
The Officer In-Charge,


[NCCIA or FIA cyber crime office, or police station: check which office takes such complaints near you]

Subject: Complaint about online harassment under the Prevention of Electronic Crimes Act, 2016

Respected Sir/Madam,

I, ${d.name}, residing at ${d.address}, submit this complaint about online harassment.

1. What is happening: ${kind.text}.
2. Platform or app: ${d.platform}.
3. Person responsible (name or account): ${blank(d.accused, "name or username, if known")}.
4. Date(s): ${d.dates}.
5. What happened, in my own words:
${d.story}
6. Evidence: ${blank(d.evidence, "list your screenshots, links or messages")}

I believe this conduct falls under ${kind.law}. I request you to:
1. Register my complaint and give me a written receipt.
2. Investigate and take action against the person responsible, as the law allows.${d.removal ? "\n3. Take steps so that the harmful content is removed or blocked. I understand that an aggrieved person may apply to the Authority for removal or blocking of such content." : ""}

Yours sincerely,

${d.name}
Contact: ${d.contact}
`;
    },
  },
};
