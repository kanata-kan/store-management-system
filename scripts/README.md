# Scripts Directory

This directory contains utility scripts for database management and development tasks.

## Security Notice

Many scripts in this directory contain sensitive operations and should be used with caution:

- **Database Operations**: Some scripts modify or clone production data
- **Authentication**: Scripts handle user passwords and authentication
- **Test Data**: Contains test credentials (anonymized for security)

## Important Scripts

### Development Scripts
- `seed-dev.js` - Populates database with realistic test data
- `create-first-manager.js` - Creates initial admin account

### Database Management
- `clone-prod-to-test.js` - **DANGEROUS** - Clones production to test (requires confirmation)
- `fix-user-passwords.js` - Fixes incorrectly stored passwords
- `clear-db.js` - **DANGEROUS** - Clears all database data

### Testing
- `tests/` - Contains test utilities and validation scripts

## Security Measures

- All test credentials have been anonymized
- Production database names are generic
- Dangerous scripts require explicit confirmation
- Environment variables are loaded from `.env` files only

## Usage

Always run scripts in development environment:
```bash
NODE_ENV=development node scripts/script-name.js
```

For dangerous operations, additional confirmation may be required.
