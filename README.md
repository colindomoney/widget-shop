# Widget Shop

A small catalogue of objects whose names escaped us. It runs on this machine for local development.

## Run

```sh
npm install
python3 -m venv apps/.venv
apps/.venv/bin/pip install -r apps/requirements.txt
npm run dev
```

Open http://127.0.0.1:5173 and register an account.

## Services

- Catalogue: http://127.0.0.1:5173
- Shop API: http://127.0.0.1:3000
- Warehouse: http://127.0.0.1:8000
- Support desk (MCP): http://127.0.0.1:8001/mcp

The listeners bind to 127.0.0.1 only.

`npm run smoke` places one Bobbin order against the API. The shop has to be running first.
