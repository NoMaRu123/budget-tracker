# budget-tracker

A budget and spending tracker, built as a SaaS app for the Cloud Application Development module at the National College of Ireland (2026).

You add categories and transactions, set a monthly budget per category, and see how much of each budget is used. Saving an expense that puts a category over its budget shows an alert. Bank-style CSV files can be imported: the file is checked first and a preview is shown, then the valid rows are saved. The Overview page shows the month's income, expenses and balance, spending per category, and payments that repeat every month (rent, subscriptions).

## Stack

- Backend: FastAPI (Python), SQLAlchemy, SQLite
- Front-end: React with Vite, styled with Bootstrap 5
- Library: `budget-analytics`, my own Python package on PyPI, which does the budget maths for the backend
- Infrastructure: Terraform on AWS EC2, deployed with GitHub Actions
- Tests: pytest for the backend and the library, oxlint for the front-end

## Project layout

```
backend/              ReST API: routes, database models, validation, budget alerts, CSV import, tests
frontend/             React app that calls the API
library/              The budget-analytics package: source, unit tests and packaging
infra/                Terraform files that create the AWS server and start the app
docs/sample-data/     A demo CSV file for the import page
.github/              GitHub Actions workflows: CI (lint + tests), deploy and destroy
```

## Run it locally

Backend, in one terminal from the project root:

```
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r backend\requirements-dev.txt
cd backend
uvicorn main:app --reload
```

Front-end, in a second terminal:

```
cd frontend
npm install
npm run dev
```

The app runs at http://localhost:5173 and the API docs at http://localhost:8000/docs.

## Try the CSV import

1. On the Categories page, add Rent, Groceries, Subscriptions, Eating out and Salary.
2. On the Budgets page, pick December 2026 and set Eating out to 150.
3. On the Import page, choose `docs/sample-data/demo-import.csv` and click Check file. 34 rows are ready and 3 rows are skipped on purpose (a negative amount, an unknown category, and a description that starts with `=`).
4. Click Import 34 rows, then open the Overview page for December 2026. Eating out is over its budget.

## Tests

Backend:

```
cd backend
pytest
```

Library:

```
cd library
pip install pytest
pytest
```

Front-end lint and build:

```
cd frontend
npm run lint
npm run build
```

CI runs flake8 and pytest for the backend and the library on every push to main.

## Deploy to AWS

Deploy and Destroy are started by hand from the Actions tab on GitHub ("Run workflow").

Before the first run:

- Add three repository secrets with the AWS keys: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `AWS_SESSION_TOKEN`.
- Create an Elastic IP in the AWS console with the tag Name = `budget-tracker-eip`. The server is attached to it, so the address stays the same after Destroy.
- Terraform keeps its state in the S3 bucket named in `infra/main.tf`. That bucket must already exist in the same AWS account.

Deploy runs CI first, then Terraform creates an Ubuntu EC2 server that installs the backend from this repository and starts it on port 80. At the end it checks `http://<elastic-ip>/health`. The API docs are then at `http://<elastic-ip>/docs`. Only the backend is deployed; the front-end runs locally.

Destroy deletes the server. Type `destroy` to confirm.
