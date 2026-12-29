CREATE TABLE IF NOT EXISTS users (
  cognito_sub text PRIMARY KEY,
  name varchar(120) NOT NULL,
  mobile varchar(20) NOT NULL DEFAULT '',
  location varchar(200) NOT NULL DEFAULT '',
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_sub text NOT NULL REFERENCES users(cognito_sub) ON DELETE RESTRICT,
  category varchar(100) NOT NULL,
  name varchar(120) NOT NULL,
  mobile varchar(10) NOT NULL,
  location varchar(200) NOT NULL,
  requirement varchar(1000) NOT NULL,
  quantity varchar(100) NOT NULL DEFAULT '',
  budget numeric(12, 2),
  description varchar(3000) NOT NULL DEFAULT '',
  category_details jsonb DEFAULT '{}'::jsonb,
  status varchar(24) NOT NULL DEFAULT 'NEW'
    CHECK (status IN ('NEW','CONTACTED','VERIFIED','SEARCHING','FOUND','CONNECTED','DISCUSSION','CONFIRMED','COMPLETED','CANCELLED')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

ALTER TABLE requirements
  ADD COLUMN IF NOT EXISTS category_details jsonb;

ALTER TABLE requirements
  ALTER COLUMN category_details SET DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_sub text NOT NULL REFERENCES users(cognito_sub) ON DELETE CASCADE,
  requirement_id uuid REFERENCES requirements(id) ON DELETE SET NULL,
  title varchar(160) NOT NULL,
  message varchar(1000) NOT NULL,
  status varchar(24),
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pig_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_sub text NOT NULL,
  category varchar(24) NOT NULL,
  amount numeric(12, 2) NOT NULL CHECK (amount > 0),
  expense_date date NOT NULL,
  vendor varchar(120) NOT NULL DEFAULT '',
  payment_method varchar(12) NOT NULL CHECK (payment_method IN ('Cash','UPI','Bank','Card','Other')),
  notes varchar(1000) NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE pig_expenses DROP CONSTRAINT IF EXISTS pig_expenses_category_check;

CREATE TABLE IF NOT EXISTS pig_expense_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_sub text NOT NULL,
  name varchar(24) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_sub, name)
);

ALTER TABLE pig_expense_categories ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS pig_income (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_sub text NOT NULL,
  source varchar(40) NOT NULL CHECK (source IN ('Pig sale','Manure','Breeding','Other')),
  amount numeric(12, 2) NOT NULL CHECK (amount > 0),
  income_date date NOT NULL,
  buyer varchar(120) NOT NULL DEFAULT '',
  notes varchar(1000) NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pig_investments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_sub text NOT NULL,
  partner_name varchar(120) NOT NULL,
  amount numeric(12, 2) NOT NULL CHECK (amount > 0),
  contribution_date date NOT NULL,
  notes varchar(1000) NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ASYNC IF NOT EXISTS requirements_user_created_idx
  ON requirements (user_sub, created_at) WHERE deleted_at IS NULL;
CREATE INDEX ASYNC IF NOT EXISTS notifications_user_created_idx
  ON notifications (user_sub, created_at);
CREATE INDEX ASYNC IF NOT EXISTS notifications_user_unread_idx
  ON notifications (user_sub) WHERE is_read = false;
CREATE INDEX ASYNC IF NOT EXISTS pig_expenses_user_date_idx
  ON pig_expenses (user_sub, expense_date);
CREATE INDEX ASYNC IF NOT EXISTS pig_income_user_date_idx
  ON pig_income (user_sub, income_date);
CREATE INDEX ASYNC IF NOT EXISTS pig_investments_user_date_idx
  ON pig_investments (user_sub, contribution_date);
