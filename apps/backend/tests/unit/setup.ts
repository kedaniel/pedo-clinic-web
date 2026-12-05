// Unit tests need no database and no real .env: placeholders fill the required keys; a real value wins.
process.env.NODE_ENV ??= "test";
process.env.DATABASE_URL ??= "postgresql://unit@localhost:1/unit-tests-never-connect";
process.env.JWT_SECRET ??= "unit-test-secret-unit-test-secret-0123456789";
