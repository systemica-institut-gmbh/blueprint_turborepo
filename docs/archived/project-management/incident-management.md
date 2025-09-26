# Incident Management

## What to do if our Vault key is compromised?

If our Vault key is compromised, we need to revoke the key, generate a new one &
reencrypt the entire database. Manually doing it is a tedious process, so we
have an API endpoint that does it for us. It requires special account privileges
to access it (Role 7, as per the current configuration). Possibly, we have
already seeded a Vault Admin account with this role. The credential can be
founded in the corresponding `.env.{production|staging|dev}` file.

### Steps to revoke the key

1. At first, update the `.env.{production|staging|dev}` file with the new DEK
   key name. This is the new key that will be used to encrypt the database.

   ```bash
   NEW_KEY_ENCRYPTION_KEY=blueprint_kek_2
   ```

2. Get auth token for the Vault Admin account. Simply, login with credentials
   using cURL, Postman or any API Client.

   ```bash
   curl --location 'localhost:4000/api/auth/login' \
   --header 'Content-Type: application/json' \
   --data-raw '{
       "email": "vault.admin@example.com",
       "password": "strongpassword"
   }'
   ```

3. Use the token to call the `/api/vault/reencrypt-db` endpoint. This will
   reencrypt the database. Here, `x-vault-token` is the Vault Secret that can be
   found in the `.env.{production|staging|dev}` file.

   ```bash
   curl --location --request POST 'localhost:4000/api/vault/reencrypt-db' \
   --header 'x-access-token: access_token_from_step_1' \
   --header 'x-vault-token: vault_secret_from_env' \
   --data ''
   ```

4. In case of any error, check the logs for more information. IcM Team should
   notify the engineer(s) responsible for the Vault & Backend Service.

## What to do if we need to rewrap all data that is encrpted with a specific version of KEK?

If we need to rewrap all data that is encrypted with a specific version of KEK,
we can use the `/api/vault/rewrap-db` endpoint. This endpoint requires special
account privileges to access it (Role 7, as per the current configuration).
Possibly, we have already seeded a Vault Admin account with this role. The
credential can be founded in the corresponding `.env.{production|staging|dev}`
file.

### Steps to rewrap the data

1. Get auth token for the Vault Admin account. Simply, login with credentials
   using cURL, Postman or any API Client.

   ```bash
   curl --location 'localhost:4000/api/auth/login' \
   --header 'Content-Type: application/json' \
   --data-raw '{
       "email": "vault.admin@example.com",
       "password": "strongpassword"
   }'
   ```

2. Use the token to call the `/api/vault/rewrap-db` endpoint. This will rewrap
   the data. Here, `x-vault-token` is the Vault Secret that can be found in the
   `.env.{production|staging|dev}` file. Here, the `keyVersion` is the version
   of the KEK that we want to rewrap. Remember, it will be rewrapped with latest
   version of the KEK.

   ```bash
    curl --location 'localhost:4000/api/vault/rewrap-db' \
    --header 'x-access-token: null' \
    --header 'x-vault-token: verystrongsecret' \
    --header 'Content-Type: application/json' \
    --data '{
        "keyVersion": 1
    }'
   ```
