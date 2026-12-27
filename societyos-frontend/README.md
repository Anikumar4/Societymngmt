# SocietyOS (Niti.ai)

## Executive Summary
SocietyOS is an AI-driven, multi-tenant ERP designed specifically for Housing Societies in Maharashtra. It caters to "Fractional Society Managers" who oversee multiple buildings simultaneously. The unique selling proposition (USP) of SocietyOS is its autonomous compliance with the Maharashtra Co-operative Societies (MCS) Act 1960 and the 2025/2026 Model Bye-laws.

## Core Architecture
- **Tech Stack**: 
  - Frontend: React
  - Backend: FastAPI
  - Database: PostgreSQL
  - UI: Tailwind CSS

- **Personas**:
  - **Manager**: A consolidated dashboard to oversee multiple societies, focusing on legal health, cash runway, and audit readiness.
  - **Resident**: A mobile-first Progressive Web App (PWA) for easy maintenance payments, receipt history, and self-service No Objection Certificate (NOC) requests.

## Data Schema & Statutory Compliance
### Mandatory Statutory Registers:
- **Form I**: Register of Members (Admission date, Nominee, Share Certificate details).
- **Form J**: List of Members (Voting list).
- **Audit Register**: Tracking 'O-Form' rectification status.

### Legal Guardrails (Source of Truth):
- **Maintenance Interest**: Fixed at 12% p.a. (Simple Interest) per Bye-law 71.
- **Transfer Premium**: Capped at ₹25,000 per Bye-law 38.
- **Expenditure Limit**: Managing Committee cap of ₹1,00,000 for single repairs per Bye-law 157.
- **GST**: 18% applied only if monthly maintenance exceeds ₹7,500.

## MVP Feature Requirements
- **Multi-Tenant Dashboard**: A sidebar to toggle between Society A, B, and C.
- **Global Alert Feed**: Automated triggers for:
  - Approaching September 30 AGM deadline.
  - Defaulters exceeding 90 days (Section 101 trigger).
  - Expenditure approaching Bye-law 157 limits.
- **Autonomous Ledger**: AI-assisted bank statement matching to flat maintenance bills.
- **Self-Service NOC**: Logic to auto-generate a PDF 'No Objection Certificate' if the member's balance is zero.

## Getting Started
1. **Clone the Repository**:
   ```bash
   git clone https://github.com/your-repo/societyos-frontend.git
   cd societyos-frontend
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Run the Application**:
   ```bash
   npm run dev
   ```

4. **Open in Browser**:
   Navigate to `http://localhost:3000` to view the application.

## Folder Structure
- **public/**: Contains the main HTML file.
- **src/**: Contains all source code files.
  - **config/**: Configuration files such as `legalConfig.json`.
  - **pages/**: Page components for different user interfaces.
  - **layouts/**: Layout components for structuring pages.
  - **components/**: Reusable components.
  - **services/**: API service functions.
  - **hooks/**: Custom hooks for state management.
  - **utils/**: Utility functions for financial calculations.

## Contributing
Contributions are welcome! Please open an issue or submit a pull request for any enhancements or bug fixes.

## License
This project is licensed under the MIT License. See the LICENSE file for details.