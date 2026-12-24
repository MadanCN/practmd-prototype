# PractMD EMR: consolidated requirements

What the `/emr` MVP was built to. Drawn from four requirement documents (Scheduling and Appointment Engine SC-01 to SC-10, Provider Persona PV-01 to PV-09, Appointment Workflows SC-11 to SC-19 with 43 acceptance scenarios, Scheduling Workflow Diagrams), the Figma patient portal, an audit of the live product dated 2 December, and a review of Epic, CharmHealth and behavioral health EHRs. Status: **Built**, **Part** (works, with a named limit) or **Later**.

## The journey

Admin Console provisions a tenant, the owner signs the agreement and sets up the Hub, a clinic admin adds locations' hours, providers, staff, forms and templates, scheduling switches on, a patient or guardian onboards in the portal, revenue cycle verifies benefits, a coordinator books, the provider runs the visit (in person, phone or video), writes and signs the note, a charge is created and the return plan goes back to the coordinator.

## 1. Tenancy and access

| ID | Requirement | Status |
|---|---|---|
| T1 | A tenant's rows are unreachable from any other tenant, enforced in the database, not the screens | Built |
| T2 | Provisioning creates the organization, practice, clinic, telehealth location, masters, forms, templates and visit types in one step | Built |
| T3 | The owner signs a business associate agreement before the workspace opens | Part: text is a placeholder |
| T4 | Invitations are single use, expire in 24 hours and can be reissued | Built |
| T5 | One role per person. The owner can switch permissions off per role | Built |
| T6 | PractMD staff cannot open patient records | Built |
| T7 | Changes to records are audited with who, what and when | Built |
| T8 | Sessions end after 15 minutes without activity. A live video visit counts as activity | Built |
| T9 | Audited, reasoned support access to a tenant | Later |

## 2. Providers (PV-01 to PV-09)

| ID | Requirement | Status |
|---|---|---|
| P1 | Lifecycle: draft, invited, account setup, verification, final review, active, suspended, offboarding, offboarded, rejected | Built |
| P2 | Active needs a valid NPI, date of birth, current license, visit types and a clinic, or a recorded override | Built |
| P3 | Telehealth uses a seat and needs licensed states | Built |
| P4 | Capabilities: book, view all patients, needs or gives co-signature, billable, reports | Built |
| P5 | Weekly hours per location in that location's time zone. Overlaps are caught across zones | Built |
| P6 | Leave needs approval. Booked visits inside it must be moved first | Built |
| P7 | Insurance enrollment per insurer and location drives the network notice at booking | Built |

## 3. Scheduling (SC-01 to SC-19)

| ID | Requirement | Status |
|---|---|---|
| S1 | A slot is provider hours, inside business hours, minus breaks, holidays, blocks, leave and existing visits, with buffer, on a fixed grid | Built |
| S2 | Two people can never hold the same time, even when they confirm at the same instant | Built |
| S3 | Booking order: location, provider, visit type and mode, patient, time, details | Built |
| S4 | Series booking checks each date and offers replacements | Built |
| S5 | Overrides need a permission and a reason, and still cannot double book | Built |
| S6 | Fees and windows are fixed at booking, so later rule changes do not affect the patient | Built |
| S7 | Daylight saving and different zones for location, provider and patient are handled | Built |
| S8 | Check-in, waiting room, left before seen, no-show, late cancel with fee waiver | Built |
| S9 | Changing hours or holidays never moves a visit. Affected visits are listed for staff | Built |
| S10 | Waitlist offers and patient self-booking | Later: tables exist, no screens |

## 4. Patient portal (Figma)

| ID | Requirement | Status |
|---|---|---|
| R1 | Six steps for a patient: who, about you, care needs, insurer, card, forms | Built |
| R2 | Six steps for a guardian: who, your details, the patient, care needs, insurance, forms. Both people stay visible on every step | Built |
| R3 | Stop and resume. One account can manage several people | Built |
| R4 | Home shows the care path, next visit, to-dos and a timeline | Built |
| R5 | Upload and replace documents, see what was returned and why | Built |
| R6 | Cancel inside the policy, ask for a new time, ask for a visit | Built |
| R7 | Crisis guidance on sign-in, messages and any answer that suggests self-harm. Such an answer raises an urgent staff task | Built |
| R8 | Online payment, records download, language choice | Later |

## 5. Clinical

| ID | Requirement | Status |
|---|---|---|
| C1 | Patient summary always beside the note: allergies, medications, problems, vitals, scores, last plan | Built |
| C2 | The note is one long rich text document with formatting, headings, details from the chart and blanks marked `***` | Built |
| C2a | Templates are presets. Their text is copied into the note, they have no versions, and editing one never changes a note | Built |
| C2b | Clinic, patient, visit and provider details head every note, are fixed at signing, and print with it | Built |
| C3 | Quick phrases typed with a dot | Built |
| C4 | Signing is refused while a blank is left, a diagnosis or procedure is missing, or the visit is still running | Built |
| C5 | Co-signature with return for changes. An addendum edits the whole signed note, with a reason | Built |
| C5a | Providers and staff see only the latest version. The clinic admin and tenant owner can open every version, and each look is logged | Built |
| C5b | Care coordination and billing roles read signed notes. Front office does not. The owner can switch this off per role | Built |
| C5c | Voice typing for providers, into any box in their app, with speak and mute shortcuts and a control that can be dragged | Part: uses the browser's speech service, which no BAA covers |
| C5d | Prior authorization: request, insurer answer, appeal, renewal, visits used and booked, booking hold, number on the claim | Done: worked by hand. Sending requests to insurers electronically is later |
| C6 | Signing creates a charge and, with a return plan, a booking task | Built |
| C7 | E-prescribing, labs, drug interaction checks | Later |

## 6. Telehealth and scribe

| ID | Requirement | Status |
|---|---|---|
| V1 | Patient states where they are. A state the provider is not licensed in blocks the visit and alerts staff | Built |
| V2 | Consent to video and, separately, to transcription, which can be withdrawn mid-visit | Built |
| V3 | A dropped connection never ends the visit. Only the provider ends it | Built |
| V4 | LiveKit media server | Part: written against LiveKit's client and token format, not yet run against a live server. Without keys, the two browsers connect directly |
| V5 | Emergency contact, patient's state and crisis numbers on screen, a safety flag, and a switch to phone | Built |
| V6 | The scribe drafts into the provider's own template. A draft cannot be signed until the provider confirms review | Built |
| V7 | Speech recognition covered by a BAA | Later: today it is the browser's own service |

## 7. Revenue cycle

| ID | Requirement | Status |
|---|---|---|
| B1 | A submitted policy creates a benefits task. The outcome updates the portal and creates the booking task | Built |
| B2 | Unverified or out-of-network coverage must be acknowledged at booking | Built |
| B3 | Charges hold when the provider cannot be billed | Built |
| B4 | Claims, remittance, electronic eligibility, payments | Later |

## 8. The patient journey (0016)

- One **New patients** board replaces separate intake lists. A card moves by itself: signing up, insurance check, ready to book, booked, seen.
- Work closes itself when the thing it asks for happens. Safety and license work needs a written outcome. Overdue work goes to a supervisor once.
- Consents and scored forms are accepted by themselves. Only forms marked **Someone must read the answers** make a task.
- When insurance is resolved, the coordinator gets a **Book the first visit** task with the insurer, copay and care needs.
- A patient can ask for a time or a move. It is a request: the time is held for up to 72 hours and the coordinator confirms, picks another time, or says no with a reason. A visit exists, and the provider is told, only after the yes. A time the clinic offered from the waitlist needs no second yes.
- Patients choose only from real openings, inside each provider's hours, license and rules, for visit types and providers the clinic allows. The waitlist holds an offered time.
- The person who must act is told in the app, and the patient by email and in the portal. People can mute kinds of notice, but not safety alerts.
- **Team chat** belongs to a patient and is for staff only: replies, mentions, reactions, and pins that show on the chart. No portal function returns it.
- The chart **Summary** is arranged by each person. Allergies, alerts and pinned notes always stay in the side panel.
- Care plans tick their own visit and form steps. Refills go to the patient's provider.
- Claims are checked for gaps, then marked and downloaded. Payments are recorded, not taken. There is no clearinghouse or card processor.
- Support access replaces signing in as a customer: a reason, a time limit, setup only, and the owner is told.
