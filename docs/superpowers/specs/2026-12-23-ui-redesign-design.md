# Design Document: PontoWeb UI Redesign & Modernization

## Intent and Why
PontoWeb's current login and time-tracking screens are overly simplistic and functional, lacking the professional, polished, and comfortable feel of a modern digital time-tracking product. Users need an intuitive, responsive, beautiful interface that works seamlessly on both mobile devices and desktops, reducing friction when logging daily work hours and checking status.

## Goals, Non-Goals, Anti-Goals
- **Goals:**
  - Modern, elegant, clean visual design with a professional product aesthetic (soft light background/dark mode support, cohesive accent color, generous spacing, clear visual hierarchy, subtle rounded corners).
  - Welcoming, trustworthy login screen with clear product title, description, Google login button, and transparent privacy note.
  - Action-oriented, clear time-tracking (main) screen showing today's date, status badge, prominent next-action button ("Bater entrada", "Registrar ida para o almoço", "Registrar volta do almoço", "Bater saída"), timeline of today's punches, and real-time calculations (worked hours, expected jornada, daily balance, fixed lunch).
  - Responsive mobile-first layout with touch-friendly buttons and card-based summaries.
  - Full preservation of existing functionality: Google Identity Services OAuth, Google Drive monthly file management (`Controle de Ponto - AAAA-MM`), Google Sheets API reading/writing, 10-minute inactivity session timeout, error handling with retry and timestamp preservation.
- **Non-Goals:**
  - Changing backend architecture, introducing databases, servers, or paid third-party services.
  - Altering core business rules (lunch deduction formula, work hour calculation, workdays/weekends/holidays handling).
  - Creating fake logins or custom username/password flows.
- **Anti-Goals:**
  - Heavy frameworks or external asset dependencies (keep CSS/JS modular, vanilla, fast, and hosted on GitHub Pages).
  - Exposing client secrets, tokens, or personal data.

## Constraints
- Static site compatible with GitHub Pages.
- Vanilla JavaScript (ES modules) + CSS custom properties (variables) supporting dark/light mode.
- Zero extra backend dependencies.
- Client-side token storage strictly in memory during session.

## Approaches Considered
1. **Minimal CSS tweak on existing elements:** Quick but leaves the app looking amateurish and fails to deliver the professional product feel requested.
2. **Full component-based CSS & HTML Modernization (Selected):** Refactor `css/styles.css` and `js/ui.js` (and related templates) to introduce a professional card-based layout, clear typography, polished buttons, status cards, timeline display, and loading/error states while preserving all exported hooks and DOM element bindings.

## Selected Approach & Details
- **Design System / Tokens:**
  - Palette: Professional Google Workspace/Workspace-like productivity theme (Primary blue `#1a73e8` / `#8ab4f8`, success green `#1e8e3e` / `#81c995`, danger red `#d93025` / `#f28b82`, neutral card backgrounds `#ffffff` / `#202124`, subtle borders).
  - Typography: System font stack (`Segoe UI`, Roboto, Helvetica, Arial, sans-serif) with robust font-weight hierarchy (`600`/`700` for headers, `500` for buttons/badges).
- **Login Screen:**
  - Centered hero card with professional typography, product logo / branding ("PontoWeb"), clear tagline ("Registro de ponto inteligente, seguro e integrado ao seu Google Drive"), prominent Google Sign-In button with Google branding/iconography styling, and a reassuring privacy footer notice.
- **Time-Tracking (Main) Screen:**
  - Header: Branding, active user email/status indicator, theme toggle, and logout button.
  - Hero Card (Today's Status): Current date in Portuguese, status badge with color coding (Pronto, Registrando, Sucesso, Erro), prominent next step button.
  - Timeline / Punch history for today.
  - Summary metrics card (Horas Trabalhadas, Jornada Prevista, Saldo do Dia, Almoço Fixo).
  - Navigation links to Reports and Settings (if applicable).
- **Feedback & States:**
  - Loading skeletons / subtle loading states during sheet initialization and punch requests.
  - Inline retry mechanism preserving exact timestamp on API write failure.
