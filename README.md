<div align="center">

# SpendSmart

**A student-focused expense tracker that manages, analyzes and predicts your spending, with an AI chatbot to answer your money questions.**

[Report a Bug](https://github.com/PratikAxis/Spend-Smart/issues)

</div>

---

## Overview

Most students run on a tight, irregular budget: pocket money, part-time income, shared rent, and constant small purchases. Typical expense apps log what already happened but do little to help you plan what comes next.

SpendSmart is built for that gap. It tracks your expenses, analyzes where your money goes, uses machine learning to predict future spending, and includes an AI-powered chatbot so you can ask about your finances in plain language.

**Who it is for**
- **Students** managing a monthly allowance or limited income
- **Anyone** who wants spending insights and forecasts instead of a plain expense log

## Features

- **Expense management:** record and organize your expenses by category
- **Spending analysis:** understand where your money goes and how your habits change over time
- **ML-based expense prediction:** forecast upcoming spending with a model trained using scikit-learn
- **AI chatbot:** ask questions about your expenses and get answers in natural language
- **REST API backend** built with FastAPI, with a separate frontend client
- **Containerized setup** with Docker and Docker Compose

<!-- Adjust this list to match the exact features implemented, for example: budgets and alerts, charts, CSV import and export. -->

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI, Uvicorn |
| Machine learning | scikit-learn, pandas, NumPy |
| AI chatbot | LLM-powered assistant |
| Frontend | Web UI connected to the API |
| Containerization | Docker, Docker Compose |
| Language | Python |

<!-- Fill in the exact frontend framework and the LLM provider used by the chatbot. -->

## Architecture

```
┌────────────────────┐        HTTP / JSON        ┌─────────────────────┐
│     Frontend       │ ────────────────────────► │   FastAPI Backend   │
│   (web client)     │ ◄──────────────────────── │   (REST API)        │
└────────────────────┘                           └──────────┬──────────┘
                                                            │
                                         ┌──────────────────┼──────────────────┐
                                         ▼                  ▼                  ▼
                                  Expense data        ML prediction      AI chatbot
                                   & analysis       (scikit-learn)       (LLM)
```

1. The user logs and views expenses through the frontend.
2. The frontend calls the FastAPI backend over HTTP.
3. The backend stores and analyzes expense data, and runs the trained model to predict future spending.
4. The chatbot answers questions about the user's spending using the same data.

## Getting Started

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose, **or** Python 3.10+
- An API key for the LLM provider used by the chatbot, if applicable

### Option 1: Docker Compose (recommended)

```bash
# 1. Clone the repository
git clone https://github.com/PratikAxis/Spend-Smart.git
cd Spend-Smart/spendsmart-ai

# 2. Create your environment file
cp .env.example .env        # then add your keys

# 3. Build and start all services
docker compose up --build
```

To stop the services:

```bash
docker compose down
```

### Option 2: Run locally without Docker

```bash
git clone https://github.com/PratikAxis/Spend-Smart.git
cd Spend-Smart/spendsmart-ai

python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt
```

Start the backend:

```bash
uvicorn main:app --reload
```

Then start the frontend as described in its own folder. The API documentation is available at http://localhost:8000/docs once the backend is running.

<!-- Confirm the exact folder layout, requirements file location, uvicorn module path and .env.example before publishing. -->

## Configuration

| Variable | Description |
|---|---|
| `API_KEY` | Key for the chatbot's LLM provider (rename to match your code) |
| `BACKEND_URL` | URL the frontend uses to reach the API |

## Usage

1. Open the app in your browser.
2. Add your expenses with an amount, category and date.
3. Review the analysis of your spending habits.
4. Check the predicted spending for the coming period.
5. Ask the chatbot questions such as:
   - *"How much did I spend on food this month?"*
   - *"Which category is costing me the most?"*
   - *"Will I stay within my budget this month?"*

## Project Structure

```
Spend-Smart/
├── spendsmart-ai/       # Application code (API, ML model, chatbot, frontend)
└── .gitignore
```

<!-- Expand the spendsmart-ai folder with its main files once confirmed. -->

## Roadmap

- [ ] Budget limits with overspending alerts
- [ ] Recurring expense detection
- [ ] Exportable monthly reports
- [ ] Support for multiple users

## Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a Pull Request

## License

This project is licensed under the [MIT License](LICENSE). *(Add a `LICENSE` file, or change this line to match your choice.)*

## Author

**Pratik Sawant**
GitHub: [@PratikAxis](https://github.com/PratikAxis)
