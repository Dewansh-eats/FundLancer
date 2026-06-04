# FundLancer Frontend


## 🚀 Technologies Used

- **Framework**: [React](https://react.dev/) + [Vite](https://vitejs.dev/) for fast builds and hot module replacement
- **Language**: [TypeScript](https://www.typescriptlang.org/) for static type checking
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) for modern utility-first styles
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/) for accessible component primitives
- **Routing**: [React Router](https://reactrouter.com/) for navigation and route guarding
- **Data Fetching**: [TanStack Query](https://tanstack.com/query/latest) (React Query) for server state management

## 📁 Directory Structure

```text
frontend/
├── public/              # Static assets (favicons, public images)
└── src/
    ├── components/      # Reusable UI component library (shadcn/ui and custom components)
    ├── hooks/           # Custom React hooks (authentication, UI state)
    ├── lib/             # Third-party configurations (API client, utils)
    ├── pages/           # Page-level components (Dashboard, Projects, Market, Invoices)
    ├── types/           # TypeScript type definitions and interfaces
    ├── App.tsx          # Router configuration, theme providers, and main layout wrapper
    └── main.tsx         # Application entry point
```

## 🛠️ Getting Started

### Prerequisites

Ensure you have **Node.js** (v18 or higher) and **npm** installed.

### Installation

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install the project dependencies:
   ```bash
   npm install
   ```

### Development

To start the local development server:
```bash
npm run dev
```
The application will run at [http://localhost:5173](http://localhost:5173) by default.

### Build and Deployment

To compile and optimize the app for production:
```bash
npm run build
```
The built assets will be generated in the `dist/` directory.

To preview the production build locally:
```bash
npm run preview
```

### Linting

To run ESLint and inspect the code for potential issues:
```bash
npm run lint
```
