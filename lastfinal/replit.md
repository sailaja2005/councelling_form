# Overview

The Mind Pathways Assessment System is a comprehensive student counseling and personality assessment platform designed for educational institutions. The system has evolved from a cloud-based Supabase solution to a local-first architecture using IndexedDB for offline functionality and data privacy. It provides role-based access for administrators, counselors, mentors, and students to conduct psychological assessments, personality tests, and manage student data.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React 18 with TypeScript built on Vite
- **UI Library**: Shadcn/ui components with Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **State Management**: React hooks with TanStack Query for data fetching
- **Routing**: React Router for client-side navigation
- **Charts**: Chart.js with React Chart.js 2 for data visualization

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Database ORM**: Prisma with TypeScript support
- **Authentication**: JWT-based authentication with bcrypt password hashing
- **File Processing**: Multer for file uploads, XLSX for Excel processing
- **API Design**: RESTful APIs with Zod validation schemas
- **Security**: Helmet for security headers, CORS configuration

## Data Storage Solutions
- **Primary Database**: Migrated from Supabase (PostgreSQL) to local IndexedDB
- **Data Architecture**: Browser-based storage for offline functionality
- **Migration Support**: Utilities to migrate existing Supabase data to local storage
- **Session Management**: Local storage for user sessions and credentials

## Authentication and Authorization
- **Multi-Role System**: Admin, Counselor, Mentor, and Student roles
- **Credentials-Based Auth**: Email/password authentication with role verification
- **Password Management**: Forced password changes for default credentials
- **Session Persistence**: Local storage for maintaining user sessions

## Key Features
- **Personality Assessment**: Big Five personality traits testing with scoring algorithms
- **Counseling Forms**: Comprehensive student assessment forms with multiple sections
- **Portal Management**: Role-specific dashboards with data filtering and search
- **Data Upload**: Excel/CSV file processing for bulk data imports
- **Offline Functionality**: Complete offline operation with local data storage
- **Migration Tools**: Support for migrating from cloud-based to local storage

# External Dependencies

## Frontend Dependencies
- **UI Components**: @radix-ui/* packages for accessible components
- **Data Fetching**: @tanstack/react-query for server state management
- **Form Handling**: @hookform/resolvers with Zod validation
- **Charts**: chart.js and react-chartjs-2 for data visualization
- **Utilities**: date-fns for date manipulation, clsx for conditional classes
- **Icons**: lucide-react for consistent iconography

## Backend Dependencies
- **Database**: @prisma/client for database operations
- **Security**: bcryptjs for password hashing, helmet for security headers
- **File Processing**: multer for file uploads, xlsx for Excel file parsing
- **Validation**: zod for runtime type checking and validation
- **Development**: tsx for TypeScript execution, prisma for database management

## Development Tools
- **Build System**: Vite for fast development and building
- **Type Checking**: TypeScript with strict configuration
- **Linting**: ESLint with React and TypeScript rules
- **Package Management**: npm with concurrent script execution via npm-run-all
- **CSS Processing**: PostCSS with Tailwind CSS and Autoprefixer