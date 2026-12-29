# Dorkar backend

AWS SAM backend for the React Native app: API Gateway HTTP API, AWS Lambda, Cognito User Pools, and Aurora DSQL.

## Authentication

Users register with a name, Indian mobile number, and password. After Cognito creates the account, the auth Lambda confirms it and sets `phone_number_verified` to `true`; users can then sign in with their mobile number and password without entering an SMS code. Login itself does not use OTP. This status change does not verify that the user controls the number, so password reset messages could go to a number claimed by someone else. Use this only if that tradeoff is acceptable or another trusted verification step is in place.

## Routes

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a Cognito account |
| POST | `/auth/confirm-registration` | Public | Confirm a pending registration (normally not needed with automatic confirmation) |
| POST | `/auth/resend-confirmation` | Public | Resend a pending registration code (normally not needed with automatic confirmation) |
| POST | `/auth/login` | Public | Mobile and password sign-in |
| POST | `/auth/forgot-password` | Public | Start password reset |
| POST | `/auth/reset-password` | Public | Confirm reset code and new password |
| POST | `/auth/refresh` | Public | Refresh Cognito tokens |
| GET | `/me` | Signed in | Get profile |
| PUT | `/me` | Signed in | Update name/location |
| GET | `/requirements` | Signed in | List the user's requirements |
| POST | `/requirements` | Signed in | Create a requirement |
| GET | `/requirements/{id}` | Signed in | Read a requirement |
| PATCH | `/requirements/{id}` | Signed in | Cancel own requirement |
| PATCH | `/requirements/{id}/status` | Admin | Change requirement status |
| GET | `/admin/requirements` | Admin | List and filter requirements |
| GET | `/admin/stats` | Admin | Requirement and customer counts |
| GET | `/notifications` | Signed in | List notifications |
| PATCH | `/notifications/{id}/read` | Signed in | Mark one notification read |
| POST | `/notifications/read-all` | Signed in | Mark all notifications read |
| GET | `/pig/summary?month=YYYY-MM` | Admin | Pig farm expense and income totals |
| GET | `/pig/expenses?month=YYYY-MM&search=...&limit=30&offset=0` | Admin | Search and page farm expenses by category, vendor, and note |
| POST | `/pig/expenses` | Admin | Add a pig farm expense |
| PUT | `/pig/expenses/{id}` | Admin | Edit a pig farm expense |
| DELETE | `/pig/expenses/{id}` | Admin | Delete a pig farm expense |
| GET | `/pig/categories` | Admin | List the administrator's active expense categories |
| POST | `/pig/categories` | Admin | Add an expense category |
| PUT | `/pig/categories/{id}` | Admin | Rename an expense category and its existing expense records |
| DELETE | `/pig/categories/{id}` | Admin | Delete an unused expense category |
| GET | `/pig/income?month=YYYY-MM&search=...&limit=30&offset=0` | Admin | Search and page farm income by source, buyer, and note |
| POST | `/pig/income` | Admin | Record pig farm income |
| PUT | `/pig/income/{id}` | Admin | Edit a farm income entry |
| DELETE | `/pig/income/{id}` | Admin | Delete a farm income entry |
| GET | `/pig/export?month=YYYY-MM` | Admin | Return that month's expenses, income, and partner contributions for an Excel workbook |
| GET | `/pig/investments?month=YYYY-MM&search=...&limit=30&offset=0` | Admin | Search and page partner contributions for a month; returns lifetime partner totals |
| POST | `/pig/investments` | Admin | Record a dated investment contribution from a partner |
| PUT | `/pig/investments/{id}` | Admin | Edit a partner contribution |
| DELETE | `/pig/investments/{id}` | Admin | Delete a partner contribution |

Authenticated requests use `Authorization: Bearer <Cognito ID token>`. Admin routes require the `Admin` Cognito group claim in that token. Add the user to the group and have them sign in again to receive a token with the updated claim.

Requirements store category-specific form answers in the `category_details` JSONB column. The customer and admin requirement-detail endpoints return these values as `categoryDetails`. The migration adds the nullable column for an existing Aurora DSQL table; older rows are returned as an empty object, and new API writes supply an object. The fresh-table definition uses an empty-object default. The current form uses this field for land purpose, transport pickup/destination, and driver vehicle/license/experience details.

Pig farm screens and service code are isolated under `src/screens/pig/`, with a dedicated `PigFunction` Lambda handler under `backend/src/pig/`. Expenses, expense categories, income, and partner investments are scoped to the signed-in administrator. Existing expense categories are added as defaults the first time an administrator loads the category list; later category changes are stored in `pig_expense_categories`. Renaming a category also renames its existing expenses. Deleting a category is blocked while expenses still use it. Deploy the updated SAM stack to apply the schema migration and activate the `/pig` routes.

Aurora DSQL requires `ASYNC` for index creation. If applying `backend/db/schema.sql` manually, use `CREATE INDEX ASYNC IF NOT EXISTS ...`; each command returns a `job_id`. Wait for each index build with `SELECT sys.wait_for_job('<job_id>');`. The deployed schema migration does this automatically.

## Deploy

Prerequisites: AWS CLI credentials, AWS SAM CLI, Docker (for SAM build), an existing Cognito user pool/app client, and the Aurora DSQL cluster in `us-east-1`. The DSQL cluster must allow public access for the Lambda connection (or configure DSQL PrivateLink). The Cognito pool and app client are configured as template parameters and are not created by this stack.

The configured Cognito pool is `us-east-1_8LSbPMdD8`, and its app client is `3uc50dfkfev0d8u7ljem6psmrj`. The app client must be public (no client secret), allow `ALLOW_USER_PASSWORD_AUTH`, and permit the `name` and `phone_number` attributes. The pool must support SMS phone verification for registration and password reset. This app accepts exactly six numeric digits for registration, login, and password reset. Configure the Cognito pool with a minimum password length of 6 and disable uppercase, lowercase, and symbol requirements (the numbers requirement may remain enabled). Cognito user pools do not enforce a maximum length of 6; the app and auth Lambda enforce the exact length and numeric-only format. This short numeric password is less secure than a longer password. If the app client or pool differs, set `CognitoUserPoolId` and `CognitoAppClientId` during deployment.

The auth Lambda derives each Cognito username as `u_` plus the HMAC-SHA256 of the normalized mobile number. Cognito stores the phone separately in `phone_number`. Supply `CognitoUsernameSecret` during deployment; generate a random secret of at least 32 characters and keep it stable. Losing or changing this secret makes existing derived usernames impossible to calculate. This changes usernames for new accounts; existing accounts created with the mobile number as their Cognito username need a migration or re-registration before this version can authenticate them.

The HTTP API handles CORS preflight requests, and the data Lambda returns an OPTIONS response before opening a database connection. Set `CorsAllowedOrigin` to the exact browser frontend origin for production deployments; it defaults to `*` for development and native clients. If Cognito refresh token rotation is enabled on the app client, deploy with `CognitoRefreshTokenRotation=true`; the refresh endpoint then uses Cognito's rotation-aware token command and returns a replacement refresh token when Cognito provides one.

```sh
sam build --use-container
sam deploy --guided --region us-east-1
```

The stack creates the HTTP API, Lambda functions, and IAM roles. It uses your existing Cognito pool/client and Aurora DSQL cluster `5fugfu2tlunv4hpfpnwjskqxrm`; it does not create or delete either service. Lambda uses IAM authentication through the AWS DSQL `node-postgres` connector; no database password or Secrets Manager database secret is used. The migration Lambda sets up the schema and grants the API Lambda a restricted `dorkar_app` database role.

The stack runs the schema migration before it completes. Database connectivity uses the provided cluster endpoint on port 5432. If the cluster blocks public connections, configure DSQL PrivateLink in the same VPC as the Lambda functions and set the endpoint accordingly.

When changing `backend/src/schema.sql`, update `SchemaVersion` on `DatabaseSchema` in `template.yaml` so CloudFormation invokes the migration again. Deploy this stack in `us-east-1`, which must match the DSQL cluster region.

Copy the `ApiUrl` output to `src/config/backend.js`. `UserPoolId`, `UserPoolClientId`, and `AwsRegion` are also exposed as outputs for reference.

Create an `Admin` group in the existing Cognito user pool if it does not already exist. Grant membership only to trusted operators, for example:

```sh
aws cognito-idp admin-add-user-to-group \
  --user-pool-id <UserPoolId> \
  --username <HMAC-derived-Cognito-username> \
  --group-name Admin
```

Derive the username using the same `COGNITO_USERNAME_SECRET` and normalized E.164 mobile number as the Lambda; do not pass the phone number directly.

After deployment, install the mobile dependency and configure its API URL:

```sh
npm install
cd ios && pod install
```

Copy the `ApiUrl` output to `src/config/backend.js`. Cognito pool outputs are included for account administration; the app sends authentication requests through the Lambda API.

## Local database

The data handler connects directly to Aurora DSQL and does not use `DATABASE_URL`. The Lambda receives `DSQL_ENDPOINT` and `DSQL_REGION` from the SAM template, and uses its execution role's `dsql:DbConnect` permission with the `dorkar_app` database role. For local development, set `DSQL_ENDPOINT` and `DSQL_REGION` and use AWS credentials with DSQL connect permission; set `COGNITO_CLIENT_ID` and `COGNITO_USERNAME_SECRET` for auth routes. API Gateway supplies the verified JWT claims in production; local API-event fixtures are not an auth substitute.

For connection diagnostics, open the `ApiFunction` Lambda's CloudWatch log group. On a cold start, `dsql_pool_initializing` means configuration was read, and `dsql_connection_established` means an actual `SELECT 1` succeeded against Aurora DSQL. A successful `/me` call logs `me_request_succeeded`. Failures log `dsql_connection_failed` or `api_request_failed` with the request ID, operation, error code/name, message, and stack; logs intentionally omit credentials, tokens, phone numbers, and SQL parameters. Search CloudWatch Logs for the request ID to follow one call through the connection and `/me` query.
