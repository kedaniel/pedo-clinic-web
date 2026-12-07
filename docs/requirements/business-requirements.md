# Pediatric clinic app: business requirements

Owner: Karen · Version 1.0 (2026-12-06) · Status: clarified; the rulings in `docs/rules/` win where they add detail

## 1. Purpose

Give the clinic one place to keep each child's medical history, growth and vaccinations, produce visit
documents, remind parents of what is due, and see the clinic's daily income, across three branches.

## 2. Users

| ID  | User            | Description                                                                                                                        |
| --- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| U1  | Doctor          | The one doctor of the clinic, in all three branches. Treats children, writes visit notes and documents, sets prices, sees finance. |
| U2  | Clinic admin    | Run by the receptionist: registers children, invites guardians, takes payments. Never sees visit notes or finance totals.          |
| U3  | Guardian        | A parent or relative; a child can have several guardians and a guardian several children.                                          |
| U4  | Child (patient) | The person being treated. Has a profile; does not sign in.                                                                         |
| U5  | Public visitor  | Anyone browsing the public website.                                                                                                |

## 3. Business requirements

### Access

- **BR-01** The clinic has a public website that anyone can view.
- **BR-02** Only invited people can create an account. The clinic admin, or for now the doctor, sends an invitation code.
- **BR-03** One guardian account can hold several children.

### Branches

- **BR-04** The clinic has three branches: Nozha, Triumph and Gardenia. Each child is registered in a branch.

### Child profile and history

- **BR-05** Each child has a name, birth date and sex.
- **BR-06** The app shows the child's current age in months and days, calculated from the birth date.
- **BR-07** The profile records high-risk allergies: food allergy, antibiotic allergy, cow milk protein allergy.
- **BR-08** The profile records chronic diseases, such as diabetes or bronchial asthma.

### Growth

- **BR-09** The doctor records weight, length and head circumference.
- **BR-10** The app calculates BMI and compares weight, length, head circumference and BMI with the expected values for the child's age and sex, using the standard growth charts Karen will supply (separate charts for boys and girls).

### Visits

- **BR-11** Each child has a history of visits, listed with a link to open each visit.
- **BR-12** Each visit has comments. Each comment is either visible to the doctor only or visible to the guardian as well.
- **BR-13** Each visit sets a follow-up due 2 weeks later. It is used in the finance report and to remind the guardian.

### Visit documents

- **BR-14** From a visit the doctor can produce a prescription and a school medical report (takreer teby lel madrasa) from templates.
- **BR-15** Both documents can be printed by the doctor and are viewable in the child's profile.

### Medicines

- **BR-16** The app holds a medicines database built by the doctor (not copied from third-party sites).
- **BR-17** The doctor can add a medicine: generic (scientific) name, trade name, dose, and dose per body weight.
- **BR-18** The app calculates a dose from the child's weight.

### Vaccinations

- **BR-19** The app holds a vaccination timetable; each vaccine has its own schedule (content to be entered later).
- **BR-20** Both the doctor and the guardian can record a vaccine dose, because a child may be vaccinated outside the clinic.
- **BR-21** When a dose is missed, the app readjusts the timetable with a catch-up schedule.
- **BR-22** The app notifies the guardian when a vaccine is due.

### Reminders

- **BR-23** The app reminds the guardian of the follow-up due date.

### Education (guardian view)

- **BR-24** Guardians see an education section: a first-year-of-life booklet (for example, toys that help development). Only the template is needed now; content comes later.
- **BR-25** Guardians see the vaccination schedules (content entered later).

### Finance

- **BR-26** The app records income per visit.
- **BR-27** The doctor receives a daily financial report with the income of each branch.
- **BR-28** The app manages expenses and income.

## 4. Constraints

- Zero budget: free hosting and database tiers only; no paid services.
- The source code is public: only fake data in it, no real patient data or secrets.
- Web first; a mobile app later on the same backend.

## 5. Future backlog (not in this release)

- Full clinic admin scope, online booking, Google sign-in
- Online consultations
- Advertising policy

## 6. Where each point was settled

| Topic                                           | Ruling file                  |
| ----------------------------------------------- | ---------------------------- |
| Users, invitations, sign-in, leaving            | `docs/rules/roles.md`        |
| Visits, comments, documents, printing, language | `docs/rules/visits.md`       |
| Fees, follow-up, expenses, reports              | `docs/rules/finance.md`      |
| Medicines, dosing, allergies                    | `docs/rules/medicines.md`    |
| Vaccinations and reminders                      | `docs/rules/vaccinations.md` |
| Education and public website                    | `docs/rules/content.md`      |
| Growth charts (waiting for the doctor)          | `docs/rules/growth.md`       |
