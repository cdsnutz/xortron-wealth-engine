# Deployment — Xortron Wealth Engine

## Requirements
- Node.js 18 or newer
- A PostgreSQL database if `db/schema.sql` is present
- Docker, optional

## Install and run
```bash
git clone https://github.com/cdsnutz/xortron-wealth-engine.git
cd xortron-wealth-engine
npm install
npm test
```


## Configuration
Copy `.env.example` to `.env` if it is present and fill the values it lists. No secret is
committed to this repository.

## Container
Build with `docker build -t xortron-wealth-engine .` once a Dockerfile exists in this tree.
