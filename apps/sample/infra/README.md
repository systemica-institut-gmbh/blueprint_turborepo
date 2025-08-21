# Sample app dev infra

This folder contains Docker Compose for local development services used by `apps/sample`.

## Services

- MongoDB replica set (3 nodes)
- Dragonfly (Redis-compatible)

## Usage

From the repo root:

```bash
docker compose -f apps/sample/infra/compose.yaml up -d
```

To stop:

```bash
docker compose -f apps/sample/infra/compose.yaml down
```

Data volumes are created under `apps/sample/infra/data/`.
