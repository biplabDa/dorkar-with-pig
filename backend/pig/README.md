# Pig farm module

The pig farm feature is a separate React Native area and API Lambda within the Dorkar app. Its screen lives in `src/screens/pig/`; its dedicated Lambda handler is `backend/src/pig/handler.js` and is registered as `PigFunction` in `backend/template.yaml`.

## Data and access

Pig expense records are stored in `pig_expenses`. Each row is scoped to the Cognito subject (`user_sub`) of the signed-in admin. The Pig API checks the `Admin` Cognito group on every request and scopes reads, updates, and deletes to that subject. Dorkar's existing API and data tables are not used for pig expense records.

Expense categories and payment methods are validated by both the app and Lambda. Each expense stores its category, positive amount in INR, date, optional vendor and notes, and payment method. The dashboard reports selected-month spend, all-time spend, category totals, and the individual entries.

## Routes

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/pig/summary?month=YYYY-MM` | Month and all-time totals with category breakdown |
| GET | `/pig/expenses?month=YYYY-MM` | List the admin's expenses for a month |
| POST | `/pig/expenses` | Add an expense |
| PUT | `/pig/expenses/{id}` | Edit an expense |
| DELETE | `/pig/expenses/{id}` | Delete an expense |

Deploy the backend stack after adding this feature. The schema version is incremented so the stack migration creates `pig_expenses`, its owner/date index, and the delete grant needed by the Pig Lambda.
