# Australian legal, compliance, child-safety and billing requirements for tutoring-centre software

Scope: private tutoring centres teaching school-aged children in Australia, as at Dec 2026. "ENACTED" = law in force; "DRAFT/PROPOSAL" = not yet law. Facts I could not verify against a source in this session are kept in **Gaps** (marked "unverified") rather than Cited Findings.

## 1. Privacy: Privacy Act 1988, APPs, 2024 amendments, Children's Online Privacy Code, NDB scheme, consent

### Takeaway
Most small tutoring centres (turnover of $3m or less) are exempt from the APPs unless an exception applies. Because the Children's Online Privacy Code (COP Code) must be registered by 10 Dec 2026 and the statutory privacy tort reaches small businesses, a platform that sells to many centres should still be built to APP-grade standards: consent records, access controls, a breach-response workflow, and children's-data defaults.

### Cited Findings
- ENACTED: The Privacy and Other Legislation Amendment Act 2024 passed on 29 Nov 2024 and received Royal Assent on 10 Dec 2024 — [ACC](https://www.acc.com/privacy-law-amendments-now-effect); [Norton Rose Fulbright](https://nortonrosefulbright.com/en/knowledge/publications/be98b0ff/australian-privacy-alert-parliament-passes-major-and-meaningful-privacy-law-reform)
- The 2024 Act did NOT remove the small business exemption, which covers most businesses with annual turnover of $3m or less. Small businesses can opt in — [Digital Rights Watch](https://digitalrightswatch.org.au/2025/06/09/2025-privacy-reform-explainer/)
- ENACTED: The statutory tort for serious invasions of privacy commenced on or before 10 June 2025. Commentary says small businesses could be defendants under the tort, because the exemptions do not appear to carry over to it — [Coleman Greig](https://colemangreig.com.au/insights/publications/concerns-for-business-under-the-privacy-and-other-legislation-amendment-act-2024/); Bills Digest: [APH](https://www.aph.gov.au/Parliamentary_Business/Bills_Legislation/bd/bd2425/25bd016)
- The duty to develop the COP Code comes from the 2024 Act. The OAIC released the exposure draft on 31 Mar 2026, consultation closed on 5 Jun 2026, and the OAIC must register the code by 10 Dec 2026. The commencement date is not yet confirmed — [OAIC media release](https://www.oaic.gov.au/news/media-centre/oaic-releases-exposure-draft-of-the-childrens-online-privacy-code); [OAIC code page](https://www.oaic.gov.au/privacy/privacy-registers/privacy-codes/childrens-online-privacy-code); [Exposure draft PDF](https://www.oaic.gov.au/__data/assets/pdf_file/0020/262631/Exposure-Draft-Childrens-Online-Privacy-Code.pdf)
- DRAFT: The exposure draft would require organisations to weigh children's best interests and would restrict direct marketing, nudge techniques and location tracking. The OAIC received 135 submissions. ACCAN urged high-privacy default settings for children, and the University of Sydney urged a ban on selling or commercially transferring children's data — [Allens](https://www.allens.com.au/insights-news/insights/2026/04/draft-childrens-online-privacy-code-proposed-protections-to-have-material-impact-on-online-services/); [DLA Piper](https://privacymatters.dlapiper.com/2026/04/australia-exposure-draft-of-childrens-online-privacy-code-signals-tougher-standards/); [Baker McKenzie](https://www.bakermckenzie.com/en/insight/publications/2026/05/australia-childrens-online-privacy-code-exposure-draft); [ACCAN submission](https://www.oaic.gov.au/__data/assets/pdf_file/0029/266663/Australian-Communications-Consumer-Action-Network-ACCAN.PDF); [USyd submission](https://www.oaic.gov.au/__data/assets/pdf_file/0036/266769/University-of-Sydney.PDF); OAIC guides: [Short guide](https://www.oaic.gov.au/__data/assets/pdf_file/0016/262600/Short-Guide-to-the-draft-COPCode-Final.pdf), [Extended guide](https://www.oaic.gov.au/__data/assets/pdf_file/0033/262599/Extended-Guide-to-the-draft-COPCode.pdf)
- ENACTED (NDB scheme, Part IIIC of the Privacy Act): an eligible breach is one likely to cause serious harm. When a breach is suspected, the entity must take all reasonable steps to assess it within 30 calendar days. Once it has reasonable grounds to believe an eligible breach occurred, it must notify affected individuals and the OAIC promptly (via the OAIC NDB form). Where several entities jointly hold the data, only one needs to assess — [OAIC Part 4 NDB](https://www.oaic.gov.au/privacy/privacy-guidance-for-organisations-and-government-agencies/preventing-preparing-for-and-responding-to-data-breaches/data-breach-preparation-and-response/part-4-notifiable-data-breach-ndb-scheme); [OAIC quick reference](https://www.oaic.gov.au/privacy/notifiable-data-breaches/quick-reference-guide-for-responding-to-data-breaches)

### Inferences
- Software features this implies:
  - Per-centre privacy settings, with child accounts defaulting to high privacy (no public profiles, no location, no marketing).
  - A consent ledger recording who consented (parent or guardian ID), to what (photos, recordings, marketing, data sharing), when, which version of the policy text, and any withdrawal.
  - Data-export and correction requests (APP 12/13 style).
  - An incident/breach register with a 30-day assessment timer and a notification log.
  - Immutable audit logs of who viewed or exported child records.
- The platform vendor itself may fall under the Act even where individual centres are exempt (if the vendor exceeds the threshold, or trades in personal information). Treat this as an inference and verify.
- Centres must be able to show records of parental consent for photos and recordings. Make recording and photo capture conditional on an active consent record.

### Gaps
- Unverified: the exceptions to the small business exemption. The OAIC small-business page returned 403. From general knowledge (not checked this session), a small business is still covered if it provides a "health service" and holds health information (which could include tutors recording learning-disability or psychological assessments), trades in personal information, is a contracted service provider to the Commonwealth, or is related to a larger entity. Verify at oaic.gov.au.
- Unverified: the scope of a tranche-2 Privacy Act reform (removing the small business exemption, a "fair and reasonable" test). It had not been introduced as a Bill by Dec 2026 as far as I found. Treat it as a PROPOSAL.
- Unverified: whether the final COP Code applies to tutoring platforms. The draft targets online services "likely to be accessed by children". Check the registered text after 10 Dec 2026.
- Data residency: no legal requirement for onshore hosting by private tutoring businesses was found. APP 8 (cross-border disclosure accountability) applies only to APP entities. School and state-government contracts often require onshore hosting, but no source was found this session.

## 2. Child safety: National Principles, Vic and NSW standards, WWCC, 1:1 online, recording, messaging, mandatory reporting

### Takeaway
Tutoring is child-related work, so tutors need a WWCC in the state where the child is located, including for online delivery (official sources do not say this explicitly for online work). Vic and NSW Child Safe Standards require documented policies, record keeping, complaint processes and rules for online conduct. In software terms that means WWCC registers with expiry alerts, conduct-governed messaging (no private tutor-to-child channels), session recording with consent, and incident/complaint registers.

### Cited Findings
- NSW: a WWCC is required for child-related work, including voluntary work. If a worker only occasionally enters NSW to deliver services, the organisation decides whether a check is needed — [NSW OCG – Who needs a Check](https://ocg.nsw.gov.au/working-children-check/who-needs-check)
- NSW: tutors who provide private services to children need their own check, and parents can verify it online — [NSW school tutor info sheet](https://merryland-h.schools.nsw.gov.au/content/dam/doe/sws/schools/m/merryland-h/localcontent/informationsheettutors1.pdf)
- Vic: anyone doing child-related work needs a WWC Check unless exempt — [vic.gov.au](https://www.vic.gov.au/WWC-Check-explained); [Do I need a check](https://vic.gov.au/do-i-need-check)
- Vic ENACTED change: from 19 Oct 2026, organisations must notify the Social Services Regulator of the workers they engage, via a new online system called "WWC Connect", and must tell staff about a mandatory online training course of about 45 minutes — [vic.gov.au, Oct 2026](https://www.vic.gov.au/early-childhood-update-october-2026/changes-working-children-check)
- Online tutoring: an industry source (commercial, not law) says a check is needed whether sessions are in person or online — [Superprof](https://www.superprof.com.au/blog/online-tutoring-and-working-with-children-checks)
- Vic: there are 11 Child Safe Standards, which are mandatory for organisations that provide services or programs children can access. Standard 7 says complaint processes must be child-focused. Standard 11 covers written policies and procedures that document how the organisation is child-safe. From 23 Feb 2026, the Social Services Regulator took over CCYP's regulatory oversight for social services, while CCYP still provides guidance for other organisations — [CCYP 11 standards](https://ccyp.vic.gov.au/child-safe-standards/new-child-safe-standards-now-apply); [vic.gov.au About CSS](https://www.vic.gov.au/about-child-safe-standards-0); [CCYP short guide](https://ccyp.vic.gov.au/assets/resources/New-CSS/accessible-version-short-guide-css-july23.pdf)
- NSW Child Safe Scheme (Child Safe Standards, regulated by the OCG): Standard 8 expects staff and volunteers to understand information-sharing and record-keeping obligations, and requires the online environment to be used in line with the code of conduct and policies — [NSW DCJ](https://dcj.nsw.gov.au/children-and-families/children-and-young-people/our-commitment-to-child-safety/the-child-safe-standards.html); [OCG Guide to Standards](https://ocg.nsw.gov.au/sites/default/files/2021-12/g_CSS_GuidetotheStandards.pdf); [OCG monitoring & enforcement](https://ocg.nsw.gov.au/child-safe-scheme/implementing-child-safe-standards/monitoring-and-enforcement)
- OCG record-keeping guidance (written for the Reportable Conduct Scheme): issue clear staff guidelines, control who can access records, and store them securely for the required period — [OCG fact sheet](https://ocg.nsw.gov.au/sites/default/files/2022-02/fs_rc_keeping_records.pdf)
- The OCG runs an online Child Safe Self-Assessment against the Standards — [OCG news](https://ocg.nsw.gov.au/news/childrens-guardian-launches-online-child-safe-self-assessment)
- The ATA advises members to have a child protection policy consistent with the ATA Code of Conduct that covers technology use — [ATA Newsletter Feb 2021](https://ata.edu.au/wp-content/uploads/2021/02/ATA-Newsletter-February-2021.pdf)

### Inferences
- Data model for staff screening: WWCC number, issuing state, type (employee/volunteer), expiry date, date verified, verifier, and verification method. Add:
  - automated expiry and lapse alerts
  - a hard block on scheduling a tutor without a valid check for the child's state
  - from Oct 2026 in Vic, a "notified to WWC Connect" flag.
- Messaging: route all tutor-child messages through the platform, with parents copied or able to view, retention, and no deletion by the tutor. Provide a flag/report button that feeds an incident register.
- 1:1 online sessions: log join/leave events, make recording or parent visibility configurable, and gate recording on consent.
- Complaints: provide a child-friendly complaint intake that children and parents can use, with a status workflow and an audit trail (Vic Standard 7).
- Provide a policy-acknowledgement record so staff sign the code of conduct and child safe policy, with versioning.

### Gaps
- National Principles for Child Safe Organisations (10 principles, endorsed by COAG in 2019): no source fetched this session. They are voluntary nationally and are given effect through state laws.
- No official rule found that specifically restricts 1:1 online sessions with minors or requires recording. The current position is best-practice guidance only. The eSafety and OCG online-safety guidance was not reviewed.
- Mandatory reporting: in most states private tutors are not mandatory reporters by profession, but registered teachers are. Under the Vic "failure to disclose" offence (Crimes Act s327), any adult must report child sexual abuse. This is unverified this session, so check state by state.
- Unverified: WWCC rules for QLD (Blue Card, with the "No Card, No Start" laws), WA, SA (DHS Working with Children Check), ACT, Tas and NT.
- Unverified: whether a tutoring centre is a "child-related organisation" under the NSW Children's Guardian Act 2019, Schedule 1. Likely yes, as private coaching or tuition is listed, but confirm.

## 3. Record keeping, audit, complaints and consumer law (ATO, ACL, ATA)

### Takeaway
Keep financial records for at least 5 years (ATO, unverified this session) and for 7 years where NSW voucher money is involved. Child-safety and incident records need longer, secure retention. Standard-form enrolment contracts are exposed to unfair-contract-terms penalties (enacted from 9 Nov 2023), so cancellation and forfeiture terms need care.

### Cited Findings
- ENACTED: from 9 Nov 2023, proposing, using or relying on unfair terms in standard form consumer or small business contracts is prohibited, and penalties apply — [ACCC contracts](https://www.accc.gov.au/business/selling-products-and-services/contracts); [ACCC unfair terms in consumer contracts](https://www.accc.gov.au/about-us/publications/unfair-contract-terms-in-consumer-contracts)
- The ACCC lists, as possibly unfair, terms that penalise a party for breaching or terminating the contract. A term setting the upfront price is not covered, but cancellation fees attached to it can be — [ACCC types of unfair terms](https://www.accc.gov.au/business/selling-products-and-services/small-business-toolkit/unfair-contract-terms/types-of-terms-that-may-be-unfair); [Consumer Affairs Vic guide](https://www.consumer.vic.gov.au:443/library/publications/businesses/fair-trading/guide-to-unfair-contract-terms-law.pdf)
- The maximum penalty is said to be $50m per contravention (law firm source, not primary; verify) — [LegalVision](https://legalvision.com.au/examples-unfair-contract-terms/)
- NSW Active and Creative Kids providers must keep evidence (tax invoices, receipts, bank statements, qualifications) for 7 years from receiving any Program payment. Service NSW may audit for up to 7 years — [Service NSW provider T&Cs cl. 7.5, 3.1(p)](https://www.service.nsw.gov.au/terms-and-conditions/active-and-creative-kids-voucher-providers)
- Private tutoring is described as unregulated. Researchers say the ATA and similar bodies self-regulate and that regulation should be a government role — [University of Sydney, Sept 2025](https://www.sydney.edu.au/news-opinion/news/2025/09/30/unregulated-and-unfair-how-private-tutoring-is-falling-short-for-families.html)
- The ATA runs a qualification framework that recognises tutors with minimum training — [ATA Newsletter](https://ata.edu.au/wp-content/uploads/2021/02/ATA-Newsletter-February-2021.pdf)

### Inferences
- Software features:
  - Configurable retention policies per record class: financial records at 5 years minimum (7 where voucher-funded); child-safety, incident and complaint records kept long term.
  - Archive instead of delete.
  - An immutable, append-only audit log of invoice, refund and credit changes.
  - Versioned terms and conditions accepted at enrolment, with a timestamp and the accepting parent's identity.
  - A refund/credit workflow with reasons, approvals and audit.
- Terms like "no refunds under any circumstances" or forfeiting a whole term's fees on withdrawal are UCT risks. The ACL consumer guarantees (services rendered with due care and skill, fit for purpose) cannot be excluded.

### Gaps
- Unverified: the ATO rule that business records must be kept for 5 years from when prepared or obtained, or from completion of the transaction (whichever is later), under ITAA 1936 s262A. Well established but not fetched this session.
- The full text of the ATA Code of Conduct/Ethics was not found online. Contact office@ata.edu.au (per the ATA newsletter).
- Retention periods for child-safety and incident records: recommendations from the Royal Commission into Institutional Responses (Rec 8.1 suggests at least 45 years for records relevant to child sexual abuse) were not verified this session.
- No ACCC guidance specific to prepaid lesson packs or expiry of lesson credits was found.

## 4. eSafety: Basic Online Safety Expectations and the under-16 social media minimum age law

### Takeaway
ENACTED: the social media minimum age (SMMA) obligation took effect on 10 Dec 2025. The Online Safety (Age-Restricted Social Media Platforms) Rules 2025 exclude services whose primary purpose is education, as well as messaging and voice/video services. A tutoring LMS with tutor/student messaging is therefore very likely out of scope, unless it adds social-media-style features such as public feeds, open user-to-user discovery or livestreaming to strangers.

### Cited Findings
- The Minister made the exclusion rules on 29 Jul 2025 (F2025L00889). The SMMA obligation took effect on 10 Dec 2025 — [Legislation: Explanatory Statement](https://www.legislation.gov.au/F2025L00889/asmade/2025-07-30/es/original/pdf); [Dept of Infrastructure](https://infrastructure.gov.au/media-communications/internet/online-safety/social-media-minimum-age)
- Excluded classes include messaging, voice and video calling, online gaming, and services whose primary purpose is professional development, education or health support — [Dept of Infrastructure news](https://www.infrastructure.gov.au/department/media/news/new-social-media-minimum-age-rules); [eSafety](https://www.esafety.gov.au/about-us/industry-regulation/social-media-age-restrictions)
- eSafety lists Google Classroom among services that do not meet the age-restricted criteria. Messaging or gaming services may come back into scope if their sole or primary purpose changes — [eSafety for educators](https://www.esafety.gov.au/educators/social-media-age-restrictions); [eSafety FAQs](https://www.esafety.gov.au/about-us/industry-regulation/social-media-age-restrictions/faqs)
- The rules were reportedly amended in Mar 2026. Check the current eSafety assessment guidance — [eSafety](https://www.esafety.gov.au/social-media-age-restrictions)

### Inferences
- Keep messaging scoped to enrolment relationships: tutor and student in the same class or centre, with parents visible. Do not add public profiles, follower graphs or open discovery, which could pull the product toward the "social media" definition.
- No age-assurance obligation applies to an education-purpose LMS under the SMMA. Account creation for children should still be parent-initiated.

### Gaps
- Basic Online Safety Expectations (BOSE, Online Safety (Basic Online Safety Expectations) Determination 2022, amended 2024): not researched this session. BOSE applies to social media, relevant electronic services (which can include messaging) and designated internet services. eSafety can issue reporting notices, but the expectations themselves are not directly enforceable. Unverified.
- Industry codes and standards under the Online Safety Act, including the Relevant Electronic Services Standard (in force Dec 2024), may apply to messaging features in apps. Not verified this session.
- The detail of the Mar 2026 amendment to the SMMA rules was not reviewed.

## 5. Billing norms: packages, credits, GST, discounts, vouchers, government tutoring programs

### Takeaway
Individual private tutoring is generally NOT GST-free. The education-course GST-free categories (primary/secondary courses delivered by schools, accredited ACE courses, and so on) exclude individual private tuition. Centres registered for GST (turnover of $75k or more, unverified) therefore charge 10% GST. NSW Active and Creative Kids vouchers explicitly exclude academic tutoring. School-funded tutoring programs (NSW Small Group Tuition, Vic TLI and its successor) are run by schools, which employ tutors directly. They are not a voucher channel for private centres.

### Cited Findings
- GST: the ACE determination (2016 instrument, re-made in 2026) excludes courses delivered by individual private tuition from GST-free adult and community education. The ATO's ACE guidance treats individual tuition separately — [ATO GST and ACE courses](https://www.ato.gov.au/businesses-and-organisations/gst-excise-and-indirect-taxes/gst/in-detail/your-industry/gst-and-adult-and-community-education-courses); [2016 determination](https://www.legislation.gov.au/F2016L01564/asmade/2016-09-30/text/original/epub/OEBPS/document_1/document_1.html); [ATO LI 2026/040](https://www.ato.gov.au/law/view/pdf/ldt/li2026-040.pdf)
- A Treasury tax consultative report flagged how private tuition should be treated as a key issue for the definition of "tuition" — [Treasury](https://www.treasury.gov.au/publication/the-report-of-the-tax-consultative-committee/chapter-5-education)
- The ATO private-ruling checklist for education courses asks about provider structure, curriculum, assessment, accreditation, delivery, and bundled materials or meals — [ATO GST and education courses](https://www.ato.gov.au/General/ATO-advice-and-guidance/In-detail/Private-rulings/Supporting-documents/GST/GST-and-education-courses)
- NSW Active and Creative Kids (ENACTED program, in operation in 2026). "Academic tutoring (involving educational assistance to students the main purpose of which is to help students improve their understanding of academic subjects)" is an Ineligible Activity — [Service NSW provider T&Cs](https://www.service.nsw.gov.au/terms-and-conditions/active-and-creative-kids-voucher-providers)
  - Two $50 vouchers per child per calendar year (term 1 and term 3).
  - Children must be NSW residents aged 4.5–18 whose carer receives Family Tax Benefit A and/or B.
  - Vouchers are redeemed at the time of payment via the Service NSW Business app (QR code or serial number). Reimbursement is usually within 5 business days. Unused balances are forfeited.
  - Providers must be OCG-registered employers, hold WWCCs, complete Child Safe eLearning, and keep records for 7 years.
  - Further detail: [Service NSW voucher page](https://www.service.nsw.gov.au/active-and-creative-kids-voucher); [provider application](https://www.service.nsw.gov.au/transaction/apply-to-be-an-active-and-creative-kids-voucher-provider); [OCG program page](https://ocg.nsw.gov.au/active-and-creative-kids-voucher-program)
- NSW: the COVID Intensive Learning Support Program (ILSP) became the permanent Small Group Tuition (SGT) program. It is in every NSW public school, funded under the Better and Fairer Schools Agreement, and interventions were extended from 10 to 15 weeks in 2025 — [NSW DoE SGT](https://education.nsw.gov.au/teaching-and-learning/curriculum/small-group-tuition); [NSW DoE funding boost](https://education.nsw.gov.au/news/funding-boost-for-small-group-tuition); [Audit Office NSW on ILSP](https://www.audit.nsw.gov.au/our-work/reports/covid-intensive-learning-support-program)
- Vic: the Tutor Learning Initiative (2021–2025, over $1.2bn) funds schools to employ tutors for small-group literacy and numeracy support. The TLI policy page was retired at the end of 2025, and 2026 arrangements sit under "Targeted Literacy and Numeracy Intervention – Small Group Learning" — [Vic PAL TLI](https://www2.education.vic.gov.au/pal/tutor-learning-initiative); [VAGO report](https://www.audit.vic.gov.au/report/effectiveness-tutor-learning-initiative)

### Inferences
- The software needs:
  - Per-centre GST settings: registered or not, 10% default on tuition, and GST-inclusive invoice display. Invoices must be tax invoices with the ABN.
  - The ability to mark individual line items GST-free, for edge cases supported by a private ruling.
- Typical billing constructs to support. Each is an industry norm, not a legal requirement, and not sourced this session:
  - per-term invoicing (pro-rated for late joiners)
  - prepaid lesson packs and credits with expiry
  - make-up credits for absences given notice, with expiry tied to the term
  - sibling or multi-subject percentage discounts
  - payment plans or instalments with direct debit
  - credit notes and refunds with audit trail
- Voucher support is low priority for academic tutoring. If a centre also runs eligible activities (e.g. coding clubs or chess may count as creative or extracurricular; unverified), it needs a "voucher redemption" payment method that records the serial number, amount and claim status.
- SGT and TLI tutors are employed or engaged by schools. A private centre could act as a contractor in some cases, but no provider reporting framework applies to private centres.

### Gaps
- Unverified: the GST registration threshold ($75k) and the GSTR 2001/1 definitions of GST-free education courses (primary, secondary, special education, tertiary, ACE, first aid, and so on). Not fetched this session. Confirm whether any tutoring delivered on behalf of a school is treated differently.
- Vic Get Active Kids vouchers (sport/recreation, up to $200; the program may have ended) and SA Sports Vouchers Plus (sport, music, dance, swimming, and since 2024 some arts and culture activities; up to $100): not verified this session. Academic tutoring is likely ineligible in both (inference).
- No sources were found on market norms for Australian tutoring-centre pricing (term packages, make-up policies, sibling discount rates). A competitor and marketplace scan is needed.
- Reporting requirements for providers contracted under SGT and TLI successor programs were not found (school staff logins required).
