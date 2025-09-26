# Service-to-Service Communication for Backend and Task Applications

---

## 1. Introduction

This document outlines the design for secure service-to-service communication
between two applications: **Backend Application** and **Task Application**. The
communication relies on token-based authentication using RSA-256 public-private
key cryptography. The Backend Application will generate a signed token using its
private key, which the Task Application will validate using the corresponding
public key.

---

## 2. Objectives

- **Secure communication** between Backend and Task applications.
- **Token-based authentication** with RSA-256 encryption.
- **Automated key management** for development and staging environments.
- **Manual key setup** for production environments to ensure tight security.

---

## 3. Workflow Overview

### 3.1 Key Generation

The public-private key pair can be generated using one of two approaches:

1. **SSH Key Generation** (for production environment)
   - Use the `ssh-keygen` command to create a private key and derive its
     corresponding public key.
   - Ideal for production due to its reliability and secure storage options.

2. **Crypto Library** (for development and staging environments)
   - Leverages a script utilizing the Node.js `crypto` library to generate a key
     pair.
   - Automates the key generation process in non-production environments.

### 3.2 Key Distribution

- **Development/Staging**:
  - Keys are generated using the script.
  - The private key is added to `.env.development` of the Backend Application.
  - The public key is added to `.env.development` of the Task Application.
  - The process is automated to streamline setup for developers.

- **Production**:
  - Keys are generated manually using `ssh-keygen` and securely stored.
  - The private key is added to the Backend Application's environment file or
    GitHub secrets.
  - The public key is added to the Task Application's environment file or GitHub
    secrets.
  - Updates are done manually to ensure higher control over sensitive data.

### 3.3 Token Generation

- **Backend Application**:
  - Generates tokens using the private key stored in its environment.
  - Tokens are signed using RSA-256 for secure validation.

### 3.4 Token Validation

- **Task Application**:
  - Extracts the public key from its environment.
  - Validates incoming tokens using the public key to ensure their authenticity.

---

## 4. Environment Setup

### 4.1 Development/Staging Automation

1. During environment setup:
   - Ask the user if a new key pair should be generated.
   - If yes, generate keys and update environment files automatically.
2. Using the keygen script

### 4.2 Production Manual Setup

1. Generate keys using `ssh-keygen`.
2. Update `.env.production` or GitHub secrets:
   - Add `S2S_PRIVATE_KEY` to Backend Application.
   - Add `S2S_PUBLIC_KEY` to Task Application.

---

## 5. Conclusion

This design ensures secure and efficient service-to-service communication
between Backend and Task applications using RSA-256 token-based authentication.
Automation in development and staging environments improves setup efficiency,
while manual processes in production environments prioritize security. With
proper key management and validation mechanisms, the system will maintain a high
standard of secure communication.
